import { Entity, PrimaryGeneratedColumn, Column } from "typeorm";

export enum PrinterStatus {
  IDLE = "idle",
  PRINTING = "printing",
  ERROR = "error",
}

@Entity()
export class Printer {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ unique: true })
  name: string;

  @Column()
  model: string;

  @Column({ type: "enum", enum: PrinterStatus, default: PrinterStatus.IDLE })
  status: PrinterStatus;

  @Column({ type: "timestamp", nullable: true })
  eta: Date | null;
}