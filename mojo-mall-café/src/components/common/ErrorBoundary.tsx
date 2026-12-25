import React from 'react';
import { RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary caught:', error);
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      let friendlyMessage = 'Something went wrong while loading Mojo Mall Café. Please reload the page.';
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed?.operationType && parsed?.error) {
          friendlyMessage = `Database ${parsed.operationType} error: ${parsed.error}`;
        }
      } catch {
        if (this.state.message.length < 180) {
          friendlyMessage = this.state.message;
        }
      }

      return (
        <div className="min-h-screen bg-[#0F0B09] text-[#F5EFE6] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#16110D] border border-[#F5EFE6]/10 rounded-2xl p-8 text-center">
            <h1 className="font-display text-3xl text-[#F5EFE6] mb-3">Unable to load menu</h1>
            <p className="text-sm text-[#B9AA98] leading-relaxed mb-6">{friendlyMessage}</p>
            <button
              onClick={this.handleReset}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#C99B4E] text-[#0F0B09] text-sm font-semibold hover:bg-[#D6AF66] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
