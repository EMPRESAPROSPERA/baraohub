import { Module } from '@nestjs/common';
import { StockService } from './stock.service';
import { StockController } from './stock.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { CatalogValidationRepo } from './validation/catalog-validation.repo';
import { CatalogValidationService } from './validation/catalog-validation.service';
import { ProductImageService } from './services/product-image.service';
import { UnitsConfigService } from './services/units-config.service';
import { UnitsValidationService } from './services/units-validation.service';
import { UnitsConfigController } from './controllers/units-config.controller';

@Module({
  imports: [PrismaModule],
  controllers: [StockController, UnitsConfigController],
  providers: [
    StockService,
    CatalogValidationRepo,
    CatalogValidationService,
    ProductImageService,
    UnitsConfigService,
    UnitsValidationService,
  ],
  exports: [
    StockService,
    CatalogValidationService,
    ProductImageService,
    UnitsConfigService,
    UnitsValidationService,
  ],
})
export class StockModule {}
