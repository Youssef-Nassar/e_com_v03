import { Controller, Get, Post, Patch, Delete, Param, Body, Query } from '@nestjs/common';
import { CartService } from './cart.service';

@Controller('cart')
export class CartController {
    constructor(private cartService: CartService) { }

    @Get()
    getCart(@Query('userId') userId: string) {
        return this.cartService.getCart(+userId);
    }

    @Post('add')
    addItem(@Body() body: { userId: number; productId: string; quantity: number }) {
        return this.cartService.addItem(body.userId, body.productId, body.quantity);
    }

    @Patch('item/:id')
    updateItem(@Param('id') id: string, @Body() body: { quantity: number }) {
        return this.cartService.updateItem(id, body.quantity);
    }

    @Delete('item/:id')
    removeItem(@Param('id') id: string) {
        return this.cartService.removeItem(id);
    }
}
