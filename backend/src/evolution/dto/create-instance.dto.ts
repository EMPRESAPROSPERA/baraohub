import { IsNotEmpty, IsOptional, IsString, IsUrl } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateInstanceDto {
  @ApiProperty({
    description: 'The name of the instance to be created',
    example: 'my-instance-1',
  })
  @IsString()
  @IsNotEmpty()
  instanceName: string;

  @ApiProperty({
    description: 'Optional webhook URL for this instance',
    example: 'https://mysite.com/webhook',
    required: false,
  })
  @IsOptional()
  @IsUrl()
  webhookUrl?: string;
}
