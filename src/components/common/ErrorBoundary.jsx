import React from "react";
import { AlertTriangle } from "lucide-react";

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("[ErrorBoundary caught an error]:", error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <main className="error-fallback-view">
          <div className="error-fallback-card status-card" role="alert">
            <AlertTriangle size={20} className="alert-icon" aria-hidden="true" strokeWidth={1.75} />
            <h1>Something went wrong</h1>
            <p>Reload the page to try again.</p>
            <button type="button" className="error-action-btn" onClick={this.handleReset}>
              Reload
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
