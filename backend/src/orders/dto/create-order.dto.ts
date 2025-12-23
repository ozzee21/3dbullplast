import { IsNumber, IsOptional, IsUUID, IsPositive, IsString, Min, IsISO8601,} from "class-validator";

export class CreateOrderDto {
  @IsUUID()
  client_id: string;

  @IsOptional()
  @IsUUID()
  printer_id?: string;

  @IsString({ message: "ID материала должен быть строкой (uuid)" })
  material_id: string;

  @IsNumber({}, { message: "Вес должен быть числом" })
  @Min(1, { message: "Вес должен быть больше 0 грамм" })
  weight_grams: number;

  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: "Время печати должно быть числом" },
  )
  @Min(0.1, { message: "Время печати должно быть больше 0 часов" })
  print_time_hours: number;

  @IsOptional()
  @IsISO8601({}, { message: "Некорректный формат дедлайна" })
  deadline?: string;

  @IsOptional()
  @IsString({ message: "Комментарий должен быть строкой" })
  comment?: string;
}