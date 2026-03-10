import {
  IsString,
  IsOptional,
  MinLength,
  MaxLength,
  IsUUID,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateChartAccountDto {
  @ApiProperty({
    description: 'Account code (e.g., "1.1.01")',
    example: '1.1.01',
  })
  @IsString()
  @MinLength(2)
  @MaxLength(20)
  code: string;

  @ApiProperty({
    description: 'Account name',
    example: 'Caixa',
  })
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  name: string;

  @ApiProperty({
    description: 'Account type (e.g., "Ativo", "Receita", "Despesa")',
    example: 'Ativo',
  })
  @IsString()
  @MaxLength(50)
  type: string;

  @ApiPropertyOptional({
    description: 'Category ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsOptional()
  @IsUUID()
  category_id?: string;

  @ApiPropertyOptional({
    description: 'Subcategory ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsOptional()
  @IsUUID()
  subcategory_id?: string;

  @ApiPropertyOptional({
    description: 'Parent account ID (for hierarchical structure)',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsOptional()
  @IsUUID()
  parent_id?: string;

  @ApiPropertyOptional({
    description: 'Account description',
    example: 'Caixa da empresa',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}

export class UpdateChartAccountDto {
  @ApiPropertyOptional({
    description: 'Account code',
    example: '1.1.02',
  })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(20)
  code?: string;

  @ApiPropertyOptional({
    description: 'Account name',
    example: 'Caixa Matriz',
  })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  name?: string;

  @ApiPropertyOptional({
    description: 'Account type',
    example: 'Ativo',
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  type?: string;

  @ApiPropertyOptional({
    description: 'Category ID',
  })
  @IsOptional()
  @IsUUID()
  category_id?: string;

  @ApiPropertyOptional({
    description: 'Subcategory ID',
  })
  @IsOptional()
  @IsUUID()
  subcategory_id?: string;

  @ApiPropertyOptional({
    description: 'Parent account ID',
  })
  @IsOptional()
  @IsUUID()
  parent_id?: string;

  @ApiPropertyOptional({
    description: 'Account description',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}

export class CreateChartCategoryDto {
  @ApiProperty({
    description: 'Category name',
    example: 'Ativo Circulante',
  })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name: string;

  @ApiProperty({
    description: 'Account type for this category',
    example: 'Ativo',
    enum: ['Ativo', 'Passivo', 'Receita', 'Despesa'],
  })
  @IsString()
  @MaxLength(50)
  account_type: string;
}

export class CreateChartSubcategoryDto {
  @ApiProperty({
    description: 'Subcategory name',
    example: 'Disponibilidades',
  })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name: string;

  @ApiProperty({
    description: 'Parent category ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsUUID()
  category_id: string;
}

export class ChartAccountResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  hub_company_id: string;

  @ApiProperty()
  code: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  type: string;

  @ApiPropertyOptional()
  category_id?: string;

  @ApiPropertyOptional()
  subcategory_id?: string;

  @ApiPropertyOptional()
  parent_id?: string;

  @ApiPropertyOptional()
  description?: string;

  @ApiProperty()
  is_active: boolean;

  @ApiProperty()
  created_at: string;

  @ApiProperty()
  updated_at: string;
}

export class ChartCategoryResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  hub_company_id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  account_type: string;

  @ApiProperty()
  created_at: string;

  @ApiProperty()
  updated_at: string;
}

export class ChartSubcategoryResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  hub_company_id: string;

  @ApiProperty()
  category_id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  created_at: string;

  @ApiProperty()
  updated_at: string;
}
