import {
  formatMessageTime,
  formatMessageDate,
  hasAttachments,
  getFirstAttachment,
  getAllAttachments,
  isSystemMessage,
  isClientMessage,
  isAgentMessage,
  getSenderName,
  isValidMessage,
  createEmptyMessage
} from './messageHelpers';
import { MessageType, MessageAttachment } from './types';

describe('messageHelpers', () => {
  const mockAttachment: MessageAttachment = {
    id: '1',
    url: 'https://example.com/file.jpg',
    filename: 'test.jpg',
    mimetype: 'image/jpeg',
    size: 1024
  };

  const mockMessage: MessageType = {
    id: '1',
    message: 'Test message',
    sender_type: 'client',
    timestamp: '2025-01-02T10:00:00Z',
    attachments: mockAttachment,
    is_read: false,
    from_agent: false
  };

  describe('formatMessageTime', () => {
    it('should format timestamp string correctly', () => {
      const result = formatMessageTime('2025-01-02T10:30:45Z');
      // Teste independente de timezone - apenas verifica formato HH:mm
      expect(result).toMatch(/^\d{2}:\d{2}$/);
    });

    it('should format Date object correctly', () => {
      const date = new Date('2025-01-02T15:45:30Z');
      const result = formatMessageTime(date);
      // Teste independente de timezone - apenas verifica formato HH:mm
      expect(result).toMatch(/^\d{2}:\d{2}$/);
    });

    it('should handle different timezones', () => {
      const result = formatMessageTime('2025-01-02T23:59:59Z');
      // Teste independente de timezone - apenas verifica formato HH:mm
      expect(result).toMatch(/^\d{2}:\d{2}$/);
    });
  });

  describe('formatMessageDate', () => {
    it('should format date string correctly', () => {
      const result = formatMessageDate('2025-01-02T10:00:00Z');
      expect(result).toBe('02/01/2025');
    });

    it('should format Date object correctly', () => {
      const date = new Date('2025-12-31T15:30:00Z');
      const result = formatMessageDate(date);
      expect(result).toBe('31/12/2025');
    });
  });

  describe('hasAttachments', () => {
    it('should return true for message with single attachment', () => {
      const result = hasAttachments(mockMessage);
      expect(result).toBe(true);
    });

    it('should return true for message with multiple attachments', () => {
      const messageWithMultipleAttachments: MessageType = {
        ...mockMessage,
        attachments: [mockAttachment, { ...mockAttachment, id: '2' }]
      };
      const result = hasAttachments(messageWithMultipleAttachments);
      expect(result).toBe(true);
    });

    it('should return false for message without attachments', () => {
      const messageWithoutAttachments: MessageType = {
        ...mockMessage,
        attachments: undefined
      };
      const result = hasAttachments(messageWithoutAttachments);
      expect(result).toBe(false);
    });

    it('should return false for message with empty attachment array', () => {
      const messageWithEmptyAttachments: MessageType = {
        ...mockMessage,
        attachments: []
      };
      const result = hasAttachments(messageWithEmptyAttachments);
      expect(result).toBe(false);
    });
  });

  describe('getFirstAttachment', () => {
    it('should return first attachment for single attachment', () => {
      const result = getFirstAttachment(mockMessage);
      expect(result).toEqual(mockAttachment);
    });

    it('should return first attachment from array', () => {
      const secondAttachment = { ...mockAttachment, id: '2' };
      const messageWithMultipleAttachments: MessageType = {
        ...mockMessage,
        attachments: [mockAttachment, secondAttachment]
      };
      const result = getFirstAttachment(messageWithMultipleAttachments);
      expect(result).toEqual(mockAttachment);
    });

    it('should return null for message without attachments', () => {
      const messageWithoutAttachments: MessageType = {
        ...mockMessage,
        attachments: undefined
      };
      const result = getFirstAttachment(messageWithoutAttachments);
      expect(result).toBeNull();
    });

    it('should return null for message with empty attachment array', () => {
      const messageWithEmptyAttachments: MessageType = {
        ...mockMessage,
        attachments: []
      };
      const result = getFirstAttachment(messageWithEmptyAttachments);
      expect(result).toBeNull();
    });
  });

  describe('getAllAttachments', () => {
    it('should return array with single attachment', () => {
      const result = getAllAttachments(mockMessage);
      expect(result).toEqual([mockAttachment]);
    });

    it('should return all attachments from array', () => {
      const secondAttachment = { ...mockAttachment, id: '2' };
      const messageWithMultipleAttachments: MessageType = {
        ...mockMessage,
        attachments: [mockAttachment, secondAttachment]
      };
      const result = getAllAttachments(messageWithMultipleAttachments);
      expect(result).toEqual([mockAttachment, secondAttachment]);
    });

    it('should return empty array for message without attachments', () => {
      const messageWithoutAttachments: MessageType = {
        ...mockMessage,
        attachments: undefined
      };
      const result = getAllAttachments(messageWithoutAttachments);
      expect(result).toEqual([]);
    });
  });

  describe('isSystemMessage', () => {
    it('should return true for system message', () => {
      const systemMessage: MessageType = {
        ...mockMessage,
        sender_type: 'system'
      };
      const result = isSystemMessage(systemMessage);
      expect(result).toBe(true);
    });

    it('should return false for non-system message', () => {
      const result = isSystemMessage(mockMessage);
      expect(result).toBe(false);
    });
  });

  describe('isClientMessage', () => {
    it('should return true for client message', () => {
      const result = isClientMessage(mockMessage);
      expect(result).toBe(true);
    });

    it('should return false for non-client message', () => {
      const agentMessage: MessageType = {
        ...mockMessage,
        sender_type: 'agent'
      };
      const result = isClientMessage(agentMessage);
      expect(result).toBe(false);
    });
  });

  describe('isAgentMessage', () => {
    it('should return true for agent message', () => {
      const agentMessage: MessageType = {
        ...mockMessage,
        sender_type: 'agent'
      };
      const result = isAgentMessage(agentMessage);
      expect(result).toBe(true);
    });

    it('should return false for non-agent message', () => {
      const result = isAgentMessage(mockMessage);
      expect(result).toBe(false);
    });
  });

  describe('getSenderName', () => {
    it('should return custom sender name when provided', () => {
      const messageWithSenderName: MessageType = {
        ...mockMessage,
        sender_name: 'João Silva'
      };
      const result = getSenderName(messageWithSenderName);
      expect(result).toBe('João Silva');
    });

    it('should return default name for client', () => {
      const result = getSenderName(mockMessage);
      expect(result).toBe('Cliente');
    });

    it('should return default name for agent', () => {
      const agentMessage: MessageType = {
        ...mockMessage,
        sender_type: 'agent'
      };
      const result = getSenderName(agentMessage);
      expect(result).toBe('Agente');
    });

    it('should return default name for system', () => {
      const systemMessage: MessageType = {
        ...mockMessage,
        sender_type: 'system'
      };
      const result = getSenderName(systemMessage);
      expect(result).toBe('Sistema');
    });

    it('should return default name for unknown sender type', () => {
      const unknownMessage = {
        ...mockMessage,
        sender_type: 'unknown' as any
      };
      const result = getSenderName(unknownMessage);
      expect(result).toBe('Desconhecido');
    });
  });

  describe('isValidMessage', () => {
    it('should return true for valid message', () => {
      const result = isValidMessage(mockMessage);
      expect(result).toBe(true);
    });

    it('should return false for message without id', () => {
      const invalidMessage = { ...mockMessage, id: '' };
      const result = isValidMessage(invalidMessage);
      expect(result).toBe(false);
    });

    it('should return false for message without message text', () => {
      const invalidMessage = { ...mockMessage, message: '' };
      const result = isValidMessage(invalidMessage);
      expect(result).toBe(false);
    });

    it('should return false for message without sender_type', () => {
      const invalidMessage = { ...mockMessage, sender_type: undefined as any };
      const result = isValidMessage(invalidMessage);
      expect(result).toBe(false);
    });

    it('should return false for message without timestamp', () => {
      const invalidMessage = { ...mockMessage, timestamp: '' };
      const result = isValidMessage(invalidMessage);
      expect(result).toBe(false);
    });

    it('should return false for completely invalid message', () => {
      const invalidMessage = {};
      const result = isValidMessage(invalidMessage);
      expect(result).toBe(false);
    });
  });

  describe('createEmptyMessage', () => {
    it('should create message with default values', () => {
      const result = createEmptyMessage();
      
      expect(result.id).toBe('');
      expect(result.msg_content).toBe('');
      expect(result.sender_type).toBe('client');
      expect(result.is_read).toBe(false);
      expect(result.sender_is_agent).toBe(false);
      expect(result.timestamp).toBeDefined();
    });

    it('should create message with custom overrides', () => {
      const overrides = {
        id: 'custom-id',
        message: 'Custom message',
        sender_type: 'agent' as const,
        sender_name: 'Custom Sender'
      };
      
      const result = createEmptyMessage(overrides);
      
      expect(result.id).toBe('custom-id');
      expect(result.msg_content).toBe('Custom message');
      expect(result.sender_type).toBe('agent');
      expect(result.sender_name).toBe('Custom Sender');
      expect(result.is_read).toBe(false);
      expect(result.sender_is_agent).toBe(false);
    });

    it('should preserve timestamp when not overridden', () => {
      const result = createEmptyMessage();
      const timestamp = new Date(result.timestamp);
      
      expect(timestamp.getTime()).toBeCloseTo(Date.now(), -3); // Within 1 second
    });

    it('should use custom timestamp when provided', () => {
      const customTimestamp = '2025-01-02T10:00:00Z';
      const result = createEmptyMessage({ timestamp: customTimestamp });
      
      expect(result.timestamp).toBe(customTimestamp);
    });
  });
});
