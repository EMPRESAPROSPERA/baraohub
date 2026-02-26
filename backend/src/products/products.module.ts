import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ProductsService } from './products.service';
import { PricingAnalysisService } from './services/pricing-analysis.service';
import { ProductsController } from './products.controller';
import { StockModule } from '../stock/stock.module';

@Module({
  imports: [StockModule, ConfigModule],
  controllers: [ProductsController],
  providers: [ProductsService, PricingAnalysisService],
})
export class ProductsModule {}
