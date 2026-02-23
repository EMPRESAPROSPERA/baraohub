import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MarketingController } from './marketing.controller';
import { StrategyAiService } from './services/strategy-ai.service';
import { CampaignAnalysisService } from './services/campaign-analysis.service';

/**
 * Marketing Module
 * Manages marketing-related operations including AI strategy generation and campaign analysis
 * Moved from Supabase Edge Functions to NestJS backend
 */
@Module({
  imports: [ConfigModule],
  controllers: [MarketingController],
  providers: [StrategyAiService, CampaignAnalysisService],
  exports: [StrategyAiService, CampaignAnalysisService],
})
export class MarketingModule {}
