import { DetectedPixel } from '../../types';

// Validate pixel structure and data
export function validatePixelStructure(pixel: DetectedPixel): boolean {
  // Basic validation
  if (!pixel.id || !pixel.type || !pixel.installMethod) {
    return false;
  }

  return true;
}

// Check if pixel has all required fields based on type
export function hasRequiredFields(pixel: DetectedPixel): boolean {
  // All pixels need a pixel ID
  if (!pixel.pixelId || pixel.pixelId === 'unknown') {
    return false;
  }

  // Type-specific validation
  switch (pixel.type) {
    case 'conversion':
      // Conversion pixels should have some conversion data
      return !!(pixel.parameters.conversionValue || 
                pixel.parameters.conv_value ||
                pixel.parameters.revenue);
    
    case 'drt':
      // DRT pixels should have product data
      return !!(pixel.parameters.products || pixel.parameters.items);
    
    case 'universal':
    case 'custom':
      // Universal and custom pixels just need the pixel ID
      return true;
    
    default:
      return false;
  }
}

// Validate that pixel is properly implemented
export function isProperlyImplemented(pixel: DetectedPixel): {
  valid: boolean;
  reason?: string;
} {
  // Check if pixel has code
  if (!pixel.code) {
    return { valid: false, reason: 'Missing pixel code' };
  }

  // Check if pixel fired (has network request)
  if (!pixel.networkRequest && pixel.installMethod !== 'other') {
    return { valid: false, reason: 'Pixel did not fire' };
  }

  // Check if pixel was blocked
  if (pixel.networkRequest?.blocked) {
    return { valid: false, reason: 'Pixel request was blocked' };
  }

  return { valid: true };
}

// Get implementation quality score
export function getImplementationScore(pixel: DetectedPixel): number {
  let score = 100;

  // Deduct for missing pixel ID
  if (!pixel.pixelId || pixel.pixelId === 'unknown') {
    score -= 40;
  }

  // Deduct if didn't fire
  if (!pixel.networkRequest && pixel.installMethod !== 'other') {
    score -= 30;
  }

  // Deduct if blocked
  if (pixel.networkRequest?.blocked) {
    score -= 50;
  }

  // Deduct for each issue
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

  return Math.max(0, score);
}

export default {
  validatePixelStructure,
  hasRequiredFields,
  isProperlyImplemented,
  getImplementationScore,
};

