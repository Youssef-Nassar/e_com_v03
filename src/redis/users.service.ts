import { Inject, Injectable } from '@nestjs/common';
import type { RedisClientType } from 'redis';

@Injectable()
export class UsersService {

  constructor(
    @Inject('REDIS_CLIENT')
    private redis: RedisClientType,
  ) { }

  async getUser(id: string) {

    const cacheKey = `user:${id}`;

    const cachedUser = await this.redis.get(cacheKey);

    if (cachedUser) {
      console.log("from redis");
      return JSON.parse(cachedUser);
    }

    const user = await this.getUserFromDatabase(id);

    await this.redis.set(cacheKey, JSON.stringify(user), { EX: 604800 });

    return user;
  }

  async getUserFromDatabase(id: string) {
    return {
      //   id,
      //   name: "Youssef"
    };
  }

}
