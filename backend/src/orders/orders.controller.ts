import { Controller, Get, Post, Put, Delete, Param, Body, ParseUUIDPipe, Patch } from "@nestjs/common";
import { OrdersService } from "./orders.service";
import { OrderStatus } from "./order.entity";
import { CreateOrderDto } from "./dto/create-order.dto";
import { UpdateOrderDto } from "./dto/update-order.dto";

@Controller("orders")
export class OrdersController {
  constructor(private ordersService: OrdersService) {}

  @Get()
  findAll() {
    return this.ordersService.findAll();
  }
  

  @Get(":id")
  findOne(@Param("id") id: string) {
    return this.ordersService.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateOrderDto) {
    return this.ordersService.create(dto);
  }
  

  @Put(":id")
  update(
  @Param("id", new ParseUUIDPipe()) id: string,
  @Body() dto: UpdateOrderDto,
  ) {
  return this.ordersService.update(id, dto);
  }

  @Delete(":id")
  remove(@Param("id") id: string) {
    return this.ordersService.remove(id);
  }
  

  @Patch(":id/status")
  updateStatus(
    @Param("id") id: string,
    @Body() body: { status: OrderStatus; printer_id?: string },
  ) {
    return this.ordersService.updateStatus(id, body.status, body.printer_id);
  }

  
}