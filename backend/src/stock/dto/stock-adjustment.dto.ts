import {
  IsArray,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class LengthAdjustmentDto {
  @IsNumber()
  length: number;

  @IsNumber()
  quantity: number;
}

export class StockAdjustmentDto {
  @IsUUID()
  productId: string;

  @IsNumber()
  newQuantity: number;

  @IsString()
  reason: string;

  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => LengthAdjustmentDto)
  lengths?: LengthAdjustmentDto[];
}
