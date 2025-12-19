# StackAdapt Pixel Diagnostic Tool

A Next.js web application that analyzes websites for StackAdapt pixel implementations, identifies issues, and provides detailed diagnostic reports.

## Features

### 🔍 Comprehensive Pixel Detection
- **Direct Script Detection**: Scans DOM for script tags containing StackAdapt pixels
- **Google Tag Manager**: Detects pixels implemented through GTM, analyzes dataLayer
- **Network Monitoring**: Captures and analyzes all StackAdapt network requests
- **Window Object Inspection**: Examines global JavaScript objects for pixel implementations

### 🎯 Pixel Type Identification
- Universal Pixels (page view tracking)
- Conversion Pixels (transaction tracking)
- Dynamic Retargeting Pixels (product catalog)
- Custom Event Pixels

### ⚡ Real-Time Analysis
- Headless browser automation with Puppeteer
- Live page scanning with network request monitoring
- 30-second timeout for comprehensive analysis

### ✅ Issue Detection & Validation
- Missing required parameters
- JavaScript syntax errors
- Race conditions and timing issues
- Blocked requests (ad blockers, CSP)
- Duplicate pixel implementations
- Configuration best practices

### 📊 Detailed Reports
- Visual health status indicators
- Expandable pixel cards with full details
- Syntax-highlighted code display
- Parameter tables and network request data
- Step-by-step remediation instructions

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Browser Automation**: Puppeteer Core + @sparticuz/chromium
- **Form Handling**: React Hook Form
- **Validation**: Zod
- **Syntax Highlighting**: Prism.js

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd pixel-helper
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables (optional):
```bash
# For local development with Chrome
PUPPETEER_EXECUTABLE_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
```

### Development

Run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Testing

Test pages are available at:
- `/test-pages/direct-pixel.html` - Direct pixel implementation
- `/test-pages/gtm-pixel.html` - GTM implementation
- `/test-pages/multiple-pixels.html` - Multiple pixel types
- `/test-pages/broken-pixel.html` - Intentionally broken implementation
- `/test-pages/no-pixel.html` - No pixels (clean page)

To test locally:
1. Start the dev server: `npm run dev`
2. Navigate to `http://localhost:3000`
3. Enter test URL: `http://localhost:3000/test-pages/direct-pixel.html`

### Production Build

```bash
npm run build
npm start
```

## Deployment

### Vercel (Recommended)

1. Push code to GitHub
2. Import project in Vercel
3. Configure environment:
   - No additional environment variables needed for basic functionality
   - Vercel automatically handles Puppeteer with @sparticuz/chromium

### Environment Variables

For production deployments, no special environment variables are required. The application automatically uses the correct Chromium configuration for serverless environments.

## API Routes

### POST /api/analyze

Analyzes a URL for StackAdapt pixels.

**Request Body:**
```json
{
  "url": "https://example.com"
}
```

**Response:**
```json
{
  "success": true,
  "url": "https://example.com",
  "scannedAt": "2024-01-01T00:00:00.000Z",
  "pixels": [...],
  "issues": [...],
  "metadata": {
    "pageTitle": "Example Page",
    "finalUrl": "https://example.com",
    "loadTime": 2500,
    "hasGTM": true
  }
}
```

**Rate Limiting:**
- 10 requests per hour per IP address
- Rate limit headers included in response

### GET /api/analyze

Health check endpoint.

## Project Structure

```
pixel-helper/
├── src/
│   ├── app/
│   │   ├── api/analyze/route.ts      # Analysis API endpoint
│   │   ├── results/page.tsx          # Results display page
│   │   ├── page.tsx                  # Landing page
│   │   └── layout.tsx                # Root layout
│   ├── components/
│   │   ├── URLInputForm.tsx          # URL input with validation
│   │   ├── LoadingState.tsx          # Loading indicator
│   │   ├── ResultsSummary.tsx        # Summary card
│   │   ├── PixelCard.tsx             # Expandable pixel details
│   │   ├── IssuesSection.tsx         # Issues display
│   │   └── CodeBlock.tsx             # Syntax highlighted code
│   ├── lib/
│   │   ├── scanner/
│   │   │   ├── puppeteer-client.ts   # Browser automation
│   │   │   ├── detectors/            # Pixel detection modules
│   │   │   │   ├── direct-script.ts
│   │   │   │   ├── gtm-detector.ts
│   │   │   │   ├── network-monitor.ts
│   │   │   │   ├── window-inspector.ts
│   │   │   │   └── index.ts
│   │   │   └── validators/           # Issue detection
│   │   │       ├── issue-detector.ts
│   │   │       └── pixel-validator.ts
│   │   ├── types.ts                  # TypeScript interfaces
│   │   ├── utils.ts                  # Utility functions
│   │   └── rate-limiter.ts           # Rate limiting
│   └── styles/
│       └── prism-theme.css           # Code syntax theme
├── public/
│   └── test-pages/                   # Test HTML pages
└── package.json
```

## Security Features

- **SSRF Prevention**: Blocks localhost and internal IP addresses
- **URL Validation**: Zod schema validation for all inputs
- **Rate Limiting**: 10 requests per hour per IP
- **Sanitization**: All user inputs sanitized before processing
- **CORS**: Appropriate CORS headers set

## Performance Optimizations

- Serverless-optimized Chromium with @sparticuz/chromium
- Lazy loading of syntax highlighting library
- Parallel detection methods
- Request deduplication
- 30-second timeout for analysis

## Known Limitations

### Phase 1 (Current Implementation)
- Basic GTM detection (container presence, dataLayer scanning)
- Network request monitoring for StackAdapt domains
- Direct script and window object inspection
- No database for shareable reports (planned for Phase 3)

### Phase 2 (Planned)
- Advanced GTM introspection (tag details, triggers, variables)
- Segment, Tealium, Adobe Launch detection
- Timeline view of pixel loading sequence
- Iframe scanning (up to 2 levels deep)

### Phase 3 (Future)
- Report export (JSON, PDF)
- Shareable links with database storage
- Historical comparisons
- Bulk URL scanning

## Troubleshooting

### Puppeteer Issues

If you encounter Puppeteer errors in development:

1. Install Chrome/Chromium locally
2. Set `PUPPETEER_EXECUTABLE_PATH` environment variable
3. Or install full Puppeteer: `npm install puppeteer`

### Rate Limiting

Rate limits reset after 1 hour. For development, you can temporarily increase limits in `src/lib/rate-limiter.ts`.

### Timeout Errors

Some pages may take longer than 30 seconds to load. This is a hard limit to prevent serverless function timeouts.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

MIT License - See LICENSE file for details

## Support

For issues and questions, please open a GitHub issue.
