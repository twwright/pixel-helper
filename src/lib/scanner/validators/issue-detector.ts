import { DetectedPixel, GlobalIssue, PixelIssue } from '../../types';
import { hasSyntaxErrors } from '../../utils';

export function detectIssues(pixels: DetectedPixel[]): {
  pixelsWithIssues: DetectedPixel[];
  globalIssues: GlobalIssue[];
} {
  const pixelsWithIssues = pixels.map(pixel => ({
    ...pixel,
    issues: [...pixel.issues, ...validatePixel(pixel)],
  }));

  const globalIssues = detectGlobalIssues(pixelsWithIssues);

  return {
    pixelsWithIssues,
    globalIssues,
  };
}

function validatePixel(pixel: DetectedPixel): PixelIssue[] {
  const issues: PixelIssue[] = [];

  // Check for missing pixel ID
  if (!pixel.pixelId || pixel.pixelId === 'unknown') {
    issues.push({
      severity: 'critical',
      message: 'Missing pixel ID',
      recommendation: 'Every StackAdapt pixel must have a valid pixel ID. Check your pixel implementation.',
      codeExample: "saq('ts', 'YOUR_PIXEL_ID');",
    });
  }

  // Check for syntax errors in code
  if (pixel.code && hasSyntaxErrors(pixel.code)) {
    issues.push({
      severity: 'critical',
      message: 'JavaScript syntax error detected',
      recommendation: 'The pixel code contains syntax errors that will prevent it from executing. Review and fix the code.',
    });
  }

  // Check conversion pixel requirements
  if (pixel.type === 'conversion') {
    if (!pixel.parameters.conversionValue && !pixel.parameters.conv_value) {
      issues.push({
        severity: 'warning',
        message: 'Conversion pixel missing conversion value',
        recommendation: 'Conversion pixels should include a conversion value for accurate ROI tracking.',
        codeExample: "saq('conv', 'PIXEL_ID', { conversionValue: 99.99 });",
      });
    }
  }

  // Check DRT pixel requirements
  if (pixel.type === 'drt') {
    if (!pixel.parameters.products && !pixel.parameters.items) {
      issues.push({
        severity: 'warning',
        message: 'Dynamic Retargeting pixel missing product data',
        recommendation: 'DRT pixels should include product information for retargeting.',
        codeExample: "saq('drt', 'PIXEL_ID', { products: [{ id: '123', price: 99.99 }] });",
      });
    }
  }

  // Check if pixel code exists but didn't fire
  if (!pixel.networkRequest && pixel.installMethod !== 'other') {
    issues.push({
      severity: 'warning',
      message: 'Pixel code detected but no network request captured',
      recommendation: 'The pixel may not be firing. Check console errors, ensure the saq function is loaded, and verify trigger conditions.',
    });
  }

  // Check for hardcoded values that should be dynamic
  if (pixel.code.includes('test@example.com') || 
      pixel.code.includes('test.com') ||
      pixel.code.includes('placeholder')) {
    issues.push({
      severity: 'info',
      message: 'Possible test or placeholder values detected',
      recommendation: 'Replace test values with dynamic data from your application.',
    });
  }

  // Check for missing encodeURIComponent on dynamic values
  if (pixel.code.includes('email') && !pixel.code.includes('encodeURIComponent')) {
    issues.push({
      severity: 'info',
      message: 'Dynamic values should be URL encoded',
      recommendation: 'Use encodeURIComponent() for user data like emails to ensure proper formatting.',
      codeExample: "saq('ts', 'PIXEL_ID', { email: encodeURIComponent(userEmail) });",
    });
  }

  // Check for synchronous script loading
  if (pixel.code.includes('<script src=') && !pixel.code.includes('async')) {
    issues.push({
      severity: 'info',
      message: 'Script loading synchronously',
      recommendation: 'Consider adding async attribute to improve page load performance.',
      codeExample: '<script async src="https://tags.srv.stackadapt.com/..."></script>',
    });
  }

  // Check for setTimeout with very short delay
  if (pixel.code.includes('setTimeout') && /setTimeout\s*\([^,]+,\s*[0-9]{1,2}\s*\)/.test(pixel.code)) {
    issues.push({
      severity: 'warning',
      message: 'setTimeout delay may be too short',
      recommendation: 'Very short delays can cause race conditions. Ensure the saq function is loaded before calling it.',
    });
  }

  return issues;
}

