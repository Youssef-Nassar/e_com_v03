import { Controller, Get, Post, Patch, Delete, Param, Body, UseGuards, Req } from '@nestjs/common';
import { CartService } from './cart.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('cart')
export class CartController {
    constructor(private cartService: CartService) { }

    @Get()
    getCart(@Req() req) {
        return this.cartService.getCart(req.user.id);
    }

    @Post('add')
    addItem(@Req() req, @Body() body: { productId: string; quantity: number }) {
        return this.cartService.addItem(req.user.id, body.productId, body.quantity);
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
