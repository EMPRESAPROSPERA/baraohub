import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class ProductMeasurementDto {
  @IsEnum(['PRICING', 'STOCK', 'LOGISTICS'])
  role: 'PRICING' | 'STOCK' | 'LOGISTICS';

  @IsEnum(['DEFAULT', 'WEIGHT', 'VOLUME', 'OTHER'])
  @IsOptional()
  metric?: 'DEFAULT' | 'WEIGHT' | 'VOLUME' | 'OTHER';

  @IsUUID()
  @IsOptional()
  schemaId?: string;

  @IsNotEmpty()
  @IsString()
  uomCode: string;

  @IsNumber()
  @IsOptional()
  dim1?: number;

  @IsNumber()
  @IsOptional()
  dim2?: number;

  @IsNumber()
  @IsOptional()
  dim3?: number;
}

export class CreateProductDto {
  @IsString()
  @IsOptional()
  sku?: string;

  @IsString()
  name: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsNumber()
  @IsOptional()
  height?: number;

  @IsNumber()
  @IsOptional()
  width?: number;

  @IsNumber()
  @IsOptional()
  length?: number;

  @IsString()
  @IsOptional()
  supplier_code?: string;

  @IsBoolean()
  @IsOptional()
  is_active?: boolean;

  @IsString()
  @IsOptional()
  status?: string;

  @IsNumber()
  @IsOptional()
  sale_price?: number;

  @IsNumber()
  @IsOptional()
  cost_price?: number;

  @IsNumber()
  @IsOptional()
  planing_surcharge_percent?: number;

  @IsUUID()
  @IsOptional()
  species_id?: string;

  @IsString({ each: true })
  @IsOptional()
  tags?: string[];

  @IsString({ each: true })
  @IsOptional()
  materials?: string[];

  @IsUUID(undefined, { each: true })
  @IsOptional()
  categories?: string[];

  @IsString()
  @IsOptional()
  uom_code?: string;

  @IsString()
  @IsOptional()
  commercialUomCode?: string;

  // Multi-Role Measurements
  @ValidateNested({ each: true })
  @Type(() => ProductMeasurementDto)
  @IsOptional()
  measurements?: ProductMeasurementDto[];

  @IsNumber()
  @IsOptional()
  min_stock?: number;

  // ... rest of fields
  @IsBoolean()
  @IsOptional()
  is_wood?: boolean;

  @IsString()
  @IsOptional()
  ncm?: string;

  @IsBoolean()
  @IsOptional()
  dof_required?: boolean;

  @IsUUID()
  @IsOptional()
  hub_company_id?: string;

  @IsUUID()
  @IsOptional()
  base_material_id?: string;
}
