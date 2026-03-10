import { Product } from './product.entity';
import { ProductFactory } from './product.factory';
import { ProductType } from './product.entity';
import { DimensionalProduct } from './dimensional-product.entity';
import { UnitaryProduct } from './unitary-product.entity';

interface RawProductData {
  is_wood?: boolean;
  width?: unknown;
  height?: unknown;
  thickness?: unknown;
  length?: unknown;
  hub_company_id?: string;
  cost_price?: unknown;
  sale_price?: unknown;
  is_active?: boolean;
  id?: string;
  name?: string;
  sku?: string;
  description?: string;
  tags?: string[];
  materials?: string[];
  categories?: string[];
  [key: string]: unknown;
}

export class ProductMapper {
  static toDomain(raw: unknown): Product {
    const rawData = raw as RawProductData;
    const type = rawData.is_wood
      ? ProductType.DIMENSIONAL
      : ProductType.UNITARY;

    return ProductFactory.create({
      ...(rawData as object),
      type,
      hub_company_id: rawData.hub_company_id,
      // Map other fields as necessary
      width: rawData.width ? Number(rawData.width) : 0,
      height: rawData.height
        ? Number(rawData.height)
        : rawData.thickness
          ? Number(rawData.thickness)
          : 0,
      length: rawData.length ? Number(rawData.length) : 0,
      costPrice: Number(rawData.cost_price || 0),
      salePrice: Number(rawData.sale_price || 0),
      isActive: rawData.is_active,
    });
  }

  static toPersistence(product: Product): unknown {
    const base = {
      id: product.id,
      name: product.name,
      sku: product.sku,
      description: product.description,
      is_active: product.isActive,
      hub_company_id: (product as any).hub_company_id,
      cost_price: product.costPrice.amount,
      sale_price: product.salePrice.amount,
      tags: product.tags,
      materials: product.materials,
      categories: product.categories,
    };

    if (product.type === ProductType.DIMENSIONAL) {
      const p = product as DimensionalProduct;
      return {
        ...base,
        width: p.dimensions.width,
        thickness: p.dimensions.height, // Map height to thickness/height
        height: p.dimensions.height,
        length: p.dimensions.length,
        is_wood: true,
      };
    } else {
      const p = product as UnitaryProduct;
      return {
        ...base,
        uom: p.uom,
        is_wood: false,
      };
    }
  }
}
