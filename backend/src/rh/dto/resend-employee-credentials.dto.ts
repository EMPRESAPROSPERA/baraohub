import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsUUID } from 'class-validator';

/**
 * Resend Employee Credentials Request DTO
 *
 * @example
 * {
 *   "employeeId": "550e8400-e29b-41d4-a716-446655440001",
 *   "companyId": "550e8400-e29b-41d4-a716-446655440002"
 * }
 */
export class ResendEmployeeCredentialsDto {
  /**
   * Employee ID (required, UUID)
   * @example '550e8400-e29b-41d4-a716-446655440001'
   */
  @IsUUID('4', { message: 'Employee ID deve ser um UUID válido' })
  @IsNotEmpty({ message: 'Employee ID é obrigatório' })
  @ApiProperty({
    description: 'Employee ID (UUID)',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  employeeId: string;

  /**
   * Company ID (required, UUID)
   * @example '550e8400-e29b-41d4-a716-446655440002'
   */
  @IsUUID('4', { message: 'Company ID deve ser um UUID válido' })
  @IsNotEmpty({ message: 'Company ID é obrigatório' })
  @ApiProperty({
    description: 'Company ID (UUID)',
    example: '550e8400-e29b-41d4-a716-446655440002',
  })
  companyId: string;
}

/**
 * Resend Employee Credentials Response DTO
 *
 * Response after successfully resending employee credentials.
 * Contains success status, message, and resend count for audit purposes.
 */
export class ResendEmployeeCredentialsResponseDto {
  /**
   * Success flag
   */
  @ApiProperty({
    description: 'Whether credentials were successfully resent',
    example: true,
  })
  success: boolean;

  /**
   * Success message
   */
  @ApiProperty({
    description: 'Status message (in Portuguese)',
    example: 'Credenciais reenviadas com sucesso',
  })
  message: string;

  /**
   * Resend count for audit
   */
  @ApiProperty({
    description: 'Total number of times credentials have been resent',
    example: 1,
  })
  resendCount: number;

  /**
   * Error message (if any)
   */
  @ApiProperty({
    description: 'Error message if email send failed (optional)',
    example: null,
    required: false,
  })
  error?: string;
}
