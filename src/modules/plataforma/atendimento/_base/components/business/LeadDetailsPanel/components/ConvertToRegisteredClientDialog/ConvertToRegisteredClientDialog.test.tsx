/**
 * ConvertToRegisteredClientDialog Tests
 */

import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ConvertToRegisteredClientDialog } from './ConvertToRegisteredClientDialog';

describe('ConvertToRegisteredClientDialog', () => {
  const mockProps = {
    isOpen: true,
    onClose: vi.fn(),
    atendimentoClientId: 'test-id',
    atendimentoClientData: {
      name: 'João Silva',
      email: 'joao@example.com',
      document: '123.456.789-00',
      phone: '(11) 99999-9999',
    },
    onSuccess: vi.fn(),
  };

  it('should render dialog when open', () => {
    render(<ConvertToRegisteredClientDialog {...mockProps} />);
    expect(screen.getByText('Converter para Cliente Cadastrado')).toBeInTheDocument();
  });

  it('should pre-fill form with client data', () => {
    render(<ConvertToRegisteredClientDialog {...mockProps} />);
    expect(screen.getByDisplayValue('João Silva')).toBeInTheDocument();
    expect(screen.getByDisplayValue('joao@example.com')).toBeInTheDocument();
  });

  it('should not render when closed', () => {
    render(<ConvertToRegisteredClientDialog {...mockProps} isOpen={false} />);
    expect(screen.queryByText('Converter para Cliente Cadastrado')).not.toBeInTheDocument();
  });
});

