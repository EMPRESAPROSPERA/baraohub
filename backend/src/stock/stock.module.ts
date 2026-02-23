import { Module } from '@nestjs/common';
import { StockService } from './stock.service';
import { StockController } from './stock.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { CatalogValidationRepo } from './validation/catalog-validation.repo';
import { CatalogValidationService } from './validation/catalog-validation.service';
import { ProductImageService } from './services/product-image.service';

@Module({
  imports: [PrismaModule],
  controllers: [StockController],
  providers: [
    StockService,
    CatalogValidationRepo,
    CatalogValidationService,
    ProductImageService,
  ],
  exports: [StockService, CatalogValidationService, ProductImageService],
})
export class StockModule {}
