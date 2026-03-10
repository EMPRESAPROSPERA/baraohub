import {
  IsString,
  IsOptional,
  IsEmail,
  IsEnum,
  IsBoolean,
  IsNumber,
  IsArray,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ContactAttributeDto {
  @ApiProperty()
  @IsString()
  attr_type: string;

  @ApiProperty()
  @IsString()
  attr_label: string;

  @ApiProperty()
  @IsString()
  attr_value: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  is_primary?: boolean;
}

export class CreateContactDto {
  @ApiProperty({ description: 'Full name of the contact' })
  @IsString()
  name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  document?: string;

  @ApiPropertyOptional({ enum: ['PF', 'PJ', 'CONTACT'], default: 'PF' })
  @IsOptional()
  @IsEnum(['PF', 'PJ', 'CONTACT'])
  entity_type?: string;

  @ApiPropertyOptional({
    enum: ['prospect', 'lead', 'qualified', 'opportunity', 'proposal', 'negotiation', 'customer', 'lost', 'inactive'],
  })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({
    enum: ['whatsapp', 'google_ads', 'meta_ads', 'landing_page', 'manual', 'referral', 'import', 'other'],
  })
  @IsOptional()
  @IsString()
  source?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  campaign_id?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  interest?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  budget_range?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  estimated_value?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  assigned_to?: string;

  @ApiPropertyOptional({ enum: ['low', 'medium', 'high'], default: 'medium' })
  @IsOptional()
  @IsString()
  priority?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  tags?: string[];

  // Address fields
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  street_type?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  street_name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  number?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  complement?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  neighborhood?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  state?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  zip_code?: string;

  // UTM fields
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  utm_source?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  utm_medium?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  utm_campaign?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  utm_content?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  utm_term?: string;

  // WhatsApp integration fields
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  whatsapp_contact_id?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  ev_remote_jid?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  ev_instance_id?: string;

  // Dynamic attributes
  @ApiPropertyOptional({ type: [ContactAttributeDto] })
  @IsOptional()
  @IsArray()
  attributes?: ContactAttributeDto[];
}
