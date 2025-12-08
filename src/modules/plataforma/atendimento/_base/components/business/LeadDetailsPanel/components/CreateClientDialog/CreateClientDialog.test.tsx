import { render, screen } from '@testing-library/react';
import { CreateClientDialog } from './CreateClientDialog';

describe('CreateClientDialog', () => {
  const mockProps = {
    isOpen: true,
    onClose: jest.fn(),
    conversationId: 'conv-123',
    mode: 'pf' as const,
    onSuccess: jest.fn(),
  };

  it('should render without crashing', () => {
    render(<CreateClientDialog {...mockProps} />);
    expect(screen.getByText('Cadastrar Pessoa Física')).toBeInTheDocument();
  });

  it('should show PJ title when mode is pj', () => {
    render(<CreateClientDialog {...mockProps} mode="pj" />);
    expect(screen.getByText('Cadastrar Pessoa Jurídica')).toBeInTheDocument();
  });
});

