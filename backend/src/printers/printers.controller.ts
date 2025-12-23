import { Controller, Get, Post, Put, Delete, Param, Body, UseGuards,} from "@nestjs/common";
import { PrintersService } from "./printers.service";
import { PrinterStatus } from "./printer.entity";
import { Roles } from "../common/decorators/roles.decorator";
import { RolesGuard } from "../common/guards/roles.guard";
import { AuthGuard } from "@nestjs/passport";
import { UserRole } from "../users/user.entity";
import { CreatePrinterDto } from "./dto/create-printer.dto";

@Controller("printers")
@UseGuards(AuthGuard("jwt"), RolesGuard) // защита всех маршрутов
export class PrintersController {
  constructor(private printersService: PrintersService) {}

  @Get()
  findAll() {
    return this.printersService.findAll();
  }

  @Get(":id")
  findOne(@Param("id") id: string) {
    return this.printersService.findOne(id);
  }

  // ОДИН метод create, только для админа, с нормальным DTO
  @Post()
  @Roles(UserRole.ADMIN)
  create(@Body() dto: CreatePrinterDto) {
    return this.printersService.create(dto);
  }

  @Put(":id")
  @Roles(UserRole.ADMIN)                                              // только админ может редактировать
  update(@Param("id") id: string, @Body() body: any) {
    return this.printersService.update(id, body);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  delete(@Param('id') id: string) {          
    return this.printersService.delete(id);
  }

  @Put(":id/assign-order")
  @Roles(UserRole.OPERATOR, UserRole.ADMIN) // оператор или админ
  assignOrder(
    @Param("id") id: string,
    @Body() body: { orderId: string; eta: string },
  ) {
    return this.printersService.assignOrder(
      id,
      body.orderId,
      new Date(body.eta),
    );
  }

  @Put(":id/finish")
  @Roles(UserRole.OPERATOR, UserRole.ADMIN)
  finishPrinting(@Param("id") id: string) {
    return this.printersService.finishPrinting(id);
  }

  @Put(":id/status")
  @Roles(UserRole.OPERATOR, UserRole.ADMIN)
  changeStatus(
    @Param("id") id: string,
    @Body() body: { status: PrinterStatus },
  ) {
    return this.printersService.changeStatus(id, body.status);
  }
}