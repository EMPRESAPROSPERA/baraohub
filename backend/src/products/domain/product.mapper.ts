import { Product } from './product.entity';
import { ProductFactory } from './product.factory';
import { ProductType } from './product.entity';

export class ProductMapper {
  static toDomain(raw: unknown): Product {
    const type = raw.is_wood ? ProductType.DIMENSIONAL : ProductType.UNITARY;

    return ProductFactory.create({
      ...raw,
      type,
      hub_company_id: raw.hub_company_id,
      // Map other fields as necessary
      width: raw.width ? Number(raw.width) : 0,
      height: raw.height
        ? Number(raw.height)
        : raw.thickness
          ? Number(raw.thickness)
          : 0,
      length: raw.length ? Number(raw.length) : 0,
      costPrice: Number(raw.cost_price || 0),
      salePrice: Number(raw.sale_price || 0),
      isActive: raw.is_active,
    });
  }

  static toPersistence(product: Product): unknown {
    const base = {
      id: product.id,
      name: product.name,
      sku: product.sku,
      description: product.description,
      is_active: product.isActive,
      hub_company_id: (product as unknown).hub_company_id,
      cost_price: product.costPrice.amount,
      sale_price: product.salePrice.amount,
      tags: product.tags,
      materials: product.materials,
      categories: product.categories,
    };

    if (product.type === ProductType.DIMENSIONAL) {
      const p = product as unknown; // Cast to access specific props
      return {
        ...base,
        width: p.dimensions.width,
        thickness: p.dimensions.height, // Map height to thickness/height
        height: p.dimensions.height,
        length: p.dimensions.length,
        is_wood: true,
      };
    } else {
      const p = product as unknown;
      return {
        ...base,
        uom: p.uom,
        is_wood: false,
      };
    }
  }
}
