import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { RedisClientType } from 'redis';
import { PaginationDto } from '../common/dto/pagination.dto';

@Injectable()
export class UsersService {
    constructor(
        private prisma: PrismaService,
        @Inject('REDIS_CLIENT') private redis: RedisClientType,
    ) { }

    async findAll(pagination: PaginationDto) {
        const { page, limit } = pagination;
        const skip = (page - 1) * limit;
        const cacheKey = `users:page:${page}:limit:${limit}`;

        const cached = await this.redis.get(cacheKey);
        if (cached) {
            return JSON.parse(cached);
        }

        const [users, total] = await Promise.all([
            this.prisma.user.findMany({ skip, take: limit }),
            this.prisma.user.count(),
        ]);

        const result = {
            data: users,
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

    async findOne(id: number) {
        const cached = await this.redis.get(`user:${id}`);
        if (cached) {
            return JSON.parse(cached);
        }

        const user = await this.prisma.user.findUnique({
            where: { id },
        });

        if (user) {
            await this.redis.set(`user:${id}`, JSON.stringify(user), { EX: 300 });
        }

        return user;
    }
}
