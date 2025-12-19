import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { PuppeteerScanner } from '@/lib/scanner/puppeteer-client';
import { runAllDetectors, enhancePixels } from '@/lib/scanner/detectors';
import { detectIssues } from '@/lib/scanner/validators/issue-detector';
import { sanitizeUrl, urlSchema } from '@/lib/utils';
import { rateLimiter, getClientIp } from '@/lib/rate-limiter';
import { AnalysisResult } from '@/lib/types';

// Request body schema
const requestSchema = z.object({
  url: urlSchema,
});

export const maxDuration = 30; // 30 second timeout for Vercel

export async function POST(request: NextRequest) {
  const startTime = Date.now();
  let scanner: PuppeteerScanner | null = null;

  try {
    // Get client IP for rate limiting
    const clientIp = getClientIp(request);
    
    // Check rate limit
    const rateLimit = rateLimiter.check(clientIp);
    
    // Add rate limit headers
    const headers = {
      'X-RateLimit-Limit': '10',
      'X-RateLimit-Remaining': rateLimit.remaining.toString(),
      'X-RateLimit-Reset': new Date(rateLimit.resetAt).toISOString(),
    };

    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: 'Rate limit exceeded. Please try again later.',
          errorType: 'rate_limit',
          resetAt: rateLimit.resetAt,
        },
        { status: 429, headers }
      );
    }

    // Parse and validate request body
    const body = await request.json();
    const validation = requestSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid URL format',
          errorType: 'validation',
          details: validation.error.issues,
        },
        { status: 400, headers }
      );
    }

    const { url } = validation.data;

    // Sanitize URL to prevent SSRF
    const sanitized = sanitizeUrl(url);
    if (!sanitized.valid) {
      return NextResponse.json(
        {
          success: false,
          error: sanitized.error,
          errorType: 'validation',
        },
        { status: 400, headers }
      );
    }

    const targetUrl = sanitized.sanitized!;

    // Initialize scanner
    scanner = new PuppeteerScanner(targetUrl);
    
    try {
      await scanner.initialize();
    } catch (error) {
      console.error('Browser initialization failed:', {
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
        env: process.env.NODE_ENV,
        platform: process.platform,
        arch: process.arch,
      });
      
      return NextResponse.json(
        {
          success: false,
          error: 'Failed to initialize browser',
          errorType: 'browser_init',
          details: error instanceof Error ? error.message : 'Unknown error',
        },
        { status: 500, headers }
      );
    }

    // Navigate to page
    try {
      await scanner.navigateToPage(30000);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      let errorType: 'timeout' | 'network' | 'ssl' | 'dns' = 'network';
      let statusCode = 502;

      if (errorMessage.includes('timeout') || errorMessage.includes('Timeout')) {
        errorType = 'timeout';
        statusCode = 408;
      } else if (errorMessage.includes('DNS') || errorMessage.includes('not found')) {
        errorType = 'dns';
      } else if (errorMessage.includes('SSL') || errorMessage.includes('certificate')) {
        errorType = 'ssl';
      }

      return NextResponse.json(
        {
          success: false,
          error: errorMessage,
          errorType,
          url: targetUrl,
        },
        { status: statusCode, headers }
      );
    }

    // Extract page content and metadata
    const [pageContent, metadata] = await Promise.all([
      scanner.extractPageContent(),
      scanner.extractMetadata(),
    ]);

    const networkRequests = scanner.getNetworkRequests();
    const page = await scanner.getPage();

    // Run all detectors
    const { pixels, duplicates } = await runAllDetectors(page, networkRequests);

    // Enhance pixels with additional context
    const enhancedPixels = enhancePixels(pixels);

    // Detect issues
    const { pixelsWithIssues, globalIssues } = detectIssues(enhancedPixels);

    // Build response
    const result: AnalysisResult = {
      success: true,
      url: targetUrl,
      scannedAt: new Date().toISOString(),
      pixels: pixelsWithIssues,
      issues: globalIssues,
      metadata: {
        ...metadata,
        loadTime: Date.now() - startTime,
      },
    };

    return NextResponse.json(result, { headers });

  } catch (error) {
    console.error('Analysis error:', error);
    
    return NextResponse.json(
      {
        success: false,
        error: 'An unexpected error occurred during analysis',
        errorType: 'unknown',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  } finally {
    // Always cleanup browser
    if (scanner) {
      await scanner.cleanup();
    }
  }
}

// Health check endpoint
export async function GET() {
  return NextResponse.json({
    status: 'ok',
    service: 'StackAdapt Pixel Diagnostic Tool',
    timestamp: new Date().toISOString(),
  });
}

