import { IsNotEmpty, IsString, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

/**
 * DTO for marketing strategy generation request
 */
export class GenerateStrategyDto {
  @ApiProperty({
    description: 'Company UUID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  @IsNotEmpty()
  company_id: string;

  @ApiProperty({
    description: 'Product type',
    example: 'furniture',
  })
  @IsString()
  @IsNotEmpty()
  product_type: string;

  @ApiProperty({
    description: 'Target market segment',
    example: 'luxury',
  })
  @IsString()
  @IsNotEmpty()
  market_segment: string;
}
