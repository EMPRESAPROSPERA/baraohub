import {
  IsString,
  IsOptional,
  IsUUID,
  IsArray,
  IsNumber,
  IsBoolean,
  IsPositive,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

/**
 * DTO for creating a catalog item in the inventory system.
 * Represents a product that can be sold (furniture, materials, etc).
 * Prices must be positive numbers.
 */
class CompositionItemDto {
  @IsUUID()
  @ApiProperty({
    description: 'Material ID from inventory',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  materialId: string;

  @IsString()
  @ApiProperty({
    description: 'Role of material in composition',
    example: 'primary',
    enum: ['primary', 'structure', 'finish', 'upholstery', 'component'],
  })
  role: 'primary' | 'structure' | 'finish' | 'upholstery' | 'component';

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  @ApiProperty({
    description: 'Percentage of composition',
    example: 100,
    required: false,
  })
  percentage?: number;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  @ApiProperty({
    description: 'Quantity of material',
    example: 1,
    required: false,
  })
  quantity?: number;
}

/**
 * Data Transfer Object for creating catalog items.
 * Catalog items are products/SKUs in the inventory.
 */
export class CreateCatalogItemDto {
  @IsUUID()
  @ApiProperty({
    description: 'Category ID for the item',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  category_id: string;

  @IsString()
  @ApiProperty({ description: 'Product name', example: 'Mesa de Madeira 1.5m' })
  name: string;

  @IsOptional()
  @IsString()
  @ApiProperty({
    description: 'Product description',
    example: 'Wooden table with natural finish',
    required: false,
  })
  description?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({
    description: 'SKU code',
    example: 'MOB-MESA-001',
    required: false,
  })
  sku?: string;

  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  @ApiProperty({
    description: 'Sale price (must be positive)',
    example: 5000.0,
  })
  sale_price: number;

  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  @ApiProperty({
    description: 'Cost price (must be positive)',
    example: 2500.0,
  })
  cost_price: number;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  @ApiProperty({
    description: 'Minimum stock level',
    example: 5,
    required: false,
  })
  min_stock?: number;

  @IsOptional()
  @IsBoolean()
  @ApiProperty({
    description: 'Whether item is active',
    example: true,
    required: false,
  })
  is_active?: boolean;

  @IsOptional()
  @IsString()
  @ApiProperty({
    description: 'Item status',
    example: 'active',
    required: false,
    enum: ['active', 'inactive', 'discontinued'],
  })
  status?: 'active' | 'inactive' | 'discontinued';

  @IsOptional()
  @IsString()
  @ApiProperty({
    description: 'Category name',
    example: 'Furniture',
    required: false,
  })
  category_name?: string;

  @IsOptional()
  @IsUUID()
  @ApiProperty({
    description: 'Base material ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
    required: false,
  })
  base_material_id?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({
    description: 'Commercial unit of measurement code',
    example: 'UN',
    required: false,
  })
  commercial_uom_code?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CompositionItemDto)
  @ApiProperty({
    description: 'Material composition array',
    type: [CompositionItemDto],
    required: false,
  })
  composition?: CompositionItemDto[];
}
