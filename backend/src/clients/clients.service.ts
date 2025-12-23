import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Client } from './client.entity';

@Injectable()
export class ClientsService {
  constructor(
    @InjectRepository(Client) private repo: Repository<Client>,
  ) {}

  async findAll() {
    return this.repo.find();
  }

  async findOne(id: string) {
    const client = await this.repo.findOne({ where: { id }, relations: ['orders'] });
    if (!client) throw new NotFoundException('Клиент не найден');
    return client;
  }

  async create(data: Partial<Client>) {
    const client = this.repo.create(data);
    return this.repo.save(client);
  }

  async update(id: string, data: Partial<Client>) {
    const client = await this.findOne(id);
    Object.assign(client, data);
    return this.repo.save(client);
  }

  async remove(id: string) {
    const client = await this.findOne(id);
    return this.repo.remove(client);
  }
}