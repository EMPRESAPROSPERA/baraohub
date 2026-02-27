import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import {
  MessagePayloadDto,
  MessageType,
  MessageWebhookResponseDto,
} from '../dto/webhook-message.dto';

/**
 * N8N Message Webhook Service
 *
 * Handles detailed message processing from N8N with support for:
 * - Different message types (text, audio, image, document)
 * - Media URL handling
 * - Audio transcription processing
 * - Auto-responses for specific message types
 * - N8N webhook integration for inbound messages
 *
 * **Flow**:
 * 1. Receive message payload (conversation_id, content, message_type, direction)
 * 2. Find or create conversation
 * 3. Process content based on message type (audio transcription, media URLs, etc.)
 * 4. Store message with metadata
 * 5. If inbound: trigger N8N automation and send auto-response
 * 6. Update conversation timestamp
 *
 * **Multi-Tenancy**: Uses company_id from request headers for multi-tenant isolation
 */
@Injectable()
export class N8nMessageWebhookService {
  private readonly logger = new Logger(N8nMessageWebhookService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Process webhook message with support for multiple message types
   *
   * @param dto Message payload data
   * @param companyId Company ID for multi-tenant isolation (optional)
   * @returns Webhook response with message_id and processed_type
   */
  async processMessageWebhook(
    dto: MessagePayloadDto,
    companyId?: string,
  ): Promise<MessageWebhookResponseDto> {
    this.logger.debug(
      `Processing message webhook: conversation_id=${dto.conversation_id}, type=${dto.message_type}, direction=${dto.direction}`,
    );

    try {
      // Step 1: Find or create conversation
      let conversation = await this.prisma.conversations.findUnique({
        where: { id: dto.conversation_id },
      });

      if (!conversation) {
        this.logger.debug(
          `Creating new conversation for ID: ${dto.conversation_id}`,
        );
        conversation = await this.prisma.conversations.create({
          data: {
            id: dto.conversation_id,
            lead_id: null, // Will be linked later
            hub_company_id: companyId || '',
            contact_phone: dto.phone_number || 'unknown',
            status: 'pending',
            whatsapp_id: dto.conversation_id,
            last_message_at: new Date(),
          },
        });
      }

      // Step 2: Process content based on message type
      const { processedContent, messageMetadata } = this.processMessageContent(
        dto.content,
        dto.message_type,
        dto.media_url,
        dto.audio_transcription,
        dto.metadata,
      );

      // Step 3: Save message to database
      const savedMessage = await this.prisma.conversation_messages.create({
        data: {
          conversation_id: dto.conversation_id,
          content: processedContent,
          message_type: dto.message_type,
          is_from_me: dto.direction === 'outbound',
          sender_is_agent: dto.direction === 'outbound',
          hub_company_id: conversation.hub_company_id,
          metadata: messageMetadata,
          whatsapp_message_id: `${dto.conversation_id}_${Date.now()}`,
        },
      });

      // Step 4: Update conversation timestamp
      await this.prisma.conversations.update({
        where: { id: dto.conversation_id },
        data: {
          last_message_at: new Date(),
          updated_at: new Date(),
        },
      });

      // Step 5: Handle inbound-specific processing
      if (dto.direction === 'inbound') {
        // Trigger N8N automation for inbound messages
        await this.triggerN8NAutomation({
          event: 'message_received',
          message_type: dto.message_type,
          conversation_id: dto.conversation_id,
          content: processedContent,
          phone_number: dto.phone_number,
          lead_name: dto.lead_name,
          metadata: messageMetadata,
          timestamp: new Date().toISOString(),
        }).catch((error) => {
          this.logger.warn(
            `Failed to trigger N8N automation: ${error.message}`,
          );
          // Don't fail the operation if N8N fails
        });

        // Send auto-response for specific message types
        if (dto.message_type === MessageType.AUDIO) {
          await this.sendAutoResponse(
            dto.conversation_id,
            'Recebemos seu áudio! Nossa equipe irá analisar e responder em breve.',
            companyId || conversation.hub_company_id,
          ).catch((error) => {
            this.logger.warn(`Failed to send auto-response: ${error.message}`);
          });
        }
      }

      this.logger.log(
        `Message webhook processed: conversation_id=${dto.conversation_id}, message_id=${savedMessage.id}, type=${dto.message_type}`,
      );

      return {
        success: true,
        message_id: savedMessage.id,
        processed_type: dto.message_type,
      };
    } catch (error) {
      this.logger.error(
        `Error processing message webhook: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException(
        `Failed to process message webhook: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  /**
   * Process message content based on type
   * Handles audio transcription, media URLs, and metadata enrichment
   *
   * @private
   */
  private processMessageContent(
    content: string,
    messageType: MessageType,
    mediaUrl?: string,
    audioTranscription?: string,
    metadata?: Record<string, unknown>,
  ): { processedContent: string; messageMetadata: Record<string, unknown> } {
    let processedContent = content;
    let messageMetadata = metadata || {};

    switch (messageType) {
      case MessageType.AUDIO:
        // For audio, use transcription if available
        if (audioTranscription) {
          processedContent = audioTranscription;
          messageMetadata = {
            ...messageMetadata,
            original_audio_url: mediaUrl,
            transcribed: true,
          };
        }
        break;

      case MessageType.IMAGE:
        // For images, keep media URL
        processedContent = content || '[Imagem enviada]';
        messageMetadata = {
          ...messageMetadata,
          image_url: mediaUrl,
          image_caption: content,
        };
        break;

      case MessageType.DOCUMENT:
        // For documents, include file information
        processedContent = content || '[Documento enviado]';
        messageMetadata = {
          ...messageMetadata,
          document_url: mediaUrl,
          document_name: content,
        };
        break;

      case MessageType.TEXT:
      default:
        // Text messages don't need special processing
        break;
    }

    return { processedContent, messageMetadata };
  }

  /**
   * Trigger N8N automation webhook for inbound messages
   *
   * @private
   */
  private async triggerN8NAutomation(
    payload: Record<string, unknown>,
  ): Promise<void> {
    const n8nWebhookUrl = this.configService.get<string>('N8N_WEBHOOK_URL');

    if (!n8nWebhookUrl) {
      this.logger.debug('N8N_WEBHOOK_URL not configured, skipping automation');
      return;
    }

    try {
      this.logger.debug(`Triggering N8N automation at ${n8nWebhookUrl}`);
      await this.httpService.axiosRef.post(n8nWebhookUrl, payload);
    } catch (error) {
      // Re-throw so caller can handle gracefully
      throw new Error(
        `Failed to trigger N8N automation: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  /**
   * Send auto-response for specific message types (e.g., audio)
   *
   * @private
   */
  private async sendAutoResponse(
    conversationId: string,
    responseText: string,
    companyId: string,
  ): Promise<void> {
    this.logger.debug(
      `Sending auto-response for conversation: ${conversationId}`,
    );

    await this.prisma.conversation_messages.create({
      data: {
        conversation_id: conversationId,
        content: responseText,
        message_type: MessageType.TEXT,
        is_from_me: true,
        sender_is_agent: false, // Bot response
        hub_company_id: companyId,
        whatsapp_message_id: `auto_${conversationId}_${Date.now()}`,
        metadata: {
          auto_response: true,
          trigger: 'audio_received',
        },
      },
    });
  }
}
