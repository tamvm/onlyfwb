import React from 'react';
import { Button } from '@/components/ui/button';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
    console.error('Error stack:', error.stack);
    console.error('Component stack:', errorInfo.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-6 text-center">
            <div className="mb-4">
              <h1 className="text-2xl font-bold text-red-600 mb-2">Application Error</h1>
              <p className="text-gray-600 mb-4">
                The app encountered an error. This could be due to:
              </p>
              <ul className="text-left text-sm text-gray-700 space-y-2 mb-4">
                <li>• Missing Supabase configuration (check your .env file)</li>
                <li>• Database tables not created (run the SQL schema)</li>
                <li>• Network connectivity issues</li>
                <li>• Invalid Supabase credentials</li>
              </ul>
              <div className="bg-gray-100 p-3 rounded text-left text-xs">
                <strong>Error:</strong> {this.state.error?.message || 'Unknown error'}
                <br />
                <strong>Stack:</strong> {this.state.error?.stack?.split('\n')[0] || 'No stack trace'}
              </div>
            </div>
            <Button
              onClick={() => window.location.reload()}
              className="w-full"
            >
              Retry
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;