import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, MinLength } from 'class-validator';

/**
 * Adapt Hook Request DTO
 *
 * Adapts marketing content hooks to specific company context using AI
 */
export class AdaptHookDto {
  @ApiProperty({
    description: 'Original hook/headline to adapt',
    example: 'Transforme seu negócio com tecnologia de ponta',
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(10)
  hook: string;
}

/**
 * Adapt Hook Response DTO
 */
export class AdaptHookResponseDto {
  @ApiProperty({
    description: 'Adapted hook for company context',
    example: 'Revolucione sua empresa de móveis com automação inteligente',
  })
  adaptedHook: string;

  @ApiProperty({
    description: 'Whether adaptation was successful',
    example: true,
  })
  success?: boolean;
}

/**
 * Company Context for Hook Adaptation
 *
 * Contains business information used for context-aware adaptation
 */
export class CompanyContextDto {
  @ApiProperty({
    description: 'Company legal name',
    example: 'Barão Móveis LTDA',
  })
  legalName: string;

  @ApiProperty({
    description: 'Company trade name',
    example: 'Barão Móveis',
  })
  tradeName: string;

  @ApiProperty({
    description: 'Business segment',
    example: 'Furniture Manufacturing',
  })
  segment: string;

  @ApiProperty({
    description: 'Company description',
    example: 'Leader in sustainable furniture production',
  })
  description: string;
}
