import { IsString, IsNotEmpty, IsObject, IsOptional } from 'class-validator';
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
  data: any;

  @ApiProperty({ description: 'Sender information', required: false })
  @IsOptional()
  sender?: any;
}
