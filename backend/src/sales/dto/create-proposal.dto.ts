import { IsString, IsOptional, IsNumber, IsUUID, IsArray, ValidateNested, IsDateString, IsEnum } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateProposalItemDto {
  @IsOptional()
  @IsString()
  product_name?: string;

  @IsOptional()
  @IsString()
  product_code?: string;

  @IsNumber()
  quantity: number;

  @IsNumber()
  unit_price: number;

  @IsOptional()
  @IsNumber()
  total_price?: number;

  @IsOptional()
  @IsString()
  unit?: string;

  @IsOptional()
  @IsString()
  observations?: string;

  @IsOptional()
  @IsUUID()
  dof_lote_id?: string;
  
  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsNumber()
  width?: number;

  @IsOptional()
  @IsNumber()
  height?: number;

  @IsOptional()
  @IsNumber()
  length?: number;

  @IsOptional()
  @IsString()
  essence?: string;

  @IsOptional()
  @IsString()
  caliber?: string;

  @IsOptional()
  @IsString()
  category_name?: string;

  @IsOptional()
  @IsUUID()
  product_id?: string;

  @IsOptional()
  calc_snapshot?: any;
}

export class CreateProposalDto {
  @IsUUID()
  customer_id: string;

  @IsOptional()
  @IsString()
  quote_type?: string = 'wood';

  @IsOptional()
  @IsString()
  status?: string = 'draft';

  @IsOptional()
  @IsNumber()
  gross_amount?: number;

  @IsOptional()
  @IsNumber()
  discount_amount?: number;

  @IsOptional()
  @IsNumber()
  total?: number;

  @IsOptional()
  @IsUUID()
  salesperson_id?: string;

  @IsOptional()
  @IsUUID()
  payment_method_id?: string;

  @IsOptional()
  @IsUUID()
  payment_terms?: string;

  @IsOptional()
  @IsDateString()
  valid_until?: string;

  @IsOptional()
  @IsDateString()
  delivery_forecast?: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsString()
  customer_name?: string;

  @IsOptional()
  @IsString()
  customer_phone?: string;

  @IsOptional()
  @IsString()
  customer_email?: string;

  @IsOptional()
  @IsString()
  document_number?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateProposalItemDto)
  items: CreateProposalItemDto[];
}
