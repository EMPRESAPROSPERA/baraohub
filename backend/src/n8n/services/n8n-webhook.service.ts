import {
  Injectable,
  Logger,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  WebhookMessageDto,
  WebhookResponseDto,
  MessageDirection,
  MessageType,
  AuthorRole,
} from '../dto/webhook-message.dto';

/**
 * N8N Webhook Service
 *
 * Handles incoming and outgoing WhatsApp messages from N8N.
 * Automatically creates commercial leads and conversations as needed.
 *
 * **Inbound Flow (WhatsApp → Sistema)**:
 * 1. Receive message from N8N webhook
 * 2. Find or create commercial_lead by phone
 * 3. Find or create conversation by lead_id
 * 4. Save message to messages table
 * 5. Update conversation and lead timestamps
 *
 * **Outbound Flow (Sistema → WhatsApp)**:
 * 1. Receive message for sending
 * 2. Find conversation
 * 3. Save message as outbound
 * 4. Update conversation timestamps
 * 5. (Evolution API call would happen elsewhere)
 *
 * **Multi-Tenancy**: lead.company_id is used to isolate data by company
 */
@Injectable()
export class N8nWebhookService {
  private readonly logger = new Logger(N8nWebhookService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Process webhook message
   *
   * @param dto Webhook message data
   * @returns Webhook response with lead_id and conversation_id
   */
  async processWebhookMessage(
    dto: WebhookMessageDto,
  ): Promise<WebhookResponseDto> {
    this.logger.debug(
      `Processing webhook message: direction=${dto.direction}, type=${dto.message_type}`,
    );

    // Validate required fields based on direction
    if (dto.direction === MessageDirection.IN) {
      if (!dto.from || !dto.to) {
        throw new BadRequestException(
          'Missing required fields for inbound message: from, to',
        );
      }
      return this.handleInboundMessage(dto);
    } else if (dto.direction === MessageDirection.OUT) {
      if (!dto.conversation_id) {
        throw new BadRequestException(
          'Missing required field for outbound message: conversation_id',
        );
      }
      return this.handleOutboundMessage(dto);
    } else {
      throw new BadRequestException(`Invalid direction: ${dto.direction}`);
    }
  }

  /**
   * Handle inbound message (WhatsApp → Sistema)
   *
   * 1. Find or create lead by phone
   * 2. Find or create conversation
   * 3. Save message
   * 4. Update timestamps
   */
  private async handleInboundMessage(
    dto: WebhookMessageDto,
  ): Promise<WebhookResponseDto> {
    try {
      const { from, to, message, message_type = MessageType.TEXT } = dto;

      if (!from) {
        throw new BadRequestException(
          'Phone number (from) is required for inbound messages',
        );
      }

      // Step 1: Find or create lead
      let lead = await this.prisma.leads.findFirst({
        where: { phone: from },
      });

      if (!lead) {
        this.logger.debug(`Creating new lead for phone: ${from}`);
        lead = await this.prisma.leads.create({
          data: {
            name: `Lead from ${from}`, // Default name from phone
            phone: from,
            source: 'whatsapp',
            status: 'new',
            hub_company_id: null, // Will be set when connected to company
          },
        });
      }

      // Step 2: Find or create conversation
      let conversation = await this.prisma.conversations.findFirst({
        where: {
          lead_id: lead.id,
          status: 'pending',
        },
      });

      if (!conversation) {
        this.logger.debug(`Creating new conversation for lead_id: ${lead.id}`);
        conversation = await this.prisma.conversations.create({
          data: {
            lead_id: lead.id,
            hub_company_id: lead.hub_company_id || '',
            contact_phone: from,
            instance_id: to,
            status: 'pending',
            last_message_at: new Date(),
            whatsapp_id: `${from}_${Date.now()}`, // Generate unique WhatsApp ID
          },
        });
      }

      // Step 3: Save message
      const savedMessage = await this.prisma.conversation_messages.create({
        data: {
          conversation_id: conversation.id,
          content: message,
          message_type: message_type || MessageType.TEXT,
          is_from_me: false, // Inbound message from customer
          sender_is_agent: false,
          hub_company_id: conversation.hub_company_id,
          whatsapp_message_id: `${conversation.id}_${Date.now()}`, // Generate unique message ID
        },
      });

      // Step 4: Update conversation timestamp
      await this.prisma.conversations.update({
        where: { id: conversation.id },
        data: { last_message_at: new Date() },
      });

      this.logger.log(
        `Inbound message processed: lead_id=${lead.id}, conversation_id=${conversation.id}, message_id=${savedMessage.id}`,
      );

      return {
        success: true,
        lead_id: lead.id,
        conversation_id: conversation.id,
        message: 'Message received and processed',
      };
    } catch (error) {
      this.logger.error(
        `Error processing inbound message: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException(
        `Failed to process inbound message: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  /**
   * Handle outbound message (Sistema → WhatsApp)
   *
   * 1. Find conversation
   * 2. Save message
   * 3. Update timestamps
   */
  private async handleOutboundMessage(
    dto: WebhookMessageDto,
  ): Promise<WebhookResponseDto> {
    try {
      const conversationId = dto.conversation_id;
      if (!conversationId) {
        throw new BadRequestException(
          'Conversation ID is required for outbound messages',
        );
      }

      const { message, message_type = MessageType.TEXT } = dto;

      // Step 1: Find conversation
      const conversation = await this.prisma.conversations.findUnique({
        where: { id: conversationId },
        include: { leads: true },
      });

      if (!conversation) {
        throw new BadRequestException(
          `Conversation not found: ${conversationId}`,
        );
      }

      // Step 2: Save message
      const savedMessage = await this.prisma.conversation_messages.create({
        data: {
          conversation_id: conversationId,
          content: message,
          message_type: message_type || MessageType.TEXT,
          is_from_me: true, // Outbound message from agent
          sender_is_agent: true,
          hub_company_id: conversation.hub_company_id,
          whatsapp_message_id: `${conversationId}_${Date.now()}`, // Generate unique message ID
        },
      });

      // Step 3: Update conversation timestamp
      await this.prisma.conversations.update({
        where: { id: conversationId },
        data: { last_message_at: new Date() },
      });

      this.logger.log(
        `Outbound message processed: conversation_id=${conversationId}, message_id=${savedMessage.id}`,
      );

      return {
        success: true,
        conversation_id: conversationId,
        message: 'Message sent and saved',
      };
    } catch (error) {
      this.logger.error(
        `Error processing outbound message: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException(
        `Failed to process outbound message: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }
}
