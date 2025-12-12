/**
 * Testes para utilitários de mensagens
 */

import { describe, expect, it } from 'vitest';
import { 
  MessageMetadata, 
  MessageTimestamp,
  areMessagesDuplicate,
  getMessageTimestampMs,
  hasMedia,
  hasValidTimestamp
} from '../types/message';

describe('message utils', () => {
  describe('getMessageTimestampMs', () => {
    it('deve retornar 0 para mensagem sem timestamp', () => {
      const msg: MessageTimestamp = {};
      expect(getMessageTimestampMs(msg)).toBe(0);
    });

    it('deve retornar timestamp numérico diretamente', () => {
      const msg: MessageTimestamp = { waTs: 1609459200000 };
      expect(getMessageTimestampMs(msg)).toBe(1609459200000);
    });

    it('deve converter timestamp string ISO para ms', () => {
      const msg: MessageTimestamp = { waTs: '2021-01-01T00:00:00.000Z' };
      expect(getMessageTimestampMs(msg)).toBe(1609459200000);
    });

    it('deve usar fallback para timestamp se waTs não existir', () => {
      const msg: MessageTimestamp = { timestamp: 1609459200000 };
      expect(getMessageTimestampMs(msg)).toBe(1609459200000);
    });

    it('deve usar created_at como último fallback', () => {
      const msg: MessageTimestamp = { created_at: '2021-01-01T00:00:00.000Z' };
      expect(getMessageTimestampMs(msg)).toBe(1609459200000);
    });
  });

  describe('hasValidTimestamp', () => {
    it('deve retornar false para null', () => {
      expect(hasValidTimestamp(null)).toBe(false);
    });

    it('deve retornar false para undefined', () => {
      expect(hasValidTimestamp(undefined)).toBe(false);
    });

    it('deve retornar false para objeto sem timestamps', () => {
      expect(hasValidTimestamp({})).toBe(false);
    });

    it('deve retornar true para objeto com waTs', () => {
      expect(hasValidTimestamp({ waTs: 1609459200000 })).toBe(true);
    });

    it('deve retornar true para objeto com timestamp', () => {
      expect(hasValidTimestamp({ timestamp: 1609459200000 })).toBe(true);
    });

    it('deve retornar true para objeto com created_at', () => {
      expect(hasValidTimestamp({ created_at: '2021-01-01' })).toBe(true);
    });
  });

  describe('hasMedia', () => {
    it('deve retornar false para objeto sem mídia', () => {
      expect(hasMedia({})).toBe(false);
    });

    it('deve retornar true para objeto com mediaUrl', () => {
      expect(hasMedia({ mediaUrl: 'https://example.com/image.jpg' })).toBe(true);
    });

    it('deve retornar true para objeto com decryptedUrl', () => {
      expect(hasMedia({ decryptedUrl: 'blob:...' })).toBe(true);
    });
  });

  describe('areMessagesDuplicate', () => {
    it('deve identificar duplicatas por msgId', () => {
      const msg1: MessageMetadata & MessageTimestamp = {
        msgId: 'abc123',
        waTs: 1609459200000
      };
      const msg2: MessageMetadata & MessageTimestamp = {
        msgId: 'abc123',
        waTs: 1609459210000 // timestamp diferente
      };

      expect(areMessagesDuplicate(msg1, msg2)).toBe(true);
    });

    it('deve identificar duplicatas por timestamp próximo + mesmo tipo', () => {
      const msg1: MessageMetadata & MessageTimestamp = {
        waTs: 1609459200000,
        messageType: 'text',
        direction: 'in'
      };
      const msg2: MessageMetadata & MessageTimestamp = {
        waTs: 1609459200500, // 500ms depois
        messageType: 'text',
        direction: 'in'
      };

      expect(areMessagesDuplicate(msg1, msg2, 2000)).toBe(true);
    });

    it('não deve identificar como duplicata se timestamps distantes', () => {
      const msg1: MessageMetadata & MessageTimestamp = {
        waTs: 1609459200000,
        messageType: 'text',
        direction: 'in'
      };
      const msg2: MessageMetadata & MessageTimestamp = {
        waTs: 1609459205000, // 5 segundos depois
        messageType: 'text',
        direction: 'in'
      };

      expect(areMessagesDuplicate(msg1, msg2, 2000)).toBe(false);
    });

    it('não deve identificar como duplicata se tipos diferentes', () => {
      const msg1: MessageMetadata & MessageTimestamp = {
        waTs: 1609459200000,
        messageType: 'text',
        direction: 'in'
      };
      const msg2: MessageMetadata & MessageTimestamp = {
        waTs: 1609459200500,
        messageType: 'image',
        direction: 'in'
      };

      expect(areMessagesDuplicate(msg1, msg2, 2000)).toBe(false);
    });

    it('não deve identificar como duplicata se direções diferentes', () => {
      const msg1: MessageMetadata & MessageTimestamp = {
        waTs: 1609459200000,
        messageType: 'text',
        direction: 'in'
      };
      const msg2: MessageMetadata & MessageTimestamp = {
        waTs: 1609459200500,
        messageType: 'text',
        direction: 'out'
      };

      expect(areMessagesDuplicate(msg1, msg2, 2000)).toBe(false);
    });
  });
});

