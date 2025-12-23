import { Entity, PrimaryGeneratedColumn, Column } from "typeorm";

export enum MaterialType {
  PLA = "PLA",
  PETG = "PETG",
  ABS = "ABS",
  Nylon="nylon",
  Flex="flex",
  Carbon="caron",
  PC="pc",
}

@Entity()
export class Material {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "enum", enum: MaterialType })
  type: MaterialType;

  @Column({ type: 'varchar', nullable: true })
  manufacturer?: string | null;

  @Column({ type: "varchar", length: 255 })
  color: string;

  @Column({ type: "decimal" })
  price_per_gram: number;

  @Column({ type: "int" })
  stock_grams: number;

  @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP" })
  created_at: Date;
}