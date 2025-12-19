// Core type definitions for the StackAdapt Pixel Diagnostic Tool

export type PixelType = 'universal' | 'conversion' | 'drt' | 'custom';
export type InstallMethod = 'direct' | 'gtm' | 'segment' | 'tealium' | 'adobe' | 'other';
export type IssueSeverity = 'critical' | 'warning' | 'info';

export interface NetworkRequestData {
  url: string;
  timestamp: number;
  queryParams: Record<string, string>;
  blocked?: boolean;
  statusCode?: number;
}

export interface ContainerDetails {
  containerId?: string;
  tagName?: string;
  triggerName?: string;
  triggers?: string[];
  workspaceId?: string;
  environment?: string;
}

export interface PixelIssue {
  severity: IssueSeverity;
  message: string;
  recommendation: string;
  codeExample?: string;
}

export interface DetectedPixel {
  id: string;
  type: PixelType;
  pixelId: string;
  segmentId?: string;
  installMethod: InstallMethod;
  location: string;
  code: string;
  parameters: Record<string, any>;
  firingConditions?: string;
  networkRequest?: NetworkRequestData;
  containerDetails?: ContainerDetails;
  issues: PixelIssue[];
}

export interface GlobalIssue {
  severity: IssueSeverity;
  category: string;
  message: string;
  recommendation: string;
  affectedPixels: string[];
}

export interface PageMetadata {
  pageTitle: string;
  finalUrl: string;
  loadTime: number;
  screenshot?: string;
  hasGTM?: boolean;
  hasSegment?: boolean;
  hasTealium?: boolean;
  hasAdobeLaunch?: boolean;
}

export interface AnalysisResult {
  success: boolean;
  url: string;
  scannedAt: string;
  pixels: DetectedPixel[];
  issues: GlobalIssue[];
  metadata: PageMetadata;
  error?: string;
}

export interface AnalysisError {
  success: false;
  error: string;
  errorType: 'timeout' | 'network' | 'ssl' | 'dns' | 'validation' | 'unknown';
  url?: string;
}

// Internal types for scanner
export interface ScanContext {
  url: string;
  startTime: number;
  networkRequests: NetworkRequestData[];
  consoleErrors: string[];
  pageContent?: string;
}

export interface DetectorResult {
  pixels: DetectedPixel[];
  metadata?: Partial<PageMetadata>;
}

// Rate limiting types
export interface RateLimitEntry {
  ip: string;
  count: number;
  firstRequest: number;
  lastRequest: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

