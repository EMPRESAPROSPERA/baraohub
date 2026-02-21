import {
  TenantAwareEntity,
  TenantAwareEntityProps,
} from '../../common/domain/tenant-aware.entity';
import { Money } from './value-objects/money.vo';

export enum ProductType {
  DIMENSIONAL = 'DIMENSIONAL',
  UNITARY = 'UNITARY',
}

export interface ProductProps extends TenantAwareEntityProps {
  id?: string;
  name: string;
  sku: string;
  description?: string;
  costPrice: number;
  salePrice: number;
  isActive: boolean;
  type: ProductType;
  tags: string[];
  materials: string[];
  categories: string[];
}

export abstract class Product extends TenantAwareEntity {
  id?: string;
  name: string;
  sku: string;
  description?: string;
  costPrice: Money;
  salePrice: Money;
  isActive: boolean;
  type: ProductType;
  tags: string[];
  materials: string[];
  categories: string[];

  constructor(props: ProductProps) {
    super(props);
    this.id = props.id;
    this.name = props.name;
    this.sku = props.sku;
    this.description = props.description;
    this.isActive = props.isActive;
    this.type = props.type;
    this.tags = props.tags || [];
    this.materials = props.materials || [];
    this.categories = props.categories || [];

    this.costPrice = new Money(props.costPrice);
    this.salePrice = new Money(props.salePrice);
  }

  abstract calculatePrice(quantity: number): Money;
  abstract validate(): void;
}
