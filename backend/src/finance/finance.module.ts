import { Module } from '@nestjs/common';
import { SupabaseModule } from '../common/supabase.module';
import { ConfigModule } from '@nestjs/config';
import { FinanceController } from './finance.controller';
import { FinanceService } from './finance.service';
import { FinancialAssistantService } from './services/financial-assistant.service';
import { PrismaService } from '../prisma/prisma.service';

@Module({
  imports: [SupabaseModule, ConfigModule],
  controllers: [FinanceController],
  providers: [FinanceService, FinancialAssistantService, PrismaService],
  exports: [FinanceService, FinancialAssistantService],
})
export class FinanceModule {}
