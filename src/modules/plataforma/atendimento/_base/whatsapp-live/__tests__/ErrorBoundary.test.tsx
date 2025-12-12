/**
 * Testes para ErrorBoundary
 */

import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ErrorBoundary } from '../components/ErrorBoundary';

// Componente que gera erro proposital
function ThrowError({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) {
    throw new Error('Erro de teste');
  }
  return <div>Componente OK</div>;
}

describe('ErrorBoundary', () => {
  // Suprimir console.error durante os testes
  const originalError = console.error;
  beforeAll(() => {
    console.error = vi.fn();
  });
  afterAll(() => {
    console.error = originalError;
  });

  it('deve renderizar children quando não há erro', () => {
    render(
      <ErrorBoundary>
        <ThrowError shouldThrow={false} />
      </ErrorBoundary>
    );

    expect(screen.getByText('Componente OK')).toBeInTheDocument();
  });

  it('deve renderizar UI de erro quando child lança erro', () => {
    render(
      <ErrorBoundary componentName="TestComponent">
        <ThrowError shouldThrow={true} />
      </ErrorBoundary>
    );

    expect(screen.getByText(/Erro em TestComponent/i)).toBeInTheDocument();
    expect(screen.getByText(/Ocorreu um erro/i)).toBeInTheDocument();
  });

  it('deve renderizar botão "Tentar Novamente"', () => {
    render(
      <ErrorBoundary>
        <ThrowError shouldThrow={true} />
      </ErrorBoundary>
    );

    const button = screen.getByRole('button', { name: /tentar novamente/i });
    expect(button).toBeInTheDocument();
  });

  it('deve resetar erro ao clicar em "Tentar Novamente"', async () => {
    const user = userEvent.setup();
    
    // Renderizar com erro
    const { rerender } = render(
      <ErrorBoundary>
        <ThrowError shouldThrow={true} />
      </ErrorBoundary>
    );

    expect(screen.getByText(/Ocorreu um erro/i)).toBeInTheDocument();

    // Clicar em "Tentar Novamente"
    const button = screen.getByRole('button', { name: /tentar novamente/i });
    await user.click(button);

    // Re-renderizar sem erro
    rerender(
      <ErrorBoundary>
        <ThrowError shouldThrow={false} />
      </ErrorBoundary>
    );

    expect(screen.getByText('Componente OK')).toBeInTheDocument();
  });

  it('deve renderizar fallback customizado quando fornecido', () => {
    const customFallback = <div>Fallback Customizado</div>;
    
    render(
      <ErrorBoundary fallback={customFallback}>
        <ThrowError shouldThrow={true} />
      </ErrorBoundary>
    );

    expect(screen.getByText('Fallback Customizado')).toBeInTheDocument();
    expect(screen.queryByText(/Ocorreu um erro/i)).not.toBeInTheDocument();
  });

  it('deve chamar callback onError quando erro ocorre', () => {
    const onError = vi.fn();
    
    render(
      <ErrorBoundary onError={onError}>
        <ThrowError shouldThrow={true} />
      </ErrorBoundary>
    );

    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledWith(
      expect.any(Error),
      expect.objectContaining({
        componentStack: expect.any(String)
      })
    );
  });
});

