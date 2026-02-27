import {
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '@prisma/client';
import { CatalogValidationService } from '../stock/validation/catalog-validation.service';

@Injectable()
export class ProductsService {
  private readonly logger = new Logger(ProductsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly validationService: CatalogValidationService,
  ) {}

  async create(createProductDto: CreateProductDto) {
    this.logger.log(
      `[CREATE] Received payload: ${JSON.stringify(createProductDto)}`,
    );
    try {
      const {
        ncm,
        dof_required,
        measurements,
        tags,
        materials,
        categories,
        commercialUomCode,
        ...data
      } = createProductDto;

      if (!data.hub_company_id) {
        throw new Error('hub_company_id is required for product creation');
      }

      // 0. Validate Rules (Gold Standard)
      if (categories && categories.length > 0) {
        await this.validationService.validateCatalogItem({
          hubCompanyId: data.hub_company_id,
          categoryId: categories[0],
          status: data.status,
          baseMaterialId: data.base_material_id || undefined,
          commercialUomCode: commercialUomCode || undefined,
          measurements: measurements?.map((m) => ({
            ...m,
            metric: m.metric ?? 'DEFAULT',
          })),
          is_wood: data.is_wood,
        });
      }

      // Build Prisma-ready data directly from DTO
      // (bypasses DDD Factory/Entity/Mapper which produced NaN for missing prices
      //  and stripped fields like uom_code and base_material_id)
      const productData: unknown = {
        name: data.name,
        sku: data.sku || null,
        hub_company_id: data.hub_company_id,
        description: data.description || null,
        is_active: data.is_active ?? true,
        is_wood: data.is_wood ?? false,
        uom_code: data.uom_code || null,
        base_material_id: data.base_material_id || null,
        species_id: data.species_id || null,
        height: data.height != null ? Number(data.height) : null,
        width: data.width != null ? Number(data.width) : null,
        length: data.length != null ? Number(data.length) : null,
        sale_price: data.sale_price != null ? Number(data.sale_price) : null,
        cost_price: data.cost_price != null ? Number(data.cost_price) : null,
        min_stock: data.min_stock != null ? Number(data.min_stock) : null,
        planing_surcharge_percent:
          data.planing_surcharge_percent != null
            ? Number(data.planing_surcharge_percent)
            : 0,
        status: data.status || 'published',
        supplier_code: data.supplier_code || null,
        commercial_unit: commercialUomCode || null,
      };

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
              data: { catalog_item_id: product.id, category_id: categoryId },
            });
          }
        }

        // Handle Tags
        if (tags && tags.length > 0) {
          for (const tagName of tags) {
            let tag = await tx.stock_tags.findFirst({
              where: {
                name: tagName,
                hub_company_id: productData.hub_company_id,
              },
            });

            if (!tag) {
              tag = await tx.stock_tags.create({
                data: {
                  name: tagName,
                  hub_company_id: productData.hub_company_id,
                },
              });
            }

            await tx.catalog_item_tags.create({
              data: { catalog_item_id: product.id, tag_id: tag.id },
            });
          }
        }

        // Handle Materials
        if (materials && materials.length > 0) {
          for (const matName of materials) {
            let mat = await tx.stock_materials.findFirst({
              where: {
                name: matName,
                hub_company_id: productData.hub_company_id,
              },
            });

            if (!mat) {
              mat = await tx.stock_materials.create({
                data: {
                  name: matName,
                  hub_company_id: productData.hub_company_id,
                },
              });
            }

            await tx.catalog_item_materials.create({
              data: {
                hub_company_id: productData.hub_company_id,
                catalog_item_id: product.id,
                material_id: mat.id,
                role: 'COMPONENT',
              },
            });
          }
        }

        // Handle Measurements (Multi-Role)
        if (measurements && measurements.length > 0) {
          await (tx as unknown).catalog_item_measurements.createMany({
            data: measurements.map((m) => ({
              hub_company_id: productData.hub_company_id,
              catalog_item_id: product.id,
              role: m.role,
              metric: m.metric || 'DEFAULT',
              schema_id: m.schemaId === 'general' ? null : m.schemaId,
              uom_code: m.uomCode,
              dim_1: m.dim1,
              dim_2: m.dim2,
              dim_3: m.dim3,
            })),
          });
        }

        return product;
      });
    } catch (error: unknown) {
      this.logger.error(`[CREATE] Failed: ${error.message}`, error.stack);
      throw new HttpException(
        `Product creation failed: ${error.message}`,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async findAll(query: unknown, user?: unknown) {
    const { companyId, page, pageSize, search, qrCode, onlyDof } = query;

    const pageNum = Math.max(1, Number(page) || 1);
    const pageSizeNum = Number(pageSize) || 20;
    const isShowAll = pageSizeNum === -1;

    const skip = isShowAll ? 0 : (pageNum - 1) * pageSizeNum;
    const take = isShowAll ? undefined : pageSizeNum;

    const targetCompanyId = companyId || user?.user_metadata?.company_id;
    const isValidUuid = (uuid: string) =>
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        uuid,
      );

    const where: Prisma.catalog_itemsWhereInput = {
      ...(targetCompanyId && isValidUuid(targetCompanyId)
        ? { hub_company_id: targetCompanyId }
        : { hub_company_id: '00000000-0000-0000-0000-000000000000' }),
      ...(qrCode ? { qr_code: qrCode } : {}),
      ...(search
        ? {
            OR: [
              {
                name: {
                  contains: search,
                  mode: 'insensitive' as Prisma.QueryMode,
                },
              },
              {
                sku: {
                  contains: search,
                  mode: 'insensitive' as Prisma.QueryMode,
                },
              },
            ],
          }
        : {}),
      is_active: true,
      ...(onlyDof !== 'true'
        ? {}
        : {
            catalog_fiscal_data: {
              dof_required: true,
            },
          }),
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
                stock_tags: true,
              },
            },
            item_categories: {
              include: {
                categories: true,
              },
            },
            item_materials: {
              include: {
                material: true,
              },
            },
            product_variations: {
              include: {
                product_variation_lengths: true,
              },
              orderBy: [{ width: 'asc' }, { thickness: 'asc' }],
            },
            product_images: {
              orderBy: [{ is_main: 'desc' }, { created_at: 'asc' }],
            },
          },
        }),
        this.prisma.catalog_items.count({ where }),
      ]);

      const formattedItems = items.map((item: unknown) => ({
        ...item,
        category_name: item.item_categories?.[0]?.categories?.name || '-',
        category_list:
          item.item_categories
            ?.map((ic: unknown) => ic.categories?.name)
            .filter(Boolean) || [],
        category_ids:
          item.item_categories
            ?.map((ic: unknown) => ic.category_id)
            .filter(Boolean) || [],
        wood_essence: item.species_catalog?.popular_name || null,

        material:
          item.item_materials
            ?.map((im: unknown) => im.material?.name)
            .filter(Boolean)
            .join(', ') ||
          (item.species_catalog ? item.species_catalog.popular_name : null),
        material_list:
          item.item_materials
            ?.map((im: unknown) => im.material?.name)
            .filter(Boolean) || [],

        current_quantity: item.stock_balances?.[0]?.quantity
          ? Number(item.stock_balances[0].quantity)
          : item.stock_quantity
            ? Number(item.stock_quantity)
            : 0,
        height: item.height ? Number(item.height) : 0,
        width: item.width ? Number(item.width) : 0,
        thickness: item.thickness ? Number(item.thickness) : 0,
        length: item.length ? Number(item.length) : 0,

        sellPrice: item.sale_price ? Number(item.sale_price) : 0,
        costPrice: item.cost_price ? Number(item.cost_price) : 0,
        planing_surcharge_percent: item.planing_surcharge_percent
          ? Number(item.planing_surcharge_percent)
          : 0,

        dof_required:
          item.dof_required || item.catalog_fiscal_data?.dof_required || false,
        ncm: item.ncm || item.catalog_fiscal_data?.ncm || '',

        species_id: item.species_id || null,
        tags:
          item.item_tags
            ?.map((it: unknown) => it.stock_tags?.name)
            .filter(Boolean) || [],
        dimension_schema:
          item.item_categories?.[0]?.categories?.dimension_schema || 'general',
        is_wood: item.is_wood || false,

        unit_of_measure: item.uom || item.units?.label || '-',
        uom: item.uom || item.units?.label || '-',
        uom_code: item.uom_code || null,

        images:
          item.product_images?.map((img: unknown) => ({
            id: img.id,
            url: img.image_url,
            is_main: img.is_main,
          })) || [],
        main_image:
          item.product_images?.find((img: unknown) => img.is_main)?.image_url ||
          item.product_images?.[0]?.image_url ||
          null,

        variations:
          item.product_variations?.map((v: unknown) => ({
            id: v.id,
            width: Number(v.width),
            thickness: Number(v.thickness),
            sale_price: v.sale_price ? Number(v.sale_price) : null,
            cost_price: v.cost_price ? Number(v.cost_price) : null,
            species_id: v.species_id,
            allow_dynamic_lengths: v.allow_dynamic_lengths,
            lengths:
              v.product_variation_lengths?.map((l: unknown) => ({
                id: l.id,
                length: Number(l.length),
              })) ?? [],
          })) ?? [],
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
          include: { stock_tags: true },
        },
        item_categories: {
          include: { categories: true },
        },
        measurements: true,
        product_variations: {
          include: {
            product_variation_lengths: true,
          },
          orderBy: [{ width: 'asc' }, { thickness: 'asc' }],
        },
        product_images: {
          orderBy: [{ is_main: 'desc' }, { created_at: 'asc' }],
        },
      },
    });

    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  async update(id: string, updateProductDto: UpdateProductDto) {
    const {
      ncm,
      dof_required,
      tags,
      materials,
      categories,
      measurements,
      ...data
    } = updateProductDto as unknown;

    const existingProduct = await this.prisma.catalog_items.findUnique({
      where: { id },
      include: { item_categories: true },
    });

    if (!existingProduct) throw new NotFoundException('Product not found');

    const status = data.status || existingProduct.status;
    const categoryId =
      categories && categories.length > 0
        ? categories[0]
        : existingProduct.item_categories?.[0]?.category_id;

    // Validate if category or measurements are being updated
    if (categoryId && (categories || measurements)) {
      await this.validationService.validateCatalogItem({
        hubCompanyId: existingProduct.hub_company_id,
        categoryId,
        status,
        measurements: measurements?.map((m: unknown) => ({
          ...m,
          metric: m.metric ?? 'DEFAULT',
        })),
        is_wood: data.is_wood || existingProduct.is_wood,
      });
    }

    // Mapping for consistent persistence (avoid forced 0 for drafts)
    const updateData: unknown = {
      ...data,
      sale_price:
        data.sale_price !== undefined
          ? data.sale_price != null
            ? Number(data.sale_price)
            : null
          : undefined,
      cost_price:
        data.cost_price !== undefined
          ? data.cost_price != null
            ? Number(data.cost_price)
            : null
          : undefined,
      min_stock:
        data.min_stock !== undefined
          ? data.min_stock != null
            ? Number(data.min_stock)
            : null
          : undefined,
    };

    return this.prisma.$transaction(async (tx) => {
      const product = await tx.catalog_items.update({
        where: { id },
        data: updateData,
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
        await tx.catalog_item_categories.deleteMany({
          where: { catalog_item_id: id },
        });

        for (const categoryId of categories) {
          await tx.catalog_item_categories.create({
            data: { catalog_item_id: id, category_id: categoryId },
          });
        }
      }

      // Handle Tags Update
      if (tags !== undefined) {
        await tx.catalog_item_tags.deleteMany({
          where: { catalog_item_id: id },
        });

        for (const tagName of tags) {
          let tag = await tx.stock_tags.findFirst({
            where: { name: tagName, hub_company_id: product.hub_company_id },
          });

          if (!tag) {
            tag = await tx.stock_tags.create({
              data: { name: tagName, hub_company_id: product.hub_company_id },
            });
          }

          await tx.catalog_item_tags.create({
            data: { catalog_item_id: product.id, tag_id: tag.id },
          });
        }
      }

      // Handle Materials Update
      if (materials !== undefined) {
        await tx.catalog_item_materials.deleteMany({
          where: { catalog_item_id: id },
        });

        for (const matName of materials) {
          let mat = await tx.stock_materials.findFirst({
            where: { name: matName, hub_company_id: product.hub_company_id },
          });

          if (!mat) {
            mat = await tx.stock_materials.create({
              data: {
                name: matName,
                hub_company_id: product.hub_company_id,
              },
            });
          }

          await tx.catalog_item_materials.create({
            data: {
              hub_company_id: product.hub_company_id,
              catalog_item_id: product.id,
              material_id: mat.id,
              role: 'COMPONENT',
            },
          });
        }
      }

      // Handle Measurements Update
      if (measurements !== undefined) {
        // Validar antes? O UpdateProductDto pode não ter validation hooks completos se for parcial.
        // Idealmente validariamos de novo com validationService, mas precisariamos do hubCompanyId e categoryId que podem nao estar no DTO.
        // Assumimos que o frontend validou ou que implementaremos validação completa de update depois.
        // Aqui, apenas persistimos.

        await (tx as unknown).catalog_item_measurements.deleteMany({
          where: { catalog_item_id: id },
        });

        if (measurements.length > 0) {
          // Retrieve hub_company_id from product if not in data?
          // product variable is available in scope (const product = await tx.catalog_items.update...)

          await (tx as unknown).catalog_item_measurements.createMany({
            data: measurements.map((m: unknown) => ({
              // m explicit any if needed
              hub_company_id: product.hub_company_id,
              catalog_item_id: id,
              role: m.role,
              metric: m.metric || 'DEFAULT',
              schema_id: m.schemaId,
              uom_code: m.uomCode,
              dim_1: m.dim1,
              dim_2: m.dim2,
              dim_3: m.dim3,
            })),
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

  // ========== Product Variations API ==========

  async findVariations(productId: string) {
    return this.prisma.product_variations.findMany({
      where: { product_id: productId },
      include: { product_variation_lengths: true },
      orderBy: [{ width: 'asc' }, { thickness: 'asc' }],
    });
  }

  async createVariation(
    productId: string,
    dto: unknown, // CreateVariationDto
  ) {
    // Validate product exists
    const product = await this.prisma.catalog_items.findUnique({
      where: { id: productId },
    });
    if (!product) {
      throw new NotFoundException('Product not found');
    }

    return this.prisma.product_variations.create({
      data: {
        product_id: productId,
        hub_company_id: product.hub_company_id,
        width: Number(dto.width),
        thickness: Number(dto.thickness),
        species_id: dto.species_id || null,
        sale_price: dto.sale_price ? Number(dto.sale_price) : null,
        cost_price: dto.cost_price ? Number(dto.cost_price) : null,
        allow_dynamic_lengths: dto.allow_dynamic_lengths ?? true,
      },
      include: { product_variation_lengths: true },
    });
  }

  async deleteVariation(varId: string) {
    const variation = await this.prisma.product_variations.findUnique({
      where: { id: varId },
    });
    if (!variation) {
      throw new NotFoundException('Variation not found');
    }

    return this.prisma.product_variations.delete({
      where: { id: varId },
    });
  }

  async setInitialStock(productId: string, entries: unknown[], user?: unknown) {
    const companyId = user?.user_metadata?.company_id;

    if (!companyId) {
      throw new HttpException(
        'Company ID not found in user context',
        HttpStatus.UNAUTHORIZED,
      );
    }

    // Validate product exists
    const product = await this.prisma.catalog_items.findUnique({
      where: { id: productId },
    });
    if (!product) {
      throw new NotFoundException('Product not found');
    }

    const results = [];

    for (const entry of entries) {
      if (!entry.quantity || entry.quantity <= 0) {
        continue; // Skip entries with no quantity
      }

      const variation = await this.prisma.product_variations.findUnique({
        where: { id: entry.variation_id },
      });

      if (!variation) {
        throw new NotFoundException(
          `Variation ${entry.variation_id} not found`,
        );
      }

      // Create stock movement for initial stock entry
      const movement = await this.prisma.stock_movements.create({
        data: {
          hub_company_id: companyId,
          product_id: productId,
          movement_type: 'entrada',
          quantity: Number(entry.quantity),
          length: Number(entry.length),
          width: Number(variation.width),
          thickness: Number(variation.thickness),
          unit_price: entry.unit_price ? Number(entry.unit_price) : null,
          reason: 'Estoque inicial',
        },
      });

      results.push(movement);
    }

    return {
      productId,
      created_entries: results.length,
      entries: results,
    };
  }
}
