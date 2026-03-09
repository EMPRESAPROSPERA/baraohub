import {
  IsString,
  IsOptional,
  IsNumber,
  IsBoolean,
  IsUUID,
  Min,
  Max,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreatePaymentConfigDto {
  @ApiProperty({
    description: 'Payment method ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsUUID()
  payment_method_id: string;

  @ApiProperty({
    description: 'Payment rule ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsUUID()
  payment_rule_id: string;

  @ApiPropertyOptional({
    description: 'Card brand ID (if applicable)',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsOptional()
  @IsUUID()
  card_brand_id?: string;

  @ApiPropertyOptional({
    description: 'Is this configuration active',
    example: true,
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  is_active?: boolean;

  @ApiPropertyOptional({
    description: 'Interest rate percentage',
    example: 0,
    minimum: 0,
    maximum: 100,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  interest_rate?: number;

  @ApiPropertyOptional({
    description: 'Anticipation rate percentage',
    example: 0,
    minimum: 0,
    maximum: 100,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  anticipation_rate?: number;

  @ApiPropertyOptional({
    description: 'Interest allocation (internal or customer)',
    example: 'internal',
    enum: ['internal', 'customer'],
  })
  @IsOptional()
  @IsString()
  interest_allocation?: 'internal' | 'customer';
}

export class UpdatePaymentConfigDto {
  @ApiPropertyOptional({
    description: 'Payment method ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsOptional()
  @IsUUID()
  payment_method_id?: string;

  @ApiPropertyOptional({
    description: 'Payment rule ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsOptional()
  @IsUUID()
  payment_rule_id?: string;

  @ApiPropertyOptional({
    description: 'Card brand ID (if applicable)',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsOptional()
  @IsUUID()
  card_brand_id?: string;

  @ApiPropertyOptional({
    description: 'Is this configuration active',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  is_active?: boolean;

  @ApiPropertyOptional({
    description: 'Interest rate percentage',
    example: 0,
    minimum: 0,
    maximum: 100,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  interest_rate?: number;

  @ApiPropertyOptional({
    description: 'Anticipation rate percentage',
    example: 0,
    minimum: 0,
    maximum: 100,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  anticipation_rate?: number;

  @ApiPropertyOptional({
    description: 'Interest allocation (internal or customer)',
    example: 'internal',
    enum: ['internal', 'customer'],
  })
  @IsOptional()
  @IsString()
  interest_allocation?: 'internal' | 'customer';
}

export class PaymentConfigResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  hub_company_id: string;

  @ApiProperty()
  payment_method_id: string;

  @ApiProperty()
  payment_rule_id: string;

  @ApiPropertyOptional()
  card_brand_id?: string;

  @ApiProperty()
  is_active: boolean;

  @ApiPropertyOptional()
  interest_rate?: number;

  @ApiPropertyOptional()
  anticipation_rate?: number;

  @ApiPropertyOptional()
  interest_allocation?: string;

  @ApiProperty()
  created_at: string;

  @ApiProperty()
  updated_at: string;
}
