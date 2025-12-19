import { z } from 'zod';

// URL validation schema
export const urlSchema = z.string().transform((val) => {
  // Auto-prepend https:// if protocol is missing
  if (!val.match(/^https?:\/\//i)) {
    return `https://${val}`;
  }
  return val;
}).pipe(
  z.string().url('Please enter a valid URL')
);

// Sanitize URL to prevent SSRF attacks
export function sanitizeUrl(url: string): { valid: boolean; error?: string; sanitized?: string } {
  try {
    const parsed = new URL(url);
    
    // Block localhost and internal IPs
    const hostname = parsed.hostname.toLowerCase();
    
    // Check for localhost
    if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1') {
      return { valid: false, error: 'Localhost URLs are not allowed for security reasons' };
    }
    
    // Check for internal IP ranges
    const ipPatterns = [
      /^10\./,
      /^172\.(1[6-9]|2[0-9]|3[0-1])\./,
      /^192\.168\./,
      /^169\.254\./,
      /^fc00:/,
      /^fe80:/,
    ];
    
    if (ipPatterns.some(pattern => pattern.test(hostname))) {
      return { valid: false, error: 'Internal IP addresses are not allowed for security reasons' };
    }
    
    // Only allow http and https protocols
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return { valid: false, error: 'Only HTTP and HTTPS protocols are allowed' };
    }
    
    return { valid: true, sanitized: parsed.toString() };
  } catch (error) {
    return { valid: false, error: 'Invalid URL format' };
  }
}

// Extract query parameters from URL
export function extractQueryParams(url: string): Record<string, string> {
  try {
    const parsed = new URL(url);
    const params: Record<string, string> = {};
    parsed.searchParams.forEach((value, key) => {
      params[key] = value;
    });
    return params;
  } catch {
    return {};
  }
}

// Parse pixel ID from StackAdapt URL or code
export function parsePixelId(text: string): string | null {
  // Match pixel ID from URL: pix=XXXXX
  const urlMatch = text.match(/pix=([^&\s]+)/);
  if (urlMatch) return urlMatch[1];
  
  // Match from function call: saq('ts', 'XXXXX')
  const funcMatch = text.match(/saq\s*\(\s*['"](?:ts|view|conv|drt)['"],\s*['"]([^'"]+)['"]/);
  if (funcMatch) return funcMatch[1];
  
  return null;
}

// Parse segment ID from code
export function parseSegmentId(text: string): string | null {
  const match = text.match(/seg=([^&\s]+)/);
  return match ? match[1] : null;
}

// Identify pixel type from code
export function identifyPixelType(code: string): 'universal' | 'conversion' | 'drt' | 'custom' {
  if (code.includes("saq('ts')") || code.includes('saq("ts")') || 
      code.includes("saq('view')") || code.includes('saq("view")')) {
    return 'universal';
  }
  if (code.includes("saq('conv')") || code.includes('saq("conv")')) {
    return 'conversion';
  }
  if (code.includes("saq('drt')") || code.includes('saq("drt")')) {
    return 'drt';
  }
  return 'custom';
}

// Extract parameters from saq function calls
export function extractSaqParameters(code: string): Record<string, any> {
  const parameters: Record<string, any> = {};
  
  // Match saq function calls
  const saqRegex = /saq\s*\(\s*['"](\w+)['"]\s*,\s*['"]([^'"]*)['"]\s*(?:,\s*(\{[\s\S]*?\}))?\s*\)/g;
  let match;
  
  while ((match = saqRegex.exec(code)) !== null) {
    const [, method, id, paramsStr] = match;
    parameters.method = method;
    parameters.id = id;
    
    if (paramsStr) {
      try {
        // Try to parse the parameters object
        const parsed = eval(`(${paramsStr})`);
        Object.assign(parameters, parsed);
      } catch {
        // If parsing fails, just note that params exist
        parameters.hasParams = true;
      }
    }
  }
  
  return parameters;
}

// Generate unique ID for pixels
export function generatePixelId(): string {
  return `pixel_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// Format timestamp
export function formatTimestamp(timestamp: number): string {
  return new Date(timestamp).toISOString();
}

// Check if code has syntax errors
export function hasSyntaxErrors(code: string): boolean {
  try {
    new Function(code);
    return false;
  } catch {
    return true;
  }
}

// Extract GTM container ID from code
export function extractGTMContainerId(code: string): string | null {
  const match = code.match(/GTM-[A-Z0-9]+/);
  return match ? match[0] : null;
}

// Truncate long strings for display
export function truncate(str: string, maxLength: number = 100): string {
  if (str.length <= maxLength) return str;
  return str.substring(0, maxLength) + '...';
}

// Copy to clipboard helper (for client-side)
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

// Format code for display
export function formatCode(code: string): string {
  // Basic code formatting
  return code
    .replace(/;\s*/g, ';\n')
    .replace(/\{\s*/g, '{\n  ')
    .replace(/\}\s*/g, '\n}')
    .trim();
}

// Get health status based on issues
export function getHealthStatus(issues: { severity: string }[]): 'healthy' | 'warning' | 'critical' {
  const hasCritical = issues.some(i => i.severity === 'critical');
  const hasWarning = issues.some(i => i.severity === 'warning');
  
  if (hasCritical) return 'critical';
  if (hasWarning) return 'warning';
  return 'healthy';
}

// Get status color classes
export function getStatusColor(status: 'healthy' | 'warning' | 'critical'): string {
  switch (status) {
    case 'healthy':
      return 'text-green-600 bg-green-50';
    case 'warning':
      return 'text-yellow-600 bg-yellow-50';
    case 'critical':
      return 'text-red-600 bg-red-50';
  }
}

// Get severity color classes
export function getSeverityColor(severity: 'info' | 'warning' | 'critical'): string {
  switch (severity) {
    case 'info':
      return 'badge-info';
    case 'warning':
      return 'badge-warning';
    case 'critical':
      return 'badge-error';
  }
}

