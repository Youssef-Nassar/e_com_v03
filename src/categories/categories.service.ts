import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { RedisClientType } from 'redis';

@Injectable()
export class CategoriesService {
    constructor(
        private prisma: PrismaService,
        @Inject('REDIS_CLIENT') private redis: RedisClientType,
    ) { }

    create(name: string) {
        return this.prisma.category.create({
            data: { name },
        });
    }

    async findAll() {
        const cached = await this.redis.get('categories:all');
        if (cached) {
            return JSON.parse(cached);
        }

        const categories = await this.prisma.category.findMany({
            include: { products: true },
        });

        await this.redis.set('categories:all', JSON.stringify(categories), { EX: 300 });

        return categories;
    }

    async findOne(id: number) {
        const cached = await this.redis.get(`category:${id}`);
        if (cached) {
            return JSON.parse(cached);
        }

        const category = await this.prisma.category.findUnique({
            where: { id },
            include: { products: true },
        });

        if (category) {
            await this.redis.set(`category:${id}`, JSON.stringify(category), { EX: 300 });
        }

        return category;
    }
}
