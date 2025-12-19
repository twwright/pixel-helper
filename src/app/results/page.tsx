'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { URLInputForm } from '@/components/URLInputForm';
import { LoadingState } from '@/components/LoadingState';
import { ResultsSummary } from '@/components/ResultsSummary';
import { PixelCard } from '@/components/PixelCard';
import { IssuesSection } from '@/components/IssuesSection';
import { AnalysisResult } from '@/lib/types';

function ResultsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [analyzing, setAnalyzing] = useState(false);

  const url = searchParams.get('url');

  useEffect(() => {
    if (!url) {
      router.push('/');
      return;
    }

    analyzeUrl(url);
  }, [url, router]);

  const analyzeUrl = async (targetUrl: string) => {
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url: targetUrl }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Analysis failed');
      }

      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleNewAnalysis = (newUrl: string) => {
    setAnalyzing(true);
    const encodedUrl = encodeURIComponent(newUrl);
    router.push(`/results?url=${encodedUrl}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen" style={{ background: 'linear-gradient(135deg, #E6F7F7 0%, #F9FAFB 50%, #DBEAFE 100%)' }}>
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-4xl mx-auto">
            <div className="card p-6 mb-8">
              <URLInputForm onAnalyze={handleNewAnalysis} loading={analyzing} />
            </div>
            <LoadingState />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen" style={{ background: 'linear-gradient(135deg, #E6F7F7 0%, #F9FAFB 50%, #DBEAFE 100%)' }}>
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-4xl mx-auto">
            <div className="card p-6 mb-8">
              <URLInputForm onAnalyze={handleNewAnalysis} loading={analyzing} />
            </div>
            
            <div className="card p-8 text-center">
              <div className="text-6xl mb-4">⚠️</div>
              <h2 className="text-2xl font-bold mb-2" style={{ color: '#111827' }}>Analysis Failed</h2>
              <p className="mb-6" style={{ color: '#6B7280' }}>{error}</p>
              <button
                onClick={() => router.push('/')}
                className="btn-primary"
              >
                Try Another URL
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!result) {
    return null;
  }

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(135deg, #E6F7F7 0%, #F9FAFB 50%, #DBEAFE 100%)' }}>
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-7xl mx-auto">
          {/* Input Form - Sticky */}
          <div className="card p-6 mb-8 sticky top-4 z-10">
            <URLInputForm onAnalyze={handleNewAnalysis} loading={analyzing} />
          </div>

          <div className="grid lg:grid-cols-3 gap-8">
            {/* Sidebar - Summary */}
            <div className="lg:col-span-1">
              <ResultsSummary result={result} />
            </div>

            {/* Main Content */}
            <div className="lg:col-span-2 space-y-8">
              {/* Pixels Section */}
              <div>
                <div className="mb-6">
                  <h2 className="text-2xl font-bold mb-2" style={{ color: '#111827' }}>
                    Detected Pixels ({result.pixels.length})
                  </h2>
                  <p style={{ color: '#6B7280' }}>
                    Click on any pixel to view detailed implementation information
                  </p>
                </div>

                {result.pixels.length === 0 ? (
                  <div className="card p-8 text-center">
                    <div className="text-6xl mb-4">🔍</div>
                    <h3 className="text-xl font-bold mb-2" style={{ color: '#111827' }}>
                      No StackAdapt Pixels Found
                    </h3>
                    <p className="mb-4" style={{ color: '#6B7280' }}>
                      We didn't detect any StackAdapt pixels on this page.
                    </p>
                    <div className="text-left max-w-md mx-auto text-sm space-y-2" style={{ color: '#6B7280' }}>
                      <p className="font-semibold" style={{ color: '#374151' }}>Possible reasons:</p>
                      <ul className="list-disc list-inside space-y-1">
                        <li>No pixels are implemented on this page</li>
                        <li>Pixels are loaded on different pages or user actions</li>
                        <li>Tag manager container is not published</li>
                        <li>JavaScript errors preventing pixel execution</li>
                      </ul>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {result.pixels.map((pixel: any) => (
                      <PixelCard key={pixel.id} pixel={pixel} />
                    ))}
                  </div>
                )}
              </div>

              {/* Issues Section */}
              <IssuesSection issues={result.issues} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ResultsPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <ResultsContent />
    </Suspense>
  );
}

