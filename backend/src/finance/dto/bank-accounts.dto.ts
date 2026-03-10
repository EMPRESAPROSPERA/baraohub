import {
  IsString,
  IsOptional,
  IsNumber,
  IsBoolean,
  MinLength,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateBankAccountDto {
  @ApiProperty({
    description: 'Bank name (e.g., "Banco do Brasil")',
    example: 'Banco do Brasil',
  })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  bank_name: string;

  @ApiPropertyOptional({
    description: 'Bank code (e.g., "001")',
    example: '001',
  })
  @IsOptional()
  @IsString()
  @MaxLength(10)
  bank_code?: string;

  @ApiPropertyOptional({
    description: 'Branch/Agency code',
    example: '1234',
  })
  @IsOptional()
  @IsString()
  @MaxLength(10)
  branch_code?: string;

  @ApiProperty({
    description: 'Bank account number',
    example: '123456-7',
  })
  @IsString()
  @MinLength(5)
  @MaxLength(20)
  account_number: string;

  @ApiPropertyOptional({
    description: 'Account holder name',
    example: 'João Silva',
  })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  account_holder_name?: string;

  @ApiProperty({
    description: 'Account type (e.g., "corrente", "poupança")',
    example: 'corrente',
    enum: ['corrente', 'poupança', 'investimento'],
  })
  @IsString()
  @MaxLength(20)
  account_type: string;

  @ApiPropertyOptional({
    description: 'Initial balance',
    example: 1000.00,
  })
  @IsOptional()
  @IsNumber()
  initial_balance?: number;

  @ApiPropertyOptional({
    description: 'Account is active',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}

export class UpdateBankAccountDto {
  @ApiPropertyOptional({
    description: 'Bank name',
    example: 'Banco Bradesco',
  })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  bank_name?: string;

  @ApiPropertyOptional({
    description: 'Bank code',
    example: '237',
  })
  @IsOptional()
  @IsString()
  @MaxLength(10)
  bank_code?: string;

  @ApiPropertyOptional({
    description: 'Branch code',
    example: '5678',
  })
  @IsOptional()
  @IsString()
  @MaxLength(10)
  branch_code?: string;

  @ApiPropertyOptional({
    description: 'Account number',
    example: '654321-1',
  })
  @IsOptional()
  @IsString()
  @MinLength(5)
  @MaxLength(20)
  account_number?: string;

  @ApiPropertyOptional({
    description: 'Account holder name',
    example: 'Maria Santos',
  })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  account_holder_name?: string;

  @ApiPropertyOptional({
    description: 'Account type',
    example: 'poupança',
    enum: ['corrente', 'poupança', 'investimento'],
  })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  account_type?: string;

  @ApiPropertyOptional({
    description: 'Current balance',
    example: 5000.00,
  })
  @IsOptional()
  @IsNumber()
  current_balance?: number;

  @ApiPropertyOptional({
    description: 'Account is active',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}

export class BankAccountResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  hub_company_id: string;

  @ApiProperty()
  bank_name: string;

  @ApiProperty()
  account_number: string;

  @ApiPropertyOptional()
  account_holder_name?: string;

  @ApiPropertyOptional()
  bank_code?: string;

  @ApiPropertyOptional()
  branch_code?: string;

  @ApiProperty()
  account_type: string;

  @ApiProperty()
  current_balance: number;

  @ApiPropertyOptional()
  initial_balance?: number;

  @ApiProperty()
  is_active: boolean;

  @ApiProperty()
  created_at: string;

  @ApiProperty()
  updated_at: string;
}
