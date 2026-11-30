import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Ocorreu um erro inesperado na aplicação.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F6EDDE] p-6 text-[#3B1E0E] dark:bg-[#1F1F1F] dark:text-[#F3EFF5]">
          <div className="w-full max-w-md rounded-2xl border border-[#E2D2BA] bg-[#FFFDF9] dark:border-[#383838] dark:bg-[#292929] p-6 space-y-4">
            <div className="flex items-center gap-3 text-[#FA500B] dark:text-[#F66F97]">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <h1 className="text-lg font-bold text-[#3B1E0E] dark:text-[#F3EFF5]">Algo deu errado</h1>
            </div>
            <p className="text-sm text-[#6E4B35] dark:text-[#C4BAC9] leading-relaxed">
              Não foi possível concluir a operação solicitada. Recarregue a página para continuar usando o DuoManos.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#F66F97] px-4 py-2 text-sm font-bold text-[#3B1E0E] hover:bg-[#EE5B87] dark:bg-[#8B5D8E] dark:text-white dark:hover:bg-[#9D6DA0] transition-colors"
            >
              <RotateCcw className="h-4 w-4" />
              Recarregar aplicativo
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
