import {
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { StockService } from './stock.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UserPayload } from '../common/decorators/user-payload.decorator';
import { CreateStockMovementDto } from './dto/create-stock-movement.dto';
import { StockAdjustmentDto } from './dto/stock-adjustment.dto';
import { CreateCatalogItemDto } from './dto/create-catalog-item.dto';
import { CreateDimensionSchemaDto } from './dto/create-dimension-schema.dto';
import { ListProductsQueryDto } from './dto/list-products-query.dto';
import { CatalogValidationService } from './validation/catalog-validation.service';

@Controller('api/stock')
@UseGuards(JwtAuthGuard)
export class StockController {
  constructor(
    private readonly stockService: StockService,
    private readonly catalogValidationService: CatalogValidationService,
  ) {}

  @Get('stats')
  getStats(
    @UserPayload() user: unknown,
    @Query('companyId') companyId?: string,
  ) {
    return this.stockService.getStats(user, companyId);
  }

  @Get('movements')
  findAllMovements(
    @UserPayload() user: unknown,
    @Query('companyId') companyId?: string,
    @Query() query?: unknown,
  ) {
    return this.stockService.findAllMovements(user, companyId, query);
  }

  @Get('balances')
  findAllBalances(
    @UserPayload() user: unknown,
    @Query('companyId') companyId?: string,
  ) {
    return this.stockService.findAllBalances(user, companyId);
  }

  @Get('balances/:productId')
  findBalancesByProduct(
    @Param('productId') productId: string,
    @UserPayload() user: unknown,
    @Query('companyId') companyId?: string,
  ) {
    return this.stockService.findBalancesByProduct(productId, user, companyId);
  }

  @Post('movements')
  createMovement(
    @Body() dto: CreateStockMovementDto,
    @UserPayload() user: unknown,
    @Query('companyId') companyId?: string,
  ) {
    return this.stockService.createMovement(dto, user, companyId);
  }

  @Post('adjust')
  adjustStock(
    @Body() dto: StockAdjustmentDto,
    @UserPayload() user: unknown,
    @Query('companyId') companyId?: string,
  ) {
    return this.stockService.adjustStock(dto, user, companyId);
  }

  @Get('dof-breakdown')
  getDofBreakdown(
    @UserPayload() user: unknown,
    @Query('companyId') companyId?: string,
  ) {
    return this.stockService.getDofBreakdown(user, companyId);
  }

  @Get('catalog')
  async listCatalogItems(
    @Query() query: ListProductsQueryDto,
    @UserPayload() user: unknown,
    @Query('companyId') companyId?: string,
  ) {
    const targetCompanyId =
      companyId || (user as unknown)?.user_metadata?.company_id;
    return this.stockService.listProducts(query, targetCompanyId);
  }

  @Get('catalog/:id')
  async getCatalogItem(
    @Param('id') id: string,
    @UserPayload() user: unknown,
    @Query('companyId') companyId?: string,
  ) {
    const targetCompanyId =
      companyId || (user as unknown)?.user_metadata?.company_id;
    return this.stockService.getCatalogItem(id, targetCompanyId);
  }

  @Post('catalog')
  async createCatalogItem(
    @Body() dto: CreateCatalogItemDto,
    @UserPayload() user: unknown,
    @Query('companyId') companyId?: string,
  ) {
    // Validate schema properties before saving
    await this.catalogValidationService.validateBeforeSave(dto);

    const targetCompanyId =
      companyId || (user as unknown)?.user_metadata?.company_id;
    return this.stockService.createCatalogItem(targetCompanyId, dto);
  }

  @Delete('units/:code')
  async deleteUnit(@Param('code') code: string, @UserPayload() user: unknown) {
    return this.stockService.deleteUnit(code, user);
  }

  /**
   * GET /api/stock/catalog-items/:id/suppliers — Listar fornecedores de um material
   */
  @Get('catalog-items/:id/suppliers')
  async getSuppliers(
    @Param('id') catalogItemId: string,
    @UserPayload() user: unknown,
    @Query('companyId') companyId?: string,
  ) {
    const targetCompanyId = companyId || user?.user_metadata?.company_id;
    return this.stockService.getSuppliers(catalogItemId, targetCompanyId);
  }

  /**
   * POST /api/stock/catalog-items/:id/suppliers — Linkar fornecedor a material
   */
  @Post('catalog-items/:id/suppliers')
  async linkSupplier(
    @Param('id') catalogItemId: string,
    @Body('supplier_id') supplierId: string,
    @UserPayload() user: unknown,
    @Query('companyId') companyId?: string,
  ) {
    const targetCompanyId = companyId || user?.user_metadata?.company_id;
    return this.stockService.linkSupplier(catalogItemId, supplierId, targetCompanyId);
  }

  /**
   * DELETE /api/stock/catalog-items/:id/suppliers/:supplierId — Deslinkar fornecedor
   */
  @Delete('catalog-items/:id/suppliers/:supplierId')
  async unlinkSupplier(
    @Param('id') catalogItemId: string,
    @Param('supplierId') supplierId: string,
    @UserPayload() user: unknown,
    @Query('companyId') companyId?: string,
  ) {
    const targetCompanyId = companyId || user?.user_metadata?.company_id;
    await this.stockService.unlinkSupplier(catalogItemId, supplierId, targetCompanyId);
  }

  /**
   * POST /api/stock/dimension-schemas — Criar novo schema de dimensões
   */
  @Post('dimension-schemas')
  async createDimensionSchema(
    @Body() dto: CreateDimensionSchemaDto,
    @UserPayload() user: unknown,
    @Query('companyId') companyId?: string,
  ) {
    const targetCompanyId = companyId || user?.user_metadata?.company_id;
    return this.stockService.createDimensionSchema(user, targetCompanyId, dto);
  }

  /**
   * GET /api/stock/dimension-schemas — Listar schemas de dimensões
   */
  @Get('dimension-schemas')
  async getDimensionSchemas(
    @UserPayload() user: unknown,
    @Query('companyId') companyId?: string,
  ) {
    const targetCompanyId = companyId || user?.user_metadata?.company_id;
    return this.stockService.getDimensionSchemas(user, targetCompanyId);
  }

  /**
   * GET /api/stock/dimension-schemas/:id — Obter schema de dimensões específico
   */
  @Get('dimension-schemas/:id')
  async getDimensionSchemaById(
    @Param('id') schemaId: string,
    @UserPayload() user: unknown,
    @Query('companyId') companyId?: string,
  ) {
    const targetCompanyId = companyId || user?.user_metadata?.company_id;
    return this.stockService.getDimensionSchemaById(user, targetCompanyId, schemaId);
  }
}
