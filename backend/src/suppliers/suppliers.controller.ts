/**
 * Controller para gerenciar fornecedores (suppliers)
 * Endpoints: GET/POST /api/suppliers, PATCH/DELETE /api/suppliers/:id
 */

import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { SuppliersService } from './suppliers.service';
import { CreateSupplierDto } from './dto/create-supplier.dto';
import { UpdateSupplierDto } from './dto/update-supplier.dto';
import { JwtAuthGuard } from '@/auth/jwt-auth.guard';
import { UserPayload } from '@/common/decorators/user-payload.decorator';

interface UserContext {
  company_id: string;
}

@ApiTags('Suppliers')
@Controller('api/suppliers')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class SuppliersController {
  constructor(private readonly service: SuppliersService) {}

  /**
   * GET /api/suppliers — Listar todos os fornecedores da empresa
   */
  @Get()
  @ApiOperation({
    summary: 'List all suppliers',
    description: 'Get all suppliers for the authenticated user company',
  })
  @ApiResponse({
    status: 200,
    description: 'List of suppliers',
    schema: {
      example: {
        data: [
          {
            id: 'supplier-001',
            name: 'Fornecedor de Madeira XYZ',
            contact_info: {
              email: 'contato@madeiraxyz.com',
              phone: '+55 11 98765-4321',
              address: 'Rua A, 123, São Paulo, SP',
            },
            payment_terms: '30 dias',
            status: 'active',
            created_at: '2026-02-22T10:00:00Z',
            hub_company_id: 'baraomoveis-uuid',
          },
        ],
        meta: { total: 1, company: 'baraomoveis' },
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async findAll(@UserPayload() user: UserContext) {
    const hubCompanyId = user.company_id;
    return this.service.findAll(hubCompanyId);
  }

  /**
   * GET /api/suppliers/:id — Obter um fornecedor específico
   */
  @Get(':id')
  @ApiOperation({ summary: 'Get supplier by ID' })
  @ApiResponse({ status: 200, description: 'Supplier details' })
  @ApiResponse({ status: 404, description: 'Not found' })
  async findOne(@Param('id') id: string, @UserPayload() user: UserContext) {
    return this.service.findOne(id, user.company_id);
  }

  /**
   * POST /api/suppliers — Criar novo fornecedor
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create new supplier',
    description: 'Create a new supplier for your company',
  })
  @ApiResponse({ status: 201, description: 'Supplier created' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 409, description: 'Email already exists' })
  async create(
    @Body() dto: CreateSupplierDto,
    @UserPayload() user: UserContext,
  ) {
    return this.service.create(dto, user.company_id);
  }

  /**
   * PATCH /api/suppliers/:id — Atualizar fornecedor
   */
  @Patch(':id')
  @ApiOperation({ summary: 'Update supplier' })
  @ApiResponse({ status: 200, description: 'Supplier updated' })
  @ApiResponse({ status: 404, description: 'Not found' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateSupplierDto,
    @UserPayload() user: UserContext,
  ) {
    return this.service.update(id, dto, user.company_id);
  }

  /**
   * DELETE /api/suppliers/:id — Deletar fornecedor
   */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete supplier' })
  @ApiResponse({ status: 204, description: 'Supplier deleted' })
  @ApiResponse({ status: 404, description: 'Not found' })
  @ApiResponse({ status: 409, description: 'Has linked purchase orders' })
  async remove(@Param('id') id: string, @UserPayload() user: UserContext) {
    await this.service.remove(id, user.company_id);
  }

  /**
   * POST /api/suppliers/:id/materials — Linkar material ao fornecedor
   */
  @Post(':id/materials')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Link material to supplier' })
  @ApiResponse({ status: 201, description: 'Material linked' })
  @ApiResponse({ status: 404, description: 'Supplier or material not found' })
  @ApiResponse({ status: 409, description: 'Material already linked' })
  async linkMaterial(
    @Param('id') supplierId: string,
    @Body('catalog_item_id') catalogItemId: string,
    @UserPayload() user: UserContext,
  ) {
    return this.service.linkMaterial(
      supplierId,
      catalogItemId,
      user.company_id,
    );
  }

  /**
   * DELETE /api/suppliers/:id/materials/:catalogItemId — Deslinkar material
   */
  @Delete(':id/materials/:catalogItemId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Unlink material from supplier' })
  @ApiResponse({ status: 204, description: 'Material unlinked' })
  @ApiResponse({ status: 404, description: 'Link not found' })
  async unlinkMaterial(
    @Param('id') supplierId: string,
    @Param('catalogItemId') catalogItemId: string,
    @UserPayload() user: UserContext,
  ) {
    await this.service.unlinkMaterial(
      supplierId,
      catalogItemId,
      user.company_id,
    );
  }

  /**
   * GET /api/suppliers/:id/materials — Listar materiais de um fornecedor
   */
  @Get(':id/materials')
  @ApiOperation({ summary: 'Get materials linked to supplier' })
  @ApiResponse({ status: 200, description: 'List of materials' })
  @ApiResponse({ status: 404, description: 'Supplier not found' })
  async findMaterials(
    @Param('id') supplierId: string,
    @UserPayload() user: UserContext,
  ) {
    return this.service.findMaterials(supplierId, user.company_id);
  }

  /**
   * GET /api/suppliers/search?material_name={name} — Buscar fornecedores por material
   */
  @Get('search')
  @ApiOperation({ summary: 'Search suppliers by material name' })
  @ApiResponse({
    status: 200,
    description: 'List of suppliers with matching materials',
  })
  async searchByMaterial(
    @Query('material_name') materialName: string,
    @UserPayload() user: UserContext,
  ) {
    if (!materialName || materialName.trim().length === 0) {
      return { data: [], meta: { total: 0 } };
    }
    return this.service.searchByMaterial(materialName, user.company_id);
  }
}
