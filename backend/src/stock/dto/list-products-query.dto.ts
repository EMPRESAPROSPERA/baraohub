import {
  IsOptional,
  IsString,
  IsNumber,
  IsBoolean,
  Min,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

/**
 * Query DTO for listing products with pagination, filtering, and sorting
 */
export class ListProductsQueryDto {
  @ApiProperty({
    description: 'Page number for pagination (1-indexed)',
    default: 1,
    required: false,
    example: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @Min(1)
  page?: number = 1;

  @ApiProperty({
    description: 'Number of results per page',
    default: 20,
    required: false,
    example: 20,
  })
  @IsOptional()
  @Type(() => Number)
  @Min(1)
  @Max(1000)
  limit?: number = 20;

  @ApiProperty({
    description: 'Filter by category name',
    required: false,
    example: 'Furniture',
  })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiProperty({
    description: 'Filter by active status',
    required: false,
    example: true,
  })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  is_active?: boolean;

  @ApiProperty({
    description: 'Filter by SKU code',
    required: false,
    example: 'MOB-MESA-001',
  })
  @IsOptional()
  @IsString()
  sku?: string;

  @ApiProperty({
    description: 'Filter by name (partial match)',
    required: false,
    example: 'Mesa',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiProperty({
    description: 'Sort field',
    enum: ['name', 'price', 'created_at', 'updated_at', 'sku'],
    default: 'name',
    required: false,
  })
  @IsOptional()
  @IsString()
  sort_by?: 'name' | 'price' | 'created_at' | 'updated_at' | 'sku' = 'name';

  @ApiProperty({
    description: 'Sort order',
    enum: ['ASC', 'DESC'],
    default: 'ASC',
    required: false,
  })
  @IsOptional()
  @IsString()
  sort_order?: 'ASC' | 'DESC' = 'ASC';

  @ApiProperty({
    description: 'Minimum price filter',
    required: false,
    example: 0,
  })
  @IsOptional()
  @Type(() => Number)
  min_price?: number;

  @ApiProperty({
    description: 'Maximum price filter',
    required: false,
    example: 10000,
  })
  @IsOptional()
  @Type(() => Number)
  max_price?: number;
}
