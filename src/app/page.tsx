'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { URLInputForm } from '@/components/URLInputForm';

export default function HomePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleAnalyze = async (url: string) => {
    setLoading(true);
    
    // Navigate to results page with URL parameter
    const encodedUrl = encodeURIComponent(url);
    router.push(`/results?url=${encodedUrl}`);
  };

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(135deg, #E6F7F7 0%, #F9FAFB 50%, #DBEAFE 100%)' }}>
      <div className="container mx-auto px-4 py-12">
        {/* Hero Section */}
        <div className="max-w-4xl mx-auto text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 mb-6 rounded-2xl" style={{ backgroundColor: '#00A6A6' }}>
            <span className="text-3xl">🔍</span>
          </div>
          <h1 className="text-5xl font-bold mb-4" style={{ color: '#111827' }}>
            StackAdapt Pixel Diagnostic Tool
          </h1>
          <p className="text-xl mb-8" style={{ color: '#4B5563' }}>
            Analyze and diagnose StackAdapt pixel implementations on any website.
            Get detailed reports on pixel health, configuration issues, and optimization recommendations.
          </p>
        </div>

        {/* Input Form */}
        <div className="max-w-3xl mx-auto mb-16">
          <div className="card p-8">
            <URLInputForm onAnalyze={handleAnalyze} loading={loading} />
          </div>
        </div>

        {/* Features */}
        <div className="max-w-6xl mx-auto grid md:grid-cols-3 gap-6 mb-12">
          <div className="card p-6 text-center hover:shadow-lg transition-shadow">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl mb-4" style={{ backgroundColor: '#E6F7F7' }}>
              <span className="text-3xl">🔍</span>
            </div>
            <h3 className="text-lg font-bold mb-2" style={{ color: '#111827' }}>Comprehensive Detection</h3>
            <p style={{ color: '#6B7280', fontSize: '0.875rem' }}>
              Detects pixels across direct implementations, Google Tag Manager, and more
            </p>
          </div>
          
          <div className="card p-6 text-center hover:shadow-lg transition-shadow">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl mb-4" style={{ backgroundColor: '#DBEAFE' }}>
              <span className="text-3xl">⚡</span>
            </div>
            <h3 className="text-lg font-bold mb-2" style={{ color: '#111827' }}>Real-Time Analysis</h3>
            <p style={{ color: '#6B7280', fontSize: '0.875rem' }}>
              Analyzes live websites to capture actual pixel behavior and network requests
            </p>
          </div>
          
          <div className="card p-6 text-center hover:shadow-lg transition-shadow">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl mb-4" style={{ backgroundColor: '#D1FAE5' }}>
              <span className="text-3xl">✅</span>
            </div>
            <h3 className="text-lg font-bold mb-2" style={{ color: '#111827' }}>Issue Detection</h3>
            <p style={{ color: '#6B7280', fontSize: '0.875rem' }}>
              Identifies configuration errors, syntax issues, and optimization opportunities
            </p>
          </div>
        </div>

        {/* How It Works */}
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold mb-3" style={{ color: '#111827' }}>
              How It Works
            </h2>
            <p style={{ color: '#6B7280', fontSize: '1rem' }}>
              Enter any URL to scan for StackAdapt pixels. Our tool will:
            </p>
          </div>
          
          <div className="card p-8">
            <ol className="space-y-4">
              <li className="flex items-start gap-4">
                <span className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold text-white" style={{ backgroundColor: '#00A6A6' }}>
                  1
                </span>
                <span style={{ color: '#374151', fontSize: '1rem', paddingTop: '0.125rem' }}>
                  Load the page in a headless browser and monitor network requests
                </span>
              </li>
              <li className="flex items-start gap-4">
                <span className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold text-white" style={{ backgroundColor: '#00A6A6' }}>
                  2
                </span>
                <span style={{ color: '#374151', fontSize: '1rem', paddingTop: '0.125rem' }}>
                  Detect StackAdapt pixels from direct scripts, GTM, and other tag managers
                </span>
              </li>
              <li className="flex items-start gap-4">
                <span className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold text-white" style={{ backgroundColor: '#00A6A6' }}>
                  3
                </span>
                <span style={{ color: '#374151', fontSize: '1rem', paddingTop: '0.125rem' }}>
                  Validate implementation and identify configuration issues
                </span>
              </li>
              <li className="flex items-start gap-4">
                <span className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold text-white" style={{ backgroundColor: '#00A6A6' }}>
                  4
                </span>
                <span style={{ color: '#374151', fontSize: '1rem', paddingTop: '0.125rem' }}>
                  Provide detailed recommendations for fixing issues
                </span>
              </li>
            </ol>
          </div>
        </div>

        {/* Footer */}
        <div className="max-w-4xl mx-auto mt-12 text-center" style={{ color: '#9CA3AF', fontSize: '0.875rem' }}>
          <p>
            Rate limited to 10 scans per hour per IP address.
            This tool is for diagnostic purposes only.
          </p>
        </div>
      </div>
    </div>
  );
}
