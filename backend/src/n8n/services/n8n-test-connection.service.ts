import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import axios, { AxiosError } from 'axios';

/**
 * N8N Authentication Mode
 * - public: Uses Bearer JWT token (Public API)
 * - rest: Uses X-N8N-API-KEY header (REST API)
 */
type N8NAuthMode = 'public' | 'rest';

/**
 * N8N Connection Test DTO
 */
export interface N8NTestConnectionDto {
  url: string;
  apiKey: string;
  workflowId?: string;
}

/**
 * N8N Connection Result
 */
export interface N8NConnectionResult {
  success: boolean;
  message?: string;
  error?: string;
  status: number;
  authType?: string;
  authTypeTried?: string[];
  workflows?: number;
  details?: string;
}

@Injectable()
export class N8nTestConnectionService {
  /**
   * Test N8N instance connectivity
   *
   * Attempts to connect to N8N instance using provided credentials.
   * Implements intelligent fallback logic to detect correct authentication mode.
   *
   * @param payload - N8N connection test payload
   * @returns Connection test result
   * @throws BadRequestException - Missing required fields
   * @throws UnauthorizedException - Invalid credentials
   * @throws InternalServerErrorException - Connection failed
   */
  async testConnection(
    payload: N8NTestConnectionDto,
  ): Promise<N8NConnectionResult> {
    // Validate input
    if (!payload.url || !payload.apiKey) {
      throw new BadRequestException('URL e API Key são obrigatórios');
    }

    const baseUrl = String(payload.url).replace(/\/$/, '');
    const { apiKey, workflowId } = payload;

    try {
      // Detect authentication type based on API key format
      // JWT tokens have 3 parts separated by dots: header.payload.signature
      const looksLikeJwt =
        apiKey.includes('.') && apiKey.split('.').length === 3;
      const primaryMode: N8NAuthMode = looksLikeJwt ? 'public' : 'rest';
      const secondaryMode: N8NAuthMode =
        primaryMode === 'public' ? 'rest' : 'public';

      // Try primary authentication mode
      const result = await this.attemptConnection(
        baseUrl,
        apiKey,
        primaryMode,
        workflowId,
      );

      // Check if we should fallback to secondary mode
      if (!result.success && this.shouldFallback(result)) {
        console.log('Primary auth mode failed, attempting fallback');

        // Try secondary authentication mode
        const fallbackResult = await this.attemptConnection(
          baseUrl,
          apiKey,
          secondaryMode,
          workflowId,
        );

        if (fallbackResult.success) {
          return {
            success: true,
            message: 'Conexão com N8N estabelecida (fallback)',
            status: fallbackResult.statusCode,
            authType: this.getAuthTypeLabel(secondaryMode),
            workflows: fallbackResult.workflows,
          };
        }

        // Both attempts failed
        return {
          success: false,
          error: this.getErrorMessage(
            fallbackResult.statusCode,
            secondaryMode,
            workflowId,
          ),
          status: fallbackResult.statusCode,
          authTypeTried: [
            this.getAuthTypeLabel(primaryMode),
            this.getAuthTypeLabel(secondaryMode),
          ],
          details: fallbackResult.details,
        };
      }

      // Primary mode worked or no fallback needed
      if (result.success) {
        return {
          success: true,
          message: 'Conexão com N8N estabelecida com sucesso',
          status: result.statusCode,
          authType: this.getAuthTypeLabel(primaryMode),
          workflows: result.workflows,
        };
      }

      // Primary mode failed (no fallback)
      return {
        success: false,
        error: this.getErrorMessage(result.statusCode, primaryMode, workflowId),
        status: result.statusCode,
        authType: this.getAuthTypeLabel(primaryMode),
        details: result.details,
      };
    } catch (error) {
      console.error('Error testing N8N connection:', error);

      if (error instanceof AxiosError) {
        if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
          throw new InternalServerErrorException(
            'Não foi possível conectar com a URL fornecida. Verifique se a URL está correta e acessível.',
          );
        }
        if (error.response?.status === 401) {
          throw new UnauthorizedException('Credenciais N8N inválidas');
        }
      }

      throw new InternalServerErrorException(
        error instanceof Error
          ? error.message
          : 'Erro desconhecido ao testar conexão N8N',
      );
    }
  }

  /**
   * Attempt to connect using specific auth mode
   */
  private async attemptConnection(
    baseUrl: string,
    apiKey: string,
    mode: N8NAuthMode,
    workflowId?: string,
  ): Promise<{
    success: boolean;
    statusCode: number;
    workflows?: number;
    details?: string;
  }> {
    const testUrl = this.buildTestUrl(baseUrl, mode, workflowId);
    const headers = this.buildHeaders(apiKey, mode);

    try {
      console.log(`Testing N8N connection (${mode}):`, { url: testUrl });

      const response = await axios.get(testUrl, { headers, timeout: 10000 });

      const workflows = this.extractWorkflowCount(response.data);

      return {
        success: true,
        statusCode: response.status,
        workflows,
      };
    } catch (error) {
      if (error instanceof AxiosError) {
        const details = this.extractErrorDetails(error);
        return {
          success: false,
          statusCode: error.response?.status || 500,
          details,
        };
      }

      // Non-axios error
      return {
        success: false,
        statusCode: 500,
        details: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Build N8N test endpoint URL
   */
  private buildTestUrl(
    baseUrl: string,
    mode: N8NAuthMode,
    workflowId?: string,
  ): string {
    if (mode === 'public') {
      return workflowId
        ? `${baseUrl}/api/v1/workflows/${workflowId}`
        : `${baseUrl}/api/v1/workflows`;
    } else {
      return workflowId
        ? `${baseUrl}/rest/workflows/${workflowId}`
        : `${baseUrl}/rest/workflows`;
    }
  }

  /**
   * Build request headers for N8N API
   */
  private buildHeaders(
    apiKey: string,
    mode: N8NAuthMode,
  ): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (mode === 'public') {
      headers['Authorization'] = `Bearer ${apiKey}`;
    } else {
      headers['X-N8N-API-KEY'] = apiKey;
    }

    return headers;
  }

  /**
   * Determine if fallback should be attempted
   */
  private shouldFallback(result: {
    statusCode: number;
    details?: string;
  }): boolean {
    if (result.statusCode === 401) return true;

    const details = result.details?.toLowerCase() || '';
    return /unauthorized|api.?key|header required|jwt/i.test(details);
  }

  /**
   * Extract human-readable error details from response
   */
  private extractErrorDetails(error: AxiosError): string {
    if (error.response?.data) {
      if (typeof error.response.data === 'string') {
        return error.response.data;
      }
      if (typeof error.response.data === 'object') {
        return JSON.stringify(error.response.data);
      }
    }

    return `HTTP ${error.response?.status}: ${error.message}`;
  }

  /**
   * Extract workflow count from API response
   */
  private extractWorkflowCount(data: unknown): number {
    if (Array.isArray(data)) {
      return data.length;
    }

    if (data && typeof data === 'object') {
      if (Array.isArray(data.data)) {
        return data.data.length;
      }
      if (data.id) {
        return 1;
      }
    }

    return 0;
  }

  /**
   * Get human-readable auth type label
   */
  private getAuthTypeLabel(mode: N8NAuthMode): string {
    return mode === 'public' ? 'Public API (JWT)' : 'REST API';
  }

  /**
   * Get error message based on status code and auth mode
   */
  private getErrorMessage(
    statusCode: number,
    mode: N8NAuthMode,
    workflowId?: string,
  ): string {
    if (statusCode === 401) {
      if (mode === 'public') {
        return 'JWT inválido/expirado ou Public API desativada no N8N.';
      }
      return 'REST API Key ausente/inválida ou REST API desativada no N8N.';
    }

    if (statusCode === 404) {
      if (workflowId) {
        return 'Workflow não encontrado';
      }
      return 'Endpoint N8N não encontrado (verifique a URL e se a API correspondente está habilitada).';
    }

    return `Falha na conexão com N8N (${this.getAuthTypeLabel(mode)})`;
  }
}
