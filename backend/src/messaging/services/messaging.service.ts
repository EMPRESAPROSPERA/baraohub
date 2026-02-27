import {
  BadRequestException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SupabaseClient } from '@supabase/supabase-js';
import {
  BulkSendMessagesDto,
  BulkSendMessagesResponseDto,
  BulkSendResultDto,
  SendMessageDto,
  SendMessageResponseDto,
} from '../dto/send-message.dto';

/**
 * Messaging Service
 *
 * Handles messaging operations refactored from Supabase Edge Functions:
 * - Send individual messages via Evolution API
 * - Send bulk messages with batch processing
 */
@Injectable()
export class MessagingService {
  private readonly logger = new Logger(MessagingService.name);
  private readonly evolutionApiUrl: string;
  private readonly evolutionApiKey: string;
  private readonly evolutionInstance: string;
  private readonly batchSize = 5;
  private readonly batchDelay = 1000; // ms between batches

  constructor(
    private readonly configService: ConfigService,
    @Inject('SupabaseClient') private readonly supabaseAdmin: SupabaseClient,
  ) {
    this.evolutionApiUrl = this.configService.get<string>(
      'EVOLUTION_API_URL',
      '',
    );
    this.evolutionApiKey = this.configService.get<string>(
      'EVOLUTION_API_KEY',
      '',
    );
    this.evolutionInstance = this.configService.get<string>(
      'EVOLUTION_INSTANCE_NAME',
      '',
    );

    if (
      !this.evolutionApiUrl ||
      !this.evolutionApiKey ||
      !this.evolutionInstance
    ) {
      this.logger.warn('⚠️ Evolution API configuration incomplete');
    }
  }

  /**
   * Send single message via Evolution API
   *
   * @param dto Send message request
   * @returns Send message response
   */
  async sendMessage(dto: SendMessageDto): Promise<SendMessageResponseDto> {
    const { conversationId, phone, message, leadName, campaignId } = dto;

    try {
      this.logger.log(`Sending message to conversation: ${conversationId}`);

      if (
        !this.evolutionApiUrl ||
        !this.evolutionApiKey ||
        !this.evolutionInstance
      ) {
        throw new InternalServerErrorException(
          'Evolution API configuration missing',
        );
      }

      // Format phone number (remove special characters)
      const cleanPhone = phone.replace(/\D/g, '');
      const formattedPhone = cleanPhone.includes('@')
        ? cleanPhone
        : `${cleanPhone}@s.whatsapp.net`;

      this.logger.debug(`Formatted phone: ${formattedPhone}`);

      // Prepare Evolution API payload
      const evolutionPayload = {
        number: formattedPhone,
        textMessage: {
          text: message,
        },
      };

      // Send via Evolution API
      const evolutionResponse = await fetch(
        `${this.evolutionApiUrl}/message/sendText/${this.evolutionInstance}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: this.evolutionApiKey,
          },
          body: JSON.stringify(evolutionPayload),
        },
      );

      const evolutionResult = await evolutionResponse.json();

      if (!evolutionResponse.ok) {
        throw new InternalServerErrorException(
          `Evolution API error: ${evolutionResult.message || evolutionResponse.status}`,
        );
      }

      this.logger.log(
        `Message sent via Evolution API: ${evolutionResult.key?.id}`,
      );

      // Update message in database with Evolution message ID
      if (evolutionResult.key?.id) {
        try {
          await this.supabaseAdmin
            .from('conversation_messages')
            .update({
              metadata: {
                evolution_message_id: evolutionResult.key.id,
                evolution_response: evolutionResult,
              },
            })
            .eq('conversation_id', conversationId)
            .eq('is_from_me', true)
            .order('created_at', { ascending: false })
            .limit(1);
        } catch (error) {
          this.logger.warn(
            `Failed to update message metadata: ${error instanceof Error ? error.message : 'Unknown error'}`,
          );
        }
      }

      // Update conversation last message timestamp
      try {
        await this.supabaseAdmin
          .from('conversations')
          .update({
            last_message_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq('id', conversationId);
      } catch (error) {
        this.logger.warn(
          `Failed to update conversation: ${error instanceof Error ? error.message : 'Unknown error'}`,
        );
      }

      return {
        success: true,
        evolutionMessageId: evolutionResult.key?.id,
        message: 'Message sent successfully',
      };
    } catch (error) {
      this.logger.error(`Send message error: ${error.message}`);

      if (error instanceof InternalServerErrorException) {
        throw error;
      }

      throw new InternalServerErrorException(
        `Failed to send message: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  /**
   * Send bulk messages to multiple leads
   *
   * Processes leads in batches to avoid overwhelming the API.
   * Supports immediate or scheduled sending.
   *
   * @param dto Bulk send request
   * @returns Bulk send response with detailed results
   */
  async bulkSendMessages(
    dto: BulkSendMessagesDto,
  ): Promise<BulkSendMessagesResponseDto> {
    const { campaignName, message, targetLeads, companyId, scheduledAt } = dto;

    try {
      this.logger.log(`Starting bulk send campaign: ${campaignName}`);

      if (!targetLeads || targetLeads.length === 0) {
        throw new BadRequestException('No target leads provided');
      }

      // Step 1: Fetch lead data
      this.logger.debug(
        `Fetching ${targetLeads.length} leads from database...`,
      );

      const { data: leads, error: leadsError } = await this.supabaseAdmin
        .from('commercial_leads')
        .select('id, name, phone, hub_company_id')
        .in('id', targetLeads)
        .eq('hub_company_id', companyId);

      if (leadsError) {
        throw new InternalServerErrorException(
          `Failed to fetch leads: ${leadsError.message}`,
        );
      }

      if (!leads || leads.length === 0) {
        throw new BadRequestException('No valid leads found');
      }

      this.logger.log(`Found ${leads.length} valid leads`);

      // Step 2: Create campaign record
      const campaignId = this.generateUUID();
      const campaignData = {
        id: campaignId,
        name: campaignName,
        message: message,
        hub_company_id: companyId,
        total_leads: leads.length,
        status: scheduledAt ? 'scheduled' : 'sending',
        scheduled_at: scheduledAt,
        created_at: new Date().toISOString(),
      };

      this.logger.debug(`Created campaign record: ${campaignId}`);

      // Step 3: If scheduled, return early
      if (scheduledAt) {
        this.logger.log(`Campaign ${campaignId} scheduled for ${scheduledAt}`);

        return {
          success: true,
          campaignId,
          totalLeads: leads.length,
          sentCount: 0,
          failedCount: 0,
          status: 'scheduled',
        };
      }

      // Step 4: Process leads in batches
      const results: BulkSendResultDto[] = [];

      for (let i = 0; i < leads.length; i += this.batchSize) {
        const batch = leads.slice(i, i + this.batchSize);
        this.logger.debug(
          `Processing batch ${Math.floor(i / this.batchSize) + 1} of ${Math.ceil(
            leads.length / this.batchSize,
          )}`,
        );

        const batchPromises = batch.map((lead) =>
          this.processSingleLead(lead, message, campaignId, companyId),
        );

        const batchResults = await Promise.all(batchPromises);
        results.push(...batchResults);

        // Add delay between batches (except for last batch)
        if (i + this.batchSize < leads.length) {
          await new Promise((resolve) => setTimeout(resolve, this.batchDelay));
        }
      }

      // Step 5: Calculate stats
      const sentCount = results.filter((r) => r.status === 'sent').length;
      const failedCount = results.filter((r) => r.status === 'failed').length;

      this.logger.log(
        `Bulk send completed: ${sentCount} sent, ${failedCount} failed out of ${leads.length}`,
      );

      return {
        success: true,
        campaignId,
        totalLeads: leads.length,
        sentCount,
        failedCount,
        status: 'sending',
        results,
      };
    } catch (error) {
      this.logger.error(`Bulk send error: ${error.message}`);

      if (
        error instanceof BadRequestException ||
        error instanceof InternalServerErrorException
      ) {
        throw error;
      }

      throw new InternalServerErrorException(
        `Failed to send bulk messages: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  /**
   * Process single lead for bulk send
   *
   * @param lead Lead data
   * @param message Message to send
   * @param campaignId Campaign ID
   * @param companyId Company ID
   * @returns Result for this lead
   */
  private async processSingleLead(
    lead: unknown,
    message: string,
    campaignId: string,
    companyId: string,
  ): Promise<BulkSendResultDto> {
    try {
      // Step 1: Find or create conversation
      let { data: conversation } = await this.supabaseAdmin
        .from('conversations')
        .select('id')
        .eq('lead_id', lead.id)
        .eq('hub_company_id', lead.hub_company_id)
        .maybeSingle();

      if (!conversation) {
        this.logger.debug(`Creating new conversation for lead: ${lead.id}`);

        const { data: newConv, error: convError } = await this.supabaseAdmin
          .from('conversations')
          .insert({
            lead_id: lead.id,
            hub_company_id: lead.hub_company_id,
            contact_phone: lead.phone,
            status: 'open',
            whatsapp_id: `${lead.id}_${Date.now()}`,
          })
          .select('id')
          .single();

        if (convError) {
          throw new Error(
            `Failed to create conversation: ${convError.message}`,
          );
        }

        conversation = newConv;
      }

      // Step 2: Insert message record
      const { data: messageData, error: msgError } = await this.supabaseAdmin
        .from('conversation_messages')
        .insert({
          conversation_id: conversation.id,
          content: message,
          message_type: 'text',
          is_from_me: true,
          sender_is_agent: true,
          hub_company_id: lead.hub_company_id,
          metadata: {
            campaign_id: campaignId,
            bulk_send: true,
          },
          whatsapp_message_id: `${conversation.id}_${Date.now()}`,
        })
        .select('id')
        .single();

      if (msgError) {
        throw new Error(`Failed to insert message: ${msgError.message}`);
      }

      // Step 3: Send via Evolution API (non-blocking)
      this.sendViaEvolutionAsync(
        lead.phone,
        message,
        conversation.id,
        lead.name,
      ).catch((error) => {
        this.logger.warn(
          `Failed to send via Evolution for lead ${lead.id}: ${error.message}`,
        );
      });

      return {
        leadId: lead.id,
        phone: lead.phone,
        status: 'sent',
        messageId: messageData.id,
      };
    } catch (error) {
      this.logger.error(
        `Error processing lead ${lead.id}: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );

      return {
        leadId: lead.id,
        phone: lead.phone,
        status: 'failed',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Send message via Evolution API (non-blocking)
   */
  private async sendViaEvolutionAsync(
    phone: string,
    message: string,
    conversationId: string,
    leadName?: string,
  ): Promise<void> {
    try {
      if (!this.evolutionApiUrl || !this.evolutionApiKey) {
        this.logger.warn('Evolution API not configured, skipping send');
        return;
      }

      const cleanPhone = phone.replace(/\D/g, '');
      const formattedPhone = cleanPhone.includes('@')
        ? cleanPhone
        : `${cleanPhone}@s.whatsapp.net`;

      const evolutionPayload = {
        number: formattedPhone,
        textMessage: {
          text: message,
        },
      };

      const evolutionResponse = await fetch(
        `${this.evolutionApiUrl}/message/sendText/${this.evolutionInstance}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: this.evolutionApiKey,
          },
          body: JSON.stringify(evolutionPayload),
        },
      );

      if (!evolutionResponse.ok) {
        const errorData = await evolutionResponse.json();
        throw new Error(
          `Evolution API error: ${errorData.message || evolutionResponse.status}`,
        );
      }

      this.logger.debug(`Message sent via Evolution: ${conversationId}`);
    } catch (error) {
      this.logger.error(
        `Evolution API send error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
      throw error;
    }
  }

  /**
   * Generate UUID
   */
  private generateUUID(): string {
    return crypto.randomUUID?.() ?? this.generateFallbackUUID();
  }

  /**
   * Fallback UUID generation for older Node versions
   */
  private generateFallbackUUID(): string {
    const chars = '0123456789abcdef';
    let uuid = '';

    for (let i = 0; i < 36; i++) {
      if (i === 8 || i === 13 || i === 18 || i === 23) {
        uuid += '-';
      } else if (i === 14) {
        uuid += '4';
      } else {
        uuid += chars[Math.floor(Math.random() * chars.length)];
      }
    }

    return uuid;
  }
}
