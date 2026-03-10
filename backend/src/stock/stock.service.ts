import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { Prisma } from '@prisma/client';
import { JwtPayload } from '@/common/types/jwt-payload.type';
import {
  CreateStockMovementDto,
  MovementType,
} from './dto/create-stock-movement.dto';
import { ReverseStockMovementDto } from './dto/reverse-stock-movement.dto';
import { StockAdjustmentDto } from './dto/stock-adjustment.dto';
import { CreateCatalogItemDto } from './dto/create-catalog-item.dto';
import { UpdateCatalogItemDto } from './dto/update-catalog-item.dto';
import { CreateMaterialDto } from './dto/create-material.dto';
import { UpdateMaterialDto } from './dto/update-material.dto';
import { ListMaterialsQueryDto } from './dto/list-materials-query.dto';
import { CatalogValidationService } from './validation/catalog-validation.service';
import { UnitsValidationService } from './services/units-validation.service';
import { DataObject, castAs } from '@/common/types/data-shape';

// Type definitions for query objects
interface ListProductsQuery {
  page?: number;
  limit?: number;
  sort_by?: string;
  sort_order?: 'ASC' | 'DESC';
  category?: string;
  is_active?: boolean;
  sku?: string;
  search?: string;
  min_price?: number;
  max_price?: number;
  [key: string]: unknown;
}

interface CatalogItemWhereInput extends Record<string, unknown> {
  hub_company_id?: string;
  is_active?: boolean;
  item_categories?: unknown;
  sku?: unknown;
  name?: unknown;
  sale_price?: unknown;
}

interface OrderByInput extends Record<string, unknown> {
  [key: string]: 'asc' | 'desc';
}

interface FieldMappingInput extends Record<string, string> {
  [key: string]: string;
}

interface ProductListItem {
  id: string;
  name: string;
  sku: string | null;
  description: string | null;
  sale_price: unknown;
  cost_price: unknown;
  min_stock: unknown;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
  item_categories?: Array<{ categories?: { name: string } }>;
}

interface DimensionSchemaInput {
  name: string;
  material_base_type?: 'LUMBER' | 'FURNITURE';
  label_width?: string;
  label_height?: string;
  label_length?: string;
  is_wood_schema?: boolean;
  is_active?: boolean;
  [key: string]: unknown;
}

interface UserPayload {
  user_metadata?: {
    company_id?: string;
  };
  role?: string;
  [key: string]: unknown;
}

interface MovementQuery {
  page?: number | string;
  pageSize?: number | string;
  search?: string;
  type?: string;
  [key: string]: unknown;
}

@Injectable()
export class StockService {
  private readonly logger = new Logger(StockService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly catalogValidation: CatalogValidationService,
    private readonly unitsValidation: UnitsValidationService,
  ) {}

  /**
   * Obtém estatísticas do dashboard de estoque
   */
  async getStats(user: JwtPayload | undefined, companyId?: string) {
    const targetCompanyId = companyId || user?.user_metadata?.company_id;

    if (!targetCompanyId && user?.role !== 'service_role') {
      throw new UnauthorizedException('Company ID is required');
    }

    const where: Record<string, unknown> = targetCompanyId
      ? { hub_company_id: targetCompanyId }
      : {};

    const totalProducts = await this.prisma.catalog_items.count({
      where: { ...where, is_active: true },
    });

    const stocks = await this.prisma.stock_balances.findMany({
      where: targetCompanyId ? { hub_company_id: targetCompanyId } : {},
      select: { product_id: true, quantity: true },
    });

    const stockMap = new Map(
      stocks.map((s) => [s.product_id, Number(s.quantity)]),
    );

    const products = await this.prisma.catalog_items.findMany({
      where: { ...where, is_active: true },
      select: { id: true, cost_price: true, sale_price: true, min_stock: true },
    });

    let totalCost = 0;
    let totalSell = 0;
    let criticalProducts = 0;

    products.forEach((p) => {
      const qty = stockMap.get(p.id) || 0;
      const cost = Number(p.cost_price || 0);
      const sale = Number(p.sale_price || 0);
      const min = Number(p.min_stock || 5);

      if (qty > 0) {
        totalCost += cost * qty;
        totalSell += sale * qty;
      }

      if (qty <= min) {
        criticalProducts++;
      }
    });

    return {
      totalProducts,
      totalCost,
      totalSell,
      criticalProducts,
    };
  }

