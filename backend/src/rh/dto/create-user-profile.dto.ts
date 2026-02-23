import { IsUUID, IsEnum, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { ProfileType } from '../enums/profile-type.enum';

/**
 * DTO para criação de perfil de usuário
 */
export class CreateUserProfileDto {
  @ApiProperty({
    description: 'ID do usuário no Supabase Auth',
    example: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
  })
  @IsUUID('4')
  user_id: string;

  @ApiProperty({
    description: 'Tipo de perfil do usuário',
    enum: ProfileType,
    example: ProfileType.CANDIDATE,
  })
  @IsEnum(ProfileType)
  profile_type: ProfileType;

  @ApiProperty({
    description: 'ID da empresa vinculada ao perfil',
    example: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
  })
  @IsUUID('4')
  hub_company_id: string;
}
