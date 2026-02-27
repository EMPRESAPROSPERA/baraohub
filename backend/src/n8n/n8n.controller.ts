import { Body, Controller, Headers, Post, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { N8nTestConnectionService } from './services/n8n-test-connection.service';
import { N8nProxyService } from './services/n8n-proxy.service';
import { N8nProxyWebhookService } from './services/n8n-proxy-webhook.service';
import { EvolutionProxyService } from './services/evolution-proxy.service';
import { N8nWebhookService } from './services/n8n-webhook.service';
import { N8nMessageWebhookService } from './services/n8n-message-webhook.service';
import {
  MessagePayloadDto,
  MessageWebhookResponseDto,
  ProxyN8NWebhookDto,
  ProxyN8NWebhookResponseDto,
  TestN8NConnectionDto,
  TestN8NConnectionResponseDto,
  WebhookMessageDto,
  WebhookResponseDto,
} from './dto/webhook-message.dto';

/**
 * N8N Integration Controller
 *
 * Exposes N8N integration endpoints for:
 * - Testing N8N connections
 * - Proxying requests to N8N and Evolution API
 * - Processing WhatsApp webhooks from N8N
 *
 * APIs refactored from Supabase Edge Functions:
 * - n8n-test-connection
 * - n8n-proxy-webhook
 * - evo-proxy
 * - n8n-webhook
 * - n8n-message-webhook
 */
@ApiTags('N8N Integration')
@Controller('api/n8n')
export class N8nController {
  constructor(
    private readonly n8nTestConnectionService: N8nTestConnectionService,
    private readonly n8nProxyService: N8nProxyService,
    private readonly n8nProxyWebhookService: N8nProxyWebhookService,
    private readonly evolutionProxyService: EvolutionProxyService,
    private readonly n8nWebhookService: N8nWebhookService,
    private readonly n8nMessageWebhookService: N8nMessageWebhookService,
  ) {}

  /**
   * Test N8N connection
   *
   * Tests connectivity to an N8N instance and validates API credentials.
   * Supports both JWT (Public API) and REST API authentication modes.
   * Automatically detects the correct authentication method.
   *
   * @param dto Test connection request (url, apiKey, optional workflowId)
   * @returns Connection test result with status, auth type, and workflow count
   * @throws BadRequestException - Missing required fields
   * @throws UnauthorizedException - Invalid credentials
   * @throws InternalServerErrorException - Connection failed
   */
  @Post('test-connection')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Test N8N connection' })
  @ApiResponse({
    status: 200,
    description: 'Connection test successful',
    type: TestN8NConnectionResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid request (missing url or apiKey)',
  })
  @ApiResponse({ status: 401, description: 'Invalid N8N credentials' })
  @ApiResponse({ status: 500, description: 'Connection failed' })
  async testConnection(
    @Body() dto: TestN8NConnectionDto,
  ): Promise<TestN8NConnectionResponseDto> {
    const result = await this.n8nTestConnectionService.testConnection(dto);
    return result;
  }

  /**
   * Proxy request to N8N webhook
   *
   * Forward HTTP requests to N8N webhooks or APIs.
   * Supports all HTTP methods and handles both JSON and binary responses.
   *
   * Features:
   * - Custom HTTP methods (GET, POST, PUT, PATCH, DELETE)
   * - Custom headers support
   * - Binary file responses (PDF, images, etc.)
   * - JSON/text response parsing
   * - 60-second timeout for long-running webhooks
   *
   * @param dto Proxy webhook request
   * @returns Response from N8N webhook
   * @throws BadRequestException - Missing webhookUrl
   * @throws InternalServerErrorException - Connection failed
   */
  @Post('proxy-webhook')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Proxy webhook request to N8N' })
  @ApiResponse({
    status: 200,
    description: 'Webhook request proxied successfully',
    type: ProxyN8NWebhookResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid request (missing webhookUrl)',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 500, description: 'Proxy failed' })
  async proxyWebhook(
    @Body() dto: ProxyN8NWebhookDto,
  ): Promise<ProxyN8NWebhookResponseDto> {
    const result = await this.n8nProxyWebhookService.proxyWebhook(dto);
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
      payload?: unknown;
    },
  ) {
    const result = await this.evolutionProxyService.proxyAction(
      dto.action,
      dto.instance,
      dto.method,
      dto.payload,
    );
    return result;
  }

  /**
   * Process WhatsApp webhook from N8N
   *
   * Handles incoming and outgoing WhatsApp messages via N8N.
   * Automatically creates commercial leads and conversations.
   *
   * **Inbound (direction='in')**: WhatsApp → Sistema
   * - Finds or creates commercial lead by phone
   * - Finds or creates conversation
   * - Saves message
   *
   * **Outbound (direction='out')**: Sistema → WhatsApp
   * - Finds conversation
   * - Saves message as outbound
   * - Updates response timestamps
   *
   * @param dto Webhook message data
   * @returns Webhook response with lead_id and conversation_id
   */
  @Post('webhook')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Process WhatsApp webhook from N8N' })
  @ApiResponse({
    status: 200,
    description: 'Webhook processed successfully',
    type: WebhookResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid request or missing fields',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  async processWebhook(
    @Body() dto: WebhookMessageDto,
  ): Promise<WebhookResponseDto> {
    return this.n8nWebhookService.processWebhookMessage(dto);
  }

  /**
   * Process detailed message webhook from N8N
   *
   * Handles message processing with support for multiple types:
   * - Text messages
   * - Audio messages (with optional transcription)
   * - Image messages (with media URLs)
   * - Document messages
   *
   * **Features**:
   * - Automatic conversation creation if needed
   * - Content processing based on message type
   * - Auto-response generation for specific types (e.g., audio)
   * - N8N automation triggering for inbound messages
   * - Multi-tenant isolation via company_id header
   *
   * **Inbound Processing**:
   * 1. Receives message payload
   * 2. Creates conversation if needed
   * 3. Processes content (transcription, media URLs, etc.)
   * 4. Saves message with metadata
   * 5. Triggers N8N automation webhook
   * 6. Sends auto-response for audio messages
   *
   * @param dto Message payload
   * @param companyId Optional company ID from header for multi-tenant isolation
   * @returns Response with message_id and processed type
   */
  @Post('message-webhook')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Process detailed message webhook from N8N' })
  @ApiResponse({
    status: 200,
    description: 'Message webhook processed successfully',
    type: MessageWebhookResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid request or missing fields',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  async processMessageWebhook(
    @Body() dto: MessagePayloadDto,
    @Headers('company-id') companyId?: string,
  ): Promise<MessageWebhookResponseDto> {
    return this.n8nMessageWebhookService.processMessageWebhook(dto, companyId);
  }
}
