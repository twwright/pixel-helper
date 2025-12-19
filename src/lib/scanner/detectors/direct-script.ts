import { DetectedPixel, DetectorResult } from '../../types';
import { 
  generatePixelId, 
  parsePixelId, 
  parseSegmentId, 
  identifyPixelType,
  extractSaqParameters 
} from '../../utils';
import { Page } from 'puppeteer-core';

export async function detectDirectScripts(page: Page): Promise<DetectorResult> {
  const pixels: DetectedPixel[] = [];

  try {
    // Extract all script tags from the page
    const scripts = await page.evaluate(() => {
      const allScripts: Array<{
        src: string;
        content: string;
        location: string;
        index: number;
      }> = [];

      document.querySelectorAll('script').forEach((script, index) => {
        const src = script.getAttribute('src') || '';
        const content = script.textContent || '';
        
        // Determine location
        let location = 'body';
        if (script.closest('head')) {
          location = 'head';
        } else if (script.closest('footer')) {
          location = 'footer';
        }

        allScripts.push({
          src,
          content,
          location: `${location} (position ${index})`,
          index,
        });
      });

      return allScripts;
    });

    // Process each script
    for (const script of scripts) {
      const { src, content, location } = script;
      const fullCode = src || content;

      // Check if this is a StackAdapt script
      if (src.includes('tags.srv.stackadapt.com') || 
          content.includes('tags.srv.stackadapt.com') ||
          content.includes('stackadapt') ||
          /saq\s*\(/.test(content)) {
        
        // Extract pixel information
        const pixelId = parsePixelId(fullCode);
        const segmentId = parseSegmentId(fullCode);
        const type = identifyPixelType(fullCode);
        const parameters = extractSaqParameters(fullCode);

        if (pixelId || type || content.includes('saq')) {
          const pixel: DetectedPixel = {
            id: generatePixelId(),
            type,
            pixelId: pixelId || 'unknown',
            segmentId: segmentId || undefined,
            installMethod: 'direct',
            location,
            code: src ? `<script src="${src}"></script>` : content.trim(),
            parameters,
            issues: [],
          };

          // Analyze firing conditions
          if (content.includes('addEventListener')) {
            pixel.firingConditions = 'Triggered by event listener';
          } else if (content.includes('setTimeout') || content.includes('setInterval')) {
            pixel.firingConditions = 'Delayed execution';
          } else if (src) {
            pixel.firingConditions = 'Loads with external script';
          } else {
            pixel.firingConditions = 'Executes on page load';
          }

          pixels.push(pixel);
        }
      }
    }
  } catch (error) {
    console.error('Error detecting direct scripts:', error);
  }

  return { pixels };
}

// Helper function to extract inline StackAdapt pixels
export async function extractInlinePixels(pageContent: string): Promise<DetectedPixel[]> {
  const pixels: DetectedPixel[] = [];
  
  // Match script tags with StackAdapt content
  const scriptRegex = /<script[^>]*>([\s\S]*?)<\/script>/gi;
  let match;
  
  while ((match = scriptRegex.exec(pageContent)) !== null) {
    const content = match[1];
    
    if (content.includes('stackadapt') || /saq\s*\(/.test(content)) {
      const pixelId = parsePixelId(content);
      const segmentId = parseSegmentId(content);
      const type = identifyPixelType(content);
      const parameters = extractSaqParameters(content);

      if (pixelId || type || content.includes('saq')) {
        pixels.push({
          id: generatePixelId(),
          type,
          pixelId: pixelId || 'unknown',
          segmentId: segmentId || undefined,
          installMethod: 'direct',
          location: 'inline',
          code: content.trim(),
          parameters,
          issues: [],
        });
      }
    }
  }
  
  return pixels;
}

