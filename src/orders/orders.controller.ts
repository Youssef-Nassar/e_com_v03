import { Controller, Get, Post, Param, Body, Query } from '@nestjs/common';
import { OrdersService } from './orders.service';

@Controller('orders')
export class OrdersController {
    constructor(private ordersService: OrdersService) { }

    @Post()
    create(@Body() body: { userId: number }) {
        return this.ordersService.create(body.userId);
    }

    @Get()
    findAll(@Query('userId') userId: string) {
        return this.ordersService.findAll(+userId);
    }

    @Get(':id')
    findOne(@Param('id') id: string) {
        return this.ordersService.findOne(id);
    }
}
