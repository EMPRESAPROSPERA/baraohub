import { Product, ProductProps, ProductType } from './product.entity';
import { Money } from './value-objects/money.vo';

export interface UnitaryProductProps extends ProductProps {
  uom: string;
}

export class UnitaryProduct extends Product {
  uom: string;

  constructor(props: UnitaryProductProps) {
    if (props.type !== ProductType.UNITARY) {
      throw new Error('Invalid type for UnitaryProduct');
    }
    super(props);
    this.uom = props.uom;
  }

  calculatePrice(quantity: number): Money {
    return this.salePrice.multiply(quantity);
  }

  validate(): void {
    if (!this.uom)
      throw new Error('Unit of Measure is required for Unitary Products');
  }
}
