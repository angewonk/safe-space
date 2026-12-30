import { Component, type ErrorInfo, type ReactNode } from 'react';
import { HeartCrack, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    let readable = error.message || 'Something went wrong.';
    try {
      const parsed = JSON.parse(error.message) as {
        error?: string;
        operationType?: string;
        path?: string | null;
      };
      if (parsed && parsed.error && parsed.operationType) {
        if (parsed.error.toLowerCase().includes('quota exceeded')) {
          readable =
            'Daily database quota has been reached. It resets automatically at midnight Pacific.';
        } else if (parsed.error.toLowerCase().includes('insufficient permissions')) {
          readable = `Permission denied while trying to ${parsed.operationType} ${
            parsed.path || 'your space'
          }. Please verify you are signed in with the invited Google account.`;
        } else {
          readable = parsed.error;
        }
      }
    } catch {
      // keep raw message
    }
    return { hasError: true, message: readable };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Uncaught app error:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF7F4] dark:bg-[#161215] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-3xl bg-white dark:bg-[#211B1F] border border-[#E9DFD7] dark:border-[#3A2F36] p-8 text-center shadow-sm">
            <div className="mx-auto mb-4 h-12 w-12 rounded-2xl bg-[#F9ECEF] dark:bg-[#3A252E] text-[#B5546A] dark:text-[#E38A9E] flex items-center justify-center">
              <HeartCrack className="h-6 w-6" />
            </div>
            <h1 className="font-display text-2xl text-[#2B2124] dark:text-[#F4EBE6] mb-2">
              A little hiccup
            </h1>
            <p className="text-sm text-[#6C5B60] dark:text-[#B8A9AE] leading-relaxed mb-6">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#B5546A] hover:bg-[#9D4559] text-white px-6 py-2.5 text-sm font-medium transition-colors"
            >
              <RefreshCw className="h-4 w-4" />
              Reload space
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
