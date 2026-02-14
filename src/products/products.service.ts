import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ProductsService {
    constructor(private prisma: PrismaService) { }

    create(data: { name: string; description: string; price: number; stock: number; categoryId: number }) {
        return this.prisma.product.create({
            data,
        });
    }

    findAll() {
        return this.prisma.product.findMany({
            include: { category: true },
        });
    }

    findOne(id: string) {
        return this.prisma.product.findUnique({
            where: { id },
            include: { category: true },
        });
    }

    update(id: string, data: { name?: string; description?: string; price?: number; stock?: number; categoryId?: number }) {
        return this.prisma.product.update({
            where: { id },
            data,
        });
    }

    remove(id: string) {
        return this.prisma.product.delete({
            where: { id },
        });
    }
}