  /**
   * Lista todas as movimentações de estoque
   */
  async findAllMovements(
    user: JwtPayload | undefined,
    companyId?: string,
    query?: unknown,
  ) {
    const q = (query || {}) as MovementQuery;
    const { page = 1, pageSize = 50, search = '', type = '' } = q;
    const targetCompanyId = companyId || user?.user_metadata?.company_id;

    if (!targetCompanyId && user?.role !== 'service_role') {
      throw new UnauthorizedException('Company ID is required');
    }

    const skip = (Number(page) - 1) * Number(pageSize);
    const take = Number(pageSize);

    const where: Prisma.stock_movementsWhereInput = {
      ...(targetCompanyId ? { hub_company_id: targetCompanyId } : {}),
      ...(type ? { movement_type: type } : {}),
      ...(search
        ? {
            OR: [
              { reason: { contains: search, mode: 'insensitive' } },
              { order_reference: { contains: search, mode: 'insensitive' } },
              {
                catalog_items: {
                  name: { contains: search, mode: 'insensitive' },
                },
              },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.stock_movements.findMany({
        where,
        skip,
        take,
        orderBy: { created_at: 'desc' },
        include: {
          catalog_items: {
            select: {
              name: true,
              sku: true,
              units: { select: { label: true } },
            },
          },
        },
      }),
      this.prisma.stock_movements.count({ where }),
    ]);

    return { items, total, page: Number(page), pageSize: Number(pageSize) };
  }

  /**
   * Busca todos os saldos por comprimento para uma empresa
   */
  async findAllBalances(user: JwtPayload | undefined, companyId?: string) {
    const targetCompanyId = companyId || user?.user_metadata?.company_id;

    if (!targetCompanyId && user?.role !== 'service_role') {
      throw new UnauthorizedException('Company ID is required');
    }

    return this.prisma.stock_balances.findMany({
      where: targetCompanyId ? { hub_company_id: targetCompanyId } : {},
    });
  }

  /**
   * Busca saldos por comprimento para um produto específico
   */
  async findBalancesByProduct(
    productId: string,
    user: JwtPayload | undefined,
    companyId?: string,
  ) {
    const targetCompanyId = companyId || user?.user_metadata?.company_id;

    if (!targetCompanyId && user?.role !== 'service_role') {
      throw new UnauthorizedException('Company ID is required');
    }

    return this.prisma.stock_balances.findMany({
      where: {
        product_id: productId,
        ...(targetCompanyId ? { hub_company_id: targetCompanyId } : {}),
      },
    });
  }

  /**
   * Registra uma nova movimentação de estoque
   */
  async createMovement(
    dto: CreateStockMovementDto,
    user: JwtPayload | undefined,
    companyId?: string,
  ) {
    const targetCompanyId = companyId || user?.user_metadata?.company_id;

    if (!targetCompanyId && user?.role !== 'service_role') {
      throw new UnauthorizedException('Company ID is required');
    }

    const product = await this.prisma.catalog_items.findFirst({
      where: {
        id: dto.product_id,
        hub_company_id: targetCompanyId as string,
      },
    });

    if (!product) {
      throw new NotFoundException('Product not found or access denied');
    }

    // Validate unit of measure via UnitsValidationService
    const commercialUomCode = (product as Record<string, unknown>).commercial_uom_code;
    const materialType = (product as Record<string, unknown>).material_type;
    if (commercialUomCode && materialType) {
      const result = await this.unitsValidation.validateUnit(
        materialType as string,
        commercialUomCode as string,
        targetCompanyId as string,
      );
      if (!result.valid) {
        this.logger.warn(
          `Unit validation warning for product ${dto.product_id}: ${result.error}`,
        );
      }
    }

    return this.prisma.$transaction(async (tx) => {
      let newCostPrice = product.cost_price;

      // Calcular Custo Médio se for entrada e houver unit_price
      if (dto.movement_type === MovementType.ENTRADA && dto.unit_price) {
        const currentQty = Math.max(0, Number(product.stock_quantity || 0));
        const currentCost = Number(product.cost_price || 0);
        const newQty = Number(dto.quantity || 0);
        const unitPrice = Number(dto.unit_price || 0);

        const totalCurrentValue = currentQty * currentCost;
        const totalNewValue = newQty * unitPrice;
        const totalQty = currentQty + newQty;

        if (totalQty > 0) {
          newCostPrice = new Prisma.Decimal(
            (totalCurrentValue + totalNewValue) / totalQty,
          );

          await tx.catalog_items.update({
            where: { id: product.id },
            data: { cost_price: newCostPrice },
          });
        }
      }

      const movement = await tx.stock_movements.create({
        data: {
          product_id: dto.product_id,
          user_id: user.sub || user.id,
          movement_type: dto.movement_type,
          quantity: new Prisma.Decimal(dto.quantity),
          reason: dto.reason,
          order_reference: dto.order_reference,
          unit_price: dto.unit_price
            ? new Prisma.Decimal(dto.unit_price)
            : null,
          total_amount: dto.total_amount
            ? new Prisma.Decimal(dto.total_amount)
            : null,
          cost_center: dto.cost_center,
          location: dto.location,
          hub_company_id: targetCompanyId as string,
          supplier_id: dto.supplier_id,
          length: dto.length ? new Prisma.Decimal(dto.length) : 0,
          width: dto.width ? new Prisma.Decimal(dto.width) : 0,
          thickness: dto.thickness ? new Prisma.Decimal(dto.thickness) : 0,
          predicted_quantity: dto.predicted_quantity
            ? new Prisma.Decimal(dto.predicted_quantity)
            : null,
          realized_quantity: dto.realized_quantity
            ? new Prisma.Decimal(dto.realized_quantity)
            : null,
          variance: dto.variance ? new Prisma.Decimal(dto.variance) : null,
          created_at: dto.movement_date
            ? new Date(dto.movement_date)
            : new Date(),
        },
      });

      return movement;
    });
  }

  /**
   * Realiza um ajuste de inventário via RPC
   */
  async adjustStock(
    dto: StockAdjustmentDto,
    user: JwtPayload | undefined,
    companyId?: string,
  ) {
    const targetCompanyId = companyId || user?.user_metadata?.company_id;

    if (!targetCompanyId && user?.role !== 'service_role') {
      throw new UnauthorizedException('Company ID is required');
    }

    try {
      const result = await this.prisma.$queryRawUnsafe(
        'SELECT mod_stock.fn_perform_inventory_adjustment($1::uuid, $2::uuid, $3::uuid, $4::numeric, $5::text, $6::jsonb)',
        targetCompanyId,
        dto.productId,
        user.id || user.sub,
        dto.newQuantity,
        dto.reason,
        JSON.stringify(dto.lengths || []),
      );

      return { success: true, result };
    } catch (error) {
      this.logger.error('Erro ao realizar ajuste de estoque via RPC:', error);
      throw error;
    }
  }

  /**
   * Cria um novo item de catálogo com validação e segurança
   */
  async createCatalogItem(hubCompanyId: string, dto: CreateCatalogItemDto) {
    // 1. Validar regras de negócio
    await this.catalogValidation.validateCatalogItem({
      hubCompanyId,
      categoryId: dto.category_id,
      baseMaterialId: dto.base_material_id ?? null,
      commercialUomCode: dto.commercial_uom_code ?? null,
      composition: dto.composition ?? [],
    });

    // 2. Criar item e composição em transação
    return this.prisma.$transaction(async (tx) => {
      const item = await tx.catalog_items.create({
        data: {
          hub_company_id: hubCompanyId,
          name: dto.name,
          description: dto.description,
          sku: dto.sku,
          base_material_id: dto.base_material_id,
          // Usar código da unidade padronizado (String)
          commercial_unit: dto.commercial_uom_code,
          uom_code: dto.commercial_uom_code,

          item_categories: {
            create: { category_id: dto.category_id },
          },
          // Composição opcional
          item_materials:
            dto.composition && dto.composition.length > 0
              ? {
                  create: dto.composition.map((c) => ({
                    hub_company_id: hubCompanyId,
                    material_id: c.materialId,
                    role: c.role,
                    percentage: c.percentage,
                    quantity: c.quantity,
                  })),
                }
              : undefined,
        },
      });
      return item;
    });
  }

  /**
   * Atualiza um item de catálogo com validação e segurança tenant
   */
  async updateCatalogItem(
    hubCompanyId: string,
    id: string,
    dto: UpdateCatalogItemDto,
  ) {
    // 1. Buscar estado atual (Read-only check) para merge de validação
    const current = await this.prisma.catalog_items.findFirst({
      where: { id, hub_company_id: hubCompanyId },
      include: {
        item_categories: true,
      },
    });

    if (!current) throw new NotFoundException('Item não encontrado.');

    const currentCategoryId = current.item_categories?.[0]?.category_id;
    const newUomCode = dto.commercial_uom_code ?? current.uom_code;

    // 2. Validar
    await this.catalogValidation.validateCatalogItem({
      hubCompanyId,
      categoryId: dto.category_id ?? currentCategoryId,
      baseMaterialId: dto.base_material_id ?? current.base_material_id,
      commercialUomCode: newUomCode,
      composition: dto.composition ?? undefined,
    });

    // 3. Atualizar com segurança (updateMany para garantir tenant + transaction para relações)
    return this.prisma.$transaction(async (tx) => {
      // Step A: Update main record safely
      const { count } = await tx.catalog_items.updateMany({
        where: { id, hub_company_id: hubCompanyId }, // Tenant Security
        data: {
          name: dto.name,
          description: dto.description,
          sku: dto.sku,
          base_material_id: dto.base_material_id,
          uom_code: newUomCode,
          commercial_unit: newUomCode,
          updated_at: new Date(),
        },
      });

      if (count === 0) {
        throw new NotFoundException('Item não encontrado ou acesso negado.');
      }

      // Step B: Update Relations
      // É seguro usar ID aqui pois já validamos a ownership com updateMany acima dentro da mesma transaction

      if (dto.category_id) {
        // Remover categorias existentes
        await tx.catalog_item_categories.deleteMany({
          where: { catalog_item_id: id },
        });
        // Adicionar nova
        await tx.catalog_item_categories.create({
          data: { catalog_item_id: id, category_id: dto.category_id },
        });
      }

      if (dto.composition) {
        // Remover composição existente
        await tx.catalog_item_materials.deleteMany({
          where: { catalog_item_id: id },
        });

        // Adicionar nova se houver itens
        if (dto.composition.length > 0) {
          await tx.catalog_item_materials.createMany({
            data: dto.composition.map((c) => ({
              hub_company_id: hubCompanyId,
              catalog_item_id: id, // Usando o ID validado
              material_id: c.materialId,
              role: c.role,
              percentage: c.percentage,
              quantity: c.quantity,
            })),
          });
        }
      }

      // Retorna o item atualizado
      return tx.catalog_items.findFirst({ where: { id } });
    });
  }

  /**
   * Obtém o detalhamento de DOF por essência via RPC
   */
  async getDofBreakdown(user: JwtPayload | undefined, companyId?: string) {
    const targetCompanyId = companyId || user?.user_metadata?.company_id;

    if (!targetCompanyId && user?.role !== 'service_role') {
      throw new UnauthorizedException('Company ID is required');
    }

    try {
      const data: unknown = await this.prisma.$queryRawUnsafe(
        'SELECT * FROM mod_stock.get_company_dof_breakdown($1::uuid)',
        targetCompanyId,
      );

      return data;
    } catch (error) {
      this.logger.error('Erro ao buscar DOF Breakdown via RPC:', error);
      throw error;
    }
  }

  /**
   * Deleta uma unidade de medida (Soft Delete com validação de FK)
   */
  async deleteUnit(code: string, user: JwtPayload | undefined) {
    if (user?.role !== 'service_role' && !user?.user_metadata?.company_id) {
      throw new UnauthorizedException('Acesso negado.');
    }

    // 1. Verificar referências ativas (FK safety)
    // De acordo com a Story 8.27, precisamos checar catalog_items, conversions, etc.
    const [inCatalog, inConversionsFrom, inConversionsTo] = await Promise.all([
      this.prisma.catalog_items.count({
        where: { uom_code: code },
      }),
      this.prisma.unit_conversions.count({
        where: { from_unit: code },
      }),
      this.prisma.unit_conversions.count({
        where: { to_unit: code },
      }),
    ]);

    if (inCatalog > 0 || inConversionsFrom > 0 || inConversionsTo > 0) {
      throw new ConflictException(
        `A unidade '${code}' está em uso e não pode ser excluída.`,
      );
    }

    // 2. Soft Delete (mark as deleted instead of removing)
    return this.prisma.units.update({
      where: { code },
      data: { is_deleted: true },
    });
  }

  /**
   * GET /api/catalog/catalog-items/:id/suppliers — Listar fornecedores de um material
   */
  async getSuppliers(catalogItemId: string, hubCompanyId: string) {
    // Verificar se material existe
    const material = await this.prisma.catalog_items.findFirst({
      where: {
        id: catalogItemId,
        hub_company_id: hubCompanyId,
      },
    });

    if (!material) {
      throw new NotFoundException('Catalog item not found or access denied');
    }

    const suppliers = await this.prisma.$queryRaw`
      SELECT
        s.id as supplier_id,
        s.name,
        (s.contact_info->>'email') as contact_email,
        (s.contact_info->>'phone') as phone,
        s.payment_terms,
        s.status,
        sm.created_at as linked_at
      FROM mod_suppliers.suppliers s
      JOIN mod_suppliers.supplier_materials sm ON s.id = sm.supplier_id
      WHERE sm.catalog_item_id = ${catalogItemId}
      AND s.hub_company_id = ${hubCompanyId}
      ORDER BY s.name ASC
    `;

    const supplierList = (Array.isArray(suppliers) ? suppliers : []) as Record<
      string,
      unknown
    >[];

    return {
      data: supplierList,
      meta: { total: supplierList.length },
    };
  }

  /**
   * POST /api/catalog/catalog-items/:id/suppliers — Linkar fornecedor a material
   */
  async linkSupplier(
    catalogItemId: string,
    supplierId: string,
    hubCompanyId: string,
  ) {
    // Verificar se material existe
    const material = await this.prisma.catalog_items.findFirst({
      where: {
        id: catalogItemId,
        hub_company_id: hubCompanyId,
      },
    });

    if (!material) {
      throw new NotFoundException('Catalog item not found or access denied');
    }

    // Verificar se supplier existe e é da mesma company (delegado ao suppliers.service.findOne)
    // Para agora, vamos apenas verificar com query simples

    const supplier = await this.prisma.$queryRaw`
      SELECT id FROM mod_suppliers.suppliers
      WHERE id = ${supplierId}
      AND hub_company_id = ${hubCompanyId}
      LIMIT 1
    `;

    const supplierData = Array.isArray(supplier) ? supplier : [];
    if (!supplier || supplierData.length === 0) {
      throw new NotFoundException('Supplier not found or access denied');
    }

    // Verificar se já está linkado

    const existing = await this.prisma.$queryRaw`
      SELECT id FROM mod_suppliers.supplier_materials
      WHERE supplier_id = ${supplierId}
      AND catalog_item_id = ${catalogItemId}
      LIMIT 1
    `;

    const existingData = Array.isArray(existing) ? existing : [];
    if (existing && existingData.length > 0) {
      throw new ConflictException('Supplier already linked to this material');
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
      catalog_item_id: catalogItemId,
      supplier_id: supplierId,
      linked_at: now,
    };
  }

  /**
   * DELETE /api/catalog/catalog-items/:id/suppliers/:supplierId — Deslinkar fornecedor
   */
  async unlinkSupplier(
    catalogItemId: string,
    supplierId: string,
    hubCompanyId: string,
  ) {
    // Verificar se material existe
    const material = await this.prisma.catalog_items.findFirst({
      where: {
        id: catalogItemId,
        hub_company_id: hubCompanyId,
      },
    });

    if (!material) {
      throw new NotFoundException('Catalog item not found or access denied');
    }

    // Verificar se link existe

    const relation = await this.prisma.$queryRaw`
      SELECT id FROM mod_suppliers.supplier_materials
      WHERE supplier_id = ${supplierId}
      AND catalog_item_id = ${catalogItemId}
      AND hub_company_id = ${hubCompanyId}
      LIMIT 1
    `;

    const relationData = Array.isArray(relation) ? relation : [];
    if (!relation || relationData.length === 0) {
      throw new NotFoundException('Link not found');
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
   * Lista produtos do catálogo com paginação, filtros e ordenação
   */
  async listProducts(
    query: ListProductsQuery | unknown,
    companyId: string,
  ): Promise<{
    data: Array<{
      id: string;
      name: string;
      sku: string | null;
      description: string | null;
      price: number | null;
      cost_price: number | null;
      sale_price: number | null;
      min_stock: number | null;
      is_active: boolean;
      category_name: string;
      created_at: Date;
      updated_at: Date;
    }>;
    meta: {
      total: number;
      page: number;
      limit: number;
      pages: number;
      hasNextPage: boolean;
      hasPreviousPage: boolean;
    };
  }> {
    this.logger.log(
      `Listing products for company: ${companyId} with query: ${JSON.stringify(query)}`,
    );

    const q = (query || {}) as ListProductsQuery;
    const page = q.page || 1;
    const limit = Math.min(q.limit || 20, 1000);
    const skip = (page - 1) * limit;
    const sortBy = q.sort_by || 'name';
    const sortOrder = (q.sort_order || 'ASC').toUpperCase();

    // Build where clause for filters
    const where: CatalogItemWhereInput = {
      hub_company_id: companyId,
    };

    // Category filter
    if (q.category) {
      where.item_categories = {
        some: {
          category: {
            name: {
              contains: q.category,
              mode: 'insensitive',
            },
          },
        },
      };
    }

    // Active status filter
    if (q.is_active !== undefined) {
      where.is_active = q.is_active;
    }

    // SKU filter
    if (q.sku) {
      where.sku = {
        contains: q.sku,
        mode: 'insensitive',
      };
    }

    // Search filter (by name)
    if (q.search) {
      where.name = {
        contains: q.search,
        mode: 'insensitive',
      };
    }

    // Price range filter
    if (q.min_price !== undefined || q.max_price !== undefined) {
      where.sale_price = {};
      if (q.min_price !== undefined) {
        (where.sale_price as Record<string, unknown>).gte = q.min_price;
      }
      if (q.max_price !== undefined) {
        (where.sale_price as Record<string, unknown>).lte = q.max_price;
      }
    }

    // Build order by clause
    const orderBy: OrderByInput = {};
    const validSortFields = [
      'name',
      'price',
      'created_at',
      'updated_at',
      'sku',
    ];
    const sortField = validSortFields.includes(sortBy) ? sortBy : 'name';

    // Map frontend field names to schema field names
    const fieldMapping: FieldMappingInput = {
      price: 'sale_price',
      name: 'name',
      created_at: 'created_at',
      updated_at: 'updated_at',
      sku: 'sku',
    };

    const mappedField = fieldMapping[sortField] || 'name';
    orderBy[mappedField] = sortOrder === 'DESC' ? 'desc' : 'asc';

    try {
      // Get total count
      const total = await this.prisma.catalog_items.count({ where });

      // Get paginated results
      const products = await this.prisma.catalog_items.findMany({
        where,
        select: {
          id: true,
          name: true,
          sku: true,
          description: true,
          sale_price: true,
          cost_price: true,
          min_stock: true,
          is_active: true,
          created_at: true,
          updated_at: true,
          item_categories: {
            select: {
              categories: {
                select: {
                  name: true,
                },
              },
            },
          },
        },
        orderBy,
        skip,
        take: limit,
      });

      // Transform response
      const data = products.map((product: ProductListItem) => ({
        id: product.id,
        name: product.name,
        sku: product.sku,
        description: product.description,
        price: product.sale_price ? Number(product.sale_price) : null,
        cost_price: product.cost_price ? Number(product.cost_price) : null,
        sale_price: product.sale_price ? Number(product.sale_price) : null,
        min_stock: product.min_stock ? Number(product.min_stock) : null,
        is_active: product.is_active,
        category_name:
          product.item_categories?.[0]?.categories?.name || 'Uncategorized',
        created_at: product.created_at,
        updated_at: product.updated_at,
      }));

      const totalPages = Math.ceil(total / limit);

      return {
        data,
        meta: {
          total,
          page,
          limit,
          pages: totalPages,
          hasNextPage: page < totalPages,
          hasPreviousPage: page > 1,
        },
      };
    } catch (error) {
      this.logger.error(`Error listing products: ${error.message}`);
      throw error;
    }
  }

  /**
   * Obtém um item do catálogo por ID (para edição)
   */
  async getCatalogItem(productId: string, companyId: string): Promise<unknown> {
    this.logger.log(
      `Fetching catalog item ${productId} for company: ${companyId}`,
    );

    const product = await this.prisma.catalog_items.findFirst({
      where: {
        id: productId,
        hub_company_id: companyId,
      },
      select: {
        id: true,
        name: true,
        sku: true,
        description: true,
        sale_price: true,
        cost_price: true,
        min_stock: true,
        is_active: true,
        is_wood: true,
        is_finished_product: true,
        dof_required: true,
        weight_kg: true,
        volume_l: true,
        height: true,
        width: true,
        length: true,
        thickness: true,
        uom_code: true,
        commercial_unit: true,
        inventory_type: true,
        material: true,
        base_material_id: true,
        ncm: true,
        status: true,
        created_at: true,
        updated_at: true,
        hub_company_id: true,
      },
    });

    if (!product) {
      throw new NotFoundException('Catalog item not found or access denied');
    }

    // Garantir que valores numéricos são números, não strings
    return {
      ...product,
      sale_price: product.sale_price ? Number(product.sale_price) : null,
      cost_price: product.cost_price ? Number(product.cost_price) : null,
      min_stock: product.min_stock ? Number(product.min_stock) : null,
      weight_kg: product.weight_kg ? Number(product.weight_kg) : null,
      volume_l: product.volume_l ? Number(product.volume_l) : null,
      height: product.height ? Number(product.height) : null,
      width: product.width ? Number(product.width) : null,
      length: product.length ? Number(product.length) : null,
      thickness: product.thickness ? Number(product.thickness) : null,
    };
  }

  /**
   * Cria um novo schema de dimensões
   */
  async createDimensionSchema(
    user: UserPayload | unknown,
    companyId: string,
    dto: DimensionSchemaInput | unknown,
  ): Promise<{
    id: string;
    name: string;
    material_base_type: string;
    label_width: string;
    label_height: string;
    label_length: string;
    is_wood_schema: boolean;
    is_active: boolean;
    hub_company_id: string;
    created_at: Date;
  }> {
    this.logger.log(`Creating dimension schema for company: ${companyId}`);

    const schemaInput = (dto || {}) as DimensionSchemaInput;

    // Validar material_base_type
    const validTypes = ['LUMBER', 'FURNITURE'];
    if (
      schemaInput.material_base_type &&
      !validTypes.includes(schemaInput.material_base_type)
    ) {
      throw new BadRequestException(
        `Invalid material_base_type. Must be one of: ${validTypes.join(', ')}`,
      );
    }

    try {
      const schema = await this.prisma.catalog_dimension_schemas.create({
        data: {
          hub_company_id: companyId,
          name: schemaInput.name,
          material_base_type: schemaInput.material_base_type || 'LUMBER',
          label_width: schemaInput.label_width || 'Largura',
          label_height: schemaInput.label_height || 'Altura',
          label_length: schemaInput.label_length || 'Comprimento',
          is_wood_schema: schemaInput.is_wood_schema || false,
          is_active: schemaInput.is_active !== false,
        },
      });

      this.logger.log(`Dimension schema created: ${schema.id}`);
      return schema;
    } catch (error) {
      if (error.code === 'P2002') {
        throw new ConflictException(
          'A dimension schema with this name already exists for your company',
        );
      }
      throw error;
    }
  }

  /**
   * Obtém todos os schemas de dimensões da empresa
   */
  async getDimensionSchemas(
    user: UserPayload | unknown,
    companyId: string,
  ): Promise<
    Array<{
      id: string;
      name: string;
      material_base_type: string;
      label_width: string;
      label_height: string;
      label_length: string;
      is_wood_schema: boolean;
      is_active: boolean;
      hub_company_id: string;
      created_at: Date;
      updated_at: Date;
      allowed_units: unknown;
    }>
  > {
    this.logger.log(`Fetching dimension schemas for company: ${companyId}`);

    return await this.prisma.catalog_dimension_schemas.findMany({
      where: {
        hub_company_id: companyId,
      },
      include: {
        allowed_units: {
          include: {
            units: true,
          },
        },
      },
      orderBy: {
        created_at: 'desc',
      },
    });
  }

  /**
   * Obtém um schema de dimensões específico
   */
  async getDimensionSchemaById(
    user: unknown,
    companyId: string,
    schemaId: string,
  ): Promise<unknown> {
    this.logger.log(
      `Fetching dimension schema ${schemaId} for company: ${companyId}`,
    );

    const schema = await this.prisma.catalog_dimension_schemas.findUnique({
      where: {
        id: schemaId,
      },
      include: {
        allowed_units: {
          include: {
            units: true,
          },
        },
      },
    });

    if (!schema || schema.hub_company_id !== companyId) {
      throw new NotFoundException(
        'Dimension schema not found or access denied',
      );
    }

    return schema;
  }

  /**
   * Cria novo material
   */
  async createMaterial(
    dto: CreateMaterialDto,
    companyId: string,
  ): Promise<unknown> {
    this.logger.log(`Creating material: ${dto.name} for company: ${companyId}`);

    // Validar unicidade de nome na empresa
    const existing = await this.prisma.stock_materials.findFirst({
      where: {
        name: dto.name,
        hub_company_id: companyId,
      },
    });

    if (existing) {
      throw new ConflictException(
        `Material "${dto.name}" já existe nesta empresa`,
      );
    }

    return await this.prisma.stock_materials.create({
      data: {
        ...dto,
        hub_company_id: companyId,
      },
    });
  }

  /**
   * Lista materiais da empresa com filtros e paginação
   */
  async listMaterials(
    query: ListMaterialsQueryDto,
    companyId: string,
  ): Promise<unknown> {
    const { page = 1, limit = 20, material_type, supplier_id, search } = query;
    const skip = (page - 1) * limit;

    this.logger.log(
      `Listing materials for company: ${companyId}, page: ${page}, limit: ${limit}`,
    );

    const where: Prisma.stock_materialsWhereInput = {
      hub_company_id: companyId,
    };

    if (material_type) {
      where.material_type = material_type;
    }

    // Note: supplier_id filtering would require joining supplier_materials table
    // For now, this parameter is accepted but not used in the where clause

    if (search) {
      where.name = {
        contains: search,
        mode: 'insensitive',
      };
    }

    const [items, total] = await Promise.all([
      this.prisma.stock_materials.findMany({
        where,
        skip,
        take: limit,
        orderBy: { created_at: 'desc' },
      }),
      this.prisma.stock_materials.count({ where }),
    ]);

    return {
      data: items,
      meta: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
        hasNextPage: page < Math.ceil(total / limit),
        hasPreviousPage: page > 1,
      },
    };
  }

  /**
   * Obtém detalhe de um material
   */
  async getMaterial(id: string, companyId: string): Promise<unknown> {
    this.logger.log(`Fetching material ${id} for company: ${companyId}`);

    const material = await this.prisma.stock_materials.findFirst({
      where: {
        id,
        hub_company_id: companyId,
      },
    });

    if (!material) {
      throw new NotFoundException('Material não encontrado');
    }

    return material;
  }

  /**
   * Atualiza um material existente
   */
  async updateMaterial(
    id: string,
    dto: UpdateMaterialDto,
    companyId: string,
  ): Promise<unknown> {
    this.logger.log(`Updating material ${id} for company: ${companyId}`);

    // Verificar se material existe e pertence à empresa
    await this.getMaterial(id, companyId);

    // Se está mudando o nome, validar unicidade
    if (dto.name) {
      const existing = await this.prisma.stock_materials.findFirst({
        where: {
          name: dto.name,
          hub_company_id: companyId,
          id: { not: id },
        },
      });

      if (existing) {
        throw new ConflictException(
          'Material com este nome já existe nesta empresa',
        );
      }
    }

    return await this.prisma.stock_materials.update({
      where: { id },
      data: dto,
    });
  }

  /**
   * Deleta um material
   */
  async deleteMaterial(id: string, companyId: string): Promise<void> {
    this.logger.log(`Deleting material ${id} for company: ${companyId}`);

    // Verificar se material existe e pertence à empresa
    await this.getMaterial(id, companyId);

    // Verificar se tem referências em catalog_items via base_material_id
    const referencingItems = await this.prisma.catalog_items.count({
      where: {
        base_material_id: id,
        hub_company_id: companyId,
      },
    });

    if (referencingItems > 0) {
      throw new ConflictException(
        `Cannot delete material: ${referencingItems} catalog item(s) reference this material`,
      );
    }

    await this.prisma.stock_materials.delete({
      where: { id },
    });
  }

  /**
   * Reversa um movimento de estoque criando um movimento inverso
   * Implementa soft delete: não deleta a movimentação original,
   * mas cria uma movimentação reversa (AJUSTE com quantidade oposta)
   */
  async reverseMovement(
    movementId: string,
    dto: ReverseStockMovementDto,
    user: JwtPayload | undefined,
    companyId?: string,
  ) {
    const targetCompanyId = companyId || user?.user_metadata?.company_id;

    if (!targetCompanyId && user?.role !== 'service_role') {
      throw new UnauthorizedException('Company ID is required');
    }

    return this.prisma.$transaction(async (tx) => {
      // Verificar se movimento original existe
      const originalMovement = await tx.stock_movements.findFirst({
        where: {
          id: movementId,
          hub_company_id: targetCompanyId as string,
        },
      });

      if (!originalMovement) {
        throw new NotFoundException('Movement not found or access denied');
      }

      // Criar movimento reverso (AJUSTE com quantidade oposta)
      const reverseMovement = await tx.stock_movements.create({
        data: {
          product_id: originalMovement.product_id,
          user_id: user.sub || user.id,
          movement_type: MovementType.AJUSTE,
          quantity: new Prisma.Decimal(-Number(originalMovement.quantity)),
          reason: dto.reversal_reason || `Reversal of movement ${movementId}`,
          order_reference: dto.reversal_reference || null,
          location: originalMovement.location,
          cost_center: originalMovement.cost_center,
          hub_company_id: targetCompanyId as string,
          created_at: new Date(),
        },
      });

      // Marcar o movimento original como reversado (se houver campo is_reversed)
      // Nota: Se o schema não tiver is_reversed, será implementado em próxima migração
      try {
        await tx.stock_movements.update({
          where: { id: movementId },
          data: {
            // is_reversed: true, // Campo futuro
          },
        });
      } catch {
        // Campo pode não existir ainda, continuar de qualquer forma
        this.logger.warn(`Could not mark movement ${movementId} as reversed`);
      }

      return reverseMovement;
    });
  }
}
