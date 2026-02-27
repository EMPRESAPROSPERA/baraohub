import { IsNotEmpty, IsObject, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class WebhookPayloadDto {
  @ApiProperty({ description: 'Event type', example: 'messages.upsert' })
  @IsString()
  @IsNotEmpty()
  event: string;

  @ApiProperty({ description: 'Instance name', example: 'my-instance' })
  @IsString()
  @IsNotEmpty()
  instance: string;

  @ApiProperty({ description: 'Event data payload' })
  @IsObject()
  data: unknown;

  @ApiProperty({ description: 'Sender information', required: false })
  @IsOptional()
  sender?: unknown;
}
