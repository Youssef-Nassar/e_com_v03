import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import type { RedisClientType } from 'redis';
import { Category, Product } from '@prisma/client';
import { CustomLogger } from '../../infrastructure/logger/custom-logger.service';

@Injectable()
export class CategoriesService {
  private logger = new CustomLogger('CategoriesService');

  constructor(
    private prisma: PrismaService,
    @Inject('REDIS_CLIENT') private redis: RedisClientType,
  ) {}

  async create(name: string) {
    this.logger.log(`Creating category: ${name}`);

    const category = await this.prisma.category.create({
      data: { name },
    });

    this.logger.log(`Category created - categoryId: ${category.id}`);
    return category;
  }

  async findAll() {
    const cached = await this.redis.get('categories:all');
    if (cached) {
      return JSON.parse(cached) as (Category & { products: Product[] })[];
    }

    const categories = await this.prisma.category.findMany({
      include: { products: true },
    });

    await this.redis.set('categories:all', JSON.stringify(categories), {
      EX: 300,
    });

    return categories;
  }

  async findOne(id: number) {
    const cached = await this.redis.get(`category:${id}`);
    if (cached) {
      return JSON.parse(cached) as Category & { products: Product[] };
    }

    const category = await this.prisma.category.findUnique({
      where: { id },
      include: { products: true },
    });

    if (category) {
      await this.redis.set(`category:${id}`, JSON.stringify(category), {
        EX: 300,
      });
    }

    return category;
  }
}
