import {
  IsString,
  IsNotEmpty,
  IsArray,
  IsUUID,
  IsOptional,
  IsDateString,
  ArrayMinSize,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

/**
 * DTO para criar reunião com participantes
 * Story 8.23: Implementar seleção de participantes em reunião
 */
export class CreateMeetingDto {
  @IsString()
  @IsNotEmpty()
  @ApiProperty({
    description: 'Title of the meeting',
    example: 'Sprint Planning Q1 2026',
  })
  title: string;

  @IsString()
  @IsOptional()
  @ApiProperty({
    description: 'Meeting description',
    example: 'Discuss Q1 deliverables and assignments',
    required: false,
  })
  description?: string;

  @IsDateString()
  @IsNotEmpty()
  @ApiProperty({
    description: 'Meeting date and time (ISO 8601)',
    example: '2026-03-01T14:00:00Z',
  })
  meeting_date: string;

  @IsArray()
  @ArrayMinSize(1, { message: 'At least 1 participant is required' })
  @IsUUID('4', { each: true })
  @ApiProperty({
    description: 'Array of participant employee UUIDs',
    example: ['550e8400-e29b-41d4-a716-446655440001'],
    type: [String],
  })
  participant_ids: string[];

  @IsString()
  @IsOptional()
  @ApiProperty({
    description: 'Meeting location',
    example: 'Sala de reuniões A',
    required: false,
  })
  location?: string;

  @IsString()
  @IsOptional()
  @ApiProperty({
    description: 'Additional notes',
    example: 'Trazer laptops para demonstração',
    required: false,
  })
  notes?: string;
}
