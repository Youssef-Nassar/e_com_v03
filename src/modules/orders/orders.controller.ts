import {
  Controller,
  Get,
  Post,
  Param,
  UseGuards,
  Req,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import type { Request } from 'express';
import { OrdersService } from './orders.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { JwtUser } from '../auth/interfaces/jwt-user.interface';

@ApiTags('Orders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('orders')
export class OrdersController {
  constructor(private ordersService: OrdersService) {}

  @ApiOperation({ summary: 'Create an order from the current cart' })
  @Post()
  create(@Req() req: Request) {
    return this.ordersService.create((req.user as JwtUser).id);
  }

  @ApiOperation({
    summary: 'Get all orders for the current user with pagination',
  })
  @Get()
  findAll(@Req() req: Request, @Query() pagination: PaginationDto) {
    return this.ordersService.findAll((req.user as JwtUser).id, pagination);
  }

  @ApiOperation({ summary: 'Get an order by ID' })
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.ordersService.findOne(id);
  }
}
