import { IsOptional, IsString, IsInt, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

/**
 * DTO para listar agendamentos de entrevista com filtros e paginação
 */
export class ListInterviewSchedulesQueryDto {
  @ApiProperty({
    description: 'Página (começa em 1)',
    example: 1,
    required: false,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiProperty({
    description: 'Quantidade de itens por página',
    example: 20,
    required: false,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;

  @ApiProperty({
    description: 'Filtrar por ID do candidato',
    example: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
    required: false,
  })
  @IsOptional()
  @IsString()
  candidate_id?: string;

  @ApiProperty({
    description: 'Filtrar por ID do entrevistador',
    example: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
    required: false,
  })
  @IsOptional()
  @IsString()
  interviewer_id?: string;

  @ApiProperty({
    description: 'Filtrar por status',
    example: 'scheduled',
    required: false,
  })
  @IsOptional()
  @IsString()
  status?: string;
}
