import {
  IsString,
  IsEnum,
  IsNumber,
  IsUUID,
  IsOptional,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { MaterialType } from '../enums/material-type.enum';

/**
 * DTO para atualização de material
 */
export class UpdateMaterialDto {
  @ApiProperty({
    description: 'Nome do material',
    example: 'Madeira Pinus',
    required: false,
  })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({
    description: 'Tipo de material',
    enum: MaterialType,
    enumName: 'MaterialType',
    example: MaterialType.WOOD,
    required: false,
  })
  @IsOptional()
  @IsEnum(MaterialType)
  material_type?: MaterialType;

  @ApiProperty({
    description: 'Descrição do material',
    example: 'Madeira de pinus com resistência média',
    required: false,
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
    description: 'Custo por unidade',
    example: 150.5,
    required: false,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  cost_per_unit?: number;

  @ApiProperty({
    description: 'Unidade de medida',
    example: 'M³',
    required: false,
  })
  @IsOptional()
  @IsString()
  unit_of_measure?: string;

  @ApiProperty({
    description: 'ID do fornecedor',
    example: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
    required: false,
  })
  @IsOptional()
  @IsUUID('4')
  supplier_id?: string;
}
