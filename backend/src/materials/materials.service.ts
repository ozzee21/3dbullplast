import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Material } from './material.entity';

@Injectable()
export class MaterialsService {
  constructor(
    @InjectRepository(Material) private repo: Repository<Material>,
  ) {}

  async findAll() {
    return this.repo.find();
  }

  async findOne(id: string) {
    const material = await this.repo.findOne({ where: { id } });
    if (!material) throw new NotFoundException('Материал не найден');
    return material;
  }

  async create(data: Partial<Material>) {
  if (!data.type) throw new BadRequestException("type обязателен");
  if (!data.color?.trim()) throw new BadRequestException("color обязателен");
  if (!data.manufacturer?.trim()) throw new BadRequestException("manufacturer обязателен");
  if (data.price_per_gram === undefined || data.price_per_gram === null)
    throw new BadRequestException("price_per_gram обязателен");
  if (data.stock_grams === undefined || data.stock_grams === null)
    throw new BadRequestException("stock_grams обязателен");

  const material = this.repo.create({
    ...data,
    manufacturer: data.manufacturer.trim(),
    color: data.color.trim(),
  });

  return this.repo.save(material);
}

  async update(id: string, data: Partial<Material>) {
  const material = await this.findOne(id);

  if (data.manufacturer !== undefined && !data.manufacturer?.trim()) {
    throw new BadRequestException("manufacturer не может быть пустым");
  }

  Object.assign(material, {
    ...data,
    manufacturer: data.manufacturer !== undefined ? data.manufacturer.trim() : material.manufacturer,
    color: data.color !== undefined ? data.color.trim() : material.color,
  });

  return this.repo.save(material);
  }

  async remove(id: string) {
    const material = await this.findOne(id);
    return this.repo.remove(material);
  }
}