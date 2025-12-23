import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OrdersService } from './orders.service';
import { OrdersController } from './orders.controller';
import { Order } from './order.entity';
import { Material } from '../materials/material.entity';
import { Client } from '../clients/client.entity';
import { Printer } from "../printers/printer.entity";

@Module({
  imports: [TypeOrmModule.forFeature([Order, Material, Client, Printer])],
  providers: [OrdersService],
  controllers: [OrdersController],
  exports: [OrdersService],
})
export class OrdersModule {}