import React from 'react';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-light-background flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-light-surface rounded-md border border-light-outline-variant p-6 shadow-sm text-center space-y-4">
            <div className="w-11 h-11 bg-light-error-container rounded flex items-center justify-center mx-auto text-light-on-error-container font-title text-title-lg">
              !
            </div>
            <h2 className="font-headline text-headline-md text-light-on-surface">Something went wrong</h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              {this.state.error?.message || 'An unexpected rendering error occurred.'}
            </p>
            <div className="pt-2 flex justify-center gap-2.5">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 bg-light-primary hover:bg-light-on-primary-container text-light-on-primary font-label text-label-lg rounded transition-colors duration-state-change"
              >
                Reload page
              </button>
              <button
                type="button"
                onClick={() => {
                  localStorage.clear();
                  window.location.href = '/opportunities';
                }}
                className="px-4 py-2 bg-light-surface border border-light-outline-variant hover:bg-light-surface-container-low text-light-on-surface font-label text-label-lg rounded transition-colors duration-state-change"
              >
                Reset session
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
