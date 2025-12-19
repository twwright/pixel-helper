import { GlobalIssue } from '@/lib/types';
import { getSeverityColor } from '@/lib/utils';

interface IssuesSectionProps {
  issues: GlobalIssue[];
}

export function IssuesSection({ issues }: IssuesSectionProps) {
  if (issues.length === 0) {
    return (
      <div className="card p-8 text-center">
        <div className="text-6xl mb-4">🎉</div>
        <h3 className="text-xl font-bold mb-2" style={{ color: '#111827' }}>No Global Issues Found</h3>
        <p style={{ color: '#6B7280' }}>
          All detected pixels appear to be properly configured!
        </p>
      </div>
    );
  }

  const criticalIssues = issues.filter(i => i.severity === 'critical');
  const warningIssues = issues.filter(i => i.severity === 'warning');
  const infoIssues = issues.filter(i => i.severity === 'info');

  const renderIssueGroup = (groupIssues: GlobalIssue[], title: string, icon: string) => {
    if (groupIssues.length === 0) return null;

    return (
      <div className="mb-6">
        <h3 className="text-lg font-bold mb-4 flex items-center gap-2" style={{ color: '#111827' }}>
          <span>{icon}</span>
          {title} ({groupIssues.length})
        </h3>
        <div className="space-y-3">
          {groupIssues.map((issue, idx) => (
            <div key={idx} className="card p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start gap-4">
                <span className={`${getSeverityColor(issue.severity)} px-3 py-1 rounded text-xs font-bold flex-shrink-0`}>
                  {issue.severity.toUpperCase()}
                </span>
                <div className="flex-1">
                  <div className="mb-2">
                    <span className="text-xs uppercase tracking-wide font-semibold" style={{ color: '#9CA3AF' }}>
                      {issue.category}
                    </span>
                  </div>
                  <h4 className="font-bold mb-2" style={{ color: '#111827' }}>{issue.message}</h4>
                  <p className="text-sm mb-3" style={{ color: '#4B5563' }}>{issue.recommendation}</p>
                  {issue.affectedPixels.length > 0 && (
                    <div className="text-xs" style={{ color: '#9CA3AF' }}>
                      Affects {issue.affectedPixels.length} pixel{issue.affectedPixels.length !== 1 ? 's' : ''}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold mb-2" style={{ color: '#111827' }}>
          Issues & Recommendations
        </h2>
        <p style={{ color: '#6B7280' }}>
          Review these findings to improve your pixel implementation
        </p>
      </div>

      {renderIssueGroup(criticalIssues, 'Critical Issues', '🚨')}
      {renderIssueGroup(warningIssues, 'Warnings', '⚠️')}
      {renderIssueGroup(infoIssues, 'Information', 'ℹ️')}
    </div>
  );
}

