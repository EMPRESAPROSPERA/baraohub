import { ApiProperty } from '@nestjs/swagger';
import {
  IsEnum,
  IsIn,
  IsObject,
  IsOptional,
  IsString,
} from 'class-validator';

/**
 * Evolution API Actions (Common Endpoints)
 */
export enum EvoAction {
  FIND_CHATS = 'find-chats',
  FIND_MESSAGES = 'find-messages',
  FIND_CONTACTS = 'find-contacts',
  FIND_STATUS = 'find-status',
  FETCH_PROFILE_PICTURE = 'fetch-profile-picture',
  CONNECTION_STATE = 'connection-state',
  FETCH_INSTANCES = 'fetch-instances',
  SET_SETTINGS = 'set-settings',
  SET_WEBHOOK = 'set-webhook',
  FIND_SETTINGS = 'find-settings',
  FIND_WEBHOOK = 'find-webhook',
}

/**
 * Evolution Proxy Request DTO
 *
 * Flexible proxy to Evolution API with action mapping and direct path support
 */
export class EvolutionProxyDto {
  @ApiProperty({
    description: 'Action to perform (pre-mapped to Evolution API endpoints)',
    enum: EvoAction,
    example: EvoAction.CONNECTION_STATE,
    required: false,
  })
  @IsEnum(EvoAction)
  @IsOptional()
  action?: EvoAction;

  @ApiProperty({
    description: 'Instance name for the action',
    example: 'instance123',
    required: false,
  })
  @IsString()
  @IsOptional()
  instance?: string;

  @ApiProperty({
    description: 'HTTP method (GET, POST, PUT, DELETE)',
    example: 'GET',
    required: false,
  })
  @IsIn(['GET', 'POST', 'PUT', 'DELETE', 'PATCH'])
  @IsOptional()
  method?: string;

  @ApiProperty({
    description: 'Direct API path (overrides action mapping)',
    example: '/chat/findChats/instance123',
    required: false,
  })
  @IsString()
  @IsOptional()
  path?: string;

  @ApiProperty({
    description: 'Request payload for POST/PUT/PATCH requests',
    example: { webhookUrl: 'https://example.com/webhook' },
    required: false,
  })
  @IsObject()
  @IsOptional()
  payload?: unknown;
}

/**
 * Evolution Proxy Response DTO
 */
export class EvolutionProxyResponseDto {
  @ApiProperty({
    description: 'Response data from Evolution API',
    example: { success: true, data: {} },
  })
  data: unknown;

  @ApiProperty({
    description: 'HTTP status code',
    example: 200,
  })
  status: number;
}
