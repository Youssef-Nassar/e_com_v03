import { Module } from '@nestjs/common';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { RedisModule } from '../../infrastructure/cache/redis.module';

@Module({
  imports: [RedisModule],
  controllers: [OrdersController],
  providers: [OrdersService],
})
export class OrdersModule {}
