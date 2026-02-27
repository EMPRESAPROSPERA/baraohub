import {
  IsString,
  IsEnum,
  IsBoolean,
  IsUUID,
  IsOptional,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { MaterialType } from '../enums/material-type.enum';

/**
 * DTO para criação de material
 * Alinhado com Prisma model stock_materials (schema mod_stock)
 */
export class CreateMaterialDto {
  @ApiProperty({
    description: 'Nome do material',
    example: 'Madeira Pinus',
  })
  @IsString()
  name: string;

  @ApiProperty({
    description: 'Tipo de material',
    enum: MaterialType,
    enumName: 'MaterialType',
    example: MaterialType.WOOD,
  })
  @IsEnum(MaterialType)
  material_type: MaterialType;

  @ApiProperty({
    description: 'Descrição do material',
    example: 'Madeira de pinus com resistência média',
    required: false,
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
    description: 'É material base para composição',
    example: false,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  is_base_material?: boolean;

  @ApiProperty({
    description: 'Requer DOF (Documento de Origem Florestal)',
    example: true,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  requires_dof?: boolean;

  @ApiProperty({
    description: 'Unidade de medida padrão (código)',
    example: 'M3',
    required: false,
  })
  @IsOptional()
  @IsString()
  default_unit?: string;

  @ApiProperty({
    description: 'ID da unidade de medida padrão',
    required: false,
  })
  @IsOptional()
  @IsString()
  default_unit_id?: string;

  @ApiProperty({
    description: 'Ícone do material',
    example: 'wood',
    required: false,
  })
  @IsOptional()
  @IsString()
  icon?: string;
}
