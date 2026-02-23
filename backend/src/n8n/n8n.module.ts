import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule } from '@nestjs/config';
import { N8nService } from './n8n.service';
import { N8nTestService } from './services/n8n-test.service';
import { N8nProxyService } from './services/n8n-proxy.service';
import { EvolutionProxyService } from './services/evolution-proxy.service';
import { N8nController } from './n8n.controller';

/**
 * N8N Module
 * Manages N8N integration, webhook proxies, and Evolution API connectivity
 * Services moved from Supabase Edge Functions to eliminate vendor lock-in
 */
@Module({
  imports: [HttpModule, ConfigModule],
  controllers: [N8nController],
  providers: [
    N8nService,
    N8nTestService,
    N8nProxyService,
    EvolutionProxyService,
  ],
  exports: [
    N8nService,
    N8nTestService,
    N8nProxyService,
    EvolutionProxyService,
  ],
})
export class N8nModule {}
