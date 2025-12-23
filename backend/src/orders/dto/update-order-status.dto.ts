import { IsEnum, IsOptional, IsUUID } from "class-validator";
import { OrderStatus } from "../order.entity"; // поправь импорт под свой проект

export class UpdateOrderStatusDto {
  @IsEnum(OrderStatus)
  status: OrderStatus;

  @IsOptional()
  @IsUUID()
  printer_id?: string;
}