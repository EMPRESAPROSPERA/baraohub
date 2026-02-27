import { IsOptional, IsString, IsInt, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

/**
 * DTO para listar materiais com filtros e paginação
 */
export class ListMaterialsQueryDto {
  @ApiProperty({
    description: 'Página (começa em 1)',
    example: 1,
    required: false,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiProperty({
    description: 'Quantidade de itens por página',
    example: 20,
    required: false,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;

  @ApiProperty({
    description: 'Filtrar por tipo de material',
    example: 'wood',
    required: false,
  })
  @IsOptional()
  @IsString()
  material_type?: string;

  @ApiProperty({
    description: 'Filtrar por ID do fornecedor',
    example: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
    required: false,
  })
  @IsOptional()
  @IsString()
  supplier_id?: string;

  @ApiProperty({
    description: 'Buscar por nome do material (case-insensitive)',
    example: 'Madeira',
    required: false,
  })
  @IsOptional()
  @IsString()
  search?: string;
}
