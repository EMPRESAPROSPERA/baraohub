import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule } from '@nestjs/config';
import { N8nService } from './n8n.service';
import { N8nTestConnectionService } from './services/n8n-test-connection.service';
import { N8nProxyService } from './services/n8n-proxy.service';
import { N8nProxyWebhookService } from './services/n8n-proxy-webhook.service';
import { EvolutionProxyService } from './services/evolution-proxy.service';
import { N8nWebhookService } from './services/n8n-webhook.service';
import { N8nMessageWebhookService } from './services/n8n-message-webhook.service';
import { N8nController } from './n8n.controller';

/**
 * N8N Module
 * Manages N8N integration, webhook proxies, and Evolution API connectivity
 * Services moved from Supabase Edge Functions to eliminate vendor lock-in
 *
 * Services:
 * - N8nService: Main N8N service
 * - N8nTestService: Test N8N connections
 * - N8nProxyService: Proxy requests to N8N
 * - EvolutionProxyService: Proxy requests to Evolution API
 * - N8nWebhookService: Process WhatsApp webhooks from N8N (basic lead/conversation management)
 * - N8nMessageWebhookService: Process detailed message webhooks with media support
 */
@Module({
  imports: [HttpModule, ConfigModule],
  controllers: [N8nController],
  providers: [
    N8nService,
    N8nTestConnectionService,
    N8nProxyService,
    N8nProxyWebhookService,
    EvolutionProxyService,
    N8nWebhookService,
    N8nMessageWebhookService,
  ],
  exports: [
    N8nService,
    N8nTestConnectionService,
    N8nProxyService,
    N8nProxyWebhookService,
    EvolutionProxyService,
    N8nWebhookService,
    N8nMessageWebhookService,
  ],
})
export class N8nModule {}
