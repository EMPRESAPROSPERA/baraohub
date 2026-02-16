import { Module } from '@nestjs/common';
import { StockService } from './stock.service';
import { StockController } from './stock.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { CatalogValidationRepo } from './validation/catalog-validation.repo';
import { CatalogValidationService } from './validation/catalog-validation.service';

@Module({
  imports: [PrismaModule],
  controllers: [StockController],
  providers: [StockService, CatalogValidationRepo, CatalogValidationService],
  exports: [StockService, CatalogValidationService],
})
export class StockModule {}
