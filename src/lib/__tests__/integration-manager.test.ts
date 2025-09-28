import { describe, it, expect, vi, beforeEach } from 'vitest';
import { IntegrationManager } from '../integrations/integration-manager';

// Mock fetch globally
global.fetch = vi.fn();

describe('IntegrationManager', () => {
  let integrationManager: IntegrationManager;

  beforeEach(() => {
    integrationManager = IntegrationManager.getInstance();
    vi.clearAllMocks();
  });

  describe('triggerZapierWebhook', () => {
    it('should send webhook to valid Zapier URL', async () => {
      const mockFetch = vi.mocked(fetch);
      mockFetch.mockResolvedValueOnce(new Response('OK'));

      const webhookUrl = 'https://hooks.zapier.com/hooks/catch/123/abc';
      const data = { test: 'data' };

      const result = await integrationManager.triggerZapierWebhook(webhookUrl, data);

      expect(mockFetch).toHaveBeenCalledWith(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        mode: 'no-cors',
        body: JSON.stringify({
          ...data,
          timestamp: expect.any(String),
          source: 'barao-hub',
        }),
      });

      expect(result).toEqual({ success: true, url: webhookUrl });
    });

    it('should reject invalid URLs', async () => {
      const invalidUrl = 'https://evil.com/webhook';
      const data = { test: 'data' };

      await expect(
        integrationManager.triggerZapierWebhook(invalidUrl, data)
      ).rejects.toThrow('Invalid Zapier webhook URL');
    });

    it('should reject empty URLs', async () => {
      const data = { test: 'data' };

      await expect(
        integrationManager.triggerZapierWebhook('', data)
      ).rejects.toThrow('Invalid Zapier webhook URL');
    });
  });

  describe('webhook handlers', () => {
    it('should register and process webhook handlers', async () => {
      const mockHandler = vi.fn().mockResolvedValue(undefined);
      const service = 'test-service';
      const payload = { data: 'test' };

      integrationManager.registerWebhookHandler(service, mockHandler);
      await integrationManager.processWebhook(service, payload);

      expect(mockHandler).toHaveBeenCalledWith(payload);
    });

    it('should throw error for unregistered service', async () => {
      const payload = { data: 'test' };

      await expect(
        integrationManager.processWebhook('unknown-service', payload)
      ).rejects.toThrow('No handler registered for service: unknown-service');
    });
  });

  describe('triggerN8nWorkflow', () => {
    it('should send data to n8n workflow', async () => {
      const mockFetch = vi.mocked(fetch);
      mockFetch.mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true }), { status: 200 })
      );

      const workflowUrl = 'https://n8n.example.com/webhook/workflow-123';
      const data = { trigger: 'test' };

      const result = await integrationManager.triggerN8nWorkflow(workflowUrl, data);

      expect(mockFetch).toHaveBeenCalledWith(workflowUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      expect(result).toEqual({ success: true });
    });

    it('should reject invalid n8n URLs', async () => {
      const invalidUrl = 'https://evil.com/webhook';
      const data = { test: 'data' };

      await expect(
        integrationManager.triggerN8nWorkflow(invalidUrl, data)
      ).rejects.toThrow('Invalid n8n workflow URL');
    });
  });
});