import {
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SendMessageDto {
  @IsUUID()
  @IsNotEmpty()
  @ApiProperty({
    description: 'Conversation ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  conversation_id: string;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({ description: 'Phone number', example: '5511999999999' })
  phone: string;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({
    description: 'Message content',
    example: 'Hello from NestJS!',
  })
  message: string;

  @IsString()
  @IsOptional()
  @ApiProperty({ description: 'Lead name', required: false })
  lead_name?: string;

  @IsUUID()
  @IsOptional()
  @ApiProperty({ description: 'Campaign ID', required: false })
  campaign_id?: string;

  @IsObject()
  @IsOptional()
  @ApiProperty({ description: 'Additional metadata', required: false })
  metadata?: Record<string, unknown>;
}
