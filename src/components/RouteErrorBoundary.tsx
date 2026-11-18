import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

interface Props {
  children: ReactNode;
  onReturnToPractice?: () => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class RouteErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Route chunk download or rendering error caught by boundary:', error, errorInfo);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  handleReload = () => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  handleReturnHome = () => {
    this.setState({ hasError: false, error: null });
    this.props.onReturnToPractice?.();
  };

  render() {
    if (this.state.hasError) {
      const isChunkError =
        this.state.error?.message?.toLowerCase().includes('dynamically imported module') ||
        this.state.error?.message?.toLowerCase().includes('failed to fetch') ||
        this.state.error?.name === 'ChunkLoadError';

      return (
        <div
          role="alert"
          aria-live="assertive"
          className="w-full max-w-[680px] mx-auto px-4 py-16 text-center"
        >
          <div className="p-8 rounded-2xl border border-[var(--kc-border)] bg-[var(--kc-surface-card)] shadow-md flex flex-col items-center">
            <div className="w-12 h-12 rounded-full bg-[var(--kc-warning)]/15 flex items-center justify-center text-[var(--kc-warning)] mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <h2 className="text-xl font-bold text-[var(--kc-text-primary)] mb-2">
              {isChunkError ? 'Page Resource Interrupted' : 'Unable to Load Page'}
            </h2>

            <p className="text-sm text-[var(--kc-text-secondary)] max-w-md mb-6 leading-relaxed">
              {isChunkError
                ? 'A script required for this section failed to load. This usually happens when the network connection drops or the app was recently updated.'
                : 'An unexpected error occurred while loading this view. Your practice history and progress remain safely preserved.'}
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={this.handleRetry}
                className="kc-btn-primary flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Retry
              </button>

              <button
                type="button"
                onClick={this.handleReload}
                className="kc-btn-secondary border flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition"
              >
                Reload Page
              </button>

              {this.props.onReturnToPractice && (
                <button
                  type="button"
                  onClick={this.handleReturnHome}
                  className="kc-btn-secondary border flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition"
                >
                  <Home className="w-3.5 h-3.5" />
                  Return to Practice
                </button>
              )}
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
