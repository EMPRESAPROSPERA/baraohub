import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { AxiosError } from 'axios';

/**
 * N8N Test Connection Service
 *
 * Tests connectivity to N8N instance and validates API credentials.
 * Supports both JWT (Public API) and REST API authentication modes.
 *
 * Moved from Supabase Edge Function `n8n-test-connection` to eliminate
 * vendor lock-in and centralize N8N integration logic in backend.
 */
@Injectable()
export class N8nTestService {
  private readonly logger = new Logger(N8nTestService.name);

  constructor(private readonly httpService: HttpService) {}

  /**
   * Test N8N connection
   *
   * @param url N8N base URL
   * @param apiKey API key (JWT or REST)
   * @param workflowId Optional workflow ID to test
   * @returns Test result with status and auth type
   */
  async testConnection(url: string, apiKey: string, workflowId?: string) {
    this.logger.debug(`Testing N8N connection: ${url}`);

    // Validate input
    if (!url || !apiKey) {
      throw new BadRequestException('URL and API key are required');
    }

    const baseUrl = url.replace(/\/$/, '');
    const isJwt = this.isJwtToken(apiKey);

    // Try primary auth mode
    let result = await this.attemptConnection(
      baseUrl,
      apiKey,
      workflowId,
      isJwt ? 'public' : 'rest',
    );

    // If primary failed, try fallback
    if (!result.success && this.shouldTryFallback(result)) {
      this.logger.debug('Primary auth failed, trying fallback mode');
      result = await this.attemptConnection(
        baseUrl,
        apiKey,
        workflowId,
        isJwt ? 'rest' : 'public',
      );
    }

    return result;
  }

  /**
   * Attempt connection with specific auth mode
   *
   * @param baseUrl N8N base URL
   * @param apiKey API key
   * @param workflowId Optional workflow ID
   * @param mode Auth mode: 'public' (JWT) or 'rest'
   * @returns Connection result
   */
  private async attemptConnection(
    baseUrl: string,
    apiKey: string,
    workflowId: string | undefined,
    mode: 'public' | 'rest',
  ) {
    try {
      const isPublic = mode === 'public';
      const endpoint = workflowId ? `/workflows/${workflowId}` : '/workflows';

      const testUrl = `${baseUrl}/${isPublic ? 'api/v1' : 'rest'}${endpoint}`;

      const headers = isPublic
        ? { Authorization: `Bearer ${apiKey}` }
        : { 'X-N8N-API-KEY': apiKey };

      this.logger.debug(`Attempting ${mode} auth to: ${testUrl}`);

      const response = await firstValueFrom(
        this.httpService.get(testUrl, { headers }),
      );

      const workflows = this.countWorkflows(response.data);

      return {
        success: true,
        message: 'Connection to N8N established successfully',
        status: response.status,
        authType: isPublic ? 'Public API (JWT)' : 'REST API',
        workflows,
      };
    } catch (error) {
      const axiosError = error as AxiosError;
      return {
        success: false,
        error: this.getErrorMessage(axiosError, mode),
        status: axiosError?.response?.status || 500,
        authType: mode === 'public' ? 'Public API (JWT)' : 'REST API',
        details: axiosError?.response?.data || axiosError?.message,
      };
    }
  }

  /**
   * Check if token looks like JWT
   *
   * @param apiKey API key to check
   * @returns True if looks like JWT (has 3 parts separated by dots)
   */
  private isJwtToken(apiKey: string): boolean {
    return apiKey.includes('.') && apiKey.split('.').length === 3;
  }

  /**
   * Determine if fallback auth mode should be tried
   *
   * @param result Previous connection attempt result
   * @returns True if fallback should be attempted
   */
  private shouldTryFallback(result: unknown): boolean {
    interface ConnectionResult {
      status?: number;
      details?: unknown;
    }

    const res = result as ConnectionResult;
    return (
      res.status === 401 ||
      (res.details &&
        /unauthorized|api.?key|jwt|header.*required/i.test(
          JSON.stringify(res.details),
        ))
    );
  }

  /**
   * Count workflows from response
   *
   * @param data Response data from N8N
   * @returns Number of workflows
   */
  private countWorkflows(data: unknown): number {
    if (Array.isArray(data)) {
      return data.length;
    }
    interface DataWithArray {
      data?: unknown[];
      id?: unknown;
    }

    const dataObj = data as DataWithArray;
    if (Array.isArray(dataObj?.data)) {
      return dataObj.data.length;
    }
    if (dataObj?.id) {
      return 1;
    }
    return 0;
  }

  /**
   * Get user-friendly error message
   *
   * @param error Axios error
   * @param mode Auth mode that failed
   * @returns Error message
   */
  private getErrorMessage(error: AxiosError, mode: 'public' | 'rest'): string {
    if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
      return 'Could not connect to the provided URL. Verify the URL is correct and accessible.';
    }

    if (error.response?.status === 401) {
      return mode === 'public'
        ? 'Invalid/expired JWT or Public API is disabled in N8N.'
        : 'Invalid/missing REST API key or REST API is disabled in N8N.';
    }

    if (error.response?.status === 404) {
      return 'N8N endpoint not found. Verify the URL and that the corresponding API is enabled.';
    }

    if (error.response?.status === 403) {
      return 'Access forbidden. Verify your API key has the correct permissions.';
    }

    return `Connection to N8N failed (${mode === 'public' ? 'Public API' : 'REST API'})`;
  }
}
