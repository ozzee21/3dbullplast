import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { OrdersModule } from './orders/orders.module';
import { MaterialsModule } from './materials/materials.module';
import { ClientsModule } from './clients/clients.module';
import { PrintersModule } from './printers/printers.module';
import { AdminModule } from './admin/admin.module';
import { User } from './users/user.entity';
import { Order } from './orders/order.entity';
import { Client } from './clients/client.entity';
import { Material } from './materials/material.entity';
import { Printer } from './printers/printer.entity';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRoot({
      type: 'postgres',
       url: process.env.DATABASE_URL,
      entities: [User, Order, Client, Material, Printer],        // добавляем все сущности
      synchronize: false,       // Автоматически создавать таблицы по сущностям
      ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
    }),
    AuthModule, UsersModule, OrdersModule, MaterialsModule, ClientsModule, PrintersModule, AdminModule,
  ],
})
export class AppModule {}
