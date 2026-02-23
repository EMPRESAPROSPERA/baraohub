import {
  Injectable,
  Logger,
  InternalServerErrorException,
  BadRequestException,
} from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { firstValueFrom } from 'rxjs';
import { BulkSendMessageDto } from '../dto/bulk-send-message.dto';
import { EvolutionMessagingService } from './evolution-messaging.service';

@Injectable()
export class BulkSendService {
  private readonly logger = new Logger(BulkSendService.name);
  private readonly n8nWebhookUrl: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
    private readonly evolutionMessagingService: EvolutionMessagingService,
  ) {
    this.n8nWebhookUrl =
      this.configService.get<string>('N8N_EVOLUTION_SEND_WEBHOOK') || '';
  }

  /**
   * Process bulk messages
   * Implements the logic from bulk-send-messages EF
   */
  async processBulk(
    dto: BulkSendMessageDto,
    hubCompanyId: string,
    userId: string,
  ) {
    const { leadIds, message, instanceName, campaignName, scheduledAt } = dto;

    if (leadIds.length === 0) {
      throw new BadRequestException('No lead IDs provided');
    }

    // 1. Fetch leads
    const leads = await this.prisma.leads.findMany({
      where: {
        id: { in: leadIds },
        hub_company_id: hubCompanyId,
      },
    });

    if (leads.length === 0) {
      throw new BadRequestException(
        'No valid leads found for the provided IDs',
      );
    }

    // 2. Handle Campaign
    let campaignId: string | undefined;
    if (campaignName) {
      const campaign = await this.prisma.campaigns.create({
        data: {
          name: campaignName,
          hub_company_id: hubCompanyId,
          user_id: userId,
          company_id: leads[0].hub_company_id ?? '',
          platform: 'evolution',
          status: 'active',
          start_date: new Date(),
        },
      });
      campaignId = campaign.id;
    }

    const results = {
      total: leads.length,
      sent: 0,
      scheduled: 0,
      failed: 0,
    };

    // 3. Process each lead
    for (const lead of leads) {
      if (!lead.phone) {
        this.logger.warn(`Lead ${lead.id} has no phone number, skipping`);
        results.failed++;
        continue;
      }

      try {
        // Find or create conversation for the lead
        let conversation = await this.prisma.conversations.findFirst({
          where: {
            lead_id: lead.id,
            instance_id: instanceName,
          },
        });

        if (!conversation) {
          conversation = await this.prisma.conversations.create({
            data: {
              lead_id: lead.id,
              hub_company_id: lead.hub_company_id ?? '',
              contact_phone: lead.phone ?? '',
              instance_id: instanceName,
              status: 'pending',
              last_message_at: new Date(),
              whatsapp_id: `${lead.phone}_${Date.now()}`,
            },
          });
        }

        if (scheduledAt) {
          // 4. Handle Scheduled Message
          await this.prisma.conversation_messages.create({
            data: {
              conversation_id: conversation.id,
              content: message,
              message_type: 'text',
              is_from_me: true,
              sender_is_agent: true,
              hub_company_id: lead.hub_company_id ?? '',
              whatsapp_message_id: `scheduled_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
              status: 'scheduled',
              metadata: {
                scheduled_at: scheduledAt,
                campaign_id: campaignId,
              },
            },
          });
          results.scheduled++;
        } else {
          // 5. Handle Immediate Dispatch via N8N Webhook (following EF pattern)
          if (!this.n8nWebhookUrl) {
            // Fallback to direct Evolution sending via our service
            await this.evolutionMessagingService.sendTextMessage(
              {
                conversation_id: conversation.id,
                phone: lead.phone ?? '',
                message,
              },
              instanceName,
            );
          } else {
            await firstValueFrom(
              this.httpService.post(this.n8nWebhookUrl, {
                phone: lead.phone ?? '',
                message,
                instance: instanceName,
                conversation_id: conversation.id,
                lead_id: lead.id,
                campaign_id: campaignId,
              }),
            );
          }
          results.sent++;
        }
      } catch (error) {
        this.logger.error(`Failed to process lead ${lead.id}`, error);
        results.failed++;
      }
    }

    return {
      success: true,
      results,
      campaign_id: campaignId,
    };
  }
}
