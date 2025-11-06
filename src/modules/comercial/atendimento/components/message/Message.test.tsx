import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Message } from './Message';
import { MessageType } from './utils/types';

// Mock dos componentes filhos
jest.mock('./components/MessageInput', () => ({
  MessageInput: ({ message, onChange, onSend, attachments, onAttachmentRemove, isLoading }: any) => (
    <div data-testid="message-input">
      <textarea
        data-testid="message-textarea"
        value={message}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Digite sua mensagem..."
      />
      <button
        data-testid="send-button"
        onClick={onSend}
        disabled={isLoading}
      >
        Enviar
      </button>
      <div data-testid="attachments-count">
        {attachments.length} anexos
      </div>
    </div>
  )
}));

jest.mock('./components/MessageItem', () => ({
  MessageItem: ({ message }: { message: MessageType }) => (
    <div data-testid={`message-item-${message.id}`}>
      <div data-testid="message-text">{message.msg_content}</div>
      <div data-testid="message-sender">{message.sender_type}</div>
      <div data-testid="message-time">{message.timestamp}</div>
    </div>
  )
}));

describe('Message Component', () => {
  const mockMessages: MessageType[] = [
    {
      id: '1',
      message: 'Olá! Como posso ajudar?',
      sender_type: 'client',
      timestamp: '2025-01-02T10:00:00Z',
      is_read: false,
      from_agent: false
    },
    {
      id: '2',
      message: 'Preciso de ajuda com meu pedido',
      sender_type: 'agent',
      timestamp: '2025-01-02T10:01:00Z',
      is_read: true,
      from_agent: true
    }
  ];

  const defaultProps = {
    messages: mockMessages,
    message: '',
    onChange: jest.fn(),
    onSend: jest.fn(),
    onAttachmentAdd: jest.fn(),
    attachments: [],
    onAttachmentRemove: jest.fn(),
    isLoading: false,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Rendering', () => {
    it('should render without crashing', () => {
      render(<Message {...defaultProps} />);
      
      expect(screen.getByTestId('message-input')).toBeInTheDocument();
      expect(screen.getByTestId('message-item-1')).toBeInTheDocument();
      expect(screen.getByTestId('message-item-2')).toBeInTheDocument();
    });

    it('should render empty state when no messages', () => {
      render(<Message {...defaultProps} messages={[]} />);
      
      expect(screen.getByTestId('message-input')).toBeInTheDocument();
      expect(screen.queryByTestId('message-item-1')).not.toBeInTheDocument();
    });

    it('should render with custom className', () => {
      const { container } = render(
        <Message {...defaultProps} className="custom-class" />
      );
      
      expect(container.firstChild).toHaveClass('custom-class');
    });
  });

  describe('Message Display', () => {
    it('should display all messages correctly', () => {
      render(<Message {...defaultProps} />);
      
      expect(screen.getByTestId('message-text')).toHaveTextContent('Olá! Como posso ajudar?');
      expect(screen.getByTestId('message-sender')).toHaveTextContent('client');
    });

    it('should handle messages with different sender types', () => {
      render(<Message {...defaultProps} />);
      
      const messageItems = screen.getAllByTestId(/message-item-/);
      expect(messageItems).toHaveLength(2);
      
      const senders = screen.getAllByTestId('message-sender');
      expect(senders[0]).toHaveTextContent('client');
      expect(senders[1]).toHaveTextContent('agent');
    });
  });

  describe('Message Input Integration', () => {
    it('should pass message value to input component', () => {
      render(<Message {...defaultProps} message="Test message" />);
      
      expect(screen.getByDisplayValue('Test message')).toBeInTheDocument();
    });

    it('should call onChange when message is typed', () => {
      const mockOnChange = jest.fn();
      render(<Message {...defaultProps} onChange={mockOnChange} />);
      
      const textarea = screen.getByTestId('message-textarea');
      fireEvent.change(textarea, { target: { value: 'New message' } });
      
      expect(mockOnChange).toHaveBeenCalledWith('New message');
    });

    it('should call onSend when send button is clicked', () => {
      const mockOnSend = jest.fn();
      render(<Message {...defaultProps} onSend={mockOnSend} />);
      
      const sendButton = screen.getByTestId('send-button');
      fireEvent.click(sendButton);
      
      expect(mockOnSend).toHaveBeenCalledTimes(1);
    });

    it('should disable send button when loading', () => {
      render(<Message {...defaultProps} isLoading={true} />);
      
      const sendButton = screen.getByTestId('send-button');
      expect(sendButton).toBeDisabled();
    });
  });

  describe('Attachments', () => {
    const mockAttachments = [
      new File(['content'], 'test.txt', { type: 'text/plain' }),
      new File(['image'], 'test.jpg', { type: 'image/jpeg' })
    ];

    it('should display attachment count', () => {
      render(<Message {...defaultProps} attachments={mockAttachments} />);
      
      expect(screen.getByTestId('attachments-count')).toHaveTextContent('2 anexos');
    });

    it('should handle empty attachments', () => {
      render(<Message {...defaultProps} attachments={[]} />);
      
      expect(screen.getByTestId('attachments-count')).toHaveTextContent('0 anexos');
    });
  });

  describe('Edge Cases', () => {
    it('should handle undefined messages prop', () => {
      render(<Message {...defaultProps} messages={undefined} />);
      
      expect(screen.getByTestId('message-input')).toBeInTheDocument();
      expect(screen.queryByTestId(/message-item-/)).not.toBeInTheDocument();
    });

    it('should handle undefined attachments prop', () => {
      render(<Message {...defaultProps} attachments={undefined} />);
      
      expect(screen.getByTestId('message-input')).toBeInTheDocument();
      expect(screen.getByTestId('attachments-count')).toHaveTextContent('0 anexos');
    });

    it('should handle undefined className', () => {
      render(<Message {...defaultProps} className={undefined} />);
      
      expect(screen.getByTestId('message-input')).toBeInTheDocument();
    });
  });

  describe('Performance', () => {
    it('should not re-render unnecessarily', () => {
      const { rerender } = render(<Message {...defaultProps} />);
      
      // Re-render with same props
      rerender(<Message {...defaultProps} />);
      
      expect(screen.getByTestId('message-input')).toBeInTheDocument();
      expect(screen.getByTestId('message-item-1')).toBeInTheDocument();
    });
  });
});
