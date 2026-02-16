import { IsString, IsOptional, IsEmail, IsEnum, IsBoolean, IsUUID } from 'class-validator';

export enum CustomerType {
  PF = 'PF',
  PJ = 'PJ'
}

export class CreateCustomerDto {
  @IsString()
  name: string;

  @IsString()
  @IsOptional()
  document?: string;

  @IsString()
  @IsOptional()
  phone?: string;

  @IsEmail()
  @IsOptional()
  email?: string;

  @IsEnum(CustomerType)
  @IsOptional()
  customer_type?: string;

  @IsString()
  @IsOptional()
  zip_code?: string;

  @IsString()
  @IsOptional()
  street_name?: string;

  @IsString()
  @IsOptional()
  number?: string;

  @IsString()
  @IsOptional()
  neighborhood?: string;

  @IsString()
  @IsOptional()
  city?: string;

  @IsString()
  @IsOptional()
  state?: string;

  @IsString()
  @IsOptional()
  complement?: string;

  @IsBoolean()
  @IsOptional()
  is_active?: boolean;

  @IsUUID()
  @IsOptional()
  company_id?: string; // Legacy support
}
