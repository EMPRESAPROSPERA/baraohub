import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  InternalServerErrorException,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { MessagingService } from './services/messaging.service';
import {
  BulkSendMessagesDto,
  BulkSendMessagesResponseDto,
  SendMessageDto,
  SendMessageResponseDto,
} from './dto/send-message.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

/**
 * Messaging Controller
 *
 * Handles messaging operations:
 * - Send individual messages via Evolution API
 * - Send bulk messages with batch processing
 *
 * APIs refactored from Supabase Edge Functions:
 * - evolution-send-message
 * - bulk-send-messages
 */
@ApiTags('Messaging - Mensageria')
@Controller('api/messaging')
@UseGuards(JwtAuthGuard)
export class MessagingController {
  constructor(private readonly messagingService: MessagingService) {}

  /**
   * Send single message
   *
   * Sends a message to a conversation via Evolution API.
   * Updates conversation metadata with Evolution message ID.
   *
   * @param dto Send message request
   * @returns Send message response
   */
  @Post('send')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Enviar mensagem individual',
    description: 'Envia uma mensagem para uma conversa via Evolution API',
  })
  @ApiResponse({
    status: 200,
    description: 'Mensagem enviada com sucesso',
    type: SendMessageResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Dados inválidos',
    example: {
      statusCode: 400,
      message: 'Conversation ID, phone, and message are required',
      error: 'Bad Request',
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Não autorizado',
  })
  @ApiResponse({
    status: 500,
    description: 'Erro no servidor ou Evolution API',
    example: {
      statusCode: 500,
      message: 'Failed to send message: Evolution API error',
      error: 'Internal Server Error',
    },
  })
  async sendMessage(
    @Body() dto: SendMessageDto,
  ): Promise<SendMessageResponseDto> {
    try {
      return await this.messagingService.sendMessage(dto);
    } catch (error) {
      if (
        error instanceof BadRequestException ||
        error instanceof InternalServerErrorException
      ) {
        throw error;
      }

      throw new InternalServerErrorException(
        `Failed to send message: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  /**
   * Send bulk messages
   *
   * Sends messages to multiple leads in batches.
   * Supports immediate sending or scheduling for later.
   *
   * **Batch Processing**:
   * - Processes leads in batches of 5
   * - 1 second delay between batches
   * - Parallel processing within each batch
   *
   * **Scheduled Sending**:
   * - Pass scheduledAt parameter to schedule for later
   * - Returns campaign ID for tracking
   *
   * @param dto Bulk send request
   * @returns Bulk send response with detailed results
   */
  @Post('bulk-send')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Enviar mensagens em massa',
    description:
      'Envia mensagens para múltiplos leads com processamento em batches',
  })
  @ApiResponse({
    status: 200,
    description: 'Campanha de mensagens processada com sucesso',
    type: BulkSendMessagesResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Dados inválidos ou nenhum lead encontrado',
    example: {
      statusCode: 400,
      message: 'No target leads provided',
      error: 'Bad Request',
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Não autorizado',
  })
  @ApiResponse({
    status: 500,
    description: 'Erro no servidor',
    example: {
      statusCode: 500,
      message: 'Failed to send bulk messages: Database error',
      error: 'Internal Server Error',
    },
  })
  async bulkSendMessages(
    @Body() dto: BulkSendMessagesDto,
  ): Promise<BulkSendMessagesResponseDto> {
    try {
      return await this.messagingService.bulkSendMessages(dto);
    } catch (error) {
      if (
        error instanceof BadRequestException ||
        error instanceof InternalServerErrorException
      ) {
        throw error;
      }

      throw new InternalServerErrorException(
        `Failed to send bulk messages: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
