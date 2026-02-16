import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { RedisClientType } from 'redis';

@Injectable()
export class ProductsService {
    constructor(
        private prisma: PrismaService,
        @Inject('REDIS_CLIENT') private redis: RedisClientType,
    ) { }

    create(data: { name: string; description: string; price: number; stock: number; categoryId: number }) {
        return this.prisma.product.create({
            data,
        });
    }

    async findAll() {
        const cached = await this.redis.get('products:all');
        if (cached) {
            return JSON.parse(cached);
        }

        const products = await this.prisma.product.findMany({
            include: { category: true },
        });

        await this.redis.set('products:all', JSON.stringify(products), { EX: 300 });

        return products;
    }

    async findOne(id: string) {
        const cached = await this.redis.get(`product:${id}`);
        if (cached) {
            return JSON.parse(cached);
        }

        const product = await this.prisma.product.findUnique({
            where: { id },
            include: { category: true },
        });

        if (product) {
            await this.redis.set(`product:${id}`, JSON.stringify(product), { EX: 300 });
        }

        return product;
    }

    async update(id: string, data: { name?: string; description?: string; price?: number; stock?: number; categoryId?: number }) {
        const product = await this.prisma.product.update({
            where: { id },
            data,
        });

        await this.redis.del(`product:${id}`);
        await this.redis.del('products:all');

        return product;
    }

    async remove(id: string) {
        const product = await this.prisma.product.delete({
            where: { id },
        });

        await this.redis.del(`product:${id}`);
        await this.redis.del('products:all');

        return product;
    }
}
