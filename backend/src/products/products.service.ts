import {
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { PrismaService } from '@/prisma/prisma.service';
import { Prisma } from '@prisma/client';
import { CatalogValidationService } from '@/stock/validation/catalog-validation.service';

// Type definitions for product data
interface ProductDataInput {
  name: string;
  sku?: string | null;
  hub_company_id: string;
  description?: string | null;
  is_active?: boolean;
  is_wood?: boolean;
  uom_code?: string | null;
  base_material_id?: string | null;
  species_id?: string | null;
  height?: number | null;
  width?: number | null;
  length?: number | null;
  sale_price?: number | null;
  cost_price?: number | null;
  min_stock?: number | null;
  planing_surcharge_percent?: number;
  status?: string;
  supplier_code?: string | null;
  commercial_unit?: string | null;
  [key: string]: unknown;
}

interface CatalogItemData {
  item_categories?: Array<{ categories?: { name?: string; dimension_schema?: string }; category_id?: string }>;
  species_catalog?: { popular_name?: string };
  item_materials?: Array<{ material?: { name?: string } }>;
  stock_balances?: Array<{ quantity?: string | number }>;
  stock_quantity?: string | number;
  height?: string | number;
  width?: string | number;
  thickness?: string | number;
  length?: string | number;
  sale_price?: string | number;
  cost_price?: string | number;
  planing_surcharge_percent?: string | number;
  dof_required?: boolean;
  catalog_fiscal_data?: { dof_required?: boolean; ncm?: string };
  ncm?: string;
  species_id?: string | null;
  item_tags?: Array<{ stock_tags?: { name?: string } }>;
  is_wood?: boolean;
  uom?: string;
  units?: { label?: string };
  uom_code?: string | null;
  product_images?: Array<{ id: string; image_url: string; is_main: boolean }>;
  product_variations?: Array<{
    id: string;
    width: string | number;
    thickness: string | number;
    sale_price?: string | number;
    cost_price?: string | number;
    species_id?: string;
    allow_dynamic_lengths?: boolean;
    product_variation_lengths?: Array<{ id: string; length: string | number }>;
  }>;
  [key: string]: unknown;
}

interface MeasurementData {
  role?: string;
  metric?: string;
  schemaId?: string;
  uomCode?: string;
  dim1?: unknown;
  dim2?: unknown;
  dim3?: unknown;
  [key: string]: unknown;
}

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
      const productData: ProductDataInput = {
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
          data: productData as Prisma.catalog_itemsCreateInput,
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
          await (tx as Record<string, unknown>).catalog_item_measurements.createMany({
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
      const err = error as Record<string, unknown>;
      this.logger.error(`[CREATE] Failed: ${err.message}`, err.stack);
      throw new HttpException(
        `Product creation failed: ${err.message}`,
        err.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async findAll(query: Record<string, unknown>, user?: unknown) {
    const { companyId, page, pageSize, search, qrCode, onlyDof } = query;

    const pageNum = Math.max(1, Number(page) || 1);
    const pageSizeNum = Number(pageSize) || 20;
    const isShowAll = pageSizeNum === -1;

    const skip = isShowAll ? 0 : (pageNum - 1) * pageSizeNum;
    const take = isShowAll ? undefined : pageSizeNum;

    const targetCompanyId = String(
      companyId || (user as Record<string, unknown>)?.user_metadata?.company_id || '',
    );
    const isValidUuid = (uuid: string) =>
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        uuid,
      );

    const searchStr = search ? String(search) : '';
    const where: Prisma.catalog_itemsWhereInput = {
      ...(targetCompanyId && isValidUuid(targetCompanyId)
        ? { hub_company_id: targetCompanyId }
        : { hub_company_id: '00000000-0000-0000-0000-000000000000' }),
      ...(qrCode ? { qr_code: qrCode } : {}),
      ...(searchStr
        ? {
            OR: [
              {
                name: {
                  contains: searchStr,
                  mode: 'insensitive' as Prisma.QueryMode,
                },
              },
              {
                sku: {
                  contains: searchStr,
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

      const formattedItems = items.map((item: unknown) => {
        const itemData = item as Record<string, unknown>;
        return {
          ...itemData,
          category_name: itemData.item_categories?.[0]?.categories?.name || '-',
          category_list:
            itemData.item_categories
              ?.map((ic: unknown) => {
                const icData = ic as Record<string, unknown>;
                return icData.categories?.name;
              })
              .filter(Boolean) || [],
          category_ids:
            itemData.item_categories
              ?.map((ic: unknown) => {
                const icData = ic as Record<string, unknown>;
                return icData.category_id;
              })
              .filter(Boolean) || [],
          wood_essence: itemData.species_catalog?.popular_name || null,

          material:
            itemData.item_materials
              ?.map((im: unknown) => {
                const imData = im as Record<string, unknown>;
                return imData.material?.name;
              })
              .filter(Boolean)
              .join(', ') ||
            (itemData.species_catalog
              ? itemData.species_catalog.popular_name
              : null),
          material_list:
            itemData.item_materials
              ?.map((im: unknown) => {
                const imData = im as Record<string, unknown>;
                return imData.material?.name;
              })
              .filter(Boolean) || [],

          current_quantity: itemData.stock_balances?.[0]?.quantity
            ? Number(itemData.stock_balances[0].quantity)
            : itemData.stock_quantity
              ? Number(itemData.stock_quantity)
              : 0,
          height: itemData.height ? Number(itemData.height) : 0,
          width: itemData.width ? Number(itemData.width) : 0,
          thickness: itemData.thickness ? Number(itemData.thickness) : 0,
          length: itemData.length ? Number(itemData.length) : 0,

          sellPrice: itemData.sale_price ? Number(itemData.sale_price) : 0,
          costPrice: itemData.cost_price ? Number(itemData.cost_price) : 0,
          planing_surcharge_percent: itemData.planing_surcharge_percent
            ? Number(itemData.planing_surcharge_percent)
            : 0,

          dof_required:
            itemData.dof_required ||
            itemData.catalog_fiscal_data?.dof_required ||
            false,
          ncm: itemData.ncm || itemData.catalog_fiscal_data?.ncm || '',

          species_id: itemData.species_id || null,
          tags:
            itemData.item_tags
              ?.map((it: unknown) => {
                const itData = it as Record<string, unknown>;
                return itData.stock_tags?.name;
              })
              .filter(Boolean) || [],
          dimension_schema:
            itemData.item_categories?.[0]?.categories?.dimension_schema ||
            'general',
          is_wood: itemData.is_wood || false,

          unit_of_measure: itemData.uom || itemData.units?.label || '-',
          uom: itemData.uom || itemData.units?.label || '-',
          uom_code: itemData.uom_code || null,

          images:
            itemData.product_images?.map((img: unknown) => {
              const imgData = img as Record<string, unknown>;
              return {
                id: imgData.id,
                url: imgData.image_url,
                is_main: imgData.is_main,
              };
            }) || [],
          main_image:
            itemData.product_images?.find((img: unknown) => {
              const imgData = img as Record<string, unknown>;
              return imgData.is_main;
            })?.image_url ||
            itemData.product_images?.[0]?.image_url ||
            null,

          variations:
            itemData.product_variations?.map((v: unknown) => {
              const vData = v as Record<string, unknown>;
              return {
                id: vData.id,
                width: Number(vData.width),
                thickness: Number(vData.thickness),
                sale_price: vData.sale_price ? Number(vData.sale_price) : null,
                cost_price: vData.cost_price ? Number(vData.cost_price) : null,
                species_id: vData.species_id,
                allow_dynamic_lengths: vData.allow_dynamic_lengths,
                lengths:
                  vData.product_variation_lengths?.map((l: unknown) => {
                    const lData = l as Record<string, unknown>;
                    return {
                      id: lData.id,
                      length: Number(lData.length),
                    };
                  }) ?? [],
              };
            }) ?? [],
        };
      });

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
    } = updateProductDto as Record<string, unknown>;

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
        measurements: measurements?.map((m: unknown) => {
          const mData = m as Record<string, unknown>;
          return {
            ...mData,
            metric: mData.metric ?? 'DEFAULT',
          };
        }),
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

        await (tx as Record<string, unknown>).catalog_item_measurements.deleteMany({
          where: { catalog_item_id: id },
        });

        if (measurements.length > 0) {
          // Retrieve hub_company_id from product if not in data?
          // product variable is available in scope (const product = await tx.catalog_items.update...)

          await (tx as Record<string, unknown>).catalog_item_measurements.createMany({
            data: measurements.map((m: unknown) => {
              const mData = m as Record<string, unknown>;
              return {
                hub_company_id: product.hub_company_id,
                catalog_item_id: id,
                role: mData.role,
                metric: mData.metric || 'DEFAULT',
                schema_id: mData.schemaId,
                uom_code: mData.uomCode,
                dim_1: mData.dim1,
                dim_2: mData.dim2,
                dim_3: mData.dim3,
              };
            }),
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

    const dtoData = dto as Record<string, unknown>;
    return this.prisma.product_variations.create({
      data: {
        product_id: productId,
        hub_company_id: product.hub_company_id,
        width: Number(dtoData.width),
        thickness: Number(dtoData.thickness),
        species_id: dtoData.species_id || null,
        sale_price: dtoData.sale_price ? Number(dtoData.sale_price) : null,
        cost_price: dtoData.cost_price ? Number(dtoData.cost_price) : null,
        allow_dynamic_lengths: dtoData.allow_dynamic_lengths ?? true,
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
    const companyId = (user as Record<string, unknown>)?.user_metadata?.company_id;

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
      const entryData = entry as Record<string, unknown>;
      if (!entryData.quantity || entryData.quantity <= 0) {
        continue; // Skip entries with no quantity
      }

      const variation = await this.prisma.product_variations.findUnique({
        where: { id: entryData.variation_id },
      });

      if (!variation) {
        throw new NotFoundException(
          `Variation ${entryData.variation_id} not found`,
        );
      }

      // Create stock movement for initial stock entry
      const movement = await this.prisma.stock_movements.create({
        data: {
          hub_company_id: companyId,
          product_id: productId,
          movement_type: 'entrada',
          quantity: Number(entryData.quantity),
          length: Number(entryData.length),
          width: Number(variation.width),
          thickness: Number(variation.thickness),
          unit_price: entryData.unit_price
            ? Number(entryData.unit_price)
            : null,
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
