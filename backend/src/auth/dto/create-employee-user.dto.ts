import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  IsUUID,
  MinLength,
} from 'class-validator';

/**
 * Create Employee User Request DTO
 *
 * Creates a new employee user account with authentication and profile.
 *
 * @example
 * {
 *   "email": "joao.silva@exemplo.com",
 *   "name": "João Silva",
 *   "companyId": "550e8400-e29b-41d4-a716-446655440001",
 *   "role": "vendedor"
 * }
 */
export class CreateEmployeeUserDto {
  /**
   * Employee email address (required, unique)
   * @example 'joao.silva@exemplo.com'
   */
  @IsEmail({}, { message: 'Email deve ser um endereço válido' })
  @IsNotEmpty({ message: 'Email é obrigatório' })
  @ApiProperty({
    description: 'Employee email address (must be unique)',
    example: 'joao.silva@exemplo.com',
  })
  email: string;

  /**
   * Employee full name (required)
   * @example 'João Silva'
   */
  @IsString({ message: 'Nome deve ser uma string' })
  @IsNotEmpty({ message: 'Nome é obrigatório' })
  @MinLength(3, { message: 'Nome deve ter pelo menos 3 caracteres' })
  @ApiProperty({
    description: 'Employee full name',
    example: 'João Silva',
  })
  name: string;

  /**
   * Company ID (required, UUID)
   * @example '550e8400-e29b-41d4-a716-446655440001'
   */
  @IsUUID('4', { message: 'Company ID deve ser um UUID válido' })
  @IsNotEmpty({ message: 'Company ID é obrigatório' })
  @ApiProperty({
    description: 'Company ID (UUID)',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  companyId: string;

  /**
   * Employee role/position (required)
   * @example 'vendedor'
   */
  @IsString({ message: 'Função deve ser uma string' })
  @IsNotEmpty({ message: 'Função é obrigatória' })
  @MinLength(2, { message: 'Função deve ter pelo menos 2 caracteres' })
  @ApiProperty({
    description:
      'Employee role/position (e.g., "vendedor", "gerente", "supervisor")',
    example: 'vendedor',
  })
  role: string;
}

/**
 * Create Employee User Response DTO
 *
 * Response after successful user creation.
 * Contains temporary password for immediate use and email notification.
 */
export class CreateEmployeeUserResponseDto {
  /**
   * Success flag
   */
  @ApiProperty({
    description: 'Whether user creation was successful',
    example: true,
  })
  success: boolean;

  /**
   * New user ID
   */
  @ApiProperty({
    description: 'ID of the created user',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  userId: string;

  /**
   * Employee email
   */
  @ApiProperty({
    description: 'Email of the created employee',
    example: 'joao.silva@exemplo.com',
  })
  email: string;

  /**
   * Employee name
   */
  @ApiProperty({
    description: 'Name of the created employee',
    example: 'João Silva',
  })
  name: string;

  /**
   * Success message
   */
  @ApiProperty({
    description: 'Success message (in Portuguese)',
    example:
      'Usuário criado com sucesso. Email de boas-vindas será enviado em breve.',
  })
  message: string;

  /**
   * Temporary password
   *
   * @description IMPORTANT: This is only provided in the API response.
   * It is NOT stored and should be communicated to the employee immediately.
   * The employee MUST change this password on first login.
   */
  @ApiProperty({
    description:
      'Temporary password for first login (must be changed on first access)',
    example: 'TempA1b2C3d4!',
    required: false,
  })
  tempPassword?: string;
}

/**
 * Employee Credential Email Log DTO
 *
 * Logs credential email sends in the database for audit purposes.
 */
export class EmployeeCredentialEmailLogDto {
  /**
   * Employee ID
   */
  @ApiProperty({
    description: 'Employee ID',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  employeeId: string;

  /**
   * Employee email
   */
  @ApiProperty({
    description: 'Employee email address',
    example: 'joao.silva@exemplo.com',
  })
  employeeEmail: string;

  /**
   * Employee name
   */
  @ApiProperty({
    description: 'Employee name',
    example: 'João Silva',
  })
  employeeName: string;

  /**
   * Email send status
   */
  @ApiProperty({
    description: 'Status of the credential email (sent or failed)',
    enum: ['sent', 'failed'],
    example: 'sent',
  })
  status: 'sent' | 'failed';

  /**
   * Number of resends
   */
  @ApiProperty({
    description: 'Number of times the email was resent',
    example: 0,
  })
  resendCount: number;

  /**
   * Company ID
   */
  @ApiProperty({
    description: 'Company ID',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  companyId: string;
}
