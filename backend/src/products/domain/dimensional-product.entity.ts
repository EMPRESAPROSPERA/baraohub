
import { Product, ProductProps, ProductType } from './product.entity';
import { Dimensions } from './value-objects/dimensions.vo';
import { Money } from './value-objects/money.vo';

export interface DimensionalProductProps extends ProductProps {
  width: number;
  height: number;
  length: number;
  materialType?: string;
  planingSurchargePercent?: number;
}

export class DimensionalProduct extends Product {
  dimensions: Dimensions;
  materialType: string = 'WOOD';
  planingSurchargePercent: number;

  constructor(props: DimensionalProductProps) {
    if (props.type !== ProductType.DIMENSIONAL) {
      throw new Error('Invalid type for DimensionalProduct');
    }
    super(props);
    this.dimensions = new Dimensions(props.width, props.height, props.length);
    this.materialType = props.materialType || 'WOOD';
    this.planingSurchargePercent = props.planingSurchargePercent || 0;
  }

  // Override to implement specific pricing logic
  calculatePrice(quantity: number): Money {
    // Pricing for dimensional products is usually based on Volume (m³) or Linear Meter?
    // Assuming standard is Unit Price * Quantity for now, but in a real scenario
    // this would use the volume if the UOM is M3.
    // Let's implement a smarter logic:
    // If we sell by Volume (M3), price is Per M3 * Total M3.
    
    // For now, let's keep it simple: Sale Price is per Unit of the dimension.
    return this.salePrice.multiply(quantity);
  }

  public calculateVolumeM3(): number {
    return this.dimensions.calculateVolumeM3();
  }

  validate(): void {
    // Additional validation for dimensional products
    if (!this.dimensions) throw new Error('Dimensions are required');
  }
}
