import { Component } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

/**
 * Error boundary to catch runtime errors gracefully
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    if (!import.meta.env.PROD) {
      // eslint-disable-next-line no-console
      console.error('RouteMind Error Boundary:', error, errorInfo);
    }
  }

  handleReset = () => {
    // True browser reload to fetch updated chunks and clear transient network issues
    window.sessionStorage.removeItem('routemind_retry_refresh');
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      const isChunkError =
        this.state.error?.message?.includes('Failed to fetch dynamically imported module') ||
        this.state.error?.message?.includes('ChunkLoadError') ||
        this.state.error?.message?.includes('Importing a module script failed');

      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-surface p-6 text-center dark:bg-dark">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-danger/10">
            <AlertTriangle className="text-danger" size={28} />
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            {isChunkError ? 'New Update or Connection Interruption' : 'Something went wrong'}
          </h1>
          <p className="mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">
            {isChunkError
              ? 'A newer version of RouteMind AI was deployed or the connection was momentarily interrupted. Reloading will fetch the latest modules.'
              : 'An unexpected error occurred. Please try refreshing the page or contact support if the problem persists.'}
          </p>
          <div className="mt-6 flex flex-col items-center gap-3">
            {this.state.error && (
              <div className="w-full max-w-xl text-left">
                <p className="font-mono text-xs font-bold text-danger mb-1">Error Details:</p>
                <pre className="max-h-48 overflow-auto rounded-xl bg-slate-900 p-4 text-xs text-rose-300 font-mono">
                  {this.state.error.toString()}
                  {'\n'}
                  {this.state.error.stack}
                </pre>
              </div>
            )}
            <div className="mt-4 flex gap-3">
              <button onClick={this.handleReset} className="btn-primary">
                <RefreshCw size={16} />
                Reload Application
              </button>
              <button onClick={() => (window.location.href = '/')} className="btn-secondary">
                Go Home
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
