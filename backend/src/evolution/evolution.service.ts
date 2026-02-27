import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import axiosRetry from 'axios-retry';

@Injectable()
export class EvolutionService {
  private readonly logger = new Logger(EvolutionService.name);
  private readonly baseUrl: string;
  private readonly apiKey: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.baseUrl = this.configService.get<string>('EVOLUTION_API_URL') || '';
    this.apiKey = this.configService.get<string>('EVOLUTION_API_KEY') || '';

    // Configure resilient retries
    axiosRetry(this.httpService.axiosRef, {
      retries: 3,
      retryDelay: axiosRetry.exponentialDelay,
      retryCondition: (error) => {
        return (
          axiosRetry.isNetworkOrIdempotentRequestError(error) ||
          error.response?.status === 429
        );
      },
    });
  }

  async getInstances() {
    try {
      this.logger.log('Fetching instances from Evolution API');
      const response = await firstValueFrom(
        this.httpService.get(`${this.baseUrl}/instance/fetchInstances`, {
          headers: {
            apikey: this.apiKey,
          },
        }),
      );
      return response.data;
    } catch (error) {
      this.logger.error('Failed to fetch instances', error);
      throw error;
    }
  }

  async getInstanceStatus(instanceName: string) {
    try {
      const response = await firstValueFrom(
        this.httpService.get(
          `${this.baseUrl}/instance/connectionState/${instanceName}`,
          {
            headers: {
              apikey: this.apiKey,
            },
          },
        ),
      );
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to get status for ${instanceName}`, error);
      throw error;
    }
  }

  async createInstance(instanceName: string, webhookUrl?: string) {
    try {
      this.logger.log(`Creating instance: ${instanceName}`);
      const payload = {
        instanceName,
        integration: 'WHATSAPP-BAILEYS',
        token: this.apiKey, // Using global key for now, as per frontend logic
        webhook_url: webhookUrl,
        webhook_by_events: true,
        events: [
          'APPLICATION_STARTUP',
          'QRCODE_UPDATED',
          'CONNECTION_UPDATE',
          'MESSAGES_UPSERT',
          'MESSAGES_UPDATE',
        ],
      };

      const response = await firstValueFrom(
        this.httpService.post(`${this.baseUrl}/instance/create`, payload, {
          headers: {
            apikey: this.apiKey,
          },
        }),
      );
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to create instance ${instanceName}`, error);
      throw error;
    }
  }

  async deleteInstance(instanceName: string) {
    try {
      this.logger.log(`Deleting instance: ${instanceName}`);
      const response = await firstValueFrom(
        this.httpService.delete(
          `${this.baseUrl}/instance/delete/${instanceName}`,
          {
            headers: {
              apikey: this.apiKey,
            },
          },
        ),
      );
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to delete instance ${instanceName}`, error);
      throw error;
    }
  }

  /**
   * Generic proxy to Evolution API
   *
   * Flexible proxy that maps common actions to Evolution API endpoints
   * or forwards direct paths.
   *
   * Action Mapping:
   * - find-chats → /chat/findChats/{instance}
   * - find-messages → /chat/findMessages/{instance}
   * - find-contacts → /chat/findContacts/{instance}
   * - find-status → /chat/findStatus/{instance}
   * - fetch-profile-picture → /chat/fetchProfilePicture/{instance}
   * - connection-state → /instance/connectionState/{instance}
   * - fetch-instances → /instance/fetchInstances
   * - set-settings → /settings/set/{instance}
   * - set-webhook → /webhook/set/{instance}
   * - find-settings → /settings/find/{instance}
   * - find-webhook → /webhook/find/{instance}
   *
   * @param action Action to perform (optional if path provided)
   * @param instance Instance name (required for action-based routing)
   * @param method HTTP method (GET, POST, PUT, DELETE, PATCH)
   * @param path Direct API path (overrides action mapping)
   * @param payload Request payload for POST/PUT/PATCH
   * @returns Response from Evolution API
   */
  async proxyRequest(
    action?: string,
    instance?: string,
    method: string = 'GET',
    path?: string,
    payload?: unknown,
  ) {
    try {
      let endpoint = '';

      // 1. If direct path provided, use it
      if (path) {
        endpoint = path.startsWith('/') ? path : `/${path}`;
      } else if (action) {
        // 2. Map action to endpoint
        const actionMap: Record<string, string> = {
          'find-chats': `/chat/findChats/${instance}`,
          'find-messages': `/chat/findMessages/${instance}`,
          'find-contacts': `/chat/findContacts/${instance}`,
          'find-status': `/chat/findStatus/${instance}`,
          'fetch-profile-picture': `/chat/fetchProfilePicture/${instance}`,
          'connection-state': `/instance/connectionState/${instance}`,
          'fetch-instances': `/instance/fetchInstances`,
          'set-settings': `/settings/set/${instance}`,
          'set-webhook': `/webhook/set/${instance}`,
          'find-settings': `/settings/find/${instance}`,
          'find-webhook': `/webhook/find/${instance}`,
        };

        endpoint = actionMap[action];
        if (!endpoint) {
          throw new Error(`Unsupported action: ${action}`);
        }
      } else {
        throw new Error('Either action or path is required');
      }

      const apiUrl = `${this.baseUrl}${endpoint}`;
      this.logger.log(`Proxying request: ${method} ${apiUrl}`);

      const httpMethod = method.toUpperCase();
      let response;

      const headers = {
        apikey: this.apiKey,
        'Content-Type': 'application/json',
      };

      if (httpMethod === 'GET') {
        response = await firstValueFrom(
          this.httpService.get(apiUrl, { headers }),
        );
      } else if (httpMethod === 'POST') {
        response = await firstValueFrom(
          this.httpService.post(apiUrl, payload || {}, { headers }),
        );
      } else if (httpMethod === 'PUT') {
        response = await firstValueFrom(
          this.httpService.put(apiUrl, payload || {}, { headers }),
        );
      } else if (httpMethod === 'DELETE') {
        response = await firstValueFrom(
          this.httpService.delete(apiUrl, { headers }),
        );
      } else if (httpMethod === 'PATCH') {
        response = await firstValueFrom(
          this.httpService.patch(apiUrl, payload || {}, { headers }),
        );
      } else {
        throw new Error(`Unsupported HTTP method: ${httpMethod}`);
      }

      this.logger.log(`Proxy response: ${response.status}`);
      return response.data;
    } catch (error) {
      this.logger.error(`Proxy error: ${error.message}`);
      throw error;
    }
  }
}
