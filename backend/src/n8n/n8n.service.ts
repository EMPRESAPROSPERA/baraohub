import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import axiosRetry from 'axios-retry';

@Injectable()
export class N8nService {
  private readonly logger = new Logger(N8nService.name);
  private readonly webhookUrl: string;
  private readonly apiKey: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.webhookUrl = this.configService.get<string>('N8N_WEBHOOK_URL') || '';
    this.apiKey = this.configService.get<string>('N8N_API_KEY') || '';

    // Gold Standard: Resiliência de Rede
    // Configura retries automáticos para falhas de rede ou rate limits (429)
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
   * Dispara um workflow no N8n.
   * @param workflowId ID ou Slug do workflow (parte da URL)
   * @param data Payload de dados para enviar
   */
  async triggerWorkflow(workflowId: string, data: unknown) {
    if (!this.webhookUrl) {
      this.logger.warn(
        'N8N_WEBHOOK_URL not configured. Skipping workflow trigger.',
      );
      return;
    }

    const url = `${this.webhookUrl}/${workflowId}`;

    try {
      this.logger.log(`Triggering N8n Workflow: ${workflowId}`);

      const response = await firstValueFrom(
        this.httpService.post(url, data, {
          headers: {
            // Se o seu N8n usar Header Auth, descomente abaixo:
            // 'X-N8N-API-KEY': this.apiKey
          },
        }),
      );

      return response.data;
    } catch (error) {
      this.logger.error(
        `Failed to trigger N8n workflow ${workflowId}`,
        error.message,
      );
      // Dependendo da criticidade, podemos lançar o erro ou apenas logar (Fire-and-forget)
      throw error;
    }
  }
}
