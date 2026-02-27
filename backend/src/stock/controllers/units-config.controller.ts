/**
 * Controller para gerenciar configurações de unidades de medida
 * Endpoints: GET/POST /api/units-config, PATCH/DELETE /api/units-config/:id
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
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { UnitsConfigService } from '../services/units-config.service';
import { CreateUnitsConfigDto } from '../dto/create-units-config.dto';
import { UpdateUnitsConfigDto } from '../dto/update-units-config.dto';
import { JwtAuthGuard } from '@/auth/jwt-auth.guard';
import { UserPayload } from '@/common/decorators/user-payload.decorator';

interface UserContext {
  company_id: string;
}

@ApiTags('Units Configuration')
@Controller('api/units-config')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class UnitsConfigController {
  constructor(private readonly service: UnitsConfigService) {}

  /**
   * GET /api/units-config — Listar todas as configurações da empresa
   */
  @Get()
  @ApiOperation({
    summary: 'List all units configurations',
    description:
      'Get all units configurations for the authenticated user company',
  })
  @ApiResponse({
    status: 200,
    description: 'List of units configurations',
    schema: {
      example: {
        data: [
          {
            id: 'unit-config-001',
            material_type: 'wood',
            name: 'Madeira',
            default_unit: 'm',
            allowed_units: ['m', 'cm', 'mm'],
            conversion_factors: { m_to_cm: 100, m_to_mm: 1000 },
            is_active: true,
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
   * GET /api/units-config/:id — Obter uma configuração específica
   */
  @Get(':id')
  @ApiOperation({ summary: 'Get units configuration by ID' })
  @ApiResponse({ status: 200, description: 'Units configuration' })
  @ApiResponse({ status: 404, description: 'Not found' })
  async findOne(@Param('id') id: string, @UserPayload() user: UserContext) {
    return this.service.findOne(id, user.company_id);
  }

  /**
   * POST /api/units-config — Criar nova configuração
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create new units configuration',
    description:
      'Create a new units configuration for materials in your company',
  })
  @ApiResponse({ status: 201, description: 'Configuration created' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 409, description: 'Material type already exists' })
  async create(
    @Body() dto: CreateUnitsConfigDto,
    @UserPayload() user: UserContext,
  ) {
    return this.service.create(dto, user.company_id);
  }

  /**
   * PATCH /api/units-config/:id — Atualizar configuração
   */
  @Patch(':id')
  @ApiOperation({ summary: 'Update units configuration' })
  @ApiResponse({ status: 200, description: 'Configuration updated' })
  @ApiResponse({ status: 404, description: 'Not found' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateUnitsConfigDto,
    @UserPayload() user: UserContext,
  ) {
    return this.service.update(id, dto, user.company_id);
  }

  /**
   * DELETE /api/units-config/:id — Deletar configuração
   */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete units configuration' })
  @ApiResponse({ status: 204, description: 'Configuration deleted' })
  @ApiResponse({ status: 404, description: 'Not found' })
  @ApiResponse({ status: 409, description: 'Cannot delete - has linked items' })
  async remove(@Param('id') id: string, @UserPayload() user: UserContext) {
    await this.service.remove(id, user.company_id);
  }
}
