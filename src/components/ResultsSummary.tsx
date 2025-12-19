import { AnalysisResult } from '@/lib/types';
import { getHealthStatus } from '@/lib/utils';

interface ResultsSummaryProps {
  result: AnalysisResult;
}

export function ResultsSummary({ result }: ResultsSummaryProps) {
  const { pixels, issues, metadata } = result;
  
  const healthStatus = getHealthStatus([
    ...pixels.flatMap(p => p.issues),
    ...issues.map(i => ({ severity: i.severity })),
  ]);

  const installMethodCounts = pixels.reduce((acc: Record<string, number>, pixel) => {
    acc[pixel.installMethod] = (acc[pixel.installMethod] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const getHealthColor = () => {
    switch (healthStatus) {
      case 'healthy': return 'bg-green-100 text-green-800 border-green-200';
      case 'warning': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'critical': return 'bg-red-100 text-red-800 border-red-200';
    }
  };

  const getHealthIcon = () => {
    switch (healthStatus) {
      case 'healthy': return '✅';
      case 'warning': return '⚠️';
      case 'critical': return '❌';
    }
  };

  const criticalCount = [...pixels.flatMap(p => p.issues), ...issues].filter(i => i.severity === 'critical').length;
  const warningCount = [...pixels.flatMap(p => p.issues), ...issues].filter(i => i.severity === 'warning').length;

  return (
    <div className="card p-6">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold mb-1" style={{ color: '#111827' }}>
            Scan Results
          </h2>
          <p className="text-sm break-all" style={{ color: '#6B7280' }}>{metadata.finalUrl}</p>
          <p className="text-xs mt-1" style={{ color: '#9CA3AF' }}>
            Scanned at {new Date(result.scannedAt).toLocaleString()} • 
            Load time: {Math.round(metadata.loadTime / 1000)}s
          </p>
        </div>
        
        <div className={`px-4 py-2 rounded-lg border-2 ${getHealthColor()}`}>
          <div className="flex items-center gap-2">
            <span className="text-2xl">{getHealthIcon()}</span>
            <div>
              <div className="font-bold text-sm uppercase">
                {healthStatus}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="text-center p-4 rounded-lg" style={{ backgroundColor: '#E6F7F7' }}>
          <div className="text-3xl font-bold" style={{ color: '#00A6A6' }}>{pixels.length}</div>
          <div className="text-sm font-medium" style={{ color: '#4B5563' }}>Pixels Found</div>
        </div>
        
        <div className="text-center p-4 rounded-lg" style={{ backgroundColor: '#FEE2E2' }}>
          <div className="text-3xl font-bold" style={{ color: '#DC2626' }}>{criticalCount}</div>
          <div className="text-sm font-medium" style={{ color: '#4B5563' }}>Critical Issues</div>
        </div>
        
        <div className="text-center p-4 rounded-lg" style={{ backgroundColor: '#FEF3C7' }}>
          <div className="text-3xl font-bold" style={{ color: '#D97706' }}>{warningCount}</div>
          <div className="text-sm font-medium" style={{ color: '#4B5563' }}>Warnings</div>
        </div>
        
        <div className="text-center p-4 rounded-lg" style={{ backgroundColor: '#F3F4F6' }}>
          <div className="text-3xl font-bold" style={{ color: '#374151' }}>{Object.keys(installMethodCounts).length}</div>
          <div className="text-sm font-medium" style={{ color: '#4B5563' }}>Install Methods</div>
        </div>
      </div>

      {Object.keys(installMethodCounts).length > 0 && (
        <div className="border-t pt-4" style={{ borderColor: '#E5E7EB' }}>
          <h3 className="text-sm font-bold mb-3" style={{ color: '#374151' }}>Installation Methods</h3>
          <div className="flex flex-wrap gap-2">
            {Object.entries(installMethodCounts).map(([method, count]) => (
              <span key={method} className="badge-info capitalize">
                {method}: {count}
              </span>
            ))}
          </div>
        </div>
      )}

      {(metadata.hasGTM || metadata.hasSegment || metadata.hasTealium || metadata.hasAdobeLaunch) && (
        <div className="border-t pt-4 mt-4" style={{ borderColor: '#E5E7EB' }}>
          <h3 className="text-sm font-bold mb-3" style={{ color: '#374151' }}>Tag Managers Detected</h3>
          <div className="flex flex-wrap gap-2">
            {metadata.hasGTM && <span className="badge-success">Google Tag Manager</span>}
            {metadata.hasSegment && <span className="badge-success">Segment</span>}
            {metadata.hasTealium && <span className="badge-success">Tealium</span>}
            {metadata.hasAdobeLaunch && <span className="badge-success">Adobe Launch</span>}
          </div>
        </div>
      )}
    </div>
  );
}

