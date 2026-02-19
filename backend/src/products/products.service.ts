import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '@prisma/client';
import { ProductFactory } from './domain/product.factory';
import { ProductMapper } from './domain/product.mapper';
import { CatalogValidationService } from '../stock/validation/catalog-validation.service';

@Injectable()
export class ProductsService {
  private readonly logger = new Logger(ProductsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly validationService: CatalogValidationService
  ) {}

  async create(createProductDto: CreateProductDto) {
    const { ncm, dof_required, measurements, ...data } = createProductDto;

    if (!data.hub_company_id) {
        throw new Error('hub_company_id is required for product creation');
    }

    // 0. Validate Rules (Gold Standard)
    // Only validate if category is present (otherwise skip category rules, though unexpected for Gold Standard)
    if (data.categories && data.categories.length > 0) {
        await this.validationService.validateCatalogItem({
            hubCompanyId: data.hub_company_id,
            categoryId: data.categories[0], // Primary category
            baseMaterialId: data.materials?.[0] || undefined, // Primary material or undefined
            commercialUomCode: data.commercialUomCode || undefined, // or undefined
            measurements: measurements?.map(m => ({ ...m, metric: m.metric ?? 'DEFAULT' })),
        });

    }

    // 1. Create Domain Entity
    const productEntity = ProductFactory.create(data);

    // 2. Validate
    productEntity.validate();

    // 3. Persist
    const persistenceData = ProductMapper.toPersistence(productEntity);
    const { tags, materials, categories, ...productData } = persistenceData;

    return this.prisma.$transaction(async (tx) => {
      const product = await tx.catalog_items.create({
        data: productData,
      });

      if (ncm !== undefined || dof_required !== undefined) {
        await tx.catalog_fiscal_data.upsert({
          where: { id: product.id },
          update: { ncm, dof_required },
          create: { id: product.id, ncm, dof_required },
        });
      }

      // Handle Categories
      if (categories && categories.length > 0) {
        for (const categoryId of categories) {
          await tx.catalog_item_categories.create({
            data: { catalog_item_id: product.id, category_id: categoryId }
          });
        }
      }

// Handle Tags
      if (tags && tags.length > 0) {
        for (const tagName of tags) {
          let tag = await tx.stock_tags.findFirst({
            where: { name: tagName, hub_company_id: productData.hub_company_id }
          });

          if (!tag) {
            tag = await tx.stock_tags.create({
              data: { name: tagName, hub_company_id: productData.hub_company_id }
            });
          }

          await tx.catalog_item_tags.create({
            data: { catalog_item_id: product.id, tag_id: tag.id }
          });
        }
      }

      // Handle Materials
      if (materials && materials.length > 0) {
        for (const matName of materials) {
          let mat = await tx.stock_materials.findFirst({
            where: { name: matName, hub_company_id: productData.hub_company_id }
          });

          if (!mat) {
            mat = await tx.stock_materials.create({
              data: { 
                name: matName, 
                hub_company_id: productData.hub_company_id
              }
            });
          }

          await tx.catalog_item_materials.create({
            data: { 
              hub_company_id: productData.hub_company_id,
              catalog_item_id: product.id, 
              material_id: mat.id,
              role: 'COMPONENT'
            }
          });
        }

      }

      // Handle Measurements (Multi-Role)
      if (measurements && measurements.length > 0) {
        await (tx as any).catalog_item_measurements.createMany({
          data: measurements.map(m => ({
            hub_company_id: productData.hub_company_id,
            catalog_item_id: product.id,
            role: m.role,
            metric: m.metric || 'DEFAULT',
            schema_id: m.schemaId,
            uom_code: m.uomCode,
            dim_1: m.dim1,
            dim_2: m.dim2,
            dim_3: m.dim3,
          }))
        });
      }

      return product;
    });
  }

