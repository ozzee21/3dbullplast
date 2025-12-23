import { IsNotEmpty, IsOptional, IsString } from "class-validator";

export class CreatePrinterDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  model: string;

  @IsOptional()
  @IsString()
  location?: string;
}