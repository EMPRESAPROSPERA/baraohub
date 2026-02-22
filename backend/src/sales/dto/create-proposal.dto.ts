import {
  IsString,
  IsOptional,
  IsNumber,
  IsUUID,
  IsArray,
  ValidateNested,
  IsDateString,
  IsEnum,
  IsPositive,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

/**
 * Enum for quote/proposal types
 */
export enum QuoteType {
  WOOD = 'wood',
  FURNITURE = 'furniture',
}

/**
 * Enum for proposal status
 */
export enum ProposalStatus {
  DRAFT = 'draft',
  SENT = 'sent',
  ACCEPTED = 'accepted',
  REJECTED = 'rejected',
}

/**
 * DTO for creating a proposal item (line in a proposal)
 */
export class CreateProposalItemDto {
  @IsOptional()
  @IsString()
  @ApiProperty({
    description: 'Product name',
    example: 'Plywood Sheet 18mm',
    required: false,
  })
  product_name?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({
    description: 'Product code',
    example: 'PW-18-001',
    required: false,
  })
  product_code?: string;

  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  @ApiProperty({
    description: 'Quantity of items',
    example: 10,
  })
  quantity: number;

  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  @ApiProperty({
    description: 'Unit price of the item',
    example: 150.5,
  })
  unit_price: number;

  @IsOptional()
  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  @ApiProperty({
    description: 'Total price for this line item (quantity × unit_price)',
    example: 1505.0,
    required: false,
  })
  total_price?: number;

  @IsOptional()
  @IsString()
  @ApiProperty({
    description: 'Unit of measurement',
    example: 'sheets',
    required: false,
  })
  unit?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({
    description: 'Additional observations about this item',
    example: 'Premium quality',
    required: false,
  })
  observations?: string;

  @IsOptional()
  @IsUUID()
  @ApiProperty({
    description: 'Reference to DOF lote (batch) ID',
    format: 'uuid',
    required: false,
  })
  dof_lote_id?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({
    description: 'Detailed description of the item',
    example: 'Marine plywood, class A, moisture content 12%',
    required: false,
  })
  description?: string;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  @ApiProperty({
    description: 'Width in centimeters (for wood products)',
    example: 120,
    required: false,
  })
  width?: number;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  @ApiProperty({
    description: 'Height in centimeters (for wood products)',
    example: 240,
    required: false,
  })
  height?: number;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  @ApiProperty({
    description: 'Length in centimeters (for wood products)',
    example: 60,
    required: false,
  })
  length?: number;

  @IsOptional()
  @IsString()
  @ApiProperty({
    description: 'Wood essence/type (for wood products)',
    example: 'Cumaru',
    required: false,
  })
  essence?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({
    description: 'Caliber/grade (for wood products)',
    example: 'A',
    required: false,
  })
  caliber?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({
    description: 'Category name',
    example: 'Lumber',
    required: false,
  })
  category_name?: string;

  @IsOptional()
  @IsUUID()
  @ApiProperty({
    description: 'Product ID from catalog',
    format: 'uuid',
    required: false,
  })
  product_id?: string;
}

/**
 * DTO for creating a proposal/quote
 * Validates all proposal data including amounts and line items
 */
export class CreateProposalDto {
  @IsUUID()
  @ApiProperty({
    description: 'Customer ID (UUID)',
    format: 'uuid',
  })
  customer_id: string;

  @IsOptional()
  @IsEnum(QuoteType)
  @ApiProperty({
    description: 'Type of quote',
    enum: QuoteType,
    default: QuoteType.WOOD,
    required: false,
  })
  quote_type?: QuoteType = QuoteType.WOOD;

  @IsOptional()
  @IsEnum(ProposalStatus)
  @ApiProperty({
    description: 'Current status of the proposal',
    enum: ProposalStatus,
    default: ProposalStatus.DRAFT,
    required: false,
  })
  status?: ProposalStatus = ProposalStatus.DRAFT;

  @IsOptional()
  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  @ApiProperty({
    description: 'Gross amount before discounts',
    example: 5000.0,
    required: false,
  })
  gross_amount?: number;

  @IsOptional()
  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  @ApiProperty({
    description: 'Discount amount',
    example: 500.0,
    required: false,
  })
  discount_amount?: number;

  @IsOptional()
  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  @ApiProperty({
    description: 'Total amount after discounts',
    example: 4500.0,
    required: false,
  })
  total?: number;

  @IsOptional()
  @IsUUID()
  @ApiProperty({
    description: 'Salesperson ID (UUID)',
    format: 'uuid',
    required: false,
  })
  salesperson_id?: string;

  @IsOptional()
  @IsUUID()
  @ApiProperty({
    description: 'Payment method ID (UUID)',
    format: 'uuid',
    required: false,
  })
  payment_method_id?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({
    description: 'Payment terms (e.g., "Net 30", "COD", "50% upfront")',
    example: 'Net 30',
    required: false,
  })
  payment_terms?: string;

  @IsOptional()
  @IsDateString()
  @ApiProperty({
    description: 'Date until which this proposal is valid',
    format: 'date-time',
    required: false,
  })
  valid_until?: string;

  @IsOptional()
  @IsDateString()
  @ApiProperty({
    description: 'Forecasted delivery date',
    format: 'date-time',
    required: false,
  })
  delivery_forecast?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({
    description: 'Internal notes for this proposal',
    example: 'Customer prefers morning delivery',
    required: false,
  })
  notes?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({
    description: 'Customer name',
    example: 'João Silva',
    required: false,
  })
  customer_name?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({
    description: 'Customer phone number',
    example: '+55 11 98765-4321',
    required: false,
  })
  customer_phone?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({
    description: 'Customer email address',
    example: 'joao@example.com',
    required: false,
  })
  customer_email?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({
    description: 'Customer document number (CPF/CNPJ)',
    example: '123.456.789-10',
    required: false,
  })
  document_number?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateProposalItemDto)
  @ApiProperty({
    description: 'Line items in the proposal',
    type: [CreateProposalItemDto],
    isArray: true,
  })
  items: CreateProposalItemDto[];
}
