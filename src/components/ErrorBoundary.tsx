import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#080808] text-white flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[#111111] border border-white/10 rounded-xl p-8 space-y-4">
            <p className="text-xs uppercase tracking-[0.2em] text-[#FF6A00] font-semibold">
              THE POWER HOUSE
            </p>
            <h1 className="font-display text-3xl uppercase tracking-tight">
              Something Interrupted Playback
            </h1>
            <p className="text-sm text-[#888888] leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#FF6A00] text-white text-sm font-semibold rounded-lg hover:bg-[#FF9D42] transition-colors"
            >
              Reload Studio
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
