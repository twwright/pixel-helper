'use client';

import { useState } from 'react';
import { DetectedPixel } from '@/lib/types';
import { CodeBlock } from './CodeBlock';
import { getSeverityColor } from '@/lib/utils';

interface PixelCardProps {
  pixel: DetectedPixel;
}

export function PixelCard({ pixel }: PixelCardProps) {
  const [expanded, setExpanded] = useState(false);

  const getPixelTypeIcon = (type: string) => {
    switch (type) {
      case 'universal': return '🌐';
      case 'conversion': return '💰';
      case 'drt': return '🛒';
      case 'custom': return '⚙️';
      default: return '📍';
    }
  };

  const getPixelTypeName = (type: string) => {
    switch (type) {
      case 'universal': return 'Universal Pixel';
      case 'conversion': return 'Conversion Pixel';
      case 'drt': return 'Dynamic Retargeting';
      case 'custom': return 'Custom Event';
      default: return 'Unknown';
    }
  };

  const getInstallMethodIcon = (method: string) => {
    switch (method) {
      case 'direct': return '📝';
      case 'gtm': return '🏷️';
      case 'segment': return '📊';
      case 'tealium': return '🔧';
      case 'adobe': return '🅰️';
      default: return '❓';
    }
  };

  const getStatusBadge = () => {
    const criticalIssues = pixel.issues.filter((i: any) => i.severity === 'critical');
    const warningIssues = pixel.issues.filter((i: any) => i.severity === 'warning');
    
    if (criticalIssues.length > 0) {
      return <span className="badge-error">Critical Issues</span>;
    }
    if (warningIssues.length > 0) {
      return <span className="badge-warning">Warnings</span>;
    }
    if (pixel.networkRequest && !pixel.networkRequest.blocked) {
      return <span className="badge-success">Working</span>;
    }
    return <span className="badge-info">Detected</span>;
  };

  return (
    <div className="card overflow-hidden hover:shadow-lg transition-shadow">
      {/* Header */}
      <div 
        className="p-5 cursor-pointer transition-colors"
        onClick={() => setExpanded(!expanded)}
        style={{ backgroundColor: expanded ? '#F9FAFB' : 'white' }}
        onMouseEnter={(e) => !expanded && (e.currentTarget.style.backgroundColor = '#F9FAFB')}
        onMouseLeave={(e) => !expanded && (e.currentTarget.style.backgroundColor = 'white')}
      >
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-4 flex-1">
            <div className="flex-shrink-0 w-12 h-12 rounded-xl flex items-center justify-center text-2xl" style={{ backgroundColor: '#E6F7F7' }}>
              {getPixelTypeIcon(pixel.type)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2">
                <h3 className="text-lg font-bold" style={{ color: '#111827' }}>
                  {getPixelTypeName(pixel.type)}
                </h3>
                {getStatusBadge()}
              </div>
              <div className="text-sm space-y-1" style={{ color: '#6B7280' }}>
                <div className="flex items-center gap-2">
                  <span className="font-semibold" style={{ color: '#374151' }}>Pixel ID:</span>
                  <code className="px-2 py-0.5 rounded text-xs font-mono" style={{ backgroundColor: '#F3F4F6', color: '#111827' }}>
                    {pixel.pixelId}
                  </code>
                </div>
                {pixel.segmentId && (
                  <div className="flex items-center gap-2">
                    <span className="font-semibold" style={{ color: '#374151' }}>Segment ID:</span>
                    <code className="px-2 py-0.5 rounded text-xs font-mono" style={{ backgroundColor: '#F3F4F6', color: '#111827' }}>
                      {pixel.segmentId}
                    </code>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <span>{getInstallMethodIcon(pixel.installMethod)}</span>
                  <span className="capitalize font-medium">{pixel.installMethod}</span>
                  <span style={{ color: '#D1D5DB' }}>•</span>
                  <span>{pixel.location}</span>
                </div>
              </div>
            </div>
          </div>
          
          <button className="ml-2 transition-colors" style={{ color: expanded ? '#00A6A6' : '#9CA3AF' }}>
            <svg 
              className={`w-6 h-6 transform transition-transform ${expanded ? 'rotate-180' : ''}`}
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
        </div>
      </div>

      {/* Expanded Content */}
      {expanded && (
        <div style={{ borderTop: '1px solid #E5E7EB' }}>
          {/* Code Section */}
          <div className="p-5" style={{ backgroundColor: '#F9FAFB' }}>
            <h4 className="text-sm font-bold mb-3" style={{ color: '#374151' }}>Code Implementation</h4>
            <CodeBlock code={pixel.code} language="javascript" />
          </div>

          {/* Parameters */}
          {Object.keys(pixel.parameters).length > 0 && (
            <div className="p-5" style={{ borderTop: '1px solid #E5E7EB' }}>
              <h4 className="text-sm font-bold mb-3" style={{ color: '#374151' }}>Parameters</h4>
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead style={{ backgroundColor: '#F3F4F6' }}>
                    <tr>
                      <th className="px-4 py-3 text-left font-bold" style={{ color: '#374151' }}>Parameter</th>
                      <th className="px-4 py-3 text-left font-bold" style={{ color: '#374151' }}>Value</th>
                    </tr>
                  </thead>
                  <tbody style={{ borderTop: '1px solid #E5E7EB' }}>
                    {Object.entries(pixel.parameters).map(([key, value]) => (
                      <tr key={key} style={{ borderBottom: '1px solid #F3F4F6' }}>
                        <td className="px-4 py-3 font-mono text-xs" style={{ color: '#6B7280' }}>{key}</td>
                        <td className="px-4 py-3 font-mono text-xs" style={{ color: '#111827' }}>
                          {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Firing Conditions */}
          {pixel.firingConditions && (
            <div className="p-4 border-t">
              <h4 className="text-sm font-semibold text-gray-700 mb-2">Firing Conditions</h4>
              <p className="text-sm text-gray-600">{pixel.firingConditions}</p>
            </div>
          )}

          {/* Network Request */}
          {pixel.networkRequest && (
            <div className="p-4 border-t">
              <h4 className="text-sm font-semibold text-gray-700 mb-2">Network Request</h4>
              <div className="space-y-2 text-sm">
                <div className="flex items-start gap-2">
                  <span className="font-medium text-gray-700 min-w-[80px]">URL:</span>
                  <code className="bg-gray-100 px-2 py-1 rounded text-xs break-all flex-1">
                    {pixel.networkRequest.url}
                  </code>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-gray-700 min-w-[80px]">Timing:</span>
                  <span className="text-gray-600">{pixel.networkRequest.timestamp}ms after page load</span>
                </div>
                {pixel.networkRequest.statusCode && (
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-gray-700 min-w-[80px]">Status:</span>
                    <span className={pixel.networkRequest.statusCode >= 200 && pixel.networkRequest.statusCode < 300 ? 'text-green-600' : 'text-red-600'}>
                      {pixel.networkRequest.statusCode}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Container Details */}
          {pixel.containerDetails && (
            <div className="p-4 border-t">
              <h4 className="text-sm font-semibold text-gray-700 mb-2">Container Details</h4>
              <div className="space-y-1 text-sm">
                {pixel.containerDetails.containerId && (
                  <div><span className="font-medium">Container ID:</span> {pixel.containerDetails.containerId}</div>
                )}
                {pixel.containerDetails.tagName && (
                  <div><span className="font-medium">Tag Name:</span> {pixel.containerDetails.tagName}</div>
                )}
              </div>
            </div>
          )}

          {/* Issues */}
          {pixel.issues.length > 0 && (
            <div className="p-4 border-t bg-red-50">
              <h4 className="text-sm font-semibold text-gray-700 mb-3">Issues Found</h4>
              <div className="space-y-3">
                {pixel.issues.map((issue: any, idx: number) => (
                  <div key={idx} className="bg-white rounded-lg p-3 border border-gray-200">
                    <div className="flex items-start gap-2 mb-2">
                      <span className={`${getSeverityColor(issue.severity)} text-xs px-2 py-0.5 rounded`}>
                        {issue.severity.toUpperCase()}
                      </span>
                      <p className="font-medium text-sm text-gray-900 flex-1">{issue.message}</p>
                    </div>
                    <p className="text-sm text-gray-600 mb-2">{issue.recommendation}</p>
                    {issue.codeExample && (
                      <div className="mt-2">
                        <p className="text-xs text-gray-500 mb-1">Example:</p>
                        <CodeBlock code={issue.codeExample} language="javascript" />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

