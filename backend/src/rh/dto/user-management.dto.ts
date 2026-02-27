import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MinLength,
} from 'class-validator';

/**
 * Approve User Request DTO
 */
export class ApproveUserDto {
  @ApiProperty({
    description: 'User ID to approve',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  @IsUUID()
  @IsNotEmpty()
  userId: string;

  @ApiProperty({
    description: 'ID of the user approving',
    example: '550e8400-e29b-41d4-a716-446655440002',
  })
  @IsUUID()
  @IsNotEmpty()
  approvedBy: string;
}

/**
 * Approve User Response DTO
 */
export class ApproveUserResponseDto {
  @ApiProperty({ example: true })
  success: boolean;

  @ApiProperty({ example: 'Usuário aprovado com sucesso' })
  message: string;
}

/**
 * Reject User Request DTO
 */
export class RejectUserDto {
  @ApiProperty({
    description: 'User ID to reject',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  @IsUUID()
  @IsNotEmpty()
  userId: string;

  @ApiProperty({
    description: 'ID of the user rejecting',
    example: '550e8400-e29b-41d4-a716-446655440002',
  })
  @IsUUID()
  @IsNotEmpty()
  rejectedBy: string;
}

/**
 * Reject User Response DTO
 */
export class RejectUserResponseDto {
  @ApiProperty({ example: true })
  success: boolean;

  @ApiProperty({ example: 'Usuário rejeitado com sucesso' })
  message: string;
}

/**
 * Create User Request DTO
 *
 * Creates a new user with complex email duplicate handling:
 * - If email doesn't exist: creates new auth user and profile
 * - If email exists without company: attach to company
 * - If email exists with same company: reuse
 * - If email exists with different company: reject
 */
export class CreateUserDto {
  @ApiProperty({
    description: 'User email',
    example: 'joao@example.com',
  })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({
    description: 'User name',
    example: 'João Silva',
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  name: string;

  @ApiProperty({
    description: 'Company ID',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  @IsUUID()
  @IsNotEmpty()
  companyId: string;

  @ApiProperty({
    description: 'User role',
    example: 'vendedor',
  })
  @IsString()
  @IsNotEmpty()
  role: string;

  @ApiPropertyOptional({
    description: 'User status (default: approved)',
    example: 'approved',
  })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({
    description: 'Additional profile data (CPF, phone, position, etc)',
  })
  @IsOptional()
  additionalData?: Record<string, unknown>;
}

/**
 * Create User Response DTO
 */
export class CreateUserResponseDto {
  @ApiProperty({ example: true })
  success: boolean;

  @ApiProperty({
    description: 'Created user ID',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  userId: string;

  @ApiProperty({
    description: 'User email',
    example: 'joao@example.com',
  })
  email: string;

  @ApiProperty({
    description: 'User name',
    example: 'João Silva',
  })
  name: string;

  @ApiProperty({
    description: 'Success message',
    example: 'Usuário criado com sucesso',
  })
  message: string;
}

/**
 * Create User With Password Request DTO
 */
export class CreateUserWithPasswordDto {
  @ApiProperty({
    description: 'User email',
    example: 'joao@example.com',
  })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({
    description: 'User password',
    example: 'SenhaSegura123!',
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  password: string;

  @ApiProperty({
    description: 'User name',
    example: 'João Silva',
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  name: string;

  @ApiProperty({
    description: 'Company ID',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  @IsUUID()
  @IsNotEmpty()
  companyId: string;

  @ApiProperty({
    description: 'User role',
    example: 'vendedor',
  })
  @IsString()
  @IsNotEmpty()
  role: string;

  @ApiPropertyOptional({
    description: 'User status (default: approved)',
    example: 'approved',
  })
  @IsOptional()
  @IsString()
  status?: string;
}

/**
 * Create User With Password Response DTO
 */
export class CreateUserWithPasswordResponseDto {
  @ApiProperty({ example: true })
  success: boolean;

  @ApiProperty({
    description: 'Created user ID',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  userId: string;

  @ApiProperty({
    description: 'User email',
    example: 'joao@example.com',
  })
  email: string;

  @ApiProperty({
    description: 'User name',
    example: 'João Silva',
  })
  name: string;

  @ApiProperty({
    description: 'Success message',
    example: 'Usuário criado com sucesso',
  })
  message: string;
}

/**
 * Delete User Request DTO
 */
export class DeleteUserDto {
  @ApiProperty({
    description: 'User ID to delete',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  @IsUUID()
  @IsNotEmpty()
  userId: string;

  @ApiProperty({
    description: 'Company ID for context',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  @IsUUID()
  @IsNotEmpty()
  companyId: string;
}

/**
 * Delete User Response DTO
 */
export class DeleteUserResponseDto {
  @ApiProperty({ example: true })
  success: boolean;

  @ApiProperty({ example: 'Usuário deletado com sucesso' })
  message: string;

  @ApiProperty({
    description: 'Details of what was deleted',
    example: {
      userId: '550e8400-e29b-41d4-a716-446655440001',
      deletedAt: '2024-02-26T10:00:00Z',
    },
  })
  details: Record<string, unknown>;
}