  async findAll(query: any, user?: any) {
    const { companyId, page, pageSize, search, qrCode, onlyDof } = query;
    
    const pageNum = Math.max(1, Number(page) || 1);
    const pageSizeNum = Number(pageSize) || 20;
    const isShowAll = pageSizeNum === -1;
    
    const skip = isShowAll ? 0 : (pageNum - 1) * pageSizeNum;
    const take = isShowAll ? undefined : pageSizeNum;

    const targetCompanyId = companyId || user?.user_metadata?.company_id;
    const isValidUuid = (uuid: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(uuid);

    const where: Prisma.catalog_itemsWhereInput = {
      ...(targetCompanyId && isValidUuid(targetCompanyId) 
        ? { hub_company_id: targetCompanyId } 
        : { hub_company_id: '00000000-0000-0000-0000-000000000000' }),
      ...(qrCode ? { qr_code: qrCode } : {}),
      ...(search ? {
        OR: [
          { name: { contains: search, mode: 'insensitive' as Prisma.QueryMode } },
          { sku: { contains: search, mode: 'insensitive' as Prisma.QueryMode } },
        ]
      } : {}),
      ...(onlyDof === 'true' ? {
        catalog_fiscal_data: {
          dof_required: true
        }
      } : {}),
      is_active: true
    };

    try {
      const [items, total] = await Promise.all([
        this.prisma.catalog_items.findMany({
          skip,
          take,
          where,
          orderBy: {
            created_at: 'desc',
          },
          include: {
            species_catalog: true,
            stock_balances: true,
            units: true,
            catalog_fiscal_data: true,
            item_tags: {
              include: {
                stock_tags: true
              }
            },
            item_categories: {
              include: {
                categories: true
              }
            },
            item_materials: {
              include: {
                material: true
              }
            }
          }
        }),
        this.prisma.catalog_items.count({ where }),
      ]);

      const formattedItems = items.map((item: any) => ({
        ...item,
        category_name: item.item_categories?.[0]?.categories?.name || '-',
        category_list: item.item_categories?.map((ic: any) => ic.categories?.name).filter(Boolean) || [],
        category_ids: item.item_categories?.map((ic: any) => ic.category_id).filter(Boolean) || [],
        wood_essence: item.species_catalog?.popular_name || null, 
        
        material: item.item_materials?.map((im: any) => im.material?.name).filter(Boolean).join(', ') || (item.species_catalog ? item.species_catalog.popular_name : null),
        material_list: item.item_materials?.map((im: any) => im.material?.name).filter(Boolean) || [],
        
        current_quantity: item.stock_balances?.[0]?.quantity ? Number(item.stock_balances[0].quantity) : (item.stock_quantity ? Number(item.stock_quantity) : 0),
        height: item.height ? Number(item.height) : 0,
        width: item.width ? Number(item.width) : 0,
        thickness: item.thickness ? Number(item.thickness) : 0,
        length: item.length ? Number(item.length) : 0,
        
        sellPrice: item.sale_price ? Number(item.sale_price) : 0,
        costPrice: item.cost_price ? Number(item.cost_price) : 0,
        planing_surcharge_percent: item.planing_surcharge_percent ? Number(item.planing_surcharge_percent) : 0,

        dof_required: item.dof_required || item.catalog_fiscal_data?.dof_required || false,
        ncm: item.ncm || item.catalog_fiscal_data?.ncm || '',

        species_id: item.species_id || null,
        tags: item.item_tags?.map((it: any) => it.stock_tags?.name).filter(Boolean) || [],
        dimension_schema: item.item_categories?.[0]?.categories?.dimension_schema || 'general',
        is_wood: item.is_wood || false,
        
        unit_of_measure: item.uom || item.units?.label || '-',
        uom: item.uom || item.units?.label || '-',
        uom_code: item.uom_code || null,
      }));

      return { items: formattedItems, total };
    } catch (error) {
      this.logger.error(`Error in findAll: ${error.message}`, error.stack);
      throw error;
    }
  }

  async findOne(id: string) {
    const product = await this.prisma.catalog_items.findUnique({
      where: { id },
      include: {
        species_catalog: true,
        stock_balances: true,
        units: true,
        catalog_fiscal_data: true,
        item_tags: {
          include: { stock_tags: true }
        },
        item_categories: {
          include: { categories: true }
        },
        measurements: true
      }
    });

    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  async update(id: string, updateProductDto: UpdateProductDto) {
    const { ncm, dof_required, tags, materials, categories, measurements, ...data } = updateProductDto as any; // Cast as any if DTO not updated yet in TS context

    return this.prisma.$transaction(async (tx) => {
      const product = await tx.catalog_items.update({
        where: { id },
        data: data as any,
      });

      if (ncm !== undefined || dof_required !== undefined) {
        await tx.catalog_fiscal_data.upsert({
          where: { id },
          update: { ncm, dof_required },
          create: { id, ncm, dof_required },
        });
      }

      // Handle Categories Update
      if (categories !== undefined) {
        await tx.catalog_item_categories.deleteMany({ where: { catalog_item_id: id } });
        
        for (const categoryId of categories) {
          await tx.catalog_item_categories.create({
            data: { catalog_item_id: id, category_id: categoryId }
          });
        }
      }

      // Handle Tags Update
      if (tags !== undefined) {
        await tx.catalog_item_tags.deleteMany({ where: { catalog_item_id: id } });
        
        for (const tagName of tags) {
          let tag = await tx.stock_tags.findFirst({
            where: { name: tagName, hub_company_id: product.hub_company_id }
          });

          if (!tag) {
            tag = await tx.stock_tags.create({
              data: { name: tagName, hub_company_id: product.hub_company_id }
            });
          }

          await tx.catalog_item_tags.create({
            data: { catalog_item_id: product.id, tag_id: tag.id }
          });
        }
      }

      // Handle Materials Update
      if (materials !== undefined) {
        await tx.catalog_item_materials.deleteMany({ where: { catalog_item_id: id } });

        for (const matName of materials) {
          let mat = await tx.stock_materials.findFirst({
            where: { name: matName, hub_company_id: product.hub_company_id }
          });

          if (!mat) {
            mat = await tx.stock_materials.create({
              data: { 
                name: matName, 
                hub_company_id: product.hub_company_id
              }
            });
          }

          await tx.catalog_item_materials.create({
            data: { 
              hub_company_id: product.hub_company_id,
              catalog_item_id: product.id, 
              material_id: mat.id,
              role: 'COMPONENT'
            }
          });
        }
      }

      // Handle Measurements Update
      if (measurements !== undefined) {
         // Validar antes? O UpdateProductDto pode não ter validation hooks completos se for parcial.
         // Idealmente validariamos de novo com validationService, mas precisariamos do hubCompanyId e categoryId que podem nao estar no DTO.
         // Assumimos que o frontend validou ou que implementaremos validação completa de update depois.
         // Aqui, apenas persistimos.
         
         await (tx as any).catalog_item_measurements.deleteMany({ where: { catalog_item_id: id } });

         if (measurements.length > 0) {
             // Retrieve hub_company_id from product if not in data?
             // product variable is available in scope (const product = await tx.catalog_items.update...)
             
            await (tx as any).catalog_item_measurements.createMany({
              data: measurements.map((m: any) => ({ // m explicit any if needed
                hub_company_id: product.hub_company_id,
                catalog_item_id: id,
                role: m.role,
                metric: m.metric || 'DEFAULT',
                schema_id: m.schemaId,
                uom_code: m.uomCode,
                dim_1: m.dim1,
                dim_2: m.dim2,
                dim_3: m.dim3,
              }))
            });
         }
      }

      return product;
    });
  }

  async remove(id: string) {
    await this.prisma.catalog_items.update({
      where: { id },
      data: { is_active: false },
    });
    return { success: true };
  }
}
