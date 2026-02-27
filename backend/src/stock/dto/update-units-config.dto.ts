/**
 * DTO para atualizar configuração de unidades de medida
 */

import {
  IsArray,
  IsBoolean,
  IsObject,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { PartialType } from '@nestjs/swagger';
import { CreateUnitsConfigDto } from './create-units-config.dto';

export class UpdateUnitsConfigDto extends PartialType(CreateUnitsConfigDto) {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @ApiProperty({
    description: 'Nome descritivo do material',
    example: 'Madeira',
    required: false,
  })
  name?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({
    description: 'Unidade padrão para este material',
    example: 'm',
    required: false,
  })
  default_unit?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @ApiProperty({
    description: 'Lista de unidades permitidas para este material',
    example: ['m', 'cm', 'mm'],
    type: [String],
    required: false,
  })
  allowed_units?: string[];

  @IsOptional()
  @IsObject()
  @ApiProperty({
    description: 'Fatores de conversão entre unidades',
    example: {
      m_to_cm: 100,
      m_to_mm: 1000,
    },
    required: false,
  })
  conversion_factors?: Record<string, number>;

  @IsOptional()
  @IsBoolean()
  @ApiProperty({
    description: 'Status ativo/inativo',
    example: true,
    required: false,
  })
  is_active?: boolean;
}
