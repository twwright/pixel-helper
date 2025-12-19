import puppeteer, { Browser, Page } from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
import { NetworkRequestData, PageMetadata, ScanContext } from '../types';

const isDev = process.env.NODE_ENV === 'development';

export class PuppeteerScanner {
  private browser: Browser | null = null;
  private page: Page | null = null;
  private context: ScanContext;

  constructor(url: string) {
    this.context = {
      url,
      startTime: Date.now(),
      networkRequests: [],
      consoleErrors: [],
    };
  }

  async initialize(): Promise<void> {
    try {
      // Configure Chromium for serverless environment
      if (!isDev) {
        // Set font config path for serverless
        chromium.setHeadlessMode = true;
        chromium.setGraphicsMode = false;
      }

      // Launch browser with appropriate configuration for serverless
      this.browser = await puppeteer.launch({
        args: isDev 
          ? ['--no-sandbox', '--disable-setuid-sandbox']
          : [
              ...chromium.args,
              '--no-sandbox',
              '--disable-setuid-sandbox',
              '--disable-dev-shm-usage',
              '--disable-gpu',
              '--single-process',
              '--no-zygote',
              '--disable-web-security',
            ],
        defaultViewport: chromium.defaultViewport,
        executablePath: isDev 
          ? process.env.PUPPETEER_EXECUTABLE_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
          : await chromium.executablePath('/tmp'),
        headless: chromium.headless,
        ignoreHTTPSErrors: true,
      });

      this.page = await this.browser.newPage();
      
      // Set up network monitoring
      await this.setupNetworkMonitoring();
      
      // Set up console monitoring
      this.setupConsoleMonitoring();
      
    } catch (error) {
      console.error('Browser initialization error:', error);
      throw new Error(`Failed to initialize browser: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private async setupNetworkMonitoring(): Promise<void> {
    if (!this.page) return;

    await this.page.setRequestInterception(true);
    
    this.page.on('request', (request) => {
      // Continue all requests
      request.continue();
    });

    this.page.on('response', async (response) => {
      const url = response.url();
      
      // Capture StackAdapt pixel requests
      if (url.includes('tags.srv.stackadapt.com') || url.includes('stackadapt.com')) {
        const timestamp = Date.now() - this.context.startTime;
        
        try {
          const networkData: NetworkRequestData = {
            url,
            timestamp,
            queryParams: this.extractQueryParams(url),
            statusCode: response.status(),
            blocked: response.status() >= 400,
          };
          
          this.context.networkRequests.push(networkData);
        } catch (error) {
          // Ignore errors in response handling
        }
      }
    });

    this.page.on('requestfailed', (request) => {
      const url = request.url();
      if (url.includes('tags.srv.stackadapt.com') || url.includes('stackadapt.com')) {
        const timestamp = Date.now() - this.context.startTime;
        this.context.networkRequests.push({
          url,
          timestamp,
          queryParams: this.extractQueryParams(url),
          blocked: true,
          statusCode: 0,
        });
      }
    });
  }

  private setupConsoleMonitoring(): void {
    if (!this.page) return;

    this.page.on('console', (msg) => {
      const text = msg.text();
      // Capture StackAdapt-related console messages
      if (text.includes('stackadapt') || text.includes('saq')) {
        this.context.consoleErrors.push(`[${msg.type()}] ${text}`);
      }
    });

    this.page.on('pageerror', (err: unknown) => {
      const message = String(err);
      if (message.includes('stackadapt') || message.includes('saq')) {
        this.context.consoleErrors.push(`[error] ${message}`);
      }
    });
  }

  private extractQueryParams(url: string): Record<string, string> {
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

  async navigateToPage(timeout: number = 30000): Promise<void> {
    if (!this.page) {
      throw new Error('Browser not initialized');
    }

    try {
      await this.page.goto(this.context.url, {
        waitUntil: 'networkidle2',
        timeout,
      });
      
      // Wait a bit more for any delayed pixels
      await new Promise(resolve => setTimeout(resolve, 2000));
      
    } catch (err) {
      const error = err as Error;
      if (error instanceof Error) {
        if (error.message.includes('Timeout')) {
          throw new Error('Page load timeout exceeded (30s)');
        } else if (error.message.includes('net::ERR_NAME_NOT_RESOLVED')) {
          throw new Error('DNS resolution failed - domain not found');
        } else if (error.message.includes('net::ERR_CONNECTION_REFUSED')) {
          throw new Error('Connection refused - target site is unreachable');
        } else if (error.message.includes('SSL') || error.message.includes('certificate')) {
          throw new Error('SSL certificate error');
        }
      }
      throw error;
    }
  }

  async extractPageContent(): Promise<string> {
    if (!this.page) {
      throw new Error('Browser not initialized');
    }

    const content = await this.page.content();
    this.context.pageContent = content;
    return content;
  }

  async executeInPageContext<T>(fn: () => T): Promise<T> {
    if (!this.page) {
      throw new Error('Browser not initialized');
    }

    return await this.page.evaluate(fn);
  }

  async extractMetadata(): Promise<PageMetadata> {
    if (!this.page) {
      throw new Error('Browser not initialized');
    }

    const [title, finalUrl] = await Promise.all([
      this.page.title(),
      this.page.url(),
    ]);

    const loadTime = Date.now() - this.context.startTime;

    // Check for tag management systems
    const tagManagers = await this.page.evaluate(() => {
      return {
        hasGTM: !!(window as any).google_tag_manager || 
                !!document.querySelector('script[src*="googletagmanager.com/gtm"]'),
        hasSegment: !!(window as any).analytics || 
                    !!document.querySelector('script[src*="segment.com"]'),
        hasTealium: !!(window as any).utag || 
                    !!document.querySelector('script[src*="tealium"]'),
        hasAdobeLaunch: !!(window as any)._satellite || 
                        !!document.querySelector('script[src*="assets.adobedtm.com"]'),
      };
    });

    return {
      pageTitle: title,
      finalUrl,
      loadTime,
      ...tagManagers,
    };
  }

  getContext(): ScanContext {
    return this.context;
  }

  getNetworkRequests(): NetworkRequestData[] {
    return this.context.networkRequests;
  }

  getConsoleErrors(): string[] {
    return this.context.consoleErrors;
  }

  async getPage(): Promise<Page> {
    if (!this.page) {
      throw new Error('Browser not initialized');
    }
    return this.page;
  }

  async cleanup(): Promise<void> {
    try {
      if (this.page) {
        await this.page.close();
        this.page = null;
      }
      if (this.browser) {
        await this.browser.close();
        this.browser = null;
      }
    } catch (error) {
      console.error('Error during cleanup:', error);
    }
  }

  // Static method to perform a complete scan
  static async scan(url: string): Promise<{
    pageContent: string;
    metadata: PageMetadata;
    networkRequests: NetworkRequestData[];
    consoleErrors: string[];
  }> {
    const scanner = new PuppeteerScanner(url);
    
    try {
      await scanner.initialize();
      await scanner.navigateToPage();
      const pageContent = await scanner.extractPageContent();
      const metadata = await scanner.extractMetadata();
      const networkRequests = scanner.getNetworkRequests();
      const consoleErrors = scanner.getConsoleErrors();
      
      return {
        pageContent,
        metadata,
        networkRequests,
        consoleErrors,
      };
    } finally {
      await scanner.cleanup();
    }
  }
}

