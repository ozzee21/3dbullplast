import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminService } from './admin.service';
import { AdminController } from './admin.controller';
import { Order } from '../orders/order.entity';
import { Printer } from '../printers/printer.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Order, Printer])],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}