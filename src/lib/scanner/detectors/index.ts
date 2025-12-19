import { DetectedPixel, NetworkRequestData } from '../../types';
import { Page } from 'puppeteer-core';
import { detectDirectScripts } from './direct-script';
import { detectGTMPixels } from './gtm-detector';
import { analyzeNetworkRequests, matchNetworkRequestsToPixels } from './network-monitor';
import { inspectWindowObjects } from './window-inspector';

export interface DetectionResult {
  pixels: DetectedPixel[];
  duplicates: string[];
}

export async function runAllDetectors(
  page: Page,
  networkRequests: NetworkRequestData[]
): Promise<DetectionResult> {
  // Run all detectors in parallel
  const [directResult, gtmResult, windowResult] = await Promise.all([
    detectDirectScripts(page),
    detectGTMPixels(page),
    inspectWindowObjects(page),
  ]);

  // Analyze network requests
  const networkResult = analyzeNetworkRequests(networkRequests);

  // Combine all detected pixels
  let allPixels = [
    ...directResult.pixels,
    ...gtmResult.pixels,
    ...windowResult.pixels,
    ...networkResult.pixels,
  ];

  // Deduplicate and merge pixels
  const { uniquePixels, duplicates } = deduplicatePixels(allPixels);

  // Match network requests to pixels
  const pixelsWithNetwork = matchNetworkRequestsToPixels(uniquePixels, networkRequests);

  return {
    pixels: pixelsWithNetwork,
    duplicates,
  };
}

function deduplicatePixels(pixels: DetectedPixel[]): {
  uniquePixels: DetectedPixel[];
  duplicates: string[];
} {
  const pixelMap = new Map<string, DetectedPixel>();
  const duplicates: string[] = [];

  for (const pixel of pixels) {
    // Create a key based on pixel ID and type
    const key = `${pixel.pixelId}_${pixel.type}`;

    if (pixelMap.has(key)) {
      // Merge information from duplicate
      const existing = pixelMap.get(key)!;
      
      // Keep the more detailed implementation method
      if (pixel.installMethod !== 'other' && existing.installMethod === 'other') {
        existing.installMethod = pixel.installMethod;
      }

      // Merge network requests
      if (pixel.networkRequest && !existing.networkRequest) {
        existing.networkRequest = pixel.networkRequest;
      }

      // Merge container details
      if (pixel.containerDetails && !existing.containerDetails) {
        existing.containerDetails = pixel.containerDetails;
      }

      // Add location info
      if (!existing.location.includes(pixel.location)) {
        existing.location += `, ${pixel.location}`;
      }

      // Merge parameters
      existing.parameters = {
        ...existing.parameters,
        ...pixel.parameters,
      };

      duplicates.push(key);
    } else {
      pixelMap.set(key, pixel);
    }
  }

  return {
    uniquePixels: Array.from(pixelMap.values()),
    duplicates: Array.from(new Set(duplicates)),
  };
}

// Enhance pixels with additional context
export function enhancePixels(pixels: DetectedPixel[]): DetectedPixel[] {
  return pixels.map(pixel => {
    // Add default firing conditions if not set
    if (!pixel.firingConditions) {
      if (pixel.networkRequest) {
        const timing = pixel.networkRequest.timestamp;
        pixel.firingConditions = timing < 1000
          ? 'Fires immediately on page load'
          : `Fires ${Math.round(timing / 1000)}s after page load`;
      } else {
        pixel.firingConditions = 'Timing unknown';
      }
    }

    return pixel;
  });
}

// Export all individual detectors for testing
export {
  detectDirectScripts,
  detectGTMPixels,
  analyzeNetworkRequests,
  inspectWindowObjects,
};

