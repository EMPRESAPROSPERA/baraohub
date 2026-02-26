import {
  IsString,
  IsNotEmpty,
  IsEmail,
  IsPhoneNumber,
  IsOptional,
  IsEnum,
  ValidateNested,
  IsObject,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class ContactInfoDto {
  @IsEmail()
  @ApiProperty({
    description: 'Supplier email address',
    example: 'contato@madeiraxyz.com',
  })
  email: string;

  @IsPhoneNumber('BR')
  @ApiProperty({
    description: 'Supplier phone number (BR format)',
    example: '+55 11 98765-4321',
  })
  phone: string;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({
    description: 'Supplier address',
    example: 'Rua A, 123, São Paulo, SP',
  })
  address: string;
}

export class CreateSupplierDto {
  @IsString()
  @IsNotEmpty()
  @ApiProperty({
    description: 'Supplier name',
    example: 'Fornecedor de Madeira XYZ',
  })
  name: string;

  @IsObject()
  @ValidateNested()
  @Type(() => ContactInfoDto)
  @ApiProperty({
    description: 'Contact information',
    type: ContactInfoDto,
  })
  contact_info: ContactInfoDto;

  @IsString()
  @IsOptional()
  @ApiProperty({
    description: 'Payment terms (e.g., "30 dias", "à vista")',
    example: '30 dias',
    required: false,
  })
  payment_terms?: string;

  @IsEnum(['active', 'inactive'])
  @IsOptional()
  @ApiProperty({
    description: 'Supplier status',
    enum: ['active', 'inactive'],
    default: 'active',
    required: false,
  })
  status?: 'active' | 'inactive';
}
