import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsString,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

/**
 * Copy Types for Marketing
 */
export enum CopyType {
  FEED = 'feed',
  STORIES = 'stories',
  AD = 'ad',
  WHATSAPP = 'whatsapp',
  EMAIL = 'email',
}

/**
 * Generated Copy Variation
 */
export class CopyVariation {
  @ApiProperty({
    description: 'The generated marketing copy text',
    example: 'Transform your home with premium furniture...',
  })
  text: string;

  @ApiProperty({
    description: 'Explanation of why this copy works',
    example: 'Uses emotional appeal and benefit-focused messaging',
  })
  explanation: string;

  @ApiProperty({
    description: 'Mental triggers used in the copy',
    example: ['urgency', 'social_proof', 'transformation'],
    type: [String],
  })
  triggers: string[];

  @ApiProperty({
    description: 'Copy ID from database',
    example: '550e8400-e29b-41d4-a716-446655440000',
    required: false,
  })
  id?: string;

  @ApiProperty({
    description: 'Timestamp of creation',
    example: '2024-02-26T10:00:00Z',
    required: false,
  })
  createdAt?: string;
}

/**
 * Generate Copy Request DTO
 *
 * Generates multiple marketing copy variations using AI
 */
export class GenerateCopyDto {
  @ApiProperty({
    description: 'Type of copy to generate',
    enum: CopyType,
    example: CopyType.FEED,
  })
  @IsEnum(CopyType)
  @IsNotEmpty()
  copyType: CopyType;

  @ApiProperty({
    description: 'Marketing objective or call-to-action',
    example: 'Increase sales of premium furniture collection',
  })
  @IsString()
  @IsNotEmpty()
  objective: string;

  @ApiProperty({
    description: 'Product or offer information',
    example:
      'Handcrafted wooden chairs, sustainable materials, premium quality',
  })
  @IsString()
  @IsNotEmpty()
  productInfo: string;
}

/**
 * Generate Copy Response DTO
 */
export class GenerateCopyResponseDto {
  @ApiProperty({
    description: 'Array of generated copy variations',
    type: [CopyVariation],
  })
  @ValidateNested({ each: true })
  @Type(() => CopyVariation)
  copies: CopyVariation[];

  @ApiProperty({
    description: 'Total copies generated',
    example: 3,
  })
  count: number;

  @ApiProperty({
    description: 'Timestamp of generation',
    example: '2024-02-26T10:00:00Z',
  })
  generatedAt: string;
}
