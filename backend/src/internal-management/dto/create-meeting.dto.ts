import {
  IsString,
  IsNotEmpty,
  IsArray,
  IsUUID,
  IsOptional,
  IsDate,
} from 'class-validator';
import { Type } from 'class-transformer';

/**
 * DTO para criar reunião com participantes
 * Story 8.23: Implementar seleção de participantes em reunião
 */
export class CreateMeetingDto {
  @IsString()
  @IsNotEmpty()
  title: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsDate()
  @Type(() => Date)
  @IsNotEmpty()
  meeting_date: Date;

  @IsArray()
  @IsUUID('4', { each: true })
  @IsNotEmpty()
  participant_ids: string[];

  @IsString()
  @IsOptional()
  location?: string;

  @IsString()
  @IsOptional()
  notes?: string;
}
