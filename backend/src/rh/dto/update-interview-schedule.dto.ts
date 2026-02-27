import {
  IsUUID,
  IsDateString,
  IsString,
  IsEnum,
  IsOptional,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { InterviewType } from '../enums/interview-type.enum';
import { InterviewStatus } from '../enums/interview-status.enum';

/**
 * DTO para atualização de agendamento de entrevista
 */
export class UpdateInterviewScheduleDto {
  @ApiProperty({
    description: 'ID do candidato',
    example: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
    required: false,
  })
  @IsOptional()
  @IsUUID('4')
  candidate_id?: string;

  @ApiProperty({
    description: 'ID do entrevistador (employee)',
    example: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
    required: false,
  })
  @IsOptional()
  @IsUUID('4')
  interviewer_id?: string;

  @ApiProperty({
    description: 'Data e hora agendada da entrevista (ISO 8601)',
    example: '2026-02-28T14:00:00Z',
    required: false,
  })
  @IsOptional()
  @IsDateString()
  scheduled_date?: string;

  @ApiProperty({
    description: 'Local da entrevista',
    example: 'Sala 1',
    required: false,
  })
  @IsOptional()
  @IsString()
  location?: string;

  @ApiProperty({
    description: 'Tipo de entrevista',
    enum: InterviewType,
    enumName: 'InterviewType',
    example: InterviewType.IN_PERSON,
    required: false,
  })
  @IsOptional()
  @IsEnum(InterviewType)
  interview_type?: InterviewType;

  @ApiProperty({
    description: 'Status da entrevista',
    enum: InterviewStatus,
    enumName: 'InterviewStatus',
    example: InterviewStatus.COMPLETED,
    required: false,
  })
  @IsOptional()
  @IsEnum(InterviewStatus)
  status?: InterviewStatus;

  @ApiProperty({
    description: 'Notas adicionais sobre a entrevista',
    example: 'Candidato confirmou presença',
    required: false,
  })
  @IsOptional()
  @IsString()
  notes?: string;
}
