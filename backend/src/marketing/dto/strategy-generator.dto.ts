import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

/**
 * Generate Marketing Strategy Request DTO
 *
 * Generates comprehensive marketing strategy with AI
 */
export class GenerateMarketingStrategyDto {
  @ApiProperty({
    description: 'Campaign objective/goal',
    example: 'Increase brand awareness and drive sales for new product line',
  })
  @IsString()
  @IsNotEmpty()
  objective: string;

  @ApiProperty({
    description: 'Total budget in BRL',
    example: 50000,
  })
  @IsNumber()
  @IsNotEmpty()
  @Min(0)
  budget: number;

  @ApiProperty({
    description: 'Product or service information',
    example: 'Premium furniture collection with sustainable materials',
  })
  @IsString()
  @IsNotEmpty()
  productInfo: string;

  @ApiProperty({
    description: 'Campaign duration in days',
    example: 90,
  })
  @IsNumber()
  @IsNotEmpty()
  @Min(1)
  duration: number;

  @ApiProperty({
    description: 'Target audience description',
    example: 'High-income professionals aged 30-50, interested in design',
    required: false,
  })
  @IsString()
  @IsOptional()
  targetAudience?: string;
}

/**
 * Marketing Strategy Content DTO
 */
export class StrategyContent {
  @ApiProperty({
    description: 'Recommended marketing channels',
    example: ['Meta Ads', 'Google Ads', 'Instagram'],
    type: [String],
  })
  recommendedChannels?: string[];

  @ApiProperty({
    description: 'Audience insights and analysis',
    example: 'Target demographic shows high engagement with video content...',
  })
  audienceInsights?: string;

  @ApiProperty({
    description: 'Budget allocation by channel',
    example: { metaAds: '40%', googleAds: '35%', instagram: '25%' },
  })
  budgetAllocation?: Record<string, string>;

  @ApiProperty({
    description: 'Recommended content types and strategy',
    example: 'Focus on video content, user testimonials, and carousel ads...',
  })
  contentStrategy?: string;

  @ApiProperty({
    description: 'Key performance indicators to track',
    example: ['CTR', 'Conversion Rate', 'ROAS', 'CAC'],
    type: [String],
  })
  kpis?: string[];

  @ApiProperty({
    description: 'Next steps to implement',
    example: [
      'Create ad creatives',
      'Set up pixel tracking',
      'Launch A/B tests',
    ],
    type: [String],
  })
  nextSteps?: string[];

  @ApiProperty({
    description: 'Full AI response if JSON parsing fails',
    required: false,
  })
  fullResponse?: string;
}

/**
 * Generate Marketing Strategy Response DTO
 */
export class GenerateMarketingStrategyResponseDto {
  @ApiProperty({
    description: 'Generated strategy ID',
    format: 'uuid',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  id: string;

  @ApiProperty({
    description: 'Campaign objective',
  })
  objective: string;

  @ApiProperty({
    description: 'Budget in BRL',
  })
  budget: number;

  @ApiProperty({
    description: 'Product information',
  })
  productInfo: string;

  @ApiProperty({
    description: 'Campaign duration in days',
  })
  duration: number;

  @ApiProperty({
    description: 'Target audience',
  })
  targetAudience: string;

  @ApiProperty({
    description:
      'Generated strategy content with channels, insights, budget allocation, etc',
    type: StrategyContent,
  })
  strategyContent: StrategyContent;

  @ApiProperty({
    description: 'Timestamp of creation',
    example: '2024-02-26T10:00:00Z',
  })
  createdAt: string;
}
