import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

type CategoryRow = {
  id: string;
  parent_id: string | null;
  hub_company_id: string;
};

@Injectable()
export class CatalogValidationRepo {
  constructor(private readonly prisma: PrismaService) {}

  async getCategoryChainIds(
    hubCompanyId: string,
    categoryId: string,
  ): Promise<string[]> {
    const rows = await this.prisma.$queryRaw<Array<{ id: string }>>`
      with recursive chain as (
        select id, parent_id, 0 as depth
        from mod_stock.categories
        where id = ${categoryId}::uuid and hub_company_id = ${hubCompanyId}::uuid

        union all

        select c.id, c.parent_id, chain.depth + 1
        from mod_stock.categories c
        join chain on chain.parent_id = c.id
        where c.hub_company_id = ${hubCompanyId}::uuid
      )
      select id from chain order by depth asc;
    `;
    return rows.map((r) => r.id);
  }

  async getAllowedMaterialsByCategoryIds(
    hubCompanyId: string,
    categoryIds: string[],
  ) {
    // Se não houver IDs, retorna vazio direto
    if (categoryIds.length === 0) return new Map<string, string[]>();

    const rows =
      await this.prisma.mod_stock_category_allowed_materials.findMany({
        where: {
          hub_company_id: hubCompanyId,
          category_id: { in: categoryIds },
        },
        select: { category_id: true, material_id: true },
      });

    const map = new Map<string, string[]>();
    for (const r of rows) {
      if (!map.has(r.category_id)) map.set(r.category_id, []);
      map.get(r.category_id)!.push(r.material_id);
    }
    return map;
  }

  async getAllowedUnitsByCategoryIds(
    hubCompanyId: string,
    categoryIds: string[],
  ) {
    if (categoryIds.length === 0) return new Map<string, string[]>();

    const rows = await this.prisma.mod_stock_category_allowed_units.findMany({
      where: { hub_company_id: hubCompanyId, category_id: { in: categoryIds } },
      select: { category_id: true, uom_code: true },
    });

    const map = new Map<string, string[]>();
    for (const r of rows) {
      if (!map.has(r.category_id)) map.set(r.category_id, []);
      map.get(r.category_id)!.push(r.uom_code);
    }
    return map;
  }

  async getDimensionSchemaId(
    hubCompanyId: string,
    categoryId: string,
  ): Promise<string | null> {
    const row = await this.prisma.categories.findFirst({
      where: { id: categoryId, hub_company_id: hubCompanyId },
      select: { dimension_schema: true },
    });
    return row?.dimension_schema || null;
  }

  async getDimensionSchemaDetails(hubCompanyId: string, schemaId: string) {
    // If schemaId is 'general' or invalid UUID, return null
    if (!schemaId || schemaId === 'general') return null;

    // Check if UUID
    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        schemaId,
      )
    )
      return null;

    const row = await this.prisma.catalog_dimension_schemas.findFirst({
      where: { id: schemaId, hub_company_id: hubCompanyId },
      select: { order_sequence: true, is_active: true, name: true },
    });
    return row;
  }

  async getSchemaAllowedUnits(
    hubCompanyId: string,
    schemaId: string,
  ): Promise<string[]> {
    const rows =
      await this.prisma.catalog_dimension_schema_allowed_units.findMany({
        where: {
          hub_company_id: hubCompanyId,
          schema_id: schemaId,
          is_active: true,
        },
        select: { uom_code: true },
      });
    return rows.map((r) => r.uom_code);
  }

  async categoryExists(hubCompanyId: string, categoryId: string) {
    const row = await this.prisma.categories.findFirst({
      where: { id: categoryId, hub_company_id: hubCompanyId },
      select: { id: true },
    });
    return !!row;
  }

  async materialExists(hubCompanyId: string, materialId: string) {
    const row = await this.prisma.stock_materials.findFirst({
      where: { id: materialId, hub_company_id: hubCompanyId },
      select: { id: true },
    });
    return !!row;
  }

  async unitExists(uomCode: string) {
    const rows = await this.prisma.units.findUnique({
      where: { code: uomCode },
      select: { code: true },
    });
    return !!rows;
  }
}
