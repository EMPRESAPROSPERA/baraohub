import {
  IsString,
  IsEmail,
  IsPhoneNumber,
  IsOptional,
  IsEnum,
  ValidateNested,
  IsObject,
} from 'class-validator';
import { Type } from 'class-transformer';
import { PartialType } from '@nestjs/mapped-types';
import { ApiProperty } from '@nestjs/swagger';
import { CreateSupplierDto, ContactInfoDto } from './create-supplier.dto';

export class UpdateSupplierDto extends PartialType(CreateSupplierDto) {
  @IsString()
  @IsOptional()
  @ApiProperty({
    description: 'Supplier name',
    example: 'Fornecedor de Madeira XYZ Atualizado',
    required: false,
  })
  name?: string;

  @IsObject()
  @ValidateNested()
  @Type(() => ContactInfoDto)
  @IsOptional()
  @ApiProperty({
    description: 'Contact information (partial update allowed)',
    type: ContactInfoDto,
    required: false,
  })
  contact_info?: ContactInfoDto;

  @IsString()
  @IsOptional()
  @ApiProperty({
    description: 'Payment terms (e.g., "45 dias", "90 dias")',
    example: '45 dias',
    required: false,
  })
  payment_terms?: string;

  @IsEnum(['active', 'inactive'])
  @IsOptional()
  @ApiProperty({
    description: 'Supplier status',
    enum: ['active', 'inactive'],
    required: false,
  })
  status?: 'active' | 'inactive';
}
