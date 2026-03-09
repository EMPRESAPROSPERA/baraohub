import { Product, ProductType } from './product.entity';
import { DimensionalProduct } from './dimensional-product.entity';
import { UnitaryProduct } from './unitary-product.entity';

interface RawProductData {
  type?: string;
  is_wood?: boolean;
  width?: string | number;
  length?: string | number;
  height?: string | number;
  thickness?: string | number;
  material_type?: string;
  planing_surcharge_percent?: string | number;
  tags?: unknown;
  materials?: unknown;
  categories?: unknown;
  commercialUomCode?: string;
  uom_code?: string;
  uom?: string;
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
          ...d,
          width: d.width != null ? Number(d.width) : undefined,
          height:
            d.height != null
              ? Number(d.height)
              : d.thickness != null
                ? Number(d.thickness)
                : undefined,
          length: d.length != null ? Number(d.length) : undefined,
          materialType: d.material_type,
          planingSurchargePercent:
            d.planing_surcharge_percent != null
              ? Number(d.planing_surcharge_percent)
              : undefined,
          tags: d.tags,
          materials: d.materials,
          categories: d.categories,
        });
      case ProductType.UNITARY:
        return new UnitaryProduct({
          ...d,
          uom: d.commercialUomCode || d.uom_code || d.uom || 'UN',
          tags: d.tags,
          materials: d.materials,
          categories: d.categories,
        });
      default:
        throw new Error(`Invalid product type: ${d.type}`);
    }
  }
}
