import { renderHook, act } from '@testing-library/react';
import { useMessageState } from './useMessageState';
import { MessageType } from '../utils/types';

describe('useMessageState Hook', () => {
  const mockInitialMessages: MessageType[] = [
    {
      id: '1',
      message: 'Mensagem inicial',
      sender_type: 'client',
      timestamp: '2025-01-02T10:00:00Z',
      is_read: false,
      from_agent: false
    }
  ];

  describe('Initialization', () => {
    it('should initialize with default values', () => {
      const { result } = renderHook(() => useMessageState());

      expect(result.current.messages).toEqual([]);
      expect(result.current.currentMessage).toBe('');
      expect(result.current.attachments).toEqual([]);
    });

    it('should initialize with provided messages', () => {
      const { result } = renderHook(() => useMessageState(mockInitialMessages));

      expect(result.current.messages).toEqual(mockInitialMessages);
      expect(result.current.currentMessage).toBe('');
      expect(result.current.attachments).toEqual([]);
    });
  });

  describe('Message Management', () => {
    it('should add a new message', () => {
      const { result } = renderHook(() => useMessageState());

      const newMessage: MessageType = {
        id: '2',
        message: 'Nova mensagem',
        sender_type: 'agent',
        timestamp: '2025-01-02T10:01:00Z',
        is_read: true,
        from_agent: true
      };

      act(() => {
        result.current.addMessage(newMessage);
      });

      expect(result.current.messages).toHaveLength(1);
      expect(result.current.messages[0]).toEqual(newMessage);
    });

    it('should update an existing message', () => {
      const { result } = renderHook(() => useMessageState(mockInitialMessages));

      act(() => {
        result.current.updateMessage('1', { is_read: true });
      });

      expect(result.current.messages[0].is_read).toBe(true);
      expect(result.current.messages[0].msg_content).toBe('Mensagem inicial');
    });

    it('should remove a message', () => {
      const { result } = renderHook(() => useMessageState(mockInitialMessages));

      act(() => {
        result.current.removeMessage('1');
      });

      expect(result.current.messages).toHaveLength(0);
    });

    it('should clear all messages', () => {
      const { result } = renderHook(() => useMessageState(mockInitialMessages));

      act(() => {
        result.current.clearMessages();
      });

      expect(result.current.messages).toHaveLength(0);
    });

    it('should not update non-existent message', () => {
      const { result } = renderHook(() => useMessageState(mockInitialMessages));

      act(() => {
        result.current.updateMessage('non-existent', { is_read: true });
      });

      expect(result.current.messages[0].is_read).toBe(false);
    });

    it('should not remove non-existent message', () => {
      const { result } = renderHook(() => useMessageState(mockInitialMessages));

      act(() => {
        result.current.removeMessage('non-existent');
      });

      expect(result.current.messages).toHaveLength(1);
    });
  });

  describe('Current Message Management', () => {
    it('should set current message', () => {
      const { result } = renderHook(() => useMessageState());

      act(() => {
        result.current.setCurrentMessage('Nova mensagem');
      });

      expect(result.current.currentMessage).toBe('Nova mensagem');
    });

    it('should clear current message', () => {
      const { result } = renderHook(() => useMessageState());

      act(() => {
        result.current.setCurrentMessage('Mensagem');
        result.current.clearCurrentMessage();
      });

      expect(result.current.currentMessage).toBe('');
    });
  });

  describe('Attachment Management', () => {
    const mockFiles = [
      new File(['content1'], 'test1.txt', { type: 'text/plain' }),
      new File(['content2'], 'test2.jpg', { type: 'image/jpeg' })
    ];

    it('should add attachments', () => {
      const { result } = renderHook(() => useMessageState());

      act(() => {
        result.current.addAttachment(mockFiles);
      });

      expect(result.current.attachments).toHaveLength(2);
      expect(result.current.attachments[0].name).toBe('test1.txt');
      expect(result.current.attachments[1].name).toBe('test2.jpg');
    });

    it('should add attachments to existing ones', () => {
      const { result } = renderHook(() => useMessageState());
      const additionalFiles = [
        new File(['content3'], 'test3.pdf', { type: 'application/pdf' })
      ];

      act(() => {
        result.current.addAttachment(mockFiles);
        result.current.addAttachment(additionalFiles);
      });

      expect(result.current.attachments).toHaveLength(3);
      expect(result.current.attachments[2].name).toBe('test3.pdf');
    });

    it('should remove attachment by index', () => {
      const { result } = renderHook(() => useMessageState());

      act(() => {
        result.current.addAttachment(mockFiles);
        result.current.removeAttachment(0);
      });

      expect(result.current.attachments).toHaveLength(1);
      expect(result.current.attachments[0].name).toBe('test2.jpg');
    });

    it('should clear all attachments', () => {
      const { result } = renderHook(() => useMessageState());

      act(() => {
        result.current.addAttachment(mockFiles);
        result.current.clearAttachments();
      });

      expect(result.current.attachments).toHaveLength(0);
    });

    it('should handle removing non-existent attachment index', () => {
      const { result } = renderHook(() => useMessageState());

      act(() => {
        result.current.addAttachment(mockFiles);
        result.current.removeAttachment(10); // Index out of bounds
      });

      expect(result.current.attachments).toHaveLength(2);
    });
  });

  describe('State Setters', () => {
    it('should set messages directly', () => {
      const { result } = renderHook(() => useMessageState());
      const newMessages: MessageType[] = [
        {
          id: '3',
          message: 'Mensagem direta',
          sender_type: 'system',
          timestamp: '2025-01-02T10:02:00Z',
          is_read: false,
          from_agent: false
        }
      ];

      act(() => {
        result.current.setMessages(newMessages);
      });

      expect(result.current.messages).toEqual(newMessages);
    });

    it('should set attachments directly', () => {
      const { result } = renderHook(() => useMessageState());
      const newAttachments = [
        new File(['content'], 'direct.txt', { type: 'text/plain' })
      ];

      act(() => {
        result.current.setAttachments(newAttachments);
      });

      expect(result.current.attachments).toEqual(newAttachments);
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty arrays', () => {
      const { result } = renderHook(() => useMessageState());

      act(() => {
        result.current.addAttachment([]);
        result.current.clearMessages();
        result.current.clearAttachments();
      });

      expect(result.current.messages).toEqual([]);
      expect(result.current.attachments).toEqual([]);
      expect(result.current.currentMessage).toBe('');
    });

    it('should handle multiple operations in sequence', () => {
      const { result } = renderHook(() => useMessageState());
      const message: MessageType = {
        id: '1',
        message: 'Test',
        sender_type: 'client',
        timestamp: '2025-01-02T10:00:00Z',
        is_read: false,
        from_agent: false
      };

      act(() => {
        result.current.addMessage(message);
        result.current.updateMessage('1', { is_read: true });
        result.current.setCurrentMessage('Current message');
        result.current.addAttachment([new File(['test'], 'test.txt')]);
      });

      expect(result.current.messages).toHaveLength(1);
      expect(result.current.messages[0].is_read).toBe(true);
      expect(result.current.currentMessage).toBe('Current message');
      expect(result.current.attachments).toHaveLength(1);
    });
  });

  describe('Performance', () => {
    it('should not cause unnecessary re-renders', () => {
      const { result, rerender } = renderHook(() => useMessageState());

      const initialMessages = result.current.messages;
      const initialCurrentMessage = result.current.currentMessage;
      const initialAttachments = result.current.attachments;

      // Re-render without changes
      rerender();

      expect(result.current.messages).toBe(initialMessages);
      expect(result.current.currentMessage).toBe(initialCurrentMessage);
      expect(result.current.attachments).toBe(initialAttachments);
    });
  });
});














