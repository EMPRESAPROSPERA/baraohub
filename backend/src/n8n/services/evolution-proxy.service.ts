import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';

/**
 * Evolution Proxy Service
 *
 * Provides proxy interface for Evolution API (WhatsApp integration).
 * Maps common actions to Evolution API endpoints.
 * Securely manages API credentials via environment variables.
 *
 * Moved from Supabase Edge Function `evo-proxy` to eliminate:
 * - Vendor lock-in
 * - Hardcoded credentials (security issue in original)
 * - Centralize Evolution integration in backend
 */
@Injectable()
export class EvolutionProxyService {
  private readonly logger = new Logger(EvolutionProxyService.name);
  private readonly evolutionApiUrl: string;
  private readonly evolutionApiKey: string;

  private readonly actionMap = {
    'find-chats': (instance: string) => `/chat/findChats/${instance}`,
    'find-messages': (instance: string) => `/chat/findMessages/${instance}`,
    'find-contacts': (instance: string) => `/chat/findContacts/${instance}`,
    'find-status': (instance: string) => `/chat/findStatus/${instance}`,
    'fetch-profile-picture': (instance: string) =>
      `/chat/fetchProfilePicture/${instance}`,
    'connection-state': (instance: string) =>
      `/instance/connectionState/${instance}`,
    'fetch-instances': () => '/instance/fetchInstances',
    'set-settings': (instance: string) => `/settings/set/${instance}`,
    'set-webhook': (instance: string) => `/webhook/set/${instance}`,
    'find-settings': (instance: string) => `/settings/find/${instance}`,
    'find-webhook': (instance: string) => `/webhook/find/${instance}`,
  };

  constructor(
    private readonly configService: ConfigService,
    private readonly httpService: HttpService,
  ) {
    this.evolutionApiUrl = this.configService.get<string>(
      'EVOLUTION_API_URL',
      'https://api.chatprospero.com.br',
    );
    this.evolutionApiKey = this.configService.get<string>(
      'EVOLUTION_API_KEY',
      '',
    );

    if (!this.evolutionApiKey) {
      this.logger.warn(
        'EVOLUTION_API_KEY not configured - Evolution API calls will fail',
      );
    }
  }

  /**
   * Proxy request to Evolution API
   *
   * @param action Predefined action (find-chats, find-messages, etc)
   * @param instance Instance ID
   * @param method HTTP method (default: GET)
   * @param payload Request body
   * @returns Response from Evolution API
   */
  async proxyAction(
    action: string,
    instance: string,
    method: string = 'GET',
    payload?: unknown,
  ) {
    this.logger.debug(`Evolution action: ${action} instance=${instance}`);

    // Validate credentials
    if (!this.evolutionApiKey) {
      throw new InternalServerErrorException(
        'Evolution API key not configured',
      );
    }

    // Get endpoint from action map
    const getEndpoint = this.actionMap[action as keyof typeof this.actionMap];
    if (!getEndpoint) {
      throw new BadRequestException(
        `Unsupported action: ${action}. Supported actions: ${Object.keys(
          this.actionMap,
        ).join(', ')}`,
      );
    }

    const endpoint = getEndpoint(instance);
    const url = `${this.evolutionApiUrl}${endpoint}`;

    return this.executeRequest(url, method, payload);
  }

  /**
   * Proxy raw request to Evolution API
   *
   * @param path API path
   * @param method HTTP method (default: GET)
   * @param payload Request body
   * @returns Response from Evolution API
   */
  async proxyPath(path: string, method: string = 'GET', payload?: unknown) {
    this.logger.debug(`Evolution path: ${method} ${path}`);

    if (!this.evolutionApiKey) {
      throw new InternalServerErrorException(
        'Evolution API key not configured',
      );
    }

    const url = `${this.evolutionApiUrl}${path.startsWith('/') ? path : '/' + path}`;
    return this.executeRequest(url, method, payload);
  }

  /**
   * Execute HTTP request to Evolution API
   *
   * @param url Full API URL
   * @param method HTTP method
   * @param payload Request body
   * @returns Response data
   */
  private async executeRequest(url: string, method: string, payload?: unknown) {
    try {
      interface RequestConfig {
        method: string;
        headers: {
          'Content-Type': string;
          apikey: string;
        };
        data?: unknown;
      }

      const config: RequestConfig = {
        method: method.toUpperCase(),
        headers: {
          'Content-Type': 'application/json',
          apikey: this.evolutionApiKey,
        },
      };

      if (!['GET', 'HEAD', 'DELETE'].includes(method.toUpperCase())) {
        config.data = payload;
      }

      this.logger.debug(`Forwarding to: ${url} (${method})`);

      const response = await firstValueFrom(
        this.httpService.request({
          url,
          ...config,
        }),
      );

      const contentType =
        response.headers['content-type'] || 'application/json';

      let responseData = response.data;

      // Try to parse JSON if response is string
      if (typeof responseData === 'string') {
        try {
          responseData = JSON.parse(responseData);
        } catch {
          responseData = { text: responseData };
        }
      }

      this.logger.debug(`Evolution response: ${response.status}`);

      return {
        success: true,
        status: response.status,
        data: responseData,
      };
    } catch (error: unknown) {
      interface EvolutionError {
        message?: string;
        code?: string;
        response?: {
          status?: number;
          data?: unknown;
        };
      }

      const err = error as EvolutionError;
      this.logger.error(`Evolution API error: ${err.message || 'Unknown error'}`);

      const statusCode = err.response?.status || 500;
      let errorMessage = 'Evolution API request failed';

      if (err.code === 'ECONNREFUSED') {
        errorMessage = 'Could not connect to Evolution API';
      } else if (err.code === 'ENOTFOUND') {
        errorMessage = 'Evolution API URL not found';
      } else if (statusCode === 401) {
        errorMessage = 'Invalid API key for Evolution API';
      } else if (statusCode === 403) {
        errorMessage = 'Access forbidden to Evolution API';
      } else if (statusCode === 404) {
        errorMessage = 'Evolution API endpoint not found';
      } else if (statusCode === 429) {
        errorMessage = 'Evolution API rate limit exceeded';
      }

      throw new BadRequestException({
        error: errorMessage,
        details: err.response?.data || err.message,
        status: statusCode,
      });
    }
  }
}
