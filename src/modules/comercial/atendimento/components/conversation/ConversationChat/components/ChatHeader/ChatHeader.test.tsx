import { render, screen } from '@testing-library/react';
import { ChatHeader } from './ChatHeader';

describe('ChatHeader', () => {
  const mockConversation = {
    id: 'conv-1',
    client_name: 'João Silva',
    client_phone: '5511999999999',
    status: 'assigned',
    channel: 'whatsapp',
  } as any;

  const mockProps = {
    conversation: mockConversation,
    isDeleting: false,
    isFetchingEvolution: false,
    onRefresh: jest.fn(),
    onDelete: jest.fn(),
    onRetornarPosVenda: jest.fn(),
    onDireccionarCRM: jest.fn(),
  };

  it('should render client name', () => {
    render(<ChatHeader {...mockProps} />);
    expect(screen.getByText('João Silva')).toBeInTheDocument();
  });

  it('should display WhatsApp badge for whatsapp channel', () => {
    render(<ChatHeader {...mockProps} />);
    expect(screen.getByText('WhatsApp Lite')).toBeInTheDocument();
  });
});

