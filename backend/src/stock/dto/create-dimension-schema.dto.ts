import { IsBoolean, IsEnum, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { MaterialBaseType } from '../enums/material-base-type.enum';

/**
 * DTO for creating a dimension schema.
 * Dimension schemas define how products are measured (width, height, length)
 * and what units are allowed for each material type.
 */
export class CreateDimensionSchemaDto {
  @IsString()
  @ApiProperty({
    description: 'Name of the dimension schema',
    example: 'Wood Dimensions',
  })
  name: string;

  @IsEnum(MaterialBaseType)
  @ApiProperty({
    description: 'Base material type (LUMBER or FURNITURE)',
    example: 'LUMBER',
    enum: MaterialBaseType,
  })
  material_base_type: MaterialBaseType;

  @IsOptional()
  @IsString()
  @ApiProperty({
    description: 'Label for width dimension',
    example: 'Largura',
    required: false,
  })
  label_width?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({
    description: 'Label for height dimension',
    example: 'Altura',
    required: false,
  })
  label_height?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({
    description: 'Label for length dimension',
    example: 'Comprimento',
    required: false,
  })
  label_length?: string;

  @IsOptional()
  @IsBoolean()
  @ApiProperty({
    description: 'Whether this is a wood-specific schema',
    example: true,
    required: false,
  })
  is_wood_schema?: boolean;

  @IsOptional()
  @IsBoolean()
  @ApiProperty({
    description: 'Whether the schema is active',
    example: true,
    required: false,
  })
  is_active?: boolean;
}
