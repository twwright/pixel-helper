import { DetectedPixel, NetworkRequestData, DetectorResult } from '../../types';
import { 
  generatePixelId, 
  parsePixelId, 
  parseSegmentId, 
  identifyPixelType 
} from '../../utils';

export function analyzeNetworkRequests(
  networkRequests: NetworkRequestData[]
): DetectorResult {
  const pixels: DetectedPixel[] = [];

  for (const request of networkRequests) {
    const { url, timestamp, queryParams, blocked, statusCode } = request;

    // Parse pixel information from network request
    const pixelId = parsePixelId(url) || queryParams.pix;
    const segmentId = parseSegmentId(url) || queryParams.seg;
    
    // Determine pixel type from URL parameters
    let type: 'universal' | 'conversion' | 'drt' | 'custom' = 'custom';
    if (queryParams.ev === 'view' || queryParams.ev === 'ts') {
      type = 'universal';
    } else if (queryParams.ev === 'conv') {
      type = 'conversion';
    } else if (queryParams.ev === 'drt') {
      type = 'drt';
    }

    // Extract all parameters
    const parameters: Record<string, any> = { ...queryParams };

    // Determine firing timing
    let firingConditions = 'Unknown';
    if (timestamp < 1000) {
      firingConditions = 'Fires immediately on page load';
    } else if (timestamp < 3000) {
      firingConditions = 'Fires shortly after page load';
    } else {
      firingConditions = `Fires ${Math.round(timestamp / 1000)}s after page load`;
    }

    // Create pixel entry
    const pixel: DetectedPixel = {
      id: generatePixelId(),
      type,
      pixelId: pixelId || 'unknown',
      segmentId: segmentId || undefined,
      installMethod: 'other', // Will be updated if matched with direct/GTM
      location: 'Network request',
      code: url,
      parameters,
      firingConditions,
      networkRequest: request,
      issues: [],
    };

    // Add issue if blocked
    if (blocked) {
      pixel.issues.push({
        severity: 'critical',
        message: 'Pixel request was blocked',
        recommendation: statusCode === 0 
          ? 'Check if an ad blocker or content security policy is blocking the request'
          : `Request failed with status code ${statusCode}. Check server-side configuration.`,
      });
    }

    pixels.push(pixel);
  }

  return { pixels };
}

// Helper to match network requests with detected pixels
export function matchNetworkRequestsToPixels(
  pixels: DetectedPixel[],
  networkRequests: NetworkRequestData[]
): DetectedPixel[] {
  return pixels.map(pixel => {
    // Try to find matching network request
    const matchingRequest = networkRequests.find(req => {
      const reqPixelId = parsePixelId(req.url) || req.queryParams.pix;
      return reqPixelId === pixel.pixelId;
    });

    if (matchingRequest) {
      return {
        ...pixel,
        networkRequest: matchingRequest,
        firingConditions: pixel.firingConditions || 
          (matchingRequest.timestamp < 1000 
            ? 'Fires immediately on page load'
            : `Fires ${Math.round(matchingRequest.timestamp / 1000)}s after page load`),
      };
    }

    // If no network request found, pixel might not be firing
    if (!pixel.networkRequest) {
      pixel.issues.push({
        severity: 'warning',
        message: 'Pixel code detected but no network request captured',
        recommendation: 'The pixel may not be firing. Check if the pixel is properly initialized and called.',
      });
    }

    return pixel;
  });
}

// Detect if requests are being blocked by ad blockers
export function detectBlockedRequests(
  networkRequests: NetworkRequestData[]
): { blocked: boolean; count: number } {
  const blockedRequests = networkRequests.filter(req => req.blocked);
  return {
    blocked: blockedRequests.length > 0,
    count: blockedRequests.length,
  };
}

// Analyze request timing patterns
export function analyzeRequestTiming(
  networkRequests: NetworkRequestData[]
): {
  averageLoadTime: number;
  fastestRequest: number;
  slowestRequest: number;
} {
  if (networkRequests.length === 0) {
    return { averageLoadTime: 0, fastestRequest: 0, slowestRequest: 0 };
  }

  const timestamps = networkRequests.map(req => req.timestamp);
  const sum = timestamps.reduce((a, b) => a + b, 0);
  
  return {
    averageLoadTime: sum / timestamps.length,
    fastestRequest: Math.min(...timestamps),
    slowestRequest: Math.max(...timestamps),
  };
}

