import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { RedisClientType } from 'redis';
import { CustomLogger } from '../logger/custom-logger.service';

@Injectable()
export class OrdersService {
    private logger = new CustomLogger('OrdersService');

    constructor(
        private prisma: PrismaService,
        @Inject('REDIS_CLIENT') private redis: RedisClientType,
    ) { }

    async create(userId: number) {
        this.logger.log(`Creating order for userId: ${userId}`);

        const cart = await this.prisma.cart.findUnique({
            where: { userId },
            include: {
                items: {
                    include: { product: true },
                },
            },
        });

        if (!cart || cart.items.length === 0) {
            this.logger.warn(`Order creation failed - cart is empty for userId: ${userId}`);
            throw new Error('Cart is empty');
        }

        let total = 0;
        for (const item of cart.items) {
            total += item.product.price * item.quantity;
        }

        const order = await this.prisma.order.create({
            data: {
                userId,
                total,
                items: {
                    create: cart.items.map((item) => ({
                        productId: item.productId,
                        quantity: item.quantity,
                        price: item.product.price,
                    })),
                },
            },
            include: { items: true },
        });

        await this.prisma.cartItem.deleteMany({
            where: { cartId: cart.id },
        });

        await this.redis.del(`orders:${userId}`);
        await this.redis.del(`cart:${userId}`);

        this.logger.log(`Order created - orderId: ${order.id}, userId: ${userId}, total: ${total}`);
        return order;
    }

    async findAll(userId: number) {
        const cached = await this.redis.get(`orders:${userId}`);
        if (cached) {
            return JSON.parse(cached);
        }

        const orders = await this.prisma.order.findMany({
            where: { userId },
            include: { items: true },
        });

        await this.redis.set(`orders:${userId}`, JSON.stringify(orders), { EX: 300 });

        return orders;
    }

    async findOne(id: string) {
        const cached = await this.redis.get(`order:${id}`);
        if (cached) {
            return JSON.parse(cached);
        }

        const order = await this.prisma.order.findUnique({
            where: { id },
            include: { items: true },
        });

        if (order) {
            await this.redis.set(`order:${id}`, JSON.stringify(order), { EX: 300 });
        }

        return order;
    }
}
