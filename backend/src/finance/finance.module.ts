import { Module } from '@nestjs/common';
import { SupabaseModule } from '@/common/supabase.module';
import { ConfigModule } from '@nestjs/config';
import { FinanceController } from './finance.controller';
import { FinanceService } from './finance.service';
import { FinancialAssistantService } from './services/financial-assistant.service';
import { BankAccountsService } from './services/bank-accounts.service';
import { ChartOfAccountsService } from './services/chart-of-accounts.service';
import { ChartCategoriesService } from './services/chart-categories.service';
import { PrismaService } from '@/prisma/prisma.service';

@Module({
  imports: [SupabaseModule, ConfigModule],
  controllers: [FinanceController],
  providers: [
    FinanceService,
    FinancialAssistantService,
    BankAccountsService,
    ChartOfAccountsService,
    ChartCategoriesService,
    PrismaService,
  ],
  exports: [
    FinanceService,
    FinancialAssistantService,
    BankAccountsService,
    ChartOfAccountsService,
    ChartCategoriesService,
  ],
})
export class FinanceModule {}
