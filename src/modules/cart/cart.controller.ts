import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import type { Request } from 'express';
import { CartService } from './cart.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { JwtUser } from '../auth/interfaces/jwt-user.interface';

@ApiTags('Cart')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('cart')
export class CartController {
  constructor(private cartService: CartService) {}

  @ApiOperation({ summary: 'Get the current user cart' })
  @Get()
  getCart(@Req() req: Request) {
    return this.cartService.getCart((req.user as JwtUser).id);
  }

  @ApiOperation({ summary: 'Add an item to the cart' })
  @Post('add')
  addItem(
    @Req() req: Request,
    @Body() body: { productId: string; quantity: number },
  ) {
    return this.cartService.addItem(
      (req.user as JwtUser).id,
      body.productId,
      body.quantity,
    );
  }

  @ApiOperation({ summary: 'Update the quantity of a cart item' })
  @Patch('item/:id')
  updateItem(@Param('id') id: string, @Body() body: { quantity: number }) {
    return this.cartService.updateItem(id, body.quantity);
  }

  @ApiOperation({ summary: 'Remove an item from the cart' })
  @Delete('item/:id')
  removeItem(@Param('id') id: string) {
    return this.cartService.removeItem(id);
  }
}
