import { IsString, IsOptional, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

/**
 * DTO for reversing a stock movement
 * Creates a counter-movement to undo a previous movement via soft delete
 */
export class ReverseStockMovementDto {
  @IsString()
  @IsOptional()
  @ApiProperty({
    description: 'Reason for reversing this movement',
    example: 'Reversal due to incorrect data entry',
    required: false,
  })
  reversal_reason?: string;

  @IsString()
  @IsOptional()
  @ApiProperty({
    description: 'Reference code linking to original movement',
    example: 'MOV-2026-001-REVERSE',
    required: false,
  })
  reversal_reference?: string;
}
