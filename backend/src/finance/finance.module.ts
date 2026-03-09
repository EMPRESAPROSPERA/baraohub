import { Module } from '@nestjs/common';
import { SupabaseModule } from '@/common/supabase.module';
import { ConfigModule } from '@nestjs/config';
import { FinanceController } from './finance.controller';
import { FinanceService } from './finance.service';
import { FinancialAssistantService } from './services/financial-assistant.service';
import { BankAccountsService } from './services/bank-accounts.service';
import { ChartOfAccountsService } from './services/chart-of-accounts.service';
import { ChartCategoriesService } from './services/chart-categories.service';
import { CostCentersService } from './services/cost-centers.service';
import { PaymentMethodsService } from './services/payment-methods.service';
import { PaymentRulesService } from './services/payment-rules.service';
import { PaymentConfigurationsService } from './services/payment-configurations.service';
import { CardBrandsService } from './services/card-brands.service';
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
    CostCentersService,
    PaymentMethodsService,
    PaymentRulesService,
    PaymentConfigurationsService,
    CardBrandsService,
    PrismaService,
  ],
  exports: [
    FinanceService,
    FinancialAssistantService,
    BankAccountsService,
    ChartOfAccountsService,
    ChartCategoriesService,
    CostCentersService,
    PaymentMethodsService,
    PaymentRulesService,
    PaymentConfigurationsService,
    CardBrandsService,
  ],
})
export class FinanceModule {}
