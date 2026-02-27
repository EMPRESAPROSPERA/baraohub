import { Product, ProductType } from './product.entity';
import { DimensionalProduct } from './dimensional-product.entity';
import { UnitaryProduct } from './unitary-product.entity';

export class ProductFactory {
  static create(data: unknown): Product {
    const d = data as any;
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
