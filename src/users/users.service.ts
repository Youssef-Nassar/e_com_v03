import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { RedisClientType } from 'redis';

@Injectable()
export class UsersService {
    constructor(
        private prisma: PrismaService,
        @Inject('REDIS_CLIENT') private redis: RedisClientType,
    ) { }

    async findAll() {
        const cached = await this.redis.get('users:all');
        if (cached) {
            return JSON.parse(cached);
        }

        const users = await this.prisma.user.findMany();

        await this.redis.set('users:all', JSON.stringify(users), { EX: 300 });

        return users;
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
