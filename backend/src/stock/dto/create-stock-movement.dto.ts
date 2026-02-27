import {
  IsDateString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export enum MovementType {
  ENTRADA = 'entrada',
  SAIDA = 'saida',
  AJUSTE = 'ajuste',
  DEVOLUCAO = 'devolucao',
  QR_CODE_DEDUCTION = 'qr_code_deduction',
}

/**
 * DTO for creating a stock movement (entrada, saída, ajuste, or QR code deduction)
 * Validates quantities and prices to ensure data integrity
 */
export class CreateStockMovementDto {
  @IsUUID('4')
  @ApiProperty({
    description: 'Product ID (UUID)',
    format: 'uuid',
  })
  product_id: string;

  @IsEnum(MovementType)
  @ApiProperty({
    description: 'Type of stock movement',
    enum: MovementType,
    example: MovementType.ENTRADA,
  })
  movement_type: MovementType;

  @IsNumber()
  @IsPositive({ message: 'quantity must be a positive number' })
  @Type(() => Number)
  @ApiProperty({
    description: 'Quantity of items in the movement',
    example: 100,
  })
  quantity: number;

  @IsString()
  @IsOptional()
  @ApiProperty({
    description: 'Reason for the stock movement',
    example: 'Initial stock entry',
    required: false,
  })
  reason?: string;

  @IsString()
  @IsOptional()
  @ApiProperty({
    description: 'Reference order or document number',
    example: 'PO-2026-001',
    required: false,
  })
  order_reference?: string;

  @IsNumber()
  @IsPositive({ message: 'unit_price must be a positive number' })
  @Type(() => Number)
  @IsOptional()
  @ApiProperty({
    description: 'Unit price of the items',
    example: 150.5,
    required: false,
  })
  unit_price?: number;

  @IsNumber()
  @IsPositive({ message: 'total_amount must be a positive number' })
  @Type(() => Number)
  @IsOptional()
  @ApiProperty({
    description: 'Total amount for the movement (quantity × unit_price)',
    example: 15050,
    required: false,
  })
  total_amount?: number;

  @IsString()
  @IsOptional()
  @ApiProperty({
    description: 'Cost center or department code',
    example: 'CC-001',
    required: false,
  })
  cost_center?: string;

  @IsString()
  @IsOptional()
  @ApiProperty({
    description: 'Storage location or warehouse code',
    example: 'WH-A-01-001',
    required: false,
  })
  location?: string;

  @IsNumber()
  @Type(() => Number)
  @IsOptional()
  @ApiProperty({
    description: 'Length measurement in centimeters (for wood products)',
    example: 240,
    required: false,
  })
  length?: number;

  @IsNumber()
  @Type(() => Number)
  @IsOptional()
  @ApiProperty({
    description: 'Width measurement in centimeters (for wood products)',
    example: 120,
    required: false,
  })
  width?: number;

  @IsNumber()
  @Type(() => Number)
  @IsOptional()
  @ApiProperty({
    description: 'Thickness measurement in centimeters (for wood products)',
    example: 20,
    required: false,
  })
  thickness?: number;

  @IsDateString()
  @IsOptional()
  @ApiProperty({
    description: 'Date when the movement occurred',
    format: 'date-time',
    required: false,
  })
  movement_date?: string;

  @IsUUID('4')
  @IsOptional()
  @ApiProperty({
    description: 'Supplier ID (UUID) - required for entrada movements',
    format: 'uuid',
    required: false,
  })
  supplier_id?: string;

  @IsNumber()
  @IsPositive({ message: 'predicted_quantity must be a positive number' })
  @Type(() => Number)
  @IsOptional()
  @ApiProperty({
    description: 'Predicted quantity for QR code deduction',
    example: 95,
    required: false,
  })
  predicted_quantity?: number;

  @IsNumber()
  @IsPositive({ message: 'realized_quantity must be a positive number' })
  @Type(() => Number)
  @IsOptional()
  @ApiProperty({
    description: 'Realized/actual quantity counted for QR code deduction',
    example: 93,
    required: false,
  })
  realized_quantity?: number;

  @IsNumber()
  @Type(() => Number)
  @IsOptional()
  @ApiProperty({
    description:
      'Variance between predicted and realized quantity (can be negative)',
    example: -2,
    required: false,
  })
  variance?: number;
}
