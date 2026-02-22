import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { RedisClientType } from 'redis';
import { CustomLogger } from '../logger/custom-logger.service';

@Injectable()
export class CartService {
    private logger = new CustomLogger('CartService');

    constructor(
        private prisma: PrismaService,
        @Inject('REDIS_CLIENT') private redis: RedisClientType,
    ) { }

    async getCart(userId: number) {
        this.logger.log(`Getting cart for userId: ${userId}`);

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
            this.logger.log(`New cart created for userId: ${userId}`);
        }

        await this.redis.set(`cart:${userId}`, JSON.stringify(cart), { EX: 300 });

        return cart;
    }

    async addItem(userId: number, productId: string, quantity: number) {
        this.logger.log(`Adding item to cart - userId: ${userId}, productId: ${productId}, quantity: ${quantity}`);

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
            this.logger.log(`Cart item quantity updated - userId: ${userId}, productId: ${productId}`);
        } else {
            result = await this.prisma.cartItem.create({
                data: {
                    cartId: cart.id,
                    productId,
                    quantity,
                },
                include: { product: true },
            });
            this.logger.log(`New item added to cart - userId: ${userId}, productId: ${productId}`);
        }

        await this.redis.del(`cart:${userId}`);

        return result;
    }

    async updateItem(id: string, quantity: number) {
        this.logger.log(`Updating cart item - itemId: ${id}, new quantity: ${quantity}`);

        const item = await this.prisma.cartItem.update({
            where: { id },
            data: { quantity },
            include: { product: true, cart: true },
        });

        await this.redis.del(`cart:${item.cart.userId}`);

        this.logger.log(`Cart item updated - itemId: ${id}`);
        return item;
    }

    async removeItem(id: string) {
        this.logger.log(`Removing cart item - itemId: ${id}`);

        const item = await this.prisma.cartItem.delete({
            where: { id },
            include: { cart: true },
        });

        await this.redis.del(`cart:${item.cart.userId}`);

        this.logger.log(`Cart item removed - itemId: ${id}`);
        return item;
    }
}
