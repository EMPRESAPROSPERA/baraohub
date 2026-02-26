import { ApiProperty } from '@nestjs/swagger';
import {
  IsObject,
  IsString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

/**
 * Pricing Calculation Object
 */
export class PricingCalculation {
  @ApiProperty({
    description: 'Product price in BRL',
    example: 99.90,
    type: 'number',
  })
  @IsNumber()
  @IsNotEmpty()
  price: number;

  @ApiProperty({
    description: 'Total cost (direct + variable + fixed)',
    example: 45.50,
    type: 'number',
  })
  @IsNumber()
  @IsNotEmpty()
  totalCost: number;

  @ApiProperty({
    description: 'Markup percentage',
    example: 119.35,
    type: 'number',
  })
  @IsNumber()
  @IsNotEmpty()
  mcPercent: number;

  @ApiProperty({
    description: 'Net profit percentage',
    example: 54.20,
    type: 'number',
  })
  @IsNumber()
  @IsNotEmpty()
  netProfitPercent: number;
}

/**
 * Pricing Analysis Request DTO
 *
 * Analyzes pricing strategy for a product with AI insights
 */
export class PricingAnalysisDto {
  @ApiProperty({
    description: 'Product name for analysis context',
    example: 'Wooden Chair Premium',
  })
  @IsString()
  @IsNotEmpty()
  productName: string;

  @ApiProperty({
    description: 'Sales channel for pricing context',
    example: 'retail',
  })
  @IsString()
  @IsNotEmpty()
  channel: string;

  @ApiProperty({
    description: 'Pricing calculation data',
    type: PricingCalculation,
  })
  @ValidateNested()
  @Type(() => PricingCalculation)
  @IsNotEmpty()
  calculation: PricingCalculation;

  @ApiProperty({
    description: 'Monthly fixed expenses for context',
    example: 5000.00,
    required: false,
  })
  @IsNumber()
  @IsOptional()
  monthlyExpenses?: number;

  @ApiProperty({
    description: 'Expected monthly sales volume',
    example: 150,
    required: false,
  })
  @IsNumber()
  @IsOptional()
  expectedVolume?: number;
}

/**
 * Pricing Analysis Response DTO
 */
export class PricingAnalysisResponseDto {
  @ApiProperty({
    description: 'AI-generated pricing strategy analysis',
    example:
      'A precificação está bem posicionada... (3 parágrafos com análise)',
  })
  analysis: string;

  @ApiProperty({
    description: 'Timestamp of analysis',
    example: '2024-02-26T10:00:00Z',
  })
  analyzedAt: string;
}
