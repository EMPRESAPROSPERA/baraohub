/**
 * Service para gerenciar configurações de unidades de medida
 */

import { Injectable, BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { CreateUnitsConfigDto } from '../dto/create-units-config.dto';
import { UpdateUnitsConfigDto } from '../dto/update-units-config.dto';

@Injectable()
export class UnitsConfigService {
  constructor(private prisma: PrismaService) {}

  /**
   * GET /api/units-config — Listar todas as configurações
   */
  async findAll(hubCompanyId: string) {
    const configs = (await this.prisma.$queryRaw`
      SELECT
        id,
        material_type,
        name,
        default_unit,
        allowed_units,
        conversion_factors,
        is_active,
        created_at,
        updated_at,
        hub_company_id
      FROM mod_stock.units_configuration
      WHERE hub_company_id = ${hubCompanyId}
      ORDER BY name ASC
    `) as unknown as any[];

    return {
      data: configs || [],
      meta: {
        total: (configs || []).length,
        company: hubCompanyId,
      },
    };
  }

  /**
   * GET /api/units-config/{id} — Obter uma configuração
   */
  async findOne(id: string, hubCompanyId: string) {
    const config = (await this.prisma.$queryRaw`
      SELECT * FROM mod_stock.units_configuration
      WHERE id = ${id} AND hub_company_id = ${hubCompanyId}
      LIMIT 1
    `) as unknown as any[];

    if (!config || config.length === 0) {
      throw new NotFoundException('Units configuration not found');
    }

    return config[0];
  }

  /**
   * POST /api/units-config — Criar nova configuração
   */
  async create(dto: CreateUnitsConfigDto, hubCompanyId: string) {
    // Validar que material_type é único para esta company
    const existing = (await this.prisma.$queryRaw`
      SELECT id FROM mod_stock.units_configuration
      WHERE material_type = ${dto.material_type}
      AND hub_company_id = ${hubCompanyId}
      LIMIT 1
    `) as unknown as any[];

    if (existing && existing.length > 0) {
      throw new ConflictException('Material type already exists for this company');
    }

    // Validar que default_unit está em allowed_units
    if (!dto.allowed_units.includes(dto.default_unit)) {
      throw new BadRequestException('default_unit must be in allowed_units');
    }

    // Validar que conversion_factors são > 0
    for (const [, value] of Object.entries(dto.conversion_factors)) {
      if (value <= 0) {
        throw new BadRequestException('Conversion factors must be > 0');
      }
    }

    // Inserir na database
    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    await this.prisma.$executeRawUnsafe(`
      INSERT INTO mod_stock.units_configuration
      (id, material_type, name, default_unit, allowed_units, conversion_factors, is_active, hub_company_id, created_at, updated_at)
      VALUES (
        '${id}',
        '${dto.material_type}',
        '${dto.name.replace(/'/g, "''")}',
        '${dto.default_unit}',
        '${JSON.stringify(dto.allowed_units).replace(/'/g, "''")}',
        '${JSON.stringify(dto.conversion_factors).replace(/'/g, "''")}',
        ${dto.is_active !== false ? 'true' : 'false'},
        '${hubCompanyId}',
        '${now}',
        '${now}'
      )
    `);

    return this.findOne(id, hubCompanyId);
  }

  /**
   * PATCH /api/units-config/{id} — Atualizar configuração
   */
  async update(id: string, dto: UpdateUnitsConfigDto, hubCompanyId: string) {
    // Verificar se existe
    const existing = await this.findOne(id, hubCompanyId);

    // Validar default_unit se alterado
    if (dto.default_unit || dto.allowed_units) {
      const allowedUnits = dto.allowed_units || existing.allowed_units;
      const defaultUnit = dto.default_unit || existing.default_unit;

      if (!allowedUnits.includes(defaultUnit)) {
        throw new BadRequestException('default_unit must be in allowed_units');
      }
    }

    // Validar conversion_factors se alterados
    if (dto.conversion_factors) {
      for (const [, value] of Object.entries(dto.conversion_factors)) {
        if (value <= 0) {
          throw new BadRequestException('Conversion factors must be > 0');
        }
      }
    }

    // Construir UPDATE
    const updates: string[] = [];
    const values: Record<string, unknown> = {};

    if (dto.name) {
      updates.push(`name = :name`);
      values.name = dto.name;
    }
    if (dto.default_unit) {
      updates.push(`default_unit = :default_unit`);
      values.default_unit = dto.default_unit;
    }
    if (dto.allowed_units) {
      updates.push(`allowed_units = :allowed_units`);
      values.allowed_units = JSON.stringify(dto.allowed_units);
    }
    if (dto.conversion_factors) {
      updates.push(`conversion_factors = :conversion_factors`);
      values.conversion_factors = JSON.stringify(dto.conversion_factors);
    }
    if (dto.is_active !== undefined) {
      updates.push(`is_active = :is_active`);
      values.is_active = dto.is_active;
    }

    if (updates.length === 0) {
      return existing;
    }

    updates.push(`updated_at = NOW()`);

    const setClause = updates.join(', ');
    const valueStr = Object.entries(values)
      .map(([key, val]) => {
        if (typeof val === 'string') {
          return `'${val.replace(/'/g, "''")}'`;
        }
        if (typeof val === 'boolean') {
          return val ? 'true' : 'false';
        }
        return val;
      })
      .join(',');

    await this.prisma.$executeRawUnsafe(`
      UPDATE mod_stock.units_configuration
      SET ${setClause}
      WHERE id = '${id}' AND hub_company_id = '${hubCompanyId}'
    `);

    return this.findOne(id, hubCompanyId);
  }

  /**
   * DELETE /api/units-config/{id} — Deletar configuração
   */
  async remove(id: string, hubCompanyId: string) {
    // Verificar se existe
    await this.findOne(id, hubCompanyId);

    // Verificar se tem items vinculados
    const itemsUsingConfig = (await this.prisma.$queryRaw`
      SELECT COUNT(*) as count
      FROM mod_stock.stock_movements
      WHERE units_config_id = ${id}
      LIMIT 1
    `) as unknown as any[];

    if (itemsUsingConfig && itemsUsingConfig[0].count > 0) {
      throw new ConflictException(
        `Cannot delete - ${itemsUsingConfig[0].count} items use this configuration`,
      );
    }

    // Deletar
    await this.prisma.$executeRawUnsafe(`
      DELETE FROM mod_stock.units_configuration
      WHERE id = '${id}' AND hub_company_id = '${hubCompanyId}'
    `);
  }
}
