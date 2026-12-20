import { Component } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { GlassPanel } from '@/components/ui';
import { PageBackground } from './PageBackground';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    if (import.meta.env.DEV) {
      console.error('Uncaught application error:', error, info);
    }
  }

  handleReload = () => {
    window.location.assign('/');
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="relative isolate flex min-h-screen items-center justify-center px-4 py-16">
          <PageBackground />
          <GlassPanel variant="light" className="w-full max-w-md p-8 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-danger-soft text-danger">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="font-heading text-xl font-bold text-ink">Something went wrong</h1>
            <p className="mt-2 text-sm text-muted">
              An unexpected error interrupted this page. Please return to the homepage and try again.
            </p>
            <Button className="mt-6 w-full" onClick={this.handleReload}>
              Return Home
            </Button>
          </GlassPanel>
        </div>
      );
    }

    return this.props.children;
  }
}
