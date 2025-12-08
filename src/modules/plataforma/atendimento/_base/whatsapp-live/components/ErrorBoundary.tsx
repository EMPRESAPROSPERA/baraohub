import React, { Component, ErrorInfo, ReactNode } from 'react';
import { debug } from '@/core/modules/debug-control';

interface Props {
  /** Componentes filhos */
  children: ReactNode;
  /** Componente de fallback customizado */
  fallback?: ReactNode;
  /** Callback executado quando ocorre erro */
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  /** Nome do componente para identificação nos logs */
  componentName?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

/**
 * Error Boundary para capturar erros em componentes React
 * Previne que erros em componentes filhos quebrem toda a aplicação
 * 
 * @example
 * ```tsx
 * <ErrorBoundary componentName="ChatView">
 *   <MessageList messages={messages} />
 * </ErrorBoundary>
 * ```
 */
export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null
    };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    // Atualizar estado para mostrar UI de fallback
    return {
      hasError: true,
      error
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    const { componentName = 'Unknown', onError } = this.props;

    // Log do erro
    debug.liveConversation('❌ Error Boundary capturou erro:', {
      component: componentName,
      error: error.message,
      stack: error.stack,
      componentStack: errorInfo.componentStack
    });

    // Log no console em desenvolvimento
    if (process.env.NODE_ENV === 'development') {
      console.error('Error Boundary:', {
        component: componentName,
        error,
        errorInfo
      });
    }

    // Atualizar estado com informações completas
    this.setState({
      errorInfo
    });

    // Callback customizado
    if (onError) {
      onError(error, errorInfo);
    }
  }

  handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null
    });
  };

  render() {
    const { hasError, error } = this.state;
    const { children, fallback, componentName = 'Componente' } = this.props;

    if (hasError) {
      // Se tem fallback customizado, usar
      if (fallback) {
        return fallback;
      }

      // UI de erro padrão
      return (
        <div className="flex items-center justify-center p-8 bg-red-50 border border-red-200 rounded-lg">
          <div className="text-center max-w-md">
            <div className="text-4xl mb-4">❌</div>
            <h2 className="text-xl font-semibold text-red-900 mb-2">
              Erro em {componentName}
            </h2>
            <p className="text-red-700 mb-4">
              Ocorreu um erro ao renderizar este componente.
            </p>
            
            {process.env.NODE_ENV === 'development' && error && (
              <details className="text-left bg-red-100 p-3 rounded text-sm mb-4">
                <summary className="cursor-pointer font-medium text-red-900 mb-2">
                  Detalhes do erro (dev)
                </summary>
                <pre className="text-red-800 whitespace-pre-wrap break-words">
                  {error.message}
                  {'\n\n'}
                  {error.stack}
                </pre>
              </details>
            )}

            <button
              onClick={this.handleReset}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              Tentar Novamente
            </button>
          </div>
        </div>
      );
    }

    return children;
  }
}

/**
 * HOC (Higher Order Component) para adicionar Error Boundary a um componente
 * 
 * @example
 * ```tsx
 * const SafeMessageList = withErrorBoundary(MessageList, 'MessageList');
 * ```
 */
export function withErrorBoundary<P extends object>(
  WrappedComponent: React.ComponentType<P>,
  componentName?: string
) {
  return function WithErrorBoundaryComponent(props: P) {
    return (
      <ErrorBoundary componentName={componentName || WrappedComponent.displayName || WrappedComponent.name}>
        <WrappedComponent {...props} />
      </ErrorBoundary>
    );
  };
}

