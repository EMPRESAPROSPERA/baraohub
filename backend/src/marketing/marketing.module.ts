import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MarketingController } from './marketing.controller';
import { StrategyAiService } from './services/strategy-ai.service';
import { CampaignAnalysisService } from './services/campaign-analysis.service';
import { MarketingAiService } from './services/marketing-ai.service';

/**
 * Marketing Module
 * Manages marketing-related operations including AI strategy generation, campaign analysis, and content adaptation
 * Moved from Supabase Edge Functions to NestJS backend
 *
 * Services:
 * - StrategyAiService: Generate marketing strategies with AI
 * - CampaignAnalysisService: Analyze campaign performance
 * - MarketingAiService: Adapt marketing hooks/headlines with AI
 *
 * APIs refactored from Supabase Edge Functions:
 * - adapt-hook
 */
@Module({
  imports: [ConfigModule],
  controllers: [MarketingController],
  providers: [StrategyAiService, CampaignAnalysisService, MarketingAiService],
  exports: [StrategyAiService, CampaignAnalysisService, MarketingAiService],
})
export class MarketingModule {}
