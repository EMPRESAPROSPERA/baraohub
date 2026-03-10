import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { AxiosRequestConfig } from 'axios';

/**
 * N8N Proxy Service
 *
 * Provides generic HTTP proxy for forwarding requests to N8N or other services.
 * Supports multiple content types including binary files (PDF, images).
 *
 * Moved from Supabase Edge Function `n8n-proxy-webhook` to eliminate
 * vendor lock-in and centralize N8N integration logic in backend.
 */
@Injectable()
export class N8nProxyService {
  private readonly logger = new Logger(N8nProxyService.name);

  constructor(private readonly httpService: HttpService) {}

  /**
   * Proxy HTTP request to N8N or external service
   *
   * @param webhookUrl Target URL
   * @param method HTTP method (default: POST)
   * @param headers Custom headers
   * @param body Request body
   * @returns Response data or binary content
   */
  async proxyRequest(
    webhookUrl: string,
    method: string = 'POST',
    headers?: Record<string, string>,
    body?: unknown,
  ) {
    this.logger.debug(`Proxying request to: ${webhookUrl}`);

    // Validate input
    if (!webhookUrl) {
      throw new BadRequestException('webhookUrl is required');
    }

    // Validate URL format
    try {
      new URL(webhookUrl);
    } catch {
      throw new BadRequestException('Invalid webhook URL format');
    }

    const config: AxiosRequestConfig = {
      method: method.toUpperCase(),
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
      responseType: 'arraybuffer', // Get response as buffer to handle binary data
    };

    if (body && !['GET', 'HEAD', 'DELETE'].includes(method.toUpperCase())) {
      config.data = body;
    }

    try {
      const response = await firstValueFrom(
        this.httpService.request({
          url: webhookUrl,
          ...config,
        }),
      );

      const contentType =
        response.headers['content-type'] || 'application/json';

      // Handle binary content (PDF, images, etc)
      if (this.isBinaryContent(contentType)) {
        this.logger.debug(`Returning binary content: ${contentType}`);
        return {
          status: response.status,
          headers: { 'content-type': contentType },
          data: response.data, // Will be arraybuffer
          isBinary: true,
        };
      }

      // Handle text/JSON content
      let responseData: unknown;
      try {
        const text = Buffer.from(response.data).toString('utf-8');
        responseData = JSON.parse(text);
      } catch {
        const text = Buffer.from(response.data).toString('utf-8');
        responseData = { text };
      }

      this.logger.debug(`Response received: ${response.status}`);
      return {
        status: response.status,
        headers: { 'content-type': contentType },
        data: responseData,
        isBinary: false,
      };
    } catch (error: unknown) {
      interface ProxyError {
        message?: string;
        code?: string;
        response?: {
          status?: number;
        };
      }

      const err = error as ProxyError;
      this.logger.error(`Proxy error: ${err.message || 'Unknown error'}`);

      let errorMessage = 'Proxy request failed';
      if (err.code === 'ECONNREFUSED') {
        errorMessage = 'Could not connect to webhook URL';
      } else if (err.code === 'ENOTFOUND') {
        errorMessage = 'Webhook URL not found';
      } else if (err.response?.status === 401) {
        errorMessage = 'Unauthorized - check API credentials';
      } else if (err.response?.status === 403) {
        errorMessage = 'Forbidden - access denied';
      } else if (err.response?.status === 404) {
        errorMessage = 'Webhook URL not found';
      } else if (err.response?.status === 429) {
        errorMessage = 'Rate limit exceeded';
      }

      throw new BadRequestException({
        error: errorMessage,
        details: err.message,
        status: err.response?.status || 500,
      });
    }
  }

  /**
   * Check if content type is binary
   *
   * @param contentType Content-Type header
   * @returns True if binary content
   */
  private isBinaryContent(contentType: string): boolean {
    const binaryTypes = [
      'application/pdf',
      'image/',
      'application/octet-stream',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument',
      'application/zip',
      'application/gzip',
    ];

    return binaryTypes.some((type) => contentType.toLowerCase().includes(type));
  }
}
