import { ApiProperty } from '@nestjs/swagger';
import {
  IsEnum,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';

/**
 * Message direction enum
 */
export enum MessageDirection {
  IN = 'in', // WhatsApp → Sistema
  OUT = 'out', // Sistema → WhatsApp
}

/**
 * Message type enum
 */
export enum MessageType {
  TEXT = 'text',
  IMAGE = 'image',
  AUDIO = 'audio',
  VIDEO = 'video',
  DOCUMENT = 'document',
}

/**
 * Author role enum
 */
export enum AuthorRole {
  CUSTOMER = 'customer',
  AGENT = 'agent',
}

/**
 * Webhook message DTO for N8N integration
 *
 * Handles incoming/outgoing WhatsApp messages via N8N webhook.
 * Automatically creates leads and conversations as needed.
 *
 * @example
 * // Inbound message (WhatsApp → Sistema)
 * {
 *   from: '+55 11 98765-4321',
 *   to: '5521987654321',
 *   message: 'Olá, gostaria de um orçamento',
 *   direction: 'in',
 *   message_type: 'text',
 *   conversation_id: null // Auto-create if needed
 * }
 *
 * // Outbound message (Sistema → WhatsApp)
 * {
 *   conversation_id: '550e8400-e29b-41d4-a716-446655440001',
 *   message: 'Olá! Obrigado por entrar em contato.',
 *   direction: 'out',
 *   message_type: 'text'
 * }
 */
export class WebhookMessageDto {
  /**
   * Conversation ID (for outbound messages)
   * @example '550e8400-e29b-41d4-a716-446655440001'
   */
  @IsUUID()
  @IsOptional()
  @ApiProperty({
    description:
      'Conversation ID (required for outbound, optional for inbound)',
    example: '550e8400-e29b-41d4-a716-446655440001',
    required: false,
  })
  conversation_id?: string;

  /**
   * Sender phone number (for inbound messages)
   * @example '+55 11 98765-4321'
   */
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  @ApiProperty({
    description: 'Sender phone number (required for inbound)',
    example: '+55 11 98765-4321',
    required: false,
  })
  from?: string;

  /**
   * Recipient phone/instance (for inbound messages)
   * @example '5521987654321'
   */
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  @ApiProperty({
    description: 'Recipient phone or instance ID (required for inbound)',
    example: '5521987654321',
    required: false,
  })
  to?: string;

  /**
   * Message content
   * @example 'Olá, gostaria de um orçamento'
   */
  @IsString()
  @IsNotEmpty()
  @ApiProperty({
    description: 'Message content',
    example: 'Olá, gostaria de um orçamento',
  })
  message: string;

  /**
   * Message direction
   * @example 'in'
   */
  @IsEnum(MessageDirection)
  @IsNotEmpty()
  @ApiProperty({
    description:
      'Message direction (in: WhatsApp→Sistema, out: Sistema→WhatsApp)',
    enum: MessageDirection,
    example: MessageDirection.IN,
  })
  direction: MessageDirection;

  /**
   * Message type (default: text)
   * @example 'text'
   */
  @IsEnum(MessageType)
  @IsOptional()
  @ApiProperty({
    description: 'Message type',
    enum: MessageType,
    example: MessageType.TEXT,
    required: false,
  })
  message_type?: MessageType = MessageType.TEXT;
}

/**
 * Webhook response DTO
 */
export class WebhookResponseDto {
  /**
   * Success flag
   */
  @ApiProperty({
    description: 'Success status',
    example: true,
  })
  success: boolean;

  /**
   * Lead ID (for inbound messages)
   */
  @ApiProperty({
    description: 'Lead ID created/found',
    example: '550e8400-e29b-41d4-a716-446655440001',
    required: false,
  })
  lead_id?: string;

  /**
   * Conversation ID
   */
  @ApiProperty({
    description: 'Conversation ID',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  conversation_id: string;

  /**
   * Message details
   */
  @ApiProperty({
    description: 'Message details',
    required: false,
  })
  message?: string;
}

/**
 * Message payload DTO for N8N message webhook
 *
 * Handles detailed message processing with support for multiple message types.
 * Includes media URLs, transcriptions, and metadata.
 *
 * @example
 * // Text message
 * {
 *   conversation_id: '550e8400-e29b-41d4-a716-446655440001',
 *   content: 'Olá, como posso ajudar?',
 *   message_type: 'text',
 *   direction: 'inbound',
 *   phone_number: '+55 11 98765-4321',
 *   lead_name: 'João Silva'
 * }
 *
 * // Audio message with transcription
 * {
 *   conversation_id: '550e8400-e29b-41d4-a716-446655440001',
 *   content: '[Áudio]',
 *   message_type: 'audio',
 *   direction: 'inbound',
 *   media_url: 'https://storage.com/audio.mp3',
 *   audio_transcription: 'Oi, eu gostaria de saber...',
 *   phone_number: '+55 11 98765-4321'
 * }
 *
 * // Image message
 * {
 *   conversation_id: '550e8400-e29b-41d4-a716-446655440001',
 *   content: '[Imagem do produto]',
 *   message_type: 'image',
 *   direction: 'inbound',
 *   media_url: 'https://storage.com/product.jpg',
 *   phone_number: '+55 11 98765-4321'
 * }
 */
export class MessagePayloadDto {
  /**
   * Conversation ID (required, UUID)
   * @example '550e8400-e29b-41d4-a716-446655440001'
   */
  @IsUUID()
  @IsNotEmpty()
  @ApiProperty({
    description: 'Conversation ID',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  conversation_id: string;

  /**
   * Message content (required, string)
   * @example 'Olá, como posso ajudar?'
   */
  @IsString()
  @IsNotEmpty()
  @ApiProperty({
    description: 'Message content',
    example: 'Olá, como posso ajudar?',
  })
  content: string;

  /**
   * Message type (required, enum)
   * @example 'text'
   */
  @IsEnum(MessageType)
  @IsNotEmpty()
  @ApiProperty({
    description: 'Message type',
    enum: MessageType,
    example: MessageType.TEXT,
  })
  message_type: MessageType;

  /**
   * Message direction (required, enum)
   * @example 'inbound'
   */
  @IsEnum(['inbound', 'outbound'])
  @IsNotEmpty()
  @ApiProperty({
    description: 'Message direction (inbound or outbound)',
    example: 'inbound',
  })
  direction: 'inbound' | 'outbound';

  /**
   * Phone number (optional, for inbound messages)
   * @example '+55 11 98765-4321'
   */
  @IsString()
  @IsOptional()
  @ApiProperty({
    description: 'Phone number of sender (for inbound messages)',
    example: '+55 11 98765-4321',
    required: false,
  })
  phone_number?: string;

  /**
   * Lead name (optional)
   * @example 'João Silva'
   */
  @IsString()
  @IsOptional()
  @ApiProperty({
    description: 'Name of the lead',
    example: 'João Silva',
    required: false,
  })
  lead_name?: string;

  /**
   * Media URL (optional, for audio/image/document messages)
   * @example 'https://storage.com/audio.mp3'
   */
  @IsString()
  @IsOptional()
  @ApiProperty({
    description: 'URL of media file (for audio, image, or document messages)',
    example: 'https://storage.com/audio.mp3',
    required: false,
  })
  media_url?: string;

  /**
   * Audio transcription (optional, for audio messages)
   * @example 'Oi, eu gostaria de saber mais sobre o produto'
   */
  @IsString()
  @IsOptional()
  @ApiProperty({
    description: 'Transcription of audio message (for audio messages)',
    example: 'Oi, eu gostaria de saber mais sobre o produto',
    required: false,
  })
  audio_transcription?: string;

  /**
   * Metadata (optional, any additional data)
   */
  @IsObject()
  @IsOptional()
  @ApiProperty({
    description: 'Additional metadata',
    example: { custom_field: 'value' },
    required: false,
  })
  metadata?: Record<string, unknown>;
}

/**
 * Message webhook response DTO
 */
export class MessageWebhookResponseDto {
  /**
   * Success flag
   */
  @ApiProperty({
    description: 'Success status',
    example: true,
  })
  success: boolean;

  /**
   * Message ID
   */
  @ApiProperty({
    description: 'Created message ID',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  message_id: string;

  /**
   * Processed message type
   */
  @ApiProperty({
    description: 'Message type that was processed',
    enum: MessageType,
    example: MessageType.TEXT,
  })
  processed_type: MessageType;
}

/**
 * N8N Test Connection DTO
 *
 * Tests connectivity to N8N instance and validates credentials.
 * Automatically detects authentication mode (JWT vs REST API).
 *
 * @example
 * // Test with JWT token (Public API)
 * {
 *   "url": "https://n8n.yourdomain.com",
 *   "apiKey": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
 *   "workflowId": "550e8400-e29b-41d4-a716-446655440001"
 * }
 *
 * // Test with REST API key
 * {
 *   "url": "https://n8n.yourdomain.com",
 *   "apiKey": "n8n_api_1a2b3c4d5e6f",
 *   "workflowId": "550e8400-e29b-41d4-a716-446655440001"
 * }
 */
export class TestN8NConnectionDto {
  /**
   * N8N instance URL (required)
   * @example 'https://n8n.yourdomain.com'
   */
  @IsString()
  @IsNotEmpty()
  @ApiProperty({
    description: 'N8N instance URL',
    example: 'https://n8n.yourdomain.com',
  })
  url: string;

  /**
   * N8N API Key (required)
   * Can be either JWT token (Public API) or REST API key
   * @example 'n8n_api_1a2b3c4d5e6f'
   */
  @IsString()
  @IsNotEmpty()
  @ApiProperty({
    description: 'N8N API Key (JWT token or REST API key)',
    example: 'n8n_api_1a2b3c4d5e6f',
  })
  apiKey: string;

  /**
   * Optional workflow ID to test
   * If provided, tests specific workflow access
   * @example '550e8400-e29b-41d4-a716-446655440001'
   */
  @IsString()
  @IsOptional()
  @ApiProperty({
    description: 'Optional workflow ID to test',
    example: '550e8400-e29b-41d4-a716-446655440001',
    required: false,
  })
  workflowId?: string;
}

/**
 * N8N Test Connection Response DTO
 */
export class TestN8NConnectionResponseDto {
  /**
   * Success flag
   */
  @ApiProperty({
    description: 'Connection test success status',
    example: true,
  })
  success: boolean;

  /**
   * Success/error message
   */
  @ApiProperty({
    description: 'Result message',
    example: 'Conexão com N8N estabelecida com sucesso',
  })
  message?: string;

  /**
   * Error message (if failed)
   */
  @ApiProperty({
    description: 'Error message (if connection failed)',
    example: 'JWT inválido/expirado ou Public API desativada no N8N.',
    required: false,
  })
  error?: string;

  /**
   * HTTP status code from N8N
   */
  @ApiProperty({
    description: 'HTTP status code from N8N response',
    example: 200,
  })
  status: number;

  /**
   * Detected authentication type
   */
  @ApiProperty({
    description: 'Authentication type used (Public API or REST API)',
    example: 'REST API',
    required: false,
  })
  authType?: string;

  /**
   * Number of workflows available
   */
  @ApiProperty({
    description: 'Number of workflows accessible',
    example: 5,
    required: false,
  })
  workflows?: number;

  /**
   * Additional error details
   */
  @ApiProperty({
    description: 'Additional error details or response body',
    example: '{"error": "Unauthorized"}',
    required: false,
  })
  details?: string;
}

/**
 * N8N Proxy Webhook DTO
 *
 * Forwards HTTP requests to N8N webhooks with custom headers and body.
 * Supports all HTTP methods and binary file responses.
 *
 * @example
 * // Simple POST request
 * {
 *   "webhookUrl": "https://n8n.yourdomain.com/webhook/abc123",
 *   "method": "POST",
 *   "body": {
 *     "lead_id": "550e8400-e29b-41d4-a716-446655440001",
 *     "name": "João Silva"
 *   }
 * }
 *
 * // GET request with custom headers
 * {
 *   "webhookUrl": "https://n8n.yourdomain.com/webhook/abc123?param=value",
 *   "method": "GET",
 *   "headers": {
 *     "X-Custom-Header": "value"
 *   }
 * }
 *
 * // PUT request with authentication
 * {
 *   "webhookUrl": "https://n8n.yourdomain.com/webhook/abc123",
 *   "method": "PUT",
 *   "headers": {
 *     "Authorization": "Bearer token123"
 *   },
 *   "body": { "status": "updated" }
 * }
 */
export class ProxyN8NWebhookDto {
  /**
   * N8N webhook URL (required)
   * @example 'https://n8n.yourdomain.com/webhook/abc123'
   */
  @IsString()
  @IsNotEmpty()
  @ApiProperty({
    description: 'N8N webhook URL to proxy request to',
    example: 'https://n8n.yourdomain.com/webhook/abc123',
  })
  webhookUrl: string;

  /**
   * HTTP method (default: POST)
   * @example 'POST'
   */
  @IsString()
  @IsOptional()
  @ApiProperty({
    description: 'HTTP method (GET, POST, PUT, PATCH, DELETE)',
    example: 'POST',
    default: 'POST',
    required: false,
  })
  method?: string;

  /**
   * Custom headers to include in the request
   * @example { 'X-Custom-Header': 'value' }
   */
  @IsObject()
  @IsOptional()
  @ApiProperty({
    description: 'Custom headers to include in the webhook request',
    example: { 'X-Custom-Header': 'value' },
    required: false,
  })
  headers?: Record<string, string>;

  /**
   * Request body payload
   * @example { 'lead_id': '550e8400-e29b-41d4-a716-446655440001' }
   */
  @IsObject()
  @IsOptional()
  @ApiProperty({
    description: 'Request body payload (for POST/PUT/PATCH)',
    example: {
      lead_id: '550e8400-e29b-41d4-a716-446655440001',
      name: 'João Silva',
    },
    required: false,
  })
  body?: unknown;
}

/**
 * N8N Proxy Webhook Response DTO
 */
export class ProxyN8NWebhookResponseDto {
  /**
   * HTTP status code from N8N
   */
  @ApiProperty({
    description: 'HTTP status code from N8N response',
    example: 200,
  })
  status: number;

  /**
   * Response data
   */
  @ApiProperty({
    description: 'Response data from N8N (JSON, text, or file)',
    example: { success: true, message: 'Webhook processed' },
  })
  data: unknown;

  /**
   * Content type of the response
   */
  @ApiProperty({
    description: 'Content type of the response',
    example: 'application/json',
  })
  contentType: string;

  /**
   * Whether response is a file (binary)
   */
  @ApiProperty({
    description: 'Whether response is a binary file',
    example: false,
  })
  isFile: boolean;
}
