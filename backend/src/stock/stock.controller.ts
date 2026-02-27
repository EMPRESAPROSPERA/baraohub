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
  HttpCode,
} from '@nestjs/common';
import { StockService } from './stock.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UserPayload } from '../common/decorators/user-payload.decorator';
import type { JwtPayload } from '../common/types/jwt-payload.type';
import { CreateStockMovementDto } from './dto/create-stock-movement.dto';
import { StockAdjustmentDto } from './dto/stock-adjustment.dto';
import { CreateCatalogItemDto } from './dto/create-catalog-item.dto';
import { CreateDimensionSchemaDto } from './dto/create-dimension-schema.dto';
import { ListProductsQueryDto } from './dto/list-products-query.dto';
import { CreateMaterialDto } from './dto/create-material.dto';
import { UpdateMaterialDto } from './dto/update-material.dto';
import { ListMaterialsQueryDto } from './dto/list-materials-query.dto';
import { ReverseStockMovementDto } from './dto/reverse-stock-movement.dto';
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
    @UserPayload() user: JwtPayload | undefined,
    @Query('companyId') companyId?: string,
  ) {
    return this.stockService.getStats(user, companyId);
  }

  @Get('movements')
  findAllMovements(
    @UserPayload() user: JwtPayload | undefined,
    @Query('companyId') companyId?: string,
    @Query() query?: unknown,
  ) {
    return this.stockService.findAllMovements(user, companyId, query);
  }

  @Get('balances')
  findAllBalances(
    @UserPayload() user: JwtPayload | undefined,
    @Query('companyId') companyId?: string,
  ) {
    return this.stockService.findAllBalances(user, companyId);
  }

  @Get('balances/:productId')
  findBalancesByProduct(
    @Param('productId') productId: string,
    @UserPayload() user: JwtPayload | undefined,
    @Query('companyId') companyId?: string,
  ) {
    return this.stockService.findBalancesByProduct(productId, user, companyId);
  }

  @Post('movements')
  createMovement(
    @Body() dto: CreateStockMovementDto,
    @UserPayload() user: JwtPayload | undefined,
    @Query('companyId') companyId?: string,
  ) {
    return this.stockService.createMovement(dto, user, companyId);
  }

  @Delete('movements/:id')
  @HttpCode(201)
  reverseMovement(
    @Param('id') movementId: string,
    @Body() dto: ReverseStockMovementDto,
    @UserPayload() user: JwtPayload | undefined,
    @Query('companyId') companyId?: string,
  ) {
    return this.stockService.reverseMovement(movementId, dto, user, companyId);
  }

  @Post('adjust')
  adjustStock(
    @Body() dto: StockAdjustmentDto,
    @UserPayload() user: JwtPayload | undefined,
    @Query('companyId') companyId?: string,
  ) {
    return this.stockService.adjustStock(dto, user, companyId);
  }

  @Get('dof-breakdown')
  getDofBreakdown(
    @UserPayload() user: JwtPayload | undefined,
    @Query('companyId') companyId?: string,
  ) {
    return this.stockService.getDofBreakdown(user, companyId);
  }

  @Get('catalog')
  async listCatalogItems(
    @Query() query: ListProductsQueryDto,
    @UserPayload() user: JwtPayload | undefined,
    @Query('companyId') companyId?: string,
  ) {
    const targetCompanyId = String(companyId || (user?.user_metadata as Record<string, unknown>)?.company_id || '');
    return this.stockService.listProducts(query, targetCompanyId);
  }

  @Get('catalog/:id')
  async getCatalogItem(
    @Param('id') id: string,
    @UserPayload() user: JwtPayload | undefined,
    @Query('companyId') companyId?: string,
  ) {
    const targetCompanyId = String(companyId || (user?.user_metadata as Record<string, unknown>)?.company_id || '');
    return this.stockService.getCatalogItem(id, targetCompanyId);
  }

  @Post('catalog')
  async createCatalogItem(
    @Body() dto: CreateCatalogItemDto,
    @UserPayload() user: JwtPayload | undefined,
    @Query('companyId') companyId?: string,
  ) {
    // Validate schema properties before saving
    await this.catalogValidationService.validateBeforeSave(dto);

    const targetCompanyId = String(companyId || (user?.user_metadata as Record<string, unknown>)?.company_id || '');
    return this.stockService.createCatalogItem(targetCompanyId, dto);
  }

  @Delete('units/:code')
  async deleteUnit(@Param('code') code: string, @UserPayload() user: JwtPayload | undefined) {
    return this.stockService.deleteUnit(code, user);
  }

  /**
   * GET /api/stock/catalog-items/:id/suppliers — Listar fornecedores de um material
   */
  @Get('catalog-items/:id/suppliers')
  async getSuppliers(
    @Param('id') catalogItemId: string,
    @UserPayload() user: JwtPayload | undefined,
    @Query('companyId') companyId?: string,
  ) {
    const targetCompanyId = String(companyId || (user?.user_metadata as Record<string, unknown>)?.company_id || '');
    return this.stockService.getSuppliers(catalogItemId, targetCompanyId);
  }

  /**
   * POST /api/stock/catalog-items/:id/suppliers — Linkar fornecedor a material
   */
  @Post('catalog-items/:id/suppliers')
  async linkSupplier(
    @Param('id') catalogItemId: string,
    @Body('supplier_id') supplierId: string,
    @UserPayload() user: JwtPayload | undefined,
    @Query('companyId') companyId?: string,
  ) {
    const targetCompanyId = String(companyId || (user?.user_metadata as Record<string, unknown>)?.company_id || '');
    return this.stockService.linkSupplier(
      catalogItemId,
      supplierId,
      targetCompanyId,
    );
  }

  /**
   * DELETE /api/stock/catalog-items/:id/suppliers/:supplierId — Deslinkar fornecedor
   */
  @Delete('catalog-items/:id/suppliers/:supplierId')
  async unlinkSupplier(
    @Param('id') catalogItemId: string,
    @Param('supplierId') supplierId: string,
    @UserPayload() user: JwtPayload | undefined,
    @Query('companyId') companyId?: string,
  ) {
    const targetCompanyId = String(companyId || (user?.user_metadata as Record<string, unknown>)?.company_id || '');
    await this.stockService.unlinkSupplier(
      catalogItemId,
      supplierId,
      targetCompanyId,
    );
  }

  /**
   * POST /api/stock/dimension-schemas — Criar novo schema de dimensões
   */
  @Post('dimension-schemas')
  async createDimensionSchema(
    @Body() dto: CreateDimensionSchemaDto,
    @UserPayload() user: JwtPayload | undefined,
    @Query('companyId') companyId?: string,
  ) {
    const targetCompanyId = String(companyId || (user?.user_metadata as Record<string, unknown>)?.company_id || '');
    return this.stockService.createDimensionSchema(user, targetCompanyId, dto);
  }

  /**
   * GET /api/stock/dimension-schemas — Listar schemas de dimensões
   */
  @Get('dimension-schemas')
  async getDimensionSchemas(
    @UserPayload() user: JwtPayload | undefined,
    @Query('companyId') companyId?: string,
  ) {
    const targetCompanyId = String(companyId || (user?.user_metadata as Record<string, unknown>)?.company_id || '');
    return this.stockService.getDimensionSchemas(user, targetCompanyId);
  }

  /**
   * GET /api/stock/dimension-schemas/:id — Obter schema de dimensões específico
   */
  @Get('dimension-schemas/:id')
  async getDimensionSchemaById(
    @Param('id') schemaId: string,
    @UserPayload() user: JwtPayload | undefined,
    @Query('companyId') companyId?: string,
  ) {
    const targetCompanyId = String(companyId || (user?.user_metadata as Record<string, unknown>)?.company_id || '');
    return this.stockService.getDimensionSchemaById(
      user,
      targetCompanyId,
      schemaId,
    );
  }

  /**
   * POST /api/stock/materials — Criar novo material
   */
  @Post('materials')
  @HttpCode(201)
  async createMaterial(
    @Body() dto: CreateMaterialDto,
    @UserPayload() user: JwtPayload | undefined,
    @Query('companyId') companyId?: string,
  ) {
    const targetCompanyId = String(companyId || (user?.user_metadata as Record<string, unknown>)?.company_id || '');
    return this.stockService.createMaterial(dto, targetCompanyId);
  }

  /**
   * GET /api/stock/materials — Listar materiais com filtros e paginação
   */
  @Get('materials')
  async listMaterials(
    @Query() query: ListMaterialsQueryDto,
    @UserPayload() user: JwtPayload | undefined,
    @Query('companyId') companyId?: string,
  ) {
    const targetCompanyId = String(companyId || (user?.user_metadata as Record<string, unknown>)?.company_id || '');
    return this.stockService.listMaterials(query, targetCompanyId);
  }

  /**
   * GET /api/stock/materials/:id — Obter detalhe de um material
   */
  @Get('materials/:id')
  async getMaterial(
    @Param('id') id: string,
    @UserPayload() user: JwtPayload | undefined,
    @Query('companyId') companyId?: string,
  ) {
    const targetCompanyId = String(companyId || (user?.user_metadata as Record<string, unknown>)?.company_id || '');
    return this.stockService.getMaterial(id, targetCompanyId);
  }

  /**
   * PUT /api/stock/materials/:id — Atualizar material existente
   */
  @Patch('materials/:id')
  async updateMaterial(
    @Param('id') id: string,
    @Body() dto: UpdateMaterialDto,
    @UserPayload() user: JwtPayload | undefined,
    @Query('companyId') companyId?: string,
  ) {
    const targetCompanyId = String(companyId || (user?.user_metadata as Record<string, unknown>)?.company_id || '');
    return this.stockService.updateMaterial(id, dto, targetCompanyId);
  }

  /**
   * DELETE /api/stock/materials/:id — Deletar material
   */
  @Delete('materials/:id')
  @HttpCode(204)
  async deleteMaterial(
    @Param('id') id: string,
    @UserPayload() user: JwtPayload | undefined,
    @Query('companyId') companyId?: string,
  ) {
    const targetCompanyId = String(companyId || (user?.user_metadata as Record<string, unknown>)?.company_id || '');
    await this.stockService.deleteMaterial(id, targetCompanyId);
  }
}
