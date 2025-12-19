import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: '2mb',
    },
  },
  // Configure for Puppeteer in serverless environment
  serverExternalPackages: ['puppeteer-core', '@sparticuz/chromium'],
  // Empty turbopack config to silence the warning
  turbopack: {},
};

export default nextConfig;
