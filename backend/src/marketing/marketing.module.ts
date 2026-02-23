import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MarketingController } from './marketing.controller';
import { StrategyAiService } from './services/strategy-ai.service';

/**
 * Marketing Module
 * Manages marketing-related operations including AI strategy generation
 * Moved from Supabase Edge Functions to NestJS backend
 */
@Module({
  imports: [ConfigModule],
  controllers: [MarketingController],
  providers: [StrategyAiService],
  exports: [StrategyAiService],
})
export class MarketingModule {}