function detectGlobalIssues(pixels: DetectedPixel[]): GlobalIssue[] {
  const globalIssues: GlobalIssue[] = [];

  // Check for duplicate pixel IDs
  const pixelIdCounts = new Map<string, string[]>();
  pixels.forEach(pixel => {
    if (pixel.pixelId !== 'unknown') {
      const existing = pixelIdCounts.get(pixel.pixelId) || [];
      existing.push(pixel.id);
      pixelIdCounts.set(pixel.pixelId, existing);
    }
  });

  pixelIdCounts.forEach((ids, pixelId) => {
    if (ids.length > 1) {
      globalIssues.push({
        severity: 'warning',
        category: 'Duplicate Pixels',
        message: `Pixel ID "${pixelId}" is firing ${ids.length} times`,
        recommendation: 'Multiple instances of the same pixel can cause inaccurate tracking. Remove duplicate implementations.',
        affectedPixels: ids,
      });
    }
  });

  // Check if no pixels were found
  if (pixels.length === 0) {
    globalIssues.push({
      severity: 'info',
      category: 'No Pixels Found',
      message: 'No StackAdapt pixels detected on this page',
      recommendation: 'If you expect pixels on this page, check: 1) Pixel implementation code, 2) Tag manager configuration, 3) Console errors.',
      affectedPixels: [],
    });
  }

  // Check for missing universal pixel
  const hasUniversal = pixels.some(p => p.type === 'universal');
  const hasConversion = pixels.some(p => p.type === 'conversion');
  
  if (hasConversion && !hasUniversal) {
    globalIssues.push({
      severity: 'warning',
      category: 'Best Practices',
      message: 'Conversion pixel detected without Universal pixel',
      recommendation: 'Best practice is to have a Universal pixel on all pages and Conversion pixels on conversion pages.',
      affectedPixels: pixels.filter(p => p.type === 'conversion').map(p => p.id),
    });
  }

  // Check for GTM implementation without container being detected
  const gtmPixels = pixels.filter(p => p.installMethod === 'gtm');
  if (gtmPixels.length > 0) {
    const hasContainerId = gtmPixels.some(p => p.containerDetails?.containerId);
    if (!hasContainerId) {
      globalIssues.push({
        severity: 'warning',
        category: 'GTM Configuration',
        message: 'GTM pixels detected but container ID not found',
        recommendation: 'Ensure GTM container is properly published and loaded on the page.',
        affectedPixels: gtmPixels.map(p => p.id),
      });
    }
  }

  // Check for blocked requests
  const blockedPixels = pixels.filter(p => p.networkRequest?.blocked);
  if (blockedPixels.length > 0) {
    globalIssues.push({
      severity: 'critical',
      category: 'Blocked Requests',
      message: `${blockedPixels.length} pixel request(s) were blocked`,
      recommendation: 'Requests may be blocked by ad blockers, Content Security Policy, or CORS. Check browser console for details.',
      affectedPixels: blockedPixels.map(p => p.id),
    });
  }

  // Check for pixels with critical issues
  const criticalPixels = pixels.filter(p => 
    p.issues.some(i => i.severity === 'critical')
  );
  
  if (criticalPixels.length > 0) {
    globalIssues.push({
      severity: 'critical',
      category: 'Critical Issues',
      message: `${criticalPixels.length} pixel(s) have critical issues that prevent proper tracking`,
      recommendation: 'Review and fix critical issues immediately to ensure accurate tracking.',
      affectedPixels: criticalPixels.map(p => p.id),
    });
  }

  return globalIssues;
}

// Helper to calculate overall health score
export function calculateHealthScore(
  pixels: DetectedPixel[],
  globalIssues: GlobalIssue[]
): number {
  if (pixels.length === 0) return 0;

  let score = 100;

  // Deduct points for issues
  pixels.forEach(pixel => {
    pixel.issues.forEach(issue => {
      switch (issue.severity) {
        case 'critical':
          score -= 20;
          break;
        case 'warning':
          score -= 10;
          break;
        case 'info':
          score -= 5;
          break;
      }
    });
  });

  // Deduct points for global issues
  globalIssues.forEach(issue => {
    switch (issue.severity) {
      case 'critical':
        score -= 15;
        break;
      case 'warning':
        score -= 8;
        break;
      case 'info':
        score -= 3;
        break;
    }
  });

  return Math.max(0, score);
}

