import { render, screen } from '@testing-library/react';
import { ConversationItem } from './ConversationItem';

describe('ConversationItem', () => {
  const mockConversation = {
    id: 'conv-1',
    remoteJid: '5511999999999@s.whatsapp.net',
    name: 'Test User',
    lastMessage: 'Hello',
    unreadCount: 2,
    lastMessageTime: new Date(),
  };

  const mockProps = {
    conversation: mockConversation,
    selected: null,
    onSelectConversation: jest.fn(),
    instance: 'instance1',
    conversationsByIdentifier: new Map(),
  };

  it('should render conversation name', () => {
    render(<ConversationItem {...mockProps} />);
    expect(screen.getByText('Test User')).toBeInTheDocument();
  });

  it('should display unread count', () => {
    render(<ConversationItem {...mockProps} />);
    expect(screen.getByText('2')).toBeInTheDocument();
  });
});

