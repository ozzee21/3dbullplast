import { Injectable, NotFoundException, BadRequestException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Printer, PrinterStatus } from "./printer.entity";
import { Order, OrderStatus } from "../orders/order.entity";
import { OrdersService } from "../orders/orders.service";
import { CreatePrinterDto } from "./dto/create-printer.dto";

@Injectable()
export class PrintersService {
  constructor(
    @InjectRepository(Printer) private printersRepo: Repository<Printer>,
    @InjectRepository(Order) private ordersRepo: Repository<Order>,
    private ordersService: OrdersService,
  ) {}

  findAll() {
    return this.printersRepo.find();
  }

  async create(dto: CreatePrinterDto) {
    const existing = await this.printersRepo.findOne({ where: { name: dto.name } });
    if (existing) throw new BadRequestException("Принтер с таким именем уже существует");

    const printer = this.printersRepo.create({
      ...dto,
      status: PrinterStatus.IDLE,
    });

    return this.printersRepo.save(printer);
  }

  async findOne(id: string) {
    const printer = await this.printersRepo.findOne({ where: { id } });
    if (!printer) throw new NotFoundException("Принтер не найден");
    return printer;
  }

  async update(id: string, data: Partial<Printer>) {
    const printer = await this.findOne(id);
    Object.assign(printer, data);
    return this.printersRepo.save(printer);
  }

  async delete(id: string) {
    const printer = await this.findOne(id);
    return this.printersRepo.remove(printer);
  }

  // Текущий заказ принтера теперь получаем из Orders
  async getCurrentOrder(id: string) {
    await this.findOne(id); // чтобы вернуть 404 если принтера нет

    return this.ordersRepo.findOne({
      where: {
        status: OrderStatus.IN_PROGRESS,
        printer: { id },
      },
      relations: { client: true, material: true, printer: true },
    });
  }

  // Назначение заказа принтеру: запускаем заказ (IN_PROGRESS) + передаём printer_id
  async assignOrder(id: string, orderId: string, eta: Date) {
    const printer = await this.findOne(id);

    // orderId = uuid, НЕ Number(...)
    const order = await this.ordersRepo.findOne({ where: { id: orderId } });
    if (!order) throw new NotFoundException("Заказ не найден");

    // ВАЖНО: чтобы принтер реально стал PRINTING, это должно происходить внутри OrdersService.updateStatus
    // (там ты проверяешь, что принтер IDLE, и выставляешь printer.status = PRINTING)
    await this.ordersService.updateStatus(order.id, OrderStatus.IN_PROGRESS, printer.id);

    // eta можно хранить в Printer отдельно
    printer.eta = eta;
    return this.printersRepo.save(printer);
  }

  // Завершить печать: находим активный заказ и переводим в READY
  async finishPrinting(id: string) {
    const printer = await this.findOne(id);

    const current = await this.ordersRepo.findOne({
      where: {
        status: OrderStatus.IN_PROGRESS,
        printer: { id },
      },
      relations: { printer: true },
    });

    if (current) {
      await this.ordersService.updateStatus(current.id, OrderStatus.READY);
    }

    // на всякий случай чистим ETA и статус (если OrdersService уже освободил — повтор не страшен)
    printer.status = PrinterStatus.IDLE;
    printer.eta = null;
    return this.printersRepo.save(printer);
  }

  // Ручная смена статуса принтера
  async changeStatus(id: string, status: PrinterStatus) {
    const printer = await this.findOne(id);
    printer.status = status;

    if (status !== PrinterStatus.PRINTING) {
      printer.eta = null;
    }

    return this.printersRepo.save(printer);
  }
}