import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsUUID, IsOptional } from 'class-validator';

/**
 * Send Message Request DTO
 *
 * Sends a single message via Evolution API
 */
export class SendMessageDto {
  @ApiProperty({
    description: 'Conversation ID',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  @IsUUID()
  @IsNotEmpty()
  conversationId: string;

  @ApiProperty({
    description: 'Phone number to send message to',
    example: '5511987654321',
  })
  @IsString()
  @IsNotEmpty()
  phone: string;

  @ApiProperty({
    description: 'Message content',
    example: 'Olá! Como posso ajudá-lo?',
  })
  @IsString()
  @IsNotEmpty()
  message: string;

  @ApiPropertyOptional({
    description: 'Lead name (for context)',
    example: 'João Silva',
  })
  @IsOptional()
  @IsString()
  leadName?: string;

  @ApiPropertyOptional({
    description: 'Campaign ID (if part of campaign)',
    example: '550e8400-e29b-41d4-a716-446655440002',
  })
  @IsOptional()
  @IsString()
  campaignId?: string;
}

/**
 * Send Message Response DTO
 */
export class SendMessageResponseDto {
  @ApiProperty({
    description: 'Success status',
    example: true,
  })
  success: boolean;

  @ApiProperty({
    description: 'Evolution API message ID',
    example: '3AA.9A0B1F0C1D2E3F4G5H6I7J8K9',
  })
  evolutionMessageId?: string;

  @ApiProperty({
    description: 'Success message',
    example: 'Message sent successfully',
  })
  message: string;
}

/**
 * Bulk Send Messages Request DTO
 *
 * Sends messages to multiple leads in batches
 */
export class BulkSendMessagesDto {
  @ApiProperty({
    description: 'Campaign name',
    example: 'Promoção Primavera 2024',
  })
  @IsString()
  @IsNotEmpty()
  campaignName: string;

  @ApiProperty({
    description: 'Message to send to all targets',
    example: 'Olá! Aproveite nossa promoção especial!',
  })
  @IsString()
  @IsNotEmpty()
  message: string;

  @ApiProperty({
    description: 'Array of lead IDs to target',
    example: [
      '550e8400-e29b-41d4-a716-446655440001',
      '550e8400-e29b-41d4-a716-446655440002',
    ],
  })
  @IsNotEmpty()
  targetLeads: string[];

  @ApiProperty({
    description: 'Company ID',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  @IsUUID()
  @IsNotEmpty()
  companyId: string;

  @ApiPropertyOptional({
    description: 'Optional: Schedule sending for later (ISO 8601 format)',
    example: '2024-03-01T10:00:00Z',
  })
  @IsOptional()
  @IsString()
  scheduledAt?: string;
}

/**
 * Individual send result for bulk send
 */
export class BulkSendResultDto {
  @ApiProperty({
    description: 'Lead ID',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  leadId: string;

  @ApiProperty({
    description: 'Phone number',
    example: '5511987654321',
  })
  phone: string;

  @ApiProperty({
    description: 'Send status (sent or failed)',
    example: 'sent',
  })
  status: 'sent' | 'failed';

  @ApiPropertyOptional({
    description: 'Message ID if sent successfully',
    example: '550e8400-e29b-41d4-a716-446655440003',
  })
  messageId?: string;

  @ApiPropertyOptional({
    description: 'Error message if failed',
    example: 'Evolution API error',
  })
  error?: string;
}

/**
 * Bulk Send Messages Response DTO
 */
export class BulkSendMessagesResponseDto {
  @ApiProperty({
    description: 'Success status',
    example: true,
  })
  success: boolean;

  @ApiProperty({
    description: 'Campaign ID',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  campaignId: string;

  @ApiProperty({
    description: 'Total leads targeted',
    example: 10,
  })
  totalLeads: number;

  @ApiProperty({
    description: 'Number of successfully sent messages',
    example: 8,
  })
  sentCount: number;

  @ApiProperty({
    description: 'Number of failed sends',
    example: 2,
  })
  failedCount: number;

  @ApiPropertyOptional({
    description: 'Campaign status (sending or scheduled)',
    example: 'sending',
  })
  status?: 'sending' | 'scheduled';

  @ApiPropertyOptional({
    description: 'Detailed results for each lead',
    type: [BulkSendResultDto],
  })
  results?: BulkSendResultDto[];
}
