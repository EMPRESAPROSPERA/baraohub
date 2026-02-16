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

  async getCategoryOrThrow(hubCompanyId: string, categoryId: string): Promise<CategoryRow> {
    const cat = await this.prisma.categories.findFirst({
      where: { id: categoryId, hub_company_id: hubCompanyId },
      select: { id: true, parent_id: true, hub_company_id: true },
    });

    if (!cat) throw new Error('CATEGORY_NOT_FOUND');
    return cat as CategoryRow;
  }

  async getCategoryParent(hubCompanyId: string, categoryId: string): Promise<CategoryRow | null> {
    const cat = await this.prisma.categories.findFirst({
      where: { id: categoryId, hub_company_id: hubCompanyId },
      select: { parent_id: true },
    });
    if (!cat?.parent_id) return null;

    const parent = await this.prisma.categories.findFirst({
      where: { id: cat.parent_id, hub_company_id: hubCompanyId },
      select: { id: true, parent_id: true, hub_company_id: true },
    });
    return parent as CategoryRow | null;
  }

  async getAllowedMaterialIds(hubCompanyId: string, categoryId: string): Promise<string[]> {
    const rows = await this.prisma.mod_stock_category_allowed_materials.findMany({
      where: { hub_company_id: hubCompanyId, category_id: categoryId },
      select: { material_id: true },
    });
    return rows.map(r => r.material_id);
  }

  // ✅ agora bate com o service: getAllowedUnits()
  async getAllowedUnits(hubCompanyId: string, categoryId: string): Promise<string[]> {
    const rows = await this.prisma.mod_stock_category_allowed_units.findMany({
      where: { hub_company_id: hubCompanyId, category_id: categoryId },
      select: { uom_code: true }, // <- precisa existir no schema
    });
    return rows.map(r => r.uom_code);
  }

  async materialExists(hubCompanyId: string, materialId: string): Promise<boolean> {
    const m = await this.prisma.stock_materials.findFirst({
      where: { id: materialId, hub_company_id: hubCompanyId },
      select: { id: true },
    });
    return !!m;
  }

  async unitExists(uomCode: string): Promise<boolean> {
    const u = await this.prisma.units.findUnique({
      where: { code: uomCode },
      select: { code: true },
    });
    return !!u;
  }
}
