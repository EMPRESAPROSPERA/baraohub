import { render, screen } from '@testing-library/react';
import { MessagesList } from './MessagesList';
import { createRef } from 'react';

describe('MessagesList', () => {
  it('should show loading state', () => {
    const ref = createRef<HTMLDivElement>();
    render(<MessagesList messages={[]} isLoading={true} messagesEndRef={ref} />);
    expect(document.querySelector('.animate-spin')).toBeInTheDocument();
  });

  it('should show empty state when no messages', () => {
    const ref = createRef<HTMLDivElement>();
    render(<MessagesList messages={[]} isLoading={false} messagesEndRef={ref} />);
    expect(screen.getByText('Nenhuma mensagem ainda')).toBeInTheDocument();
  });
});

