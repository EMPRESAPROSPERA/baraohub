import {
  IsArray,
  IsString,
  IsOptional,
  IsUUID,
  IsDateString,
} from 'class-validator';

export class BulkSendMessageDto {
  @IsArray()
  @IsUUID('all', { each: true })
  leadIds: string[];

  @IsString()
  message: string;

  @IsString()
  instanceName: string;

  @IsOptional()
  @IsString()
  campaignName?: string;

  @IsOptional()
  @IsDateString()
  scheduledAt?: string;
}
