import React from 'react';
import { Home, RefreshCw } from 'lucide-react';
import { MakasLogo } from '@/components/common/MakasLogo';
import { Button } from '@/components/ui';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string | null;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Beklenmeyen bir arayüz hatası oluştu.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('ErrorBoundary caught error:', error, info.componentStack);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    this.setState({ hasError: false, errorMessage: null });
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#FAF9F6] p-6 dark:bg-[#0C0C0E]">
          <div className="w-full max-w-md rounded-[12px] border border-[#E4E4E7] bg-[#FFFFFF] p-8 text-center dark:border-zinc-800 dark:bg-[#141417]">
            <div className="mx-auto mb-5 flex justify-center">
              <MakasLogo size="lg" showWordmark={false} />
            </div>
            <p className="font-display text-4xl font-bold tracking-[-0.02em] text-[#B91C1C] tabular-nums">
              500
            </p>
            <h1 className="mt-2 font-display text-xl font-semibold text-[#18181B] dark:text-[#FAF9F6]">
              Beklenmeyen bir hata oluştu
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#71717A] dark:text-zinc-400">
              Sayfa yüklenirken teknik bir aksaklık yaşandı. Sayfayı yenileyerek kaldığınız yerden devam edebilirsiniz.
            </p>
            {import.meta.env.DEV && this.state.errorMessage && (
              <p className="mt-3 rounded-[8px] border border-[#E4E4E7] bg-[#FAF9F6] px-3 py-2 text-xs text-[#71717A] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                {this.state.errorMessage}
              </p>
            )}
            <div className="mt-6 flex flex-wrap justify-center gap-2.5">
              <Button variant="primary" onClick={this.handleReload}>
                <RefreshCw className="h-4 w-4" />
                Sayfayı Yenile
              </Button>
              <Button variant="outline" onClick={this.handleGoHome}>
                <Home className="h-4 w-4" />
                Ana Sayfa
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
