import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('MindTrace UI boundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-navy-950 text-ash flex items-center justify-center p-6">
          <div className="max-w-lg w-full border border-navy-700 bg-navy-900 p-8 tick-frame">
            <div className="flex items-center gap-2 text-signal font-mono text-[11px] uppercase tracking-[0.14em] mb-4">
              <AlertTriangle className="w-4 h-4" />
              <span>Runtime Exception / Fault Isolated</span>
            </div>
            <h1 className="font-serif text-3xl text-ash mb-3">A console module encountered an unexpected error.</h1>
            <p className="text-sm text-slateink mb-6 leading-relaxed">
              Your local notebook state remains intact in browser storage. Reloading the module usually restores normal operation.
            </p>
            <pre className="text-[11px] font-mono bg-navy-950 border border-navy-700 p-3 text-status-error overflow-x-auto mb-6">
              {String(this.state.error?.message || 'Unknown rendering error')}
            </pre>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-signal text-navy-950 font-mono text-xs uppercase tracking-[0.1em] font-medium hover:bg-signal/90 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Reload Console
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
