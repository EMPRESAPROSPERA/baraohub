import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { EvolutionModule } from './evolution/evolution.module';
import { ChatwootModule } from './chatwoot/chatwoot.module';
import { N8nModule } from './n8n/n8n.module';
import { envValidationSchema } from './common/config/env.validation';
import { SupabaseModule } from './common/supabase.module';
import { PrismaModule } from './prisma/prisma.module';
import { HealthModule } from './health/health.module';
import { ProductsModule } from './products/products.module';
import { CustomersModule } from './customers/customers.module';
import { SalesModule } from './sales/sales.module';
import { StockModule } from './stock/stock.module';
import { FinanceModule } from './finance/finance.module';
import { RhModule } from './rh/rh.module';
import { MarketingModule } from './marketing/marketing.module';
import { MessagingModule } from './messaging/messaging.module';
import { AuditModule } from './audit/audit.module';
import { MigrationsModule } from './migrations/migrations.module';
import { SuppliersModule } from './suppliers/suppliers.module';
import { InternalManagementModule } from './internal-management/internal-management.module';
import { CrmModule } from './crm/crm.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: envValidationSchema,
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 100,
      },
    ]),
    SupabaseModule,
    PrismaModule,
    HealthModule,
    AuthModule,
    EvolutionModule,
    ChatwootModule,
    N8nModule,
    ProductsModule,
    CustomersModule,
    SalesModule,
    StockModule,
    FinanceModule,
    RhModule,
    MarketingModule,
    MessagingModule,
    AuditModule,
    MigrationsModule,
    SuppliersModule,
    InternalManagementModule,
    CrmModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
