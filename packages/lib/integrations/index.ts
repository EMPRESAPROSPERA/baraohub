/**
 * Integration Adapters - Centralized external service integrations
 */

export interface WebhookPayload {
  event: string;
  data: unknown;
  timestamp: string;
  source: string;
}

export interface IntegrationConfig {
  apiKey?: string;
  baseUrl?: string;
  timeout?: number;
  retries?: number;
}

/**
 * Base Integration Adapter
 */
export abstract class BaseIntegrationAdapter {
  protected config: IntegrationConfig;

  constructor(config: IntegrationConfig) {
    this.config = {
      timeout: 30000,
      retries: 3,
      ...config,
    };
  }

  /**
   * Makes authenticated HTTP request
   * @param endpoint - API endpoint
   * @param options - Request options
   * @returns Promise with response data
   */
  protected async makeRequest(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<unknown> {
    const url = `${this.config.baseUrl}${endpoint}`;
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);

    try {
      const response = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.config.apiKey}`,
          ...options.headers,
        },
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`Integration request failed: ${response.statusText}`);
      }

      return response.json();
    } finally {
      clearTimeout(timeoutId);
    }
  }
}

/**
 * Evolution API Adapter - WhatsApp Integration
 */
export class EvolutionApiAdapter extends BaseIntegrationAdapter {
  /**
   * Sends WhatsApp message
   * @param to - Phone number
   * @param message - Message content
   * @returns Promise with send result
   */
  async sendMessage(to: string, message: string): Promise<unknown> {
    return this.makeRequest('/message/sendText', {
      method: 'POST',
      body: JSON.stringify({
        number: to,
        text: message,
      }),
    });
  }

  /**
   * Gets message status
   * @param messageId - Message ID
   * @returns Promise with message status
   */
  async getMessageStatus(messageId: string): Promise<unknown> {
    return this.makeRequest(`/message/${messageId}/status`);
  }
}

/**
 * Asaas Payment Adapter - Payment Processing
 */
export class AsaasAdapter extends BaseIntegrationAdapter {
  /**
   * Creates payment charge
   * @param paymentData - Payment information
   * @returns Promise with payment charge
   */
  async createCharge(paymentData: {
    customer: string;
    billingType: string;
    value: number;
    dueDate: string;
  }): Promise<unknown> {
    return this.makeRequest('/payments', {
      method: 'POST',
      body: JSON.stringify(paymentData),
    });
  }

  /**
   * Gets payment status
   * @param paymentId - Payment ID
   * @returns Promise with payment status
   */
  async getPaymentStatus(paymentId: string): Promise<unknown> {
    return this.makeRequest(`/payments/${paymentId}`);
  }
}

/**
 * N8N Workflow Adapter - Automation
 */
export class N8nAdapter extends BaseIntegrationAdapter {
  /**
   * Triggers workflow
   * @param workflowId - Workflow ID
   * @param data - Trigger data
   * @returns Promise with execution result
   */
  async triggerWorkflow(workflowId: string, data: unknown): Promise<unknown> {
    return this.makeRequest(`/webhooks/${workflowId}`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  /**
   * Gets workflow execution status
   * @param executionId - Execution ID
   * @returns Promise with execution status
   */
  async getExecutionStatus(executionId: string): Promise<unknown> {
    return this.makeRequest(`/executions/${executionId}`);
  }
}

/**
 * Integration Manager - Coordinates all integrations
 */
export class IntegrationManager {
  private static adapters = new Map<string, BaseIntegrationAdapter>();

  /**
   * Registers integration adapter
   * @param name - Integration name
   * @param adapter - Adapter instance
   */
  static registerAdapter(name: string, adapter: BaseIntegrationAdapter): void {
    this.adapters.set(name, adapter);
  }

  /**
   * Gets integration adapter
   * @param name - Integration name
   * @returns Adapter instance
   */
  static getAdapter<T extends BaseIntegrationAdapter>(name: string): T {
    const adapter = this.adapters.get(name);
    if (!adapter) {
      throw new Error(`Integration adapter '${name}' not found`);
    }
    return adapter as T;
  }

  /**
   * Processes webhook payload
   * @param payload - Webhook payload
   * @returns Promise with processing result
   */
  static async processWebhook(payload: WebhookPayload): Promise<void> {
    // Centralized webhook processing logic
    console.log(`Processing webhook: ${payload.event} from ${payload.source}`);
    
    // Route to appropriate handler based on event type
    switch (payload.event) {
      case 'payment.received':
        await this.handlePaymentReceived(payload.data);
        break;
      case 'message.received':
        await this.handleMessageReceived(payload.data);
        break;
      default:
        console.warn(`Unhandled webhook event: ${payload.event}`);
    }
  }

  private static async handlePaymentReceived(data: unknown): Promise<void> {
    // Update payment status in database
    // Trigger fulfillment workflow
    // Send confirmation messages
  }

  private static async handleMessageReceived(data: unknown): Promise<void> {
    // Process incoming message
    // Route to appropriate handler
    // Send auto-responses if needed
  }
}