import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class OrdersService {
    constructor(private prisma: PrismaService) { }

    async create(userId: number) {
        const cart = await this.prisma.cart.findUnique({
            where: { userId },
            include: {
                items: {
                    include: { product: true },
                },
            },
        });

        if (!cart || cart.items.length === 0) {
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

        return order;
    }

    findAll(userId: number) {
        return this.prisma.order.findMany({
            where: { userId },
            include: { items: true },
        });
    }

    findOne(id: string) {
        return this.prisma.order.findUnique({
            where: { id },
            include: { items: true },
        });
    }
}
