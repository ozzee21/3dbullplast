import { Injectable, NotFoundException, BadRequestException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Order, OrderStatus } from "./order.entity";
import { Material } from "../materials/material.entity";
import { CreateOrderDto } from "./dto/create-order.dto";
import { UpdateOrderDto } from "./dto/update-order.dto";
import { Client } from "../clients/client.entity";
import { Printer, PrinterStatus } from "src/printers/printer.entity";
const HOURLY_RATE = 100;

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order) private ordersRepo: Repository<Order>,
    @InjectRepository(Material) private materialsRepo: Repository<Material>,
    @InjectRepository(Client) private clientsRepo: Repository<Client>,
    @InjectRepository(Printer) private printersRepo: Repository<Printer>,
  ) {}


        async findAll() {
          return this.ordersRepo.find({
            relations: { client: true, material: true, printer: true },
          });
        }

        async findOne(id: string) {
          const order = await this.ordersRepo.findOne({
            where: { id },
            relations: { client: true, material: true, printer: true },
          });
          if (!order) throw new NotFoundException("Заказ не найден");
          return order;
        }

  async create(dto: CreateOrderDto) {
    const material = await this.materialsRepo.findOne({
      where: { id: dto.material_id },
    });
    if (!material) {
      throw new NotFoundException("Материал не найден");
    }

    if (material.stock_grams < dto.weight_grams) {
      throw new BadRequestException("Недостаточно материала на складе");
    }

    const client = await this.clientsRepo.findOne({ where: { id: dto.client_id } });
    if (!client) throw new NotFoundException("Клиент не найден");

    let printer: Printer | null = null;
    if (dto.printer_id) {
      printer = await this.printersRepo.findOne({ where: { id: dto.printer_id } });
      if (!printer) throw new NotFoundException("Принтер не найден");
      // ВАЖНО: тут НЕ переводим в PRINTING — по твоему требованию это делаем при drag -> IN_PROGRESS
    }
    

    const price = dto.weight_grams * Number(material.price_per_gram) + dto.print_time_hours * HOURLY_RATE;

    const order = this.ordersRepo.create({ material, client, printer, weight_grams: dto.weight_grams,
    print_time_hours: dto.print_time_hours, deadline: dto.deadline ? new Date(dto.deadline) : null,
    comment: dto.comment ?? null,
    status: OrderStatus.NEW,
    price,
  } as Partial<Order>);

    return this.ordersRepo.save(order);
  }

 async update(id: string, dto: UpdateOrderDto) {
  const order = await this.ordersRepo.findOne({
    where: { id },
    relations: { material: true, client: true, printer: true }, // важно
  });
  if (!order) throw new NotFoundException("Заказ не найден");

  // запрет правок после списания/отгрузки
  if (order.status === OrderStatus.READY || order.status === OrderStatus.SHIPPED) {
    throw new BadRequestException("Нельзя редактировать заказ в статусе READY/SHIPPED");
  }

  // клиент
  if (dto.client_id !== undefined) {
    const client = await this.clientsRepo.findOne({ where: { id: dto.client_id } });
    if (!client) throw new NotFoundException("Клиент не найден");
    order.client = client;
  }

  // принтер
  if (dto.printer_id !== undefined) {
    if (dto.printer_id === null) {
      order.printer = null;
    } else {
      const printer = await this.printersRepo.findOne({ where: { id: dto.printer_id } });
      if (!printer) throw new NotFoundException("Принтер не найден");
      order.printer = printer;
    }
  }

  // материал
  if (dto.material_id !== undefined) {
    const material = await this.materialsRepo.findOne({ where: { id: dto.material_id } });
    if (!material) throw new NotFoundException("Материал не найден");
    order.material = material;
  }

  // числа
  if (dto.weight_grams !== undefined) order.weight_grams = dto.weight_grams;
  if (dto.print_time_hours !== undefined) order.print_time_hours = dto.print_time_hours as any;

  // дедлайн
  if (dto.deadline !== undefined) {
    order.deadline = dto.deadline ? new Date(dto.deadline) : null;
  }

  // комментарий
  if (dto.comment !== undefined) {
    order.comment = dto.comment ?? null;
  }

  // материал должен быть
  if (!order.material) throw new BadRequestException("У заказа нет материала");

  // проверка склада
  if (order.material.stock_grams < order.weight_grams) {
    throw new BadRequestException("Недостаточно материала на складе");
  }

  // пересчёт цены
  const pricePerGram = Number((order.material as any).price_per_gram ?? 0);
  const printHours = Number(order.print_time_hours ?? 0);
  order.price = order.weight_grams * pricePerGram + printHours * HOURLY_RATE;

  await this.ordersRepo.save(order);

  // вернём заказ с relations 
  return this.findOne(id);
}
  async remove(id: string) {
    const order = await this.findOne(id);
    return this.ordersRepo.remove(order);
  }

async updateStatus(id: string, newStatus: OrderStatus, printerId?: string) {
  return this.ordersRepo.manager.transaction(async (em) => {
    const ordersRepo = em.getRepository(Order);
    const printersRepo = em.getRepository(Printer);
    const materialsRepo = em.getRepository(Material);

    const order = await ordersRepo.findOne({
      where: { id },
      relations: { material: true, printer: true, client: true },
    });
    if (!order) throw new NotFoundException("Заказ не найден");

    const prevStatus = order.status;

    // 1) Если выходим из IN_PROGRESS — освобождаем принтер ВСЕГДА
    if (prevStatus === OrderStatus.IN_PROGRESS && newStatus !== OrderStatus.IN_PROGRESS) {
      if (order.printer) {
        const printer = await printersRepo.findOne({ where: { id: order.printer.id } });
        if (printer) {
          printer.status = PrinterStatus.IDLE;
          printer.eta = null;
          await printersRepo.save(printer);
        }
      }
      // опционально: отвязать принтер от заказа
      // order.printer = null;
    }

    // 2) Если входим в IN_PROGRESS — занимаем принтер
    if (newStatus === OrderStatus.IN_PROGRESS) {
      const pid = printerId ?? order.printer?.id;
      if (!pid) throw new BadRequestException("Выберите принтер");

      const printer = await printersRepo.findOne({ where: { id: pid } });
      if (!printer) throw new NotFoundException("Принтер не найден");
      if (printer.status !== PrinterStatus.IDLE) throw new BadRequestException("Принтер не свободен");

      printer.status = PrinterStatus.PRINTING;
      await printersRepo.save(printer);

      order.printer = printer;
      order.status = OrderStatus.IN_PROGRESS;
      await ordersRepo.save(order);

      return ordersRepo.findOne({
        where: { id: order.id },
        relations: { client: true, material: true, printer: true },
      });
    }

    // 3) Остальные статусы
    order.status = newStatus;
    await ordersRepo.save(order);

    // списание только при READY
    if (newStatus === OrderStatus.READY) {
      if (!order.material) throw new BadRequestException("У заказа нет материала");
      const newStock = Math.max(order.material.stock_grams - order.weight_grams, 0);
      await materialsRepo.update({ id: order.material.id }, { stock_grams: newStock });
    }

    return ordersRepo.findOne({
      where: { id: order.id },
      relations: { client: true, material: true, printer: true },
    });
  });
}


  
  private async writeOffMaterials(order: Order) {
  if (!order.material) return;

  const material = await this.materialsRepo.findOne({ where: { id: order.material.id } });
  if (!material) return;

  const newStock = Math.max(material.stock_grams - order.weight_grams, 0);

  await this.materialsRepo.update(
    { id: material.id },
    { stock_grams: newStock },
  );
  }
}