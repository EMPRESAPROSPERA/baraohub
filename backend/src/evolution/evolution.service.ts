import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import axiosRetry from 'axios-retry';

@Injectable()
export class EvolutionService {
  private readonly logger = new Logger(EvolutionService.name);
  private readonly baseUrl: string;
  private readonly apiKey: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.baseUrl = this.configService.get<string>('EVOLUTION_API_URL') || '';
    this.apiKey = this.configService.get<string>('EVOLUTION_API_KEY') || '';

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

  async getInstances() {
    try {
      this.logger.log('Fetching instances from Evolution API');
      const response = await firstValueFrom(
        this.httpService.get(`${this.baseUrl}/instance/fetchInstances`, {
          headers: {
            apikey: this.apiKey,
          },
        }),
      );
      return response.data;
    } catch (error) {
      this.logger.error('Failed to fetch instances', error);
      throw error;
    }
  }

  async getInstanceStatus(instanceName: string) {
    try {
      const response = await firstValueFrom(
        this.httpService.get(
          `${this.baseUrl}/instance/connectionState/${instanceName}`,
          {
            headers: {
              apikey: this.apiKey,
            },
          },
        ),
      );
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to get status for ${instanceName}`, error);
      throw error;
    }
  }

  async createInstance(instanceName: string, webhookUrl?: string) {
    try {
      this.logger.log(`Creating instance: ${instanceName}`);
      const payload = {
        instanceName,
        integration: 'WHATSAPP-BAILEYS',
        token: this.apiKey, // Using global key for now, as per frontend logic
        webhook_url: webhookUrl,
        webhook_by_events: true,
        events: [
          'APPLICATION_STARTUP',
          'QRCODE_UPDATED',
          'CONNECTION_UPDATE',
          'MESSAGES_UPSERT',
          'MESSAGES_UPDATE',
        ],
      };

      const response = await firstValueFrom(
        this.httpService.post(`${this.baseUrl}/instance/create`, payload, {
          headers: {
            apikey: this.apiKey,
          },
        }),
      );
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to create instance ${instanceName}`, error);
      throw error;
    }
  }

  async deleteInstance(instanceName: string) {
    try {
      this.logger.log(`Deleting instance: ${instanceName}`);
      const response = await firstValueFrom(
        this.httpService.delete(
          `${this.baseUrl}/instance/delete/${instanceName}`,
          {
            headers: {
              apikey: this.apiKey,
            },
          },
        ),
      );
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to delete instance ${instanceName}`, error);
      throw error;
    }
  }
}
