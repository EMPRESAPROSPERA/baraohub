import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsUUID, IsEnum } from 'class-validator';

/**
 * Financial Assistant Actions
 */
export enum FinancialAssistantAction {
  CREATE_THREAD = 'create_thread',
  SEND_MESSAGE = 'send_message',
}

/**
 * Create Thread Request DTO
 *
 * Initiates a new conversation thread with the financial assistant
 */
export class CreateThreadDto {
  @ApiProperty({
    description: 'Action to perform',
    enum: FinancialAssistantAction,
    example: FinancialAssistantAction.CREATE_THREAD,
  })
  @IsEnum(FinancialAssistantAction)
  @IsNotEmpty()
  action: FinancialAssistantAction;

  @ApiProperty({
    description: 'Company ID for context',
    format: 'uuid',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsUUID()
  @IsNotEmpty()
  companyId: string;

  @ApiProperty({
    description: 'Company name for financial context',
    example: 'Barão Móveis',
  })
  @IsString()
  @IsNotEmpty()
  companyName: string;
}

/**
 * Create Thread Response DTO
 */
export class CreateThreadResponseDto {
  @ApiProperty({
    description: 'Thread ID created by OpenAI',
    example: 'thread_abc123',
  })
  id: string;

  @ApiProperty({
    description: 'Thread object type',
    example: 'thread',
  })
  object: string;

  @ApiProperty({
    description: 'Timestamp when thread was created',
    example: 1234567890,
  })
  created_at: number;
}

/**
 * Send Message Request DTO
 *
 * Sends a message to the financial assistant and receives analysis
 */
export class SendMessageDto {
  @ApiProperty({
    description: 'Action to perform',
    enum: FinancialAssistantAction,
    example: FinancialAssistantAction.SEND_MESSAGE,
  })
  @IsEnum(FinancialAssistantAction)
  @IsNotEmpty()
  action: FinancialAssistantAction;

  @ApiProperty({
    description: 'Company ID for financial context',
    format: 'uuid',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsUUID()
  @IsNotEmpty()
  companyId: string;

  @ApiProperty({
    description: 'Company name for context',
    example: 'Barão Móveis',
  })
  @IsString()
  @IsNotEmpty()
  companyName: string;

  @ApiProperty({
    description: 'Thread ID from previous create_thread call',
    example: 'thread_abc123',
  })
  @IsString()
  @IsNotEmpty()
  threadId: string;

  @ApiProperty({
    description: 'User message/question for the financial assistant',
    example: 'Qual é o fluxo de caixa projetado para os próximos 3 meses?',
  })
  @IsString()
  @IsNotEmpty()
  message: string;
}

/**
 * Send Message Response DTO
 */
export class SendMessageResponseDto {
  @ApiProperty({
    description: 'Operation success status',
    example: true,
  })
  success: boolean;

  @ApiProperty({
    description: 'Assistant response message',
    example:
      'Analisando os dados do mês atual e histórico bancário...',
  })
  message: string;
}
