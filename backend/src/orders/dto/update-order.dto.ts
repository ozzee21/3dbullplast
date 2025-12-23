import { Type } from "class-transformer";
import {  IsInt,  IsOptional,  IsString,  IsUUID,  Min,  ValidateIf,  IsISO8601,} from "class-validator";

export class UpdateOrderDto {
  @IsOptional()
  @IsUUID()
  material_id?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  weight_grams?: number;

  @IsOptional()
  @Type(() => Number)
  @Min(0)
  print_time_hours?: number;

  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @IsISO8601()
  deadline?: string | null;

  @IsOptional()
  @IsString()
  comment?: string | null;

  @IsOptional()
  @IsUUID()
  client_id?: string;

  @IsOptional()
  @IsUUID()
  printer_id?: string | null;

  // ВАЖНО: статус тут не даём менять, только через /:id/status
  // status?: never;
}