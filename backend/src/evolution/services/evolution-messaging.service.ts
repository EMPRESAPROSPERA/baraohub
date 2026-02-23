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
import axiosRetry from 'axios-retry';
import { SendMessageDto } from '../dto/send-message.dto';

@Injectable()
export class EvolutionMessagingService {
  private readonly logger = new Logger(EvolutionMessagingService.name);
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly defaultInstance: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    this.baseUrl = this.configService.get<string>('EVOLUTION_API_URL') || '';
    this.apiKey = this.configService.get<string>('EVOLUTION_API_KEY') || '';
    this.defaultInstance =
      this.configService.get<string>('EVOLUTION_INSTANCE_NAME') || '';

    // Configure resilient retries
    axiosRetry(this.httpService.axiosRef, {
      retries: 3,
      retryDelay: axiosRetry.exponentialDelay,
      retryCondition: (error) => {
        return (
          axiosRetry.isNetworkOrIdempotentRequestError(error) ||
          error.response?.status === 429
        );
      },
    });
  }

  /**
   * Send a text message via Evolution API
   * Implements the logic from evolution-send-message EF
   */
  async sendTextMessage(dto: SendMessageDto, instanceName?: string) {
    const { conversation_id, phone, message } = dto;
    const instance = instanceName || this.defaultInstance;

    if (!this.baseUrl || !this.apiKey || !instance) {
      throw new InternalServerErrorException(
        'Evolution API configuration missing',
      );
    }

    // Format phone number (remove special characters and add domain)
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

    try {
      this.logger.debug(
        `Sending message to ${formattedPhone} via instance ${instance}`,
      );

      const response = await firstValueFrom(
        this.httpService.post(
          `${this.baseUrl}/message/sendText/${instance}`,
          evolutionPayload,
          {
            headers: {
              apikey: this.apiKey,
            },
          },
        ),
      );

      const evolutionResult = response.data;
      const evolutionMessageId = evolutionResult.key?.id;

      if (evolutionMessageId) {
        // Update the most recent outgoing message with the Evolution ID
        await this.prisma.conversation_messages.updateMany({
          where: {
            conversation_id,
            is_from_me: true,
            status: 'sent',
          },
          data: {
            whatsapp_message_id: evolutionMessageId,
            metadata: {
              evolution_response: evolutionResult,
            },
          },
        });
      }

      // Update conversation with last activity
      await this.prisma.conversations.update({
        where: { id: conversation_id },
        data: {
          last_message_at: new Date(),
          updated_at: new Date(),
        },
      });

      return {
        success: true,
        evolution_message_id: evolutionMessageId,
        message: 'Message sent successfully',
      };
    } catch (error) {
      this.logger.error('Error sending message via Evolution API', error);
      const errorMessage = error.response?.data?.message || error.message;
      throw new InternalServerErrorException(
        `Evolution API error: ${errorMessage}`,
      );
    }
  }
}
