import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { N8nTestService } from './services/n8n-test.service';
import { N8nProxyService } from './services/n8n-proxy.service';
import { EvolutionProxyService } from './services/evolution-proxy.service';

/**
 * N8N Integration Controller
 *
 * Exposes N8N integration endpoints for testing connections,
 * proxying requests to N8N and Evolution API.
 *
 * APIs refactored from Supabase Edge Functions:
 * - n8n-test-connection
 * - n8n-proxy-webhook
 * - evo-proxy
 */
@ApiTags('N8N Integration')
@Controller('api/n8n')
export class N8nController {
  constructor(
    private readonly n8nTestService: N8nTestService,
    private readonly n8nProxyService: N8nProxyService,
    private readonly evolutionProxyService: EvolutionProxyService
  ) {}

  /**
   * Test N8N connection
   *
   * Tests connectivity to an N8N instance and validates API credentials.
   * Supports both JWT (Public API) and REST API authentication modes.
   *
   * @param dto Test connection request
   * @returns Connection test result
   */
  @Post('test')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Test N8N connection' })
  @ApiResponse({ status: 200, description: 'Connection test successful' })
  @ApiResponse({ status: 400, description: 'Invalid request or connection failed' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async testConnection(
    @Body()
    dto: {
      url: string;
      apiKey: string;
      workflowId?: string;
    }
  ) {
    const result = await this.n8nTestService.testConnection(
      dto.url,
      dto.apiKey,
      dto.workflowId
    );
    return result;
  }

  /**
   * Proxy request to N8N
   *
   * Forward HTTP requests to N8N webhooks or APIs.
   * Supports JSON and binary responses.
   *
   * @param dto Proxy request
   * @returns Response from N8N
   */
  @Post('proxy')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Proxy request to N8N' })
  @ApiResponse({
    status: 200,
    description: 'Request proxied successfully',
    schema: {
      properties: {
        status: { type: 'number' },
        data: { type: 'object' },
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Invalid request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async proxyN8n(
    @Body()
    dto: {
      webhookUrl: string;
      method?: string;
      headers?: Record<string, string>;
      body?: any;
    }
  ) {
    const result = await this.n8nProxyService.proxyRequest(
      dto.webhookUrl,
      dto.method,
      dto.headers,
      dto.body
    );
    return result;
  }

  /**
   * Proxy request to Evolution API
   *
   * Forward requests to Evolution API (WhatsApp integration).
   * Maps common actions to Evolution endpoints.
   *
   * @param dto Proxy request
   * @returns Response from Evolution API
   */
  @Post('evolution')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Proxy request to Evolution API' })
  @ApiResponse({
    status: 200,
    description: 'Request proxied successfully',
    schema: {
      properties: {
        success: { type: 'boolean' },
        data: { type: 'object' },
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Invalid request or action' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async proxyEvolution(
    @Body()
    dto: {
      action: string;
      instance: string;
      method?: string;
      payload?: any;
    }
  ) {
    const result = await this.evolutionProxyService.proxyAction(
      dto.action,
      dto.instance,
      dto.method,
      dto.payload
    );
    return result;
  }
}
