import { Product, ProductType } from './product.entity';
import { DimensionalProduct } from './dimensional-product.entity';
import { UnitaryProduct } from './unitary-product.entity';

interface RawProductData {
  type?: string;
  is_wood?: boolean;
  id?: string;
  name?: string;
  sku?: string;
  description?: string;
  costPrice?: unknown;
  salePrice?: unknown;
  isActive?: boolean;
  width?: unknown;
  height?: unknown;
  thickness?: unknown;
  length?: unknown;
  material_type?: string;
  planing_surcharge_percent?: unknown;
  commercialUomCode?: string;
  uom_code?: string;
  uom?: string;
  tags?: string[];
  materials?: string[];
  categories?: string[];
  [key: string]: unknown;
}

export class ProductFactory {
  static create(data: unknown): Product {
    const d = data as RawProductData;
    if (!d.type) {
      // Fallback or inference if type is missing?
      // For legacy data, we might infer based on fields.
      if (d.is_wood || (d.width && d.length)) {
        d.type = ProductType.DIMENSIONAL;
      } else {
        d.type = ProductType.UNITARY;
      }
    }

    switch (d.type) {
      case ProductType.DIMENSIONAL:
        return new DimensionalProduct({
          id: d.id,
          name: d.name || '',
          sku: d.sku || '',
          description: d.description,
          costPrice: Number(d.costPrice) || 0,
          salePrice: Number(d.salePrice) || 0,
          isActive: d.isActive ?? true,
          type: ProductType.DIMENSIONAL,
          width: d.width != null ? Number(d.width) : 0,
          height:
            d.height != null
              ? Number(d.height)
              : d.thickness != null
                ? Number(d.thickness)
                : 0,
          length: d.length != null ? Number(d.length) : 0,
          materialType: d.material_type,
          planingSurchargePercent:
            d.planing_surcharge_percent != null
              ? Number(d.planing_surcharge_percent)
              : undefined,
          tags: d.tags || [],
          materials: d.materials || [],
          categories: d.categories || [],
        } as any);
      case ProductType.UNITARY:
        return new UnitaryProduct({
          id: d.id,
          name: d.name || '',
          sku: d.sku || '',
          description: d.description,
          costPrice: Number(d.costPrice) || 0,
          salePrice: Number(d.salePrice) || 0,
          isActive: d.isActive ?? true,
          type: ProductType.UNITARY,
          uom: d.commercialUomCode || d.uom_code || d.uom || 'UN',
          tags: d.tags || [],
          materials: d.materials || [],
          categories: d.categories || [],
        } as any);
      default:
        throw new Error(`Invalid product type: ${d.type}`);
    }
  }
}
