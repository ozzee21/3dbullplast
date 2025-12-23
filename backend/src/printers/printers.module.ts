import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PrintersService } from './printers.service';
import { PrintersController } from './printers.controller';
import { Printer } from './printer.entity';
import { Order } from '../orders/order.entity';
import { OrdersModule } from '../orders/orders.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Printer, Order]),
    OrdersModule,
  ],
  providers: [PrintersService],
  controllers: [PrintersController],
})
export class PrintersModule {}