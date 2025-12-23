import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Order } from '../orders/order.entity';
import { Printer, PrinterStatus } from '../printers/printer.entity';

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(Order) private ordersRepo: Repository<Order>,
    @InjectRepository(Printer) private printersRepo: Repository<Printer>,
  ) {}

  async getStats() {
    const totalOrders = await this.ordersRepo.count();
    const totalRevenueAgg = await this.ordersRepo
      .createQueryBuilder('o')
      .select('SUM(o.price)', 'sum')
      .getRawOne();
    const totalRevenue = Number(totalRevenueAgg.sum) || 0;

    const printersBusy = await this.printersRepo.count({ 
         where: { status: PrinterStatus.PRINTING },
});

    return { totalOrders, totalRevenue, printersBusy };
  }
}