import { IsNotEmpty, IsNumber, IsString, IsUUID, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

/**
 * DTO for campaign analysis request
 */
export class AnalyzeCampaignDto {
  @ApiProperty({
    description: 'Campaign UUID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  @IsNotEmpty()
  campaign_id: string;

  @ApiProperty({
    description: 'Number of views/impressions',
    example: 1000,
  })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @IsNotEmpty()
  views: number;

  @ApiProperty({
    description: 'Number of clicks',
    example: 150,
  })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @IsNotEmpty()
  clicks: number;

  @ApiProperty({
    description: 'Number of conversions',
    example: 30,
  })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @IsNotEmpty()
  conversions: number;

  @ApiProperty({
    description: 'Campaign spend in currency (R$)',
    example: 500,
  })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @IsNotEmpty()
  spend: number;
}
