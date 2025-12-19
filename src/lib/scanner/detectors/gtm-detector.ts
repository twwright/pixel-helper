import { DetectedPixel, DetectorResult } from '../../types';
import { 
  generatePixelId, 
  parsePixelId, 
  parseSegmentId, 
  identifyPixelType,
  extractSaqParameters,
  extractGTMContainerId 
} from '../../utils';
import { Page } from 'puppeteer-core';

export async function detectGTMPixels(page: Page): Promise<DetectorResult> {
  const pixels: DetectedPixel[] = [];

  try {
    // Check for GTM and extract StackAdapt-related data
    const gtmData = await page.evaluate(() => {
      const result: {
        hasGTM: boolean;
        containerId?: string;
        dataLayerEvents: any[];
        customHTMLTags: string[];
      } = {
        hasGTM: false,
        dataLayerEvents: [],
        customHTMLTags: [],
      };

      // Check for GTM container
      const gtmWindow = window as any;
      if (gtmWindow.google_tag_manager) {
        result.hasGTM = true;
        
        // Try to extract container ID
        const containerIds = Object.keys(gtmWindow.google_tag_manager);
        if (containerIds.length > 0) {
          result.containerId = containerIds[0];
        }
      }

      // Check for GTM script tag
      const gtmScript = document.querySelector('script[src*="googletagmanager.com/gtm"]');
      if (gtmScript) {
        result.hasGTM = true;
        const src = gtmScript.getAttribute('src') || '';
        const match = src.match(/GTM-[A-Z0-9]+/);
        if (match && !result.containerId) {
          result.containerId = match[0];
        }
      }

      // Extract dataLayer
      if (gtmWindow.dataLayer && Array.isArray(gtmWindow.dataLayer)) {
        result.dataLayerEvents = gtmWindow.dataLayer.filter((event: any) => {
          // Look for StackAdapt-related events
          if (typeof event === 'object') {
            const eventStr = JSON.stringify(event).toLowerCase();
            return eventStr.includes('stackadapt') || eventStr.includes('saq');
          }
          return false;
        });
      }

      // Try to find StackAdapt code in inline scripts (potential GTM custom HTML tags)
      const scripts = Array.from(document.querySelectorAll('script:not([src])'));
      scripts.forEach((script) => {
        const content = script.textContent || '';
        if ((content.includes('stackadapt') || content.includes('saq')) && 
            (content.includes('gtm') || content.includes('google_tag_manager'))) {
          result.customHTMLTags.push(content);
        }
      });

      return result;
    });

    if (gtmData.hasGTM) {
      // Process dataLayer events for StackAdapt pixels
      for (const event of gtmData.dataLayerEvents) {
        const eventStr = JSON.stringify(event);
        const pixelId = parsePixelId(eventStr);
        const segmentId = parseSegmentId(eventStr);
        const type = identifyPixelType(eventStr);

        if (pixelId || eventStr.includes('saq')) {
          pixels.push({
            id: generatePixelId(),
            type,
            pixelId: pixelId || 'unknown',
            segmentId: segmentId || undefined,
            installMethod: 'gtm',
            location: 'GTM dataLayer',
            code: JSON.stringify(event, null, 2),
            parameters: event,
            containerDetails: {
              containerId: gtmData.containerId,
              tagName: event.event || 'Unknown',
            },
            firingConditions: `GTM event: ${event.event || 'unknown'}`,
            issues: [],
          });
        }
      }

      // Process custom HTML tags
      for (const tagContent of gtmData.customHTMLTags) {
        const pixelId = parsePixelId(tagContent);
        const segmentId = parseSegmentId(tagContent);
        const type = identifyPixelType(tagContent);
        const parameters = extractSaqParameters(tagContent);

        if (pixelId || tagContent.includes('saq')) {
          pixels.push({
            id: generatePixelId(),
            type,
            pixelId: pixelId || 'unknown',
            segmentId: segmentId || undefined,
            installMethod: 'gtm',
            location: 'GTM Custom HTML Tag',
            code: tagContent.trim(),
            parameters,
            containerDetails: {
              containerId: gtmData.containerId,
              tagName: 'Custom HTML',
            },
            firingConditions: 'GTM Custom HTML tag',
            issues: [],
          });
        }
      }
    }
  } catch (error) {
    console.error('Error detecting GTM pixels:', error);
  }

  return { pixels };
}

// Helper to check if GTM is present
export async function hasGTMContainer(page: Page): Promise<boolean> {
  try {
    return await page.evaluate(() => {
      const gtmWindow = window as any;
      return !!(gtmWindow.google_tag_manager || 
                document.querySelector('script[src*="googletagmanager.com/gtm"]'));
    });
  } catch {
    return false;
  }
}

// Helper to extract GTM container details
export async function extractGTMDetails(page: Page): Promise<{
  containerId?: string;
  environment?: string;
  preview?: boolean;
}> {
  try {
    return await page.evaluate(() => {
      const gtmWindow = window as any;
      const details: {
        containerId?: string;
        environment?: string;
        preview?: boolean;
      } = {};

      // Get container ID
      if (gtmWindow.google_tag_manager) {
        const containerIds = Object.keys(gtmWindow.google_tag_manager);
        if (containerIds.length > 0) {
          details.containerId = containerIds[0];
        }
      }

      // Check for preview mode
      const gtmParams = new URLSearchParams(window.location.search);
      if (gtmParams.get('gtm_debug') || gtmParams.get('gtm_preview')) {
        details.preview = true;
        details.environment = gtmParams.get('gtm_auth') || undefined;
      }

      return details;
    });
  } catch {
    return {};
  }
}

