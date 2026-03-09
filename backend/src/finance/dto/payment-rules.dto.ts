import {
  IsString,
  IsOptional,
  IsNumber,
  Min,
  Max,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreatePaymentRuleDto {
  @ApiProperty({
    description: 'Payment rule code',
    example: '001',
  })
  @IsString()
  @MaxLength(20)
  code: string;

  @ApiProperty({
    description: 'Payment rule name',
    example: 'À Vista',
  })
  @IsString()
  @MaxLength(150)
  name: string;

  @ApiProperty({
    description: 'Number of installments',
    example: 1,
    minimum: 1,
  })
  @IsNumber()
  @Min(1)
  installments: number;

  @ApiProperty({
    description: 'Days interval between installments',
    example: 0,
    minimum: 0,
  })
  @IsNumber()
  @Min(0)
  days_interval: number;

  @ApiPropertyOptional({
    description: 'Display name for the rule',
    example: 'À Vista',
  })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  display_name?: string;

  @ApiPropertyOptional({
    description: 'Interest rate percentage',
    example: 0,
    minimum: 0,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  interest_rate?: number;

  @ApiPropertyOptional({
    description: 'Payment rule description',
    example: 'Pagamento imediato sem juros',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional({
    description: 'Additional observation',
    example: 'Desconto de 5% para pagamento à vista',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  observation?: string;
}

export class UpdatePaymentRuleDto {
  @ApiPropertyOptional({
    description: 'Payment rule code',
    example: '001',
  })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  code?: string;

  @ApiPropertyOptional({
    description: 'Payment rule name',
    example: 'À Vista',
  })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  name?: string;

  @ApiPropertyOptional({
    description: 'Number of installments',
    example: 1,
    minimum: 1,
  })
  @IsOptional()
  @IsNumber()
  @Min(1)
  installments?: number;

  @ApiPropertyOptional({
    description: 'Days interval between installments',
    example: 0,
    minimum: 0,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  days_interval?: number;

  @ApiPropertyOptional({
    description: 'Display name for the rule',
    example: 'À Vista',
  })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  display_name?: string;

  @ApiPropertyOptional({
    description: 'Interest rate percentage',
    example: 0,
    minimum: 0,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  interest_rate?: number;

  @ApiPropertyOptional({
    description: 'Payment rule description',
    example: 'Pagamento imediato sem juros',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional({
    description: 'Additional observation',
    example: 'Desconto de 5% para pagamento à vista',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  observation?: string;
}

export class PaymentRuleResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  hub_company_id: string;

  @ApiProperty()
  code: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  installments: number;

  @ApiProperty()
  days_interval: number;

  @ApiPropertyOptional()
  display_name?: string;

  @ApiPropertyOptional()
  interest_rate?: number;

  @ApiPropertyOptional()
  description?: string;

  @ApiPropertyOptional()
  observation?: string;

  @ApiProperty()
  is_active: boolean;

  @ApiProperty()
  created_at: string;

  @ApiProperty()
  updated_at: string;
}
