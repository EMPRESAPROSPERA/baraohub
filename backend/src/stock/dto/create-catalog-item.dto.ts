import { IsString, IsOptional, IsUUID, IsArray, IsNumber, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

class CompositionItemDto {
  @IsUUID()
  materialId: string;

  @IsString()
  role: 'primary' | 'structure' | 'finish' | 'upholstery' | 'component';

  @IsOptional()
  @IsNumber()
  percentage?: number;

  @IsOptional()
  @IsNumber()
  quantity?: number;
}

export class CreateCatalogItemDto {
  @IsUUID()
  categoryId: string;

  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  sku?: string;

  @IsOptional()
  @IsUUID()
  baseMaterialId?: string;

  @IsOptional()
  @IsString()
  commercialUomCode?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CompositionItemDto)
  composition?: CompositionItemDto[];
}
