import {
  IsString,
  IsOptional,
  IsEmail,
  IsEnum,
  IsBoolean,
  MinLength,
  Matches,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export enum CustomerType {
  PF = 'PF',
  PJ = 'PJ',
}

/**
 * DTO for creating a new customer.
 *
 * IMPORTANT: hub_company_id and legacy company_id are automatically injected
 * via CompanyScopeInterceptor and must not be provided in the request body.
 */
export class CreateCustomerDto {
  @ApiProperty({
    description: 'Customer full name',
    example: 'João da Silva',
    minLength: 3,
  })
  @IsString()
  @MinLength(3, { message: 'Name must be at least 3 characters long' })
  name: string;

  @ApiProperty({
    description: 'Customer document (CPF for PF, CNPJ for PJ)',
    example: '12345678901',
    required: false,
  })
  @IsString()
  @IsOptional()
  document?: string;

  @ApiProperty({
    description: 'Customer phone number (format: (XX) XXXXX-XXXX or similar)',
    example: '(11) 98765-4321',
    required: false,
  })
  @IsString()
  @IsOptional()
  @Matches(/^\(?\d{2}\)?\s?\d{4,5}-?\d{4}$/, {
    message: 'Phone must be in a valid Brazilian format, e.g., (11) 98765-4321',
  })
  phone?: string;

  @ApiProperty({
    description: 'Customer email address',
    example: 'joao@example.com',
    required: false,
  })
  @IsEmail()
  @IsOptional()
  email?: string;

  @ApiProperty({
    description: 'Customer type (PF = Pessoa Física, PJ = Pessoa Jurídica)',
    enum: CustomerType,
    example: 'PF',
    required: false,
  })
  @IsEnum(CustomerType)
  @IsOptional()
  customer_type?: CustomerType;

  @ApiProperty({
    description: 'Postal code in format XXXXX-XXX',
    example: '01310-100',
    required: false,
  })
  @IsString()
  @IsOptional()
  @Matches(/^\d{5}-\d{3}$/, {
    message: 'Zip code must be in format XXXXX-XXX',
  })
  zip_code?: string;

  @ApiProperty({
    description: 'Street name',
    example: 'Avenida Paulista',
    required: false,
  })
  @IsString()
  @IsOptional()
  street_name?: string;

  @ApiProperty({
    description: 'Street number',
    example: '1000',
    required: false,
  })
  @IsString()
  @IsOptional()
  number?: string;

  @ApiProperty({
    description: 'Neighborhood name',
    example: 'Bela Vista',
    required: false,
  })
  @IsString()
  @IsOptional()
  neighborhood?: string;

  @ApiProperty({
    description: 'City name',
    example: 'São Paulo',
    required: false,
  })
  @IsString()
  @IsOptional()
  city?: string;

  @ApiProperty({
    description: 'State code in format XX (e.g., SP, RJ)',
    example: 'SP',
    required: false,
  })
  @IsString()
  @IsOptional()
  @Matches(/^[A-Z]{2}$/, {
    message: 'State must be a 2-letter uppercase code',
  })
  state?: string;

  @ApiProperty({
    description: 'Additional address information',
    example: 'Apt 1001',
    required: false,
  })
  @IsString()
  @IsOptional()
  complement?: string;

  @ApiProperty({
    description: 'Customer status (active or inactive)',
    example: true,
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  is_active?: boolean;
}
