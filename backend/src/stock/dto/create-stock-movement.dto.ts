import { IsString, IsNumber, IsOptional, IsUUID, IsEnum, IsDateString } from 'class-validator';

export enum MovementType {
  ENTRADA = 'entrada',
  SAIDA = 'saida',
  AJUSTE = 'ajuste',
  QR_CODE_DEDUCTION = 'qr_code_deduction'
}

export class CreateStockMovementDto {
  @IsUUID()
  product_id: string;

  @IsEnum(MovementType)
  movement_type: string;

  @IsNumber()
  quantity: number;

  @IsString()
  @IsOptional()
  reason?: string;

  @IsString()
  @IsOptional()
  order_reference?: string;

  @IsNumber()
  @IsOptional()
  unit_price?: number;

  @IsNumber()
  @IsOptional()
  total_amount?: number;

  @IsString()
  @IsOptional()
  cost_center?: string;

  @IsString()
  @IsOptional()
  location?: string;

  @IsNumber()
  @IsOptional()
  length?: number;

  @IsNumber()
  @IsOptional()
  width?: number;

  @IsNumber()
  @IsOptional()
  thickness?: number;

  @IsDateString()
  @IsOptional()
  movement_date?: string;

  // Fields for QR Code deduction
  @IsNumber()
  @IsOptional()
  predicted_quantity?: number;

  @IsNumber()
  @IsOptional()
  realized_quantity?: number;

  @IsNumber()
  @IsOptional()
  variance?: number;
}
