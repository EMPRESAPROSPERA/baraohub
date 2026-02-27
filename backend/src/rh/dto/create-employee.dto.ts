import {
  IsEmail,
  IsOptional,
  IsString,
  IsUUID,
  MinLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * DTO para criar novo funcionário com usuário de autenticação
 * Integra com Edge Function de criação de usuários no Supabase Auth
 */
export class CreateEmployeeDto {
  @ApiProperty({
    description: 'Email do funcionário',
    example: 'joao.silva@barao.com',
  })
  @IsEmail()
  email: string;

  @ApiProperty({
    description: 'Senha do funcionário (mínimo 6 caracteres)',
    example: 'SenhaSegura123!',
  })
  @IsString()
  @MinLength(6)
  password: string;

  @ApiProperty({
    description: 'Primeiro nome do funcionário',
    example: 'João',
  })
  @IsString()
  first_name: string;

  @ApiProperty({
    description: 'Sobrenome do funcionário',
    example: 'Silva',
  })
  @IsString()
  last_name: string;

  @ApiPropertyOptional({
    description: 'ID da empresa (hub_company_id)',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  @IsOptional()
  @IsUUID()
  hub_company_id?: string;

  @ApiPropertyOptional({
    description: 'Cargo do funcionário',
    example: 'Gerente de Vendas',
  })
  @IsOptional()
  @IsString()
  role?: string;

  @ApiPropertyOptional({
    description: 'Status do funcionário',
    example: 'active',
  })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({
    description: 'CPF do funcionário',
    example: '123.456.789-00',
  })
  @IsOptional()
  @IsString()
  cpf?: string;

  @ApiPropertyOptional({
    description: 'Telefone do funcionário',
    example: '(11) 98765-4321',
  })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({
    description: 'Cargo do funcionário',
    example: 'Analista de RH',
  })
  @IsOptional()
  @IsString()
  position?: string;

  @ApiPropertyOptional({
    description: 'Vaga pretendida (para candidatos)',
    example: 'Desenvolvedor Fullstack',
  })
  @IsOptional()
  @IsString()
  position_applied?: string;
}
