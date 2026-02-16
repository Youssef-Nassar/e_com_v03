import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { RedisClientType } from 'redis';

@Injectable()
export class CartService {
    constructor(
        private prisma: PrismaService,
        @Inject('REDIS_CLIENT') private redis: RedisClientType,
    ) { }

    async getCart(userId: number) {
        const cached = await this.redis.get(`cart:${userId}`);
        if (cached) {
            return JSON.parse(cached);
        }

        let cart = await this.prisma.cart.findUnique({
            where: { userId },
            include: {
                items: {
                    include: { product: true },
                },
            },
        });

        if (!cart) {
            cart = await this.prisma.cart.create({
                data: { userId },
                include: {
                    items: {
                        include: { product: true },
                    },
                },
            });
        }

        await this.redis.set(`cart:${userId}`, JSON.stringify(cart), { EX: 300 });

        return cart;
    }

    async addItem(userId: number, productId: string, quantity: number) {
        let cart = await this.prisma.cart.findUnique({
            where: { userId },
        });

        if (!cart) {
            cart = await this.prisma.cart.create({
                data: { userId },
            });
        }

        const existingItem = await this.prisma.cartItem.findFirst({
            where: { cartId: cart.id, productId },
        });

        let result;

        if (existingItem) {
            result = await this.prisma.cartItem.update({
                where: { id: existingItem.id },
                data: { quantity: existingItem.quantity + quantity },
                include: { product: true },
            });
        } else {
            result = await this.prisma.cartItem.create({
                data: {
                    cartId: cart.id,
                    productId,
                    quantity,
                },
                include: { product: true },
            });
        }

        await this.redis.del(`cart:${userId}`);

        return result;
    }

    async updateItem(id: string, quantity: number) {
        const item = await this.prisma.cartItem.update({
            where: { id },
            data: { quantity },
            include: { product: true, cart: true },
        });

        await this.redis.del(`cart:${item.cart.userId}`);

        return item;
    }

    async removeItem(id: string) {
        const item = await this.prisma.cartItem.delete({
            where: { id },
            include: { cart: true },
        });

        await this.redis.del(`cart:${item.cart.userId}`);

        return item;
    }
}
