import { IsBoolean, IsNumber, IsOptional, IsUUID } from 'class-validator';

export class CreateVariationDto {
  @IsNumber()
  width: number;

  @IsNumber()
  thickness: number;

  @IsOptional()
  @IsUUID()
  species_id?: string;

  @IsOptional()
  @IsNumber()
  sale_price?: number;

  @IsOptional()
  @IsNumber()
  cost_price?: number;

  @IsOptional()
  @IsBoolean()
  allow_dynamic_lengths?: boolean;
}
