import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import type { RedisClientType } from 'redis';
import { Product, Category } from '@prisma/client';
import { CustomLogger } from '../../infrastructure/logger/custom-logger.service';
import { PaginationDto } from '../../common/dto/pagination.dto';

@Injectable()
export class ProductsService {
  private logger = new CustomLogger('ProductsService');

  constructor(
    private prisma: PrismaService,
    @Inject('REDIS_CLIENT') private redis: RedisClientType,
  ) {}

  async create(data: {
    name: string;
    description: string;
    price: number;
    stock: number;
    categoryId: number;
  }) {
    this.logger.log(`Creating product: ${data.name}`);

    const product = await this.prisma.product.create({
      data,
    });

    this.logger.log(`Product created - productId: ${product.id}`);
    return product;
  }

  async findAll(pagination: PaginationDto) {
    const { page, limit } = pagination;
    const skip = (page - 1) * limit;
    const cacheKey = `products:page:${page}:limit:${limit}`;

    const cached = await this.redis.get(cacheKey);
    if (cached) {
      return JSON.parse(cached) as {
        data: (Product & { category: Category })[];
        meta: {
          total: number;
          page: number;
          limit: number;
          totalPages: number;
        };
      };
    }

    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        include: { category: true },
        skip,
        take: limit,
      }),
      this.prisma.product.count(),
    ]);

    const result = {
      data: products,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };

    await this.redis.set(cacheKey, JSON.stringify(result), { EX: 300 });

    return result;
  }

  async findOne(id: string) {
    const cached = await this.redis.get(`product:${id}`);
    if (cached) {
      return JSON.parse(cached) as Product & { category: Category };
    }

    const product = await this.prisma.product.findUnique({
      where: { id },
      include: { category: true },
    });

    if (product) {
      await this.redis.set(`product:${id}`, JSON.stringify(product), {
        EX: 300,
      });
    }

    return product;
  }

  async update(
    id: string,
    data: {
      name?: string;
      description?: string;
      price?: number;
      stock?: number;
      categoryId?: number;
    },
  ) {
    this.logger.log(`Updating product - productId: ${id}`);

    const product = await this.prisma.product.update({
      where: { id },
      data,
    });

    await this.redis.del(`product:${id}`);
    await this.redis.del('products:all');

    this.logger.log(`Product updated - productId: ${id}`);
    return product;
  }

  async remove(id: string) {
    this.logger.log(`Deleting product - productId: ${id}`);

    const product = await this.prisma.product.delete({
      where: { id },
    });

    await this.redis.del(`product:${id}`);
    await this.redis.del('products:all');

    this.logger.log(`Product deleted - productId: ${id}`);
    return product;
  }
}
