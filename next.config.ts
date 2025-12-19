import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: '2mb',
    },
  },
  // Configure for Puppeteer in serverless environment
  serverExternalPackages: ['puppeteer-core', '@sparticuz/chromium'],
  // Optimize for serverless
  outputFileTracingIncludes: {
    '/api/analyze': ['./node_modules/@sparticuz/chromium/**/*'],
  },
  // Empty turbopack config to silence the warning
  turbopack: {},
};

export default nextConfig;
