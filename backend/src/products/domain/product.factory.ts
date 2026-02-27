import { Product, ProductType } from './product.entity';
import { DimensionalProduct } from './dimensional-product.entity';
import { UnitaryProduct } from './unitary-product.entity';

export class ProductFactory {
  static create(data: unknown): Product {
    if (!data.type) {
      // Fallback or inference if type is missing?
      // For legacy data, we might infer based on fields.
      if (data.is_wood || (data.width && data.length)) {
        data.type = ProductType.DIMENSIONAL;
      } else {
        data.type = ProductType.UNITARY;
      }
    }

    switch (data.type) {
      case ProductType.DIMENSIONAL:
        return new DimensionalProduct({
          ...data,
          width: data.width != null ? Number(data.width) : undefined,
          height:
            data.height != null
              ? Number(data.height)
              : data.thickness != null
                ? Number(data.thickness)
                : undefined,
          length: data.length != null ? Number(data.length) : undefined,
          materialType: data.material_type,
          planingSurchargePercent:
            data.planing_surcharge_percent != null
              ? Number(data.planing_surcharge_percent)
              : undefined,
          tags: data.tags,
          materials: data.materials,
          categories: data.categories,
        });
      case ProductType.UNITARY:
        return new UnitaryProduct({
          ...data,
          uom: data.commercialUomCode || data.uom_code || data.uom || 'UN',
          tags: data.tags,
          materials: data.materials,
          categories: data.categories,
        });
      default:
        throw new Error(`Invalid product type: ${data.type}`);
    }
  }
}
