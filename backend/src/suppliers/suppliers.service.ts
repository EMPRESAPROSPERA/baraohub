/**
 * Service para gerenciar fornecedores (suppliers)
 */

import {
  Injectable,
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { CreateSupplierDto } from './dto/create-supplier.dto';
import { UpdateSupplierDto } from './dto/update-supplier.dto';

@Injectable()
export class SuppliersService {
  constructor(private prisma: PrismaService) {}

  /**
   * GET /api/suppliers — Listar todos os fornecedores
   */
  async findAll(hubCompanyId: string) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const suppliers = (await this.prisma.$queryRaw`
      SELECT
        id,
        name,
        contact_info,
        payment_terms,
        status,
        created_at,
        updated_at,
        hub_company_id
      FROM mod_suppliers.suppliers
      WHERE hub_company_id = ${hubCompanyId}
      ORDER BY name ASC
    `) as unknown as any[];

    return {
      data: suppliers || [],
      meta: {
        total: (suppliers || []).length,
        company: hubCompanyId,
      },
    };
  }

  /**
   * GET /api/suppliers/{id} — Obter um fornecedor
   */
  async findOne(id: string, hubCompanyId: string) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const supplier = (await this.prisma.$queryRaw`
      SELECT * FROM mod_suppliers.suppliers
      WHERE id = ${id} AND hub_company_id = ${hubCompanyId}
      LIMIT 1
    `) as unknown as any[];

    if (!supplier || supplier.length === 0) {
      throw new NotFoundException('Supplier not found');
    }

    // eslint-disable-next-line @typescript-eslint/no-unsafe-return
    return supplier[0];
  }

  /**
   * POST /api/suppliers — Criar novo fornecedor
   */
  async create(dto: CreateSupplierDto, hubCompanyId: string) {
    // Validar que email é único para esta empresa
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const existing = (await this.prisma.$queryRaw`
      SELECT id FROM mod_suppliers.suppliers
      WHERE (contact_info->>'email') = ${dto.contact_info.email}
      AND hub_company_id = ${hubCompanyId}
      LIMIT 1
    `) as unknown as any[];

    if (existing && existing.length > 0) {
      throw new ConflictException(
        'Supplier with this email already exists for this company',
      );
    }

    // Inserir na database
    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    await this.prisma.$executeRawUnsafe(`
      INSERT INTO mod_suppliers.suppliers
      (id, name, contact_info, payment_terms, status, hub_company_id, created_at, updated_at)
      VALUES (
        '${id}',
        '${dto.name.replace(/'/g, "''")}',
        '${JSON.stringify(dto.contact_info).replace(/'/g, "''")}',
        ${dto.payment_terms ? `'${dto.payment_terms.replace(/'/g, "''")}'` : 'NULL'},
        '${dto.status || 'active'}',
        '${hubCompanyId}',
        '${now}',
        '${now}'
      )
    `);

    return this.findOne(id, hubCompanyId);
  }

  /**
   * PATCH /api/suppliers/{id} — Atualizar fornecedor
   */
  async update(id: string, dto: UpdateSupplierDto, hubCompanyId: string) {
    // Verificar se existe
    await this.findOne(id, hubCompanyId);

    // Construir UPDATE
    const updates: string[] = [];

    if (dto.name) {
      updates.push(`name = '${dto.name.replace(/'/g, "''")}'`);
    }
    if (dto.contact_info) {
      updates.push(
        `contact_info = '${JSON.stringify(dto.contact_info).replace(/'/g, "''")}'`,
      );
    }
    if (dto.payment_terms) {
      updates.push(
        `payment_terms = '${dto.payment_terms.replace(/'/g, "''")}'`,
      );
    }
    if (dto.status !== undefined) {
      updates.push(`status = '${dto.status}'`);
    }

    if (updates.length === 0) {
      return this.findOne(id, hubCompanyId);
    }

    updates.push('updated_at = NOW()');

    const setClause = updates.join(', ');

    await this.prisma.$executeRawUnsafe(`
      UPDATE mod_suppliers.suppliers
      SET ${setClause}
      WHERE id = '${id}' AND hub_company_id = '${hubCompanyId}'
    `);

    return this.findOne(id, hubCompanyId);
  }

  /**
   * DELETE /api/suppliers/{id} — Deletar fornecedor
   */
  async remove(id: string, hubCompanyId: string) {
    // Verificar se existe
    await this.findOne(id, hubCompanyId);

    // Verificar se tem pedidos vinculados
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const ordersLinked = (await this.prisma.$queryRaw`
      SELECT COUNT(*) as count
      FROM mod_supply.purchase_orders
      WHERE supplier_id = ${id}
      LIMIT 1
    `) as unknown as any[];

    // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
    if (ordersLinked && ordersLinked[0].count > 0) {
      throw new ConflictException(
        // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
        `Cannot delete - ${ordersLinked[0].count} purchase orders linked`,
      );
    }

    // Deletar
    await this.prisma.$executeRawUnsafe(`
      DELETE FROM mod_suppliers.suppliers
      WHERE id = '${id}' AND hub_company_id = '${hubCompanyId}'
    `);
  }

  /**
   * POST /api/suppliers/{id}/materials — Linkar material
   */
  async linkMaterial(
    supplierId: string,
    catalogItemId: string,
    hubCompanyId: string,
  ) {
    // Verificar se supplier existe
    await this.findOne(supplierId, hubCompanyId);

    // Verificar se material existe (catálogo)
    const material = await this.prisma.catalog_items.findFirst({
      where: {
        id: catalogItemId,
        hub_company_id: hubCompanyId,
      },
    });

    if (!material) {
      throw new NotFoundException('Catalog item not found or access denied');
    }

    // Verificar se já está linkado
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const existing = (await this.prisma.$queryRaw`
      SELECT id FROM mod_suppliers.supplier_materials
      WHERE supplier_id = ${supplierId}
      AND catalog_item_id = ${catalogItemId}
      LIMIT 1
    `) as unknown as any[];

    if (existing && existing.length > 0) {
      throw new ConflictException('Material already linked to this supplier');
    }

    // Inserir relação
    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    await this.prisma.$executeRawUnsafe(`
      INSERT INTO mod_suppliers.supplier_materials
      (id, supplier_id, catalog_item_id, hub_company_id, created_at)
      VALUES (
        '${id}',
        '${supplierId}',
        '${catalogItemId}',
        '${hubCompanyId}',
        '${now}'
      )
    `);

    return {
      id,
      supplier_id: supplierId,
      catalog_item_id: catalogItemId,
      hub_company_id: hubCompanyId,
      created_at: now,
    };
  }

  /**
   * DELETE /api/suppliers/{id}/materials/{catalogItemId} — Deslinkar material
   */
  async unlinkMaterial(
    supplierId: string,
    catalogItemId: string,
    hubCompanyId: string,
  ) {
    // Verificar se relação existe
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const relation = (await this.prisma.$queryRaw`
      SELECT id FROM mod_suppliers.supplier_materials
      WHERE supplier_id = ${supplierId}
      AND catalog_item_id = ${catalogItemId}
      AND hub_company_id = ${hubCompanyId}
      LIMIT 1
    `) as unknown as any[];

    if (!relation || relation.length === 0) {
      throw new NotFoundException('Material link not found');
    }

    // Deletar
    await this.prisma.$executeRawUnsafe(`
      DELETE FROM mod_suppliers.supplier_materials
      WHERE supplier_id = '${supplierId}'
      AND catalog_item_id = '${catalogItemId}'
      AND hub_company_id = '${hubCompanyId}'
    `);
  }

  /**
   * GET /api/suppliers/{id}/materials — Listar materiais de um fornecedor
   */
  async findMaterials(supplierId: string, hubCompanyId: string) {
    // Verificar se supplier existe
    await this.findOne(supplierId, hubCompanyId);

    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const materials = (await this.prisma.$queryRaw`
      SELECT
        sm.catalog_item_id,
        ci.name,
        ci.uom_code as unit,
        sm.created_at as linked_at
      FROM mod_suppliers.supplier_materials sm
      JOIN mod_stock.catalog_items ci ON sm.catalog_item_id = ci.id
      WHERE sm.supplier_id = ${supplierId}
      AND sm.hub_company_id = ${hubCompanyId}
      ORDER BY ci.name ASC
    `) as unknown as any[];

    return {
      data: materials || [],
      meta: {
        total: (materials || []).length,
        supplier_id: supplierId,
      },
    };
  }

  /**
   * GET /api/suppliers/search?material_name={name} — Buscar fornecedores por material
   */
  async searchByMaterial(materialName: string, hubCompanyId: string) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const results = (await this.prisma.$queryRaw`
      SELECT DISTINCT
        s.id as supplier_id,
        s.name,
        array_agg(ci.name) as materials,
        count(ci.id) as total_materials
      FROM mod_suppliers.suppliers s
      LEFT JOIN mod_suppliers.supplier_materials sm ON s.id = sm.supplier_id
      LEFT JOIN mod_stock.catalog_items ci ON sm.catalog_item_id = ci.id
      WHERE s.hub_company_id = ${hubCompanyId}
      AND LOWER(ci.name) LIKE LOWER(${'%' + materialName + '%'})
      GROUP BY s.id, s.name
      ORDER BY s.name ASC
    `) as unknown as any[];

    return {
      data: results || [],
      meta: {
        total: (results || []).length,
      },
    };
  }
}
