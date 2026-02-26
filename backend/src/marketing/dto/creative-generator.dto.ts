import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsEnum,
  IsOptional,
  IsArray,
  MinLength,
} from 'class-validator';

/**
 * Creative Types
 */
export enum CreativeType {
  CAROUSEL = 'carousel',
  VIDEO = 'video',
  SINGLE_IMAGE = 'single_image',
}

/**
 * Creative Formats (Aspect Ratios)
 */
export enum CreativeFormat {
  FEED = 'feed',
  STORIES = 'stories',
  REELS = 'reels',
  LANDSCAPE = 'landscape',
}

/**
 * Generate Creative Request DTO
 *
 * Creates AI-generated marketing creatives with images.
 * Supports carousel (5 slides), video thumbnails, and single images.
 * Automatically generates headlines and can refine based on corrections.
 */
export class GenerateCreativeDto {
  @ApiProperty({
    description: 'Type of creative to generate',
    enum: CreativeType,
    example: CreativeType.CAROUSEL,
  })
  @IsEnum(CreativeType)
  @IsNotEmpty()
  creativeType: CreativeType;

  @ApiProperty({
    description: 'Format/aspect ratio for the creative',
    enum: CreativeFormat,
    example: CreativeFormat.FEED,
  })
  @IsEnum(CreativeFormat)
  @IsNotEmpty()
  format: CreativeFormat;

  @ApiProperty({
    description: 'Visual theme and design description',
    example: 'Modern furniture showcase with natural lighting',
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  description: string;

  @ApiProperty({
    description: 'Headline/main text to display on creative',
    example: 'Premium Handcrafted Furniture',
    required: false,
  })
  @IsString()
  @IsOptional()
  headline?: string;

  @ApiProperty({
    description: 'Design style (modern, minimal, luxury, bold, etc)',
    example: 'modern',
    required: false,
  })
  @IsString()
  @IsOptional()
  style?: string;

  @ApiProperty({
    description: 'Base image URL(s) for creative generation',
    example: 'https://example.com/image.jpg',
    required: false,
  })
  @IsString()
  @IsOptional()
  baseImageUrl?: string;

  @ApiProperty({
    description: 'Array of base image URLs for carousel slides',
    type: [String],
    required: false,
  })
  @IsArray()
  @IsOptional()
  baseImageUrls?: string[];

  @ApiProperty({
    description: 'Correction instructions for iterative refinement',
    example: 'Change the background to blue, make text larger',
    required: false,
  })
  @IsString()
  @IsOptional()
  correctionInstructions?: string;
}

/**
 * Generated Creative Response DTO
 */
export class GeneratedCreative {
  @ApiProperty({
    description: 'Creative ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  id: string;

  @ApiProperty({
    description: 'Type of creative generated',
    enum: CreativeType,
  })
  creativeType: CreativeType;

  @ApiProperty({
    description: 'Format used for generation',
    enum: CreativeFormat,
  })
  format: CreativeFormat;

  @ApiProperty({
    description: 'Main image URL (or first carousel slide)',
    example: 'https://storage.example.com/creative-123.png',
  })
  imageUrl: string;

  @ApiProperty({
    description: 'Generated/used headline',
    example: 'Premium Handcrafted Furniture',
  })
  headline: string;

  @ApiProperty({
    description: 'Array of carousel image URLs (carousel creatives only)',
    type: [String],
    example: [
      'https://storage.example.com/slide1.png',
      'https://storage.example.com/slide2.png',
    ],
    required: false,
  })
  carouselImages?: string[];

  @ApiProperty({
    description: 'Video URL (video creatives only)',
    example: 'https://storage.example.com/video.mp4',
    required: false,
  })
  videoUrl?: string;

  @ApiProperty({
    description: 'Design style applied',
    example: 'modern',
  })
  style: string;

  @ApiProperty({
    description: 'Timestamp of creation',
    example: '2024-02-26T10:00:00Z',
  })
  createdAt: string;
}

/**
 * Generate Creative Response DTO (wrapper)
 */
export class GenerateCreativeResponseDto {
  @ApiProperty({
    description: 'Generated creative with all metadata',
    type: GeneratedCreative,
  })
  creative: GeneratedCreative;

  @ApiProperty({
    description: 'Generated headline (if auto-generated)',
    example: 'Premium Handcrafted Furniture',
    required: false,
  })
  generatedHeadline?: string;
}
