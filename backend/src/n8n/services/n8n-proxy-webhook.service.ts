import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import axios, { AxiosError } from 'axios';

/**
 * N8N Webhook Proxy DTO
 */
export interface N8NProxyWebhookDto {
  webhookUrl: string;
  method?: string;
  headers?: Record<string, string>;
  body?: unknown;
}

/**
 * N8N Proxy Response
 */
export interface N8NProxyResponse {
  status: number;
  data: unknown;
  contentType: string;
  isFile: boolean;
}

@Injectable()
export class N8nProxyWebhookService {
  /**
   * Proxy webhook request to N8N
   *
   * Forwards HTTP requests to N8N webhooks with support for:
   * - Custom HTTP methods (GET, POST, PUT, PATCH, DELETE)
   * - Custom headers
   * - Request body payload
   * - Binary file responses (PDF, images, etc.)
   * - JSON/text responses
   *
   * @param payload - Proxy request payload
   * @returns Response from N8N webhook
   * @throws BadRequestException - Missing webhookUrl
   * @throws InternalServerErrorException - Connection failed
   */
  async proxyWebhook(payload: N8NProxyWebhookDto): Promise<N8NProxyResponse> {
    // Validate input
    if (!payload.webhookUrl) {
      throw new BadRequestException('webhookUrl é obrigatório');
    }

    const { webhookUrl, method = 'POST', headers = {}, body } = payload;

    try {
      console.log(`Proxying webhook request to: ${webhookUrl}`);
      console.log(`Method: ${method}`);

      // Build request configuration
      const config = {
        method,
        url: webhookUrl,
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        data: body,
        timeout: 60000, // 60 second timeout for external webhooks
        responseType: 'arraybuffer' as const, // Always get buffer to handle both binary and text
        validateStatus: () => true, // Don't throw on any status code
      };

      // Make the request
      const response = await axios(config);
      const contentType =
        response.headers['content-type'] || 'application/json';

      // Check if response is a file (binary)
      if (this.isFileResponse(contentType)) {
        return {
          status: response.status,
          data: response.data, // Buffer/ArrayBuffer
          contentType,
          isFile: true,
        };
      }

      // Handle text/JSON response
      const responseText = this.bufferToString(response.data);
      let responseData: unknown;

      try {
        responseData = JSON.parse(responseText);
      } catch {
        // If JSON parse fails, return as plain text
        responseData = { text: responseText };
      }

      return {
        status: response.status,
        data: responseData,
        contentType,
        isFile: false,
      };
    } catch (error) {
      console.error('Webhook proxy error:', error);

      if (error instanceof AxiosError) {
        if (error.code === 'ENOTFOUND') {
          throw new InternalServerErrorException(
            'N8N webhook URL não encontrado. Verifique a URL.',
          );
        }
        if (error.code === 'ECONNREFUSED') {
          throw new InternalServerErrorException(
            'Conexão recusada com N8N. Verifique se N8N está acessível.',
          );
        }
        if (error.code === 'ECONNABORTED') {
          throw new InternalServerErrorException(
            'Timeout ao conectar com N8N webhook (60s)',
          );
        }
      }

      if (error instanceof Error) {
        throw new InternalServerErrorException(
          `Erro ao proxiar webhook: ${error.message}`,
        );
      }

      throw new InternalServerErrorException(
        'Erro desconhecido ao proxiar webhook',
      );
    }
  }

  /**
   * Proxy webhook request and return raw response
   *
   * Alternative method that returns axios response for full control.
   * Useful for streaming or advanced response handling.
   *
   * @param payload - Proxy request payload
   * @returns Axios response
   */
  async proxyWebhookRaw(payload: N8NProxyWebhookDto): Promise<unknown> {
    if (!payload.webhookUrl) {
      throw new BadRequestException('webhookUrl é obrigatório');
    }

    const { webhookUrl, method = 'POST', headers = {}, body } = payload;

    try {
      const response = await axios({
        method,
        url: webhookUrl,
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        data: body,
        timeout: 60000,
        validateStatus: () => true,
      });

      return response;
    } catch (error) {
      console.error('Webhook proxy error:', error);
      throw new InternalServerErrorException(
        `Erro ao proxiar webhook: ${
          error instanceof Error ? error.message : 'Erro desconhecido'
        }`,
      );
    }
  }

  /**
   * Check if response is a file based on content type
   */
  private isFileResponse(contentType: string): boolean {
    const fileContentTypes = [
      'application/pdf',
      'image/',
      'application/octet-stream',
      'application/zip',
      'application/x-zip-compressed',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument',
      'video/',
      'audio/',
    ];

    return fileContentTypes.some((type) => contentType.includes(type));
  }

  /**
   * Convert buffer to string
   */
  private bufferToString(buffer: unknown): string {
    if (buffer instanceof ArrayBuffer) {
      return new TextDecoder().decode(buffer);
    }
    if (buffer instanceof Uint8Array) {
      return new TextDecoder().decode(buffer);
    }
    if (Buffer.isBuffer(buffer)) {
      return buffer.toString('utf-8');
    }
    if (typeof buffer === 'string') {
      return buffer;
    }
    return '';
  }

  /**
   * Validate webhook URL format
   */
  validateWebhookUrl(url: string): boolean {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Build request headers with authentication
   */
  buildHeaders(
    customHeaders?: Record<string, string>,
    apiKey?: string,
    bearerToken?: string,
  ): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...customHeaders,
    };

    if (apiKey) {
      headers['X-API-Key'] = apiKey;
    }

    if (bearerToken) {
      headers['Authorization'] = `Bearer ${bearerToken}`;
    }

    return headers;
  }

  /**
   * Create proxy URL with query parameters
   */
  buildProxyUrl(baseUrl: string, params?: Record<string, string>): string {
    if (!params || Object.keys(params).length === 0) {
      return baseUrl;
    }

    const url = new URL(baseUrl);
    Object.entries(params).forEach(([key, value]) => {
      url.searchParams.append(key, value);
    });

    return url.toString();
  }
}
