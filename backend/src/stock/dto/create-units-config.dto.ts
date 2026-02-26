/**
 * DTO para criar configuração de unidades de medida
 */

import {
  IsString,
  IsNotEmpty,
  IsArray,
  IsObject,
  IsOptional,
  IsBoolean,
  MinLength,
  Matches,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateUnitsConfigDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @ApiProperty({
    description: 'Identificador único do tipo de material',
    example: 'wood',
    minLength: 2,
  })
  material_type: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @ApiProperty({
    description: 'Nome descritivo do material',
    example: 'Madeira',
    minLength: 2,
  })
  name: string;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({
    description: 'Unidade padrão para este material',
    example: 'm',
  })
  default_unit: string;

  @IsArray()
  @IsString({ each: true })
  @IsNotEmpty()
  @ApiProperty({
    description: 'Lista de unidades permitidas para este material',
    example: ['m', 'cm', 'mm'],
    type: [String],
  })
  allowed_units: string[];

  @IsObject()
  @ApiProperty({
    description: 'Fatores de conversão entre unidades',
    example: {
      m_to_cm: 100,
      m_to_mm: 1000,
    },
  })
  conversion_factors: Record<string, number>;

  @IsOptional()
  @IsBoolean()
  @ApiProperty({
    description: 'Status ativo/inativo',
    example: true,
    required: false,
  })
  is_active?: boolean = true;
}
