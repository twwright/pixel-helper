import { DetectedPixel, DetectorResult } from '../../types';
import { generatePixelId, identifyPixelType } from '../../utils';
import { Page } from 'puppeteer-core';

export async function inspectWindowObjects(page: Page): Promise<DetectorResult> {
  const pixels: DetectedPixel[] = [];

  try {
    // Extract StackAdapt-related window objects
    const windowData = await page.evaluate(() => {
      const result: {
        hasSaq: boolean;
        saqQueue?: any[];
        customImplementations: string[];
        globalConfigs: any[];
      } = {
        hasSaq: false,
        customImplementations: [],
        globalConfigs: [],
      };

      const win = window as any;

      // Check for saq function
      if (typeof win.saq === 'function') {
        result.hasSaq = true;
        
        // Check for queued events
        if (win.saq.queue && Array.isArray(win.saq.queue)) {
          result.saqQueue = win.saq.queue.map((item: any) => {
            if (Array.isArray(item)) {
              return item;
            }
            return [item];
          });
        }
      }

      // Check for stackAdaptSDK
      if (win.stackAdaptSDK) {
        result.customImplementations.push('stackAdaptSDK');
        result.globalConfigs.push({
          name: 'stackAdaptSDK',
          value: typeof win.stackAdaptSDK === 'object' 
            ? JSON.stringify(win.stackAdaptSDK)
            : String(win.stackAdaptSDK),
        });
      }

      // Look for any other StackAdapt-related global variables
      Object.keys(win).forEach((key) => {
        if (key.toLowerCase().includes('stackadapt') && key !== 'stackAdaptSDK') {
          result.customImplementations.push(key);
          try {
            result.globalConfigs.push({
              name: key,
              value: typeof win[key] === 'object' 
                ? JSON.stringify(win[key])
                : String(win[key]),
            });
          } catch {
            // Skip if can't stringify
          }
        }
      });

      return result;
    });

    // Process saq queue if present
    if (windowData.saqQueue && windowData.saqQueue.length > 0) {
      for (const queueItem of windowData.saqQueue) {
        const [method, pixelId, params] = queueItem;
        
        let type: 'universal' | 'conversion' | 'drt' | 'custom' = 'custom';
        if (method === 'ts' || method === 'view') {
          type = 'universal';
        } else if (method === 'conv') {
          type = 'conversion';
        } else if (method === 'drt') {
          type = 'drt';
        }

        pixels.push({
          id: generatePixelId(),
          type,
          pixelId: pixelId || 'unknown',
          installMethod: 'other',
          location: 'window.saq queue',
          code: `saq('${method}', '${pixelId}'${params ? ', ' + JSON.stringify(params) : ''})`,
          parameters: params || {},
          firingConditions: 'Queued for execution',
          issues: [],
        });
      }
    }

    // Process custom implementations
    for (const config of windowData.globalConfigs) {
      if (config.name !== 'saq') {
        pixels.push({
          id: generatePixelId(),
          type: 'custom',
          pixelId: 'custom',
          installMethod: 'other',
          location: `window.${config.name}`,
          code: config.value,
          parameters: {},
          firingConditions: 'Custom implementation',
          issues: [{
            severity: 'info',
            message: 'Custom StackAdapt implementation detected',
            recommendation: 'Verify that this custom implementation follows StackAdapt best practices.',
          }],
        });
      }
    }
  } catch (error) {
    console.error('Error inspecting window objects:', error);
  }

  return { pixels };
}

// Check if saq function is properly defined
export async function isSaqDefined(page: Page): Promise<boolean> {
  try {
    return await page.evaluate(() => {
      return typeof (window as any).saq === 'function';
    });
  } catch {
    return false;
  }
}

// Check for common implementation errors
export async function detectWindowErrors(page: Page): Promise<string[]> {
  const errors: string[] = [];

  try {
    const checks = await page.evaluate(() => {
      const win = window as any;
      const issues: string[] = [];

      // Check if saq is called before it's defined
      if (win.saq && win.saq.queue && win.saq.queue.length > 0) {
        issues.push('saq queue has items - possible race condition');
      }

      // Check for multiple saq definitions
      const scripts = Array.from(document.querySelectorAll('script'));
      const saqDefinitions = scripts.filter(s => 
        (s.textContent || '').includes('window.saq') || 
        (s.textContent || '').includes('function saq')
      );
      
      if (saqDefinitions.length > 1) {
        issues.push('Multiple saq function definitions detected');
      }

      return issues;
    });

    errors.push(...checks);
  } catch (error) {
    console.error('Error detecting window errors:', error);
  }

  return errors;
}

