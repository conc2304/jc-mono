import { Component, ErrorInfo, ReactNode } from 'react';

import { ErrorMalfunctionScreen } from './error-malfunction-screen';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
    };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      error,
    };
  }

  override componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('Error caught by boundary:', error, errorInfo);
  }

  handleReboot = (): void => {
    window.location.href = '/';
  };

  handleHome = (): void => {
    window.location.href = '/home';
  };

  override render() {
    if (this.state.hasError) {
      return (
        <ErrorMalfunctionScreen
          error={this.state.error}
          onReboot={this.handleReboot}
          onHome={this.handleHome}
        />
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
