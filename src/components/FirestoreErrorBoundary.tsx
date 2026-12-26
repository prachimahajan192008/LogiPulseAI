import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class FirestoreErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    let readable = error.message || 'An unexpected application error occurred.';
    try {
      const parsed = JSON.parse(error.message) as {
        error?: string;
        operationType?: string;
        path?: string;
      };
      if (parsed && parsed.error) {
        readable = `Data access interrupted (${parsed.operationType ?? 'sync'} on ${parsed.path ?? 'workspace'}): ${parsed.error}`;
      }
    } catch {
      // Plain error string
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('LOGIPULSE ErrorBoundary caught:', error, info);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="app-ambient-canvas flex min-h-screen items-center justify-center p-6 text-[#F5F7FC]">
        <div className="max-w-md w-full rounded-2xl border border-[#FF5675]/35 bg-[#0C1220]/90 p-6 shadow-2xl backdrop-blur-2xl">
          <div className="flex items-center gap-3 text-[#FF5675]">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#FF5675]/30 bg-[#FF5675]/10">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#F5F7FC]">
                Workspace Sync Error
              </h2>
              <p className="text-xs text-[#95A4BA]">LOGIPULSE AI Command Guard</p>
            </div>
          </div>

          <p className="mt-4 text-xs leading-relaxed text-[#95A4BA] break-words">
            {this.state.message}
          </p>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#398BFF] to-[#20D9E8] px-4 py-2.5 text-xs font-semibold text-[#060911] hover:brightness-110 transition-all"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Reload Command Center
          </button>
        </div>
      </div>
    );
  }
}
