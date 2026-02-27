import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';

/**
 * Log Audit Entry Request DTO
 *
 * Records an audit log entry for data changes
 */
export class LogAuditDto {
  @ApiProperty({
    description: 'Action performed (create, update, delete, etc)',
    example: 'update',
  })
  @IsString()
  @IsNotEmpty()
  action: string;

  @ApiProperty({
    description: 'Table name where action occurred',
    example: 'mod_rh_funcionarios',
  })
  @IsString()
  @IsNotEmpty()
  tableName: string;

  @ApiProperty({
    description: 'Record ID affected',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  @IsString()
  @IsNotEmpty()
  recordId: string;

  @ApiProperty({
    description: 'User ID performing the action',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  @IsUUID()
  @IsNotEmpty()
  userId: string;

  @ApiPropertyOptional({
    description: 'Old values before change (for updates)',
    example: { status: 'pending', name: 'João' },
  })
  @IsOptional()
  oldValues?: Record<string, unknown>;

  @ApiPropertyOptional({
    description: 'New values after change',
    example: { status: 'approved', name: 'João Silva' },
  })
  @IsOptional()
  newValues?: Record<string, unknown>;
}

/**
 * Log Audit Response DTO
 */
export class LogAuditResponseDto {
  @ApiProperty({
    description: 'Success status',
    example: true,
  })
  success: boolean;

  @ApiProperty({
    description: 'Audit log entry ID',
    example: '550e8400-e29b-41d4-a716-446655440002',
  })
  auditId?: string;

  @ApiProperty({
    description: 'Success message',
    example: 'Audit log created successfully',
  })
  message: string;

  @ApiPropertyOptional({
    description: 'Metadata about the logged action',
    example: {
      ipAddress: '192.168.1.1',
      userAgent: 'Mozilla/5.0...',
      timestamp: '2024-02-26T10:00:00Z',
    },
  })
  metadata?: Record<string, unknown>;
}
