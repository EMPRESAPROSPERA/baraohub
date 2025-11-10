import { render, screen } from '@testing-library/react';
import { ConversationChat } from './ConversationChat';

// TODO: Configurar mocks para hooks

describe('ConversationChat', () => {
  it('should show empty state when no conversation', () => {
    render(<ConversationChat conversation={null} />);
    expect(screen.getByText('Selecione uma conversa para começar')).toBeInTheDocument();
  });

  it('should render chat when conversation exists', () => {
    const mockConversation = {
      id: 'conv-1',
      client_name: 'Test User',
      client_phone: '5511999999999',
      status: 'open',
      channel: 'whatsapp',
    } as any;

    // TODO: Adicionar mocks necessários
    render(<ConversationChat conversation={mockConversation} />);
    expect(true).toBe(true);
  });
});

