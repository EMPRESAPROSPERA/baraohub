import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  IsUrl,
} from 'class-validator';

/**
 * Track Marketing Event Request DTO
 *
 * Tracks marketing events from landing pages and campaigns
 */
export class TrackMarketingEventDto {
  @ApiProperty({
    description: 'Type of event (page_view, form_submit, click, etc)',
    example: 'page_view',
  })
  @IsString()
  @IsNotEmpty()
  eventType: string;

  @ApiPropertyOptional({
    description: 'Event source (Landing Page, Campaign, etc)',
    example: 'Landing Page',
  })
  @IsOptional()
  @IsString()
  source?: string;

  @ApiPropertyOptional({
    description: 'Landing page ID',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  @IsOptional()
  @IsUUID()
  landingPageId?: string;

  @ApiPropertyOptional({
    description: 'Campaign ID',
    example: '550e8400-e29b-41d4-a716-446655440002',
  })
  @IsOptional()
  @IsUUID()
  campaignId?: string;

  @ApiPropertyOptional({
    description: 'Page URL where event occurred',
    example: 'https://example.com/landing-page',
  })
  @IsOptional()
  @IsUrl()
  pageUrl?: string;

  @ApiPropertyOptional({
    description: 'Referrer URL',
    example: 'https://google.com',
  })
  @IsOptional()
  @IsUrl()
  referrer?: string;

  @ApiPropertyOptional({
    description: 'User agent',
    example: 'Mozilla/5.0...',
  })
  @IsOptional()
  @IsString()
  userAgent?: string;

  @ApiPropertyOptional({
    description: 'UTM source parameter',
    example: 'google',
  })
  @IsOptional()
  @IsString()
  utmSource?: string;

  @ApiPropertyOptional({
    description: 'UTM medium parameter',
    example: 'cpc',
  })
  @IsOptional()
  @IsString()
  utmMedium?: string;

  @ApiPropertyOptional({
    description: 'UTM campaign parameter',
    example: 'spring-sale',
  })
  @IsOptional()
  @IsString()
  utmCampaign?: string;

  @ApiPropertyOptional({
    description: 'UTM content parameter',
    example: 'banner-1',
  })
  @IsOptional()
  @IsString()
  utmContent?: string;

  @ApiPropertyOptional({
    description: 'UTM term parameter',
    example: 'furniture-sale',
  })
  @IsOptional()
  @IsString()
  utmTerm?: string;

  @ApiPropertyOptional({
    description: 'Conversion value',
    example: 100.50,
  })
  @IsOptional()
  @IsNumber()
  conversionValue?: number;

  @ApiPropertyOptional({
    description: 'Contact email (for form_submit events)',
    example: 'customer@example.com',
  })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({
    description: 'Contact name (for form_submit events)',
    example: 'João Silva',
  })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({
    description: 'Contact phone (for form_submit events)',
    example: '5511987654321',
  })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({
    description: 'Additional metadata',
    example: { custom_field: 'value' },
  })
  @IsOptional()
  metadata?: Record<string, unknown>;
}

/**
 * Track Marketing Event Response DTO
 */
export class TrackMarketingEventResponseDto {
  @ApiProperty({
    description: 'Success status',
    example: true,
  })
  success: boolean;

  @ApiProperty({
    description: 'Event ID',
    example: '550e8400-e29b-41d4-a716-446655440003',
  })
  eventId: string;

  @ApiPropertyOptional({
    description: 'Lead ID (if created from form submission)',
    example: '550e8400-e29b-41d4-a716-446655440004',
  })
  leadId?: string;

  @ApiProperty({
    description: 'Success message',
    example: 'Event tracked successfully',
  })
  message: string;
}
