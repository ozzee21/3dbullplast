import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Material } from '../materials/material.entity';
import { Client } from '../clients/client.entity';
import { Printer } from "../printers/printer.entity";

export enum OrderStatus {
  NEW = 'new',
  IN_PROGRESS = 'in_progress',
  READY = 'ready',
  SHIPPED = 'shipped',
}

@Entity()
export class Order {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Client, { eager: false })
  @JoinColumn({ name: 'client_id' })
  client: Client;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  created_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  deadline: Date | null;

  @Column({ type: 'enum', enum: OrderStatus, default: OrderStatus.NEW })
  status: OrderStatus;

  @ManyToOne(() => Material, { eager: false })
  @JoinColumn({ name: 'material_id' })
  material: Material;

  @Column({ type: 'int' })
  weight_grams: number;

  @Column({ type: 'decimal' })
  print_time_hours: number;

  @Column({ type: 'decimal', nullable: true })
  price: number | null;

  @Column({ type: 'text', nullable: true })
  comment: string | null;

 @ManyToOne(() => Printer, { eager: false, nullable: true })
  @JoinColumn({ name: "printer_id" })
  printer: Printer | null;  
}