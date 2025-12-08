import { render, screen } from '@testing-library/react';
import { ClientInfoPJ } from './ClientInfoPJ';

describe('ClientInfoPJ', () => {
  const mockProps = {
    client: { name: 'Empresa XYZ', email: 'contato@empresa.com', pj: true },
    clientLoading: false,
    conversationId: 'conv-123',
    conversationPhone: '5511999999999',
    onEdit: jest.fn(),
    onSave: jest.fn(),
    onCancel: jest.fn(),
    onCreateClient: jest.fn(),
  };

  it('should render client information', () => {
    render(<ClientInfoPJ {...mockProps} />);
    expect(screen.getByText('Empresa XYZ')).toBeInTheDocument();
  });
});

