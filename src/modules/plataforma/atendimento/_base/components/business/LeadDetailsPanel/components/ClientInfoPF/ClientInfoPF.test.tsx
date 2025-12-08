import { render, screen } from '@testing-library/react';
import { ClientInfoPF } from './ClientInfoPF';

describe('ClientInfoPF', () => {
  const mockProps = {
    client: { name: 'João Silva', email: 'joao@test.com', pf: true },
    clientLoading: false,
    conversationId: 'conv-123',
    conversationPhone: '5511999999999',
    negocioId: null,
    onEdit: jest.fn(),
    onSave: jest.fn(),
    onCancel: jest.fn(),
    onCreateClient: jest.fn(),
    onCreateDeal: jest.fn(),
  };

  it('should render client information', () => {
    render(<ClientInfoPF {...mockProps} />);
    expect(screen.getByText('João Silva')).toBeInTheDocument();
  });
});

