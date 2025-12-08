import { render, screen } from '@testing-library/react';
import { ConversationsList } from './ConversationsList';

describe('ConversationsList', () => {
  it('should show loading state', () => {
    render(
      <ConversationsList 
        conversations={[]}
        selected={null}
        onSelectConversation={jest.fn()}
        instance="test"
        loading={true}
        conversationsByIdentifier={new Map()}
      />
    );
    expect(document.querySelector('.animate-pulse')).toBeInTheDocument();
  });

  it('should show empty state', () => {
    render(
      <ConversationsList 
        conversations={[]}
        selected={null}
        onSelectConversation={jest.fn()}
        instance="test"
        loading={false}
        conversationsByIdentifier={new Map()}
      />
    );
    expect(screen.getByText('Nenhuma conversa encontrada')).toBeInTheDocument();
  });
});

