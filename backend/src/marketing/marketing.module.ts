import { Module } from '@nestjs/common';
import { SupabaseModule } from '../common/supabase.module';
import { ConfigModule } from '@nestjs/config';
import { MarketingController } from './marketing.controller';
import { StrategyAiService } from './services/strategy-ai.service';
import { CampaignAnalysisService } from './services/campaign-analysis.service';
import { MarketingAiService } from './services/marketing-ai.service';
import { MarketingTrackerService } from './services/marketing-tracker.service';
import { ContentMiningService } from './services/content-mining.service';
import { CopywriterService } from './services/copywriter.service';
import { CreativeGeneratorService } from './services/creative-generator.service';
import { StrategyGeneratorService } from './services/strategy-generator.service';

/**
 * Marketing Module
 * Manages marketing-related operations including AI strategy generation, campaign analysis, content adaptation, event tracking, and trend analysis
 * Moved from Supabase Edge Functions to NestJS backend
 *
 * Services:
 * - StrategyAiService: Generate marketing strategies with AI
 * - CampaignAnalysisService: Analyze campaign performance
 * - MarketingAiService: Adapt marketing hooks/headlines with AI
 * - MarketingTrackerService: Track marketing events and create leads
 * - ContentMiningService: Analyze marketing trends and content strategies
 *
 * APIs refactored from Supabase Edge Functions:
 * - adapt-hook
 * - marketing-tracker
 * - content-mining-ai
 */
@Module({
  imports: [SupabaseModule, ConfigModule],
  controllers: [MarketingController],
  providers: [
    StrategyAiService,
    CampaignAnalysisService,
    MarketingAiService,
    MarketingTrackerService,
    ContentMiningService,
    CopywriterService,
    CreativeGeneratorService,
    StrategyGeneratorService,
  ],
  exports: [
    StrategyAiService,
    CampaignAnalysisService,
    MarketingAiService,
    MarketingTrackerService,
    ContentMiningService,
    CopywriterService,
    CreativeGeneratorService,
    StrategyGeneratorService,
  ],
})
export class MarketingModule {}
