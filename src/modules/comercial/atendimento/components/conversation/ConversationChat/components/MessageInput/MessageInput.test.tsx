import { render, screen } from '@testing-library/react';
import { MessageInput } from './MessageInput';

describe('MessageInput', () => {
  const mockConversation = {
    id: 'conv-1',
    client_name: 'João Silva',
    channel: 'whatsapp',
  } as any;

  const mockProps = {
    conversation: mockConversation,
    message: '',
    onMessageChange: jest.fn(),
    onSend: jest.fn(),
    onKeyPress: jest.fn(),
    isSending: false,
  };

  it('should render input field', () => {
    render(<MessageInput {...mockProps} />);
    expect(screen.getByPlaceholderText(/Bate-papo com/)).toBeInTheDocument();
  });
});

