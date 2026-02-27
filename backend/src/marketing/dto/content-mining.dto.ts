import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MinLength } from 'class-validator';

/**
 * Mine Marketing Content Request DTO
 *
 * Analyzes marketing trends for a specific niche using AI
 */
export class MineContentDto {
  @ApiProperty({
    description: 'Search term for content trend analysis',
    example: 'furniture e-commerce',
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  searchTerm: string;
}

/**
 * Content Mining Result DTO
 */
export class ContentMiningResultDto {
  @ApiProperty({
    description: 'Platform (Instagram, TikTok, Meta Ads, Google Ads)',
    example: 'Instagram',
  })
  platform: string;

  @ApiProperty({
    description:
      'Content type (Reels, Stories, Carrossel, Vídeo Curto, Anúncio)',
    example: 'Reels',
  })
  type: string;

  @ApiProperty({
    description: 'Content description',
    example: 'Before/after transformation showing furniture setup',
  })
  description: string;

  @ApiProperty({
    description: 'Main performance metric',
    example: '2.3M visualizações',
  })
  performance: string;

  @ApiProperty({
    description: 'Engagement rate',
    example: '15.2% CTR',
  })
  engagement: string;

  @ApiProperty({
    description: 'Hook/copy used in content',
    example: 'Transform your living room in 24 hours',
  })
  hook: string;

  @ApiProperty({
    description: 'Why this format works',
    example:
      'Emotional connection with transformation story. Visual proof drives conversions.',
  })
  whyWorks: string;

  @ApiProperty({
    description: 'Reference URL for example',
    example: 'instagram.com/reel/example123',
  })
  referenceUrl: string;
}

/**
 * Mine Marketing Content Response DTO
 */
export class MineContentResponseDto {
  @ApiProperty({
    description: 'Success status',
    example: true,
  })
  success: boolean;

  @ApiProperty({
    description: 'Search term analyzed',
    example: 'furniture e-commerce',
  })
  searchTerm: string;

  @ApiProperty({
    description: 'Array of content mining results',
    type: [ContentMiningResultDto],
  })
  results: ContentMiningResultDto[];

  @ApiProperty({
    description: 'Timestamp of analysis',
    example: '2024-02-26T10:00:00Z',
  })
  analyzedAt: string;

  @ApiProperty({
    description: 'Optional message',
    example: '3 successful content trends identified',
  })
  message?: string;
}
