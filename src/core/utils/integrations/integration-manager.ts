/**
 * Centralized Integration Manager
 * Handles all external service integrations
 */
export class IntegrationManager {
  private static instance: IntegrationManager;
  private adapters = new Map<string, unknown>();

  static getInstance(): IntegrationManager {
    if (!IntegrationManager.instance) {
      IntegrationManager.instance = new IntegrationManager();
    }
    return IntegrationManager.instance;
  }

  // Webhook processors
  private webhookHandlers = new Map<string, (payload: unknown) => Promise<void>>();

  /**
   * Register webhook handler for specific service
   */
  registerWebhookHandler(service: string, handler: (payload: unknown) => Promise<void>) {
    this.webhookHandlers.set(service, handler);
  }

  /**
   * Process incoming webhook
   */
  async processWebhook(service: string, payload: unknown) {
    const handler = this.webhookHandlers.get(service);
    if (!handler) {
      throw new Error(`No handler registered for service: ${service}`);
    }
    await handler(payload);
  }

  /**
   * Registers integration adapter for automation flows
   */
  registerAdapter(name: string, adapter: unknown) {
    this.adapters.set(name, adapter);
  }

  /**
   * Retrieves a previously registered adapter
   */
  getAdapter<T>(name: string): T {
    const adapter = this.adapters.get(name);
    if (!adapter) {
      throw new Error(`Integration adapter '${name}' not found`);
    }
    return adapter as T;
  }

  /**
   * Zapier Integration
   */
  async triggerZapierWebhook(webhookUrl: string, data: Record<string, unknown>) {
    if (!webhookUrl || !webhookUrl.startsWith('https://hooks.zapier.com/')) {
      throw new Error('Invalid Zapier webhook URL');
    }

    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      mode: 'no-cors',
      body: JSON.stringify({
        ...data,
        timestamp: new Date().toISOString(),
        source: 'barao-hub',
      }),
    });

    return { success: true, url: webhookUrl };
  }

  /**
   * Evolution API Integration
   */
  async sendWhatsAppMessage(phone: string, message: string, instanceKey?: string) {
    // Implementation would use Evolution API
    console.log(`Sending WhatsApp to ${phone}: ${message}`);
    return { messageId: `msg_${Date.now()}`, status: 'sent' };
  }

  /**
   * Asaas Payment Gateway
   */
  async createPayment(paymentData: {
    customer: string;
    value: number;
    dueDate: string;
    description: string;
  }) {
    // Implementation would integrate with Asaas API
    console.log('Creating payment:', paymentData);
    return { paymentId: `pay_${Date.now()}`, status: 'pending' };
  }

  /**
   * n8n Workflow Trigger
   */
  async triggerN8nWorkflow(workflowUrl: string, data: Record<string, unknown>) {
    if (!workflowUrl.includes('n8n')) {
      throw new Error('Invalid n8n workflow URL');
    }

    const response = await fetch(workflowUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error(`n8n workflow failed: ${response.statusText}`);
    }

    return await response.json();
  }
}

// Event Types
export const INTEGRATION_EVENTS = {
  LEAD_CREATED: 'lead_created',
  ORDER_PLACED: 'order_placed',
  PAYMENT_RECEIVED: 'payment_received',
  CUSTOMER_REGISTERED: 'customer_registered',
  INTERVIEW_SCHEDULED: 'interview_scheduled',
} as const;

export type IntegrationEvent = typeof INTEGRATION_EVENTS[keyof typeof INTEGRATION_EVENTS];