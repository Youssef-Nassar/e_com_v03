import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { CustomLogger } from '../../../infrastructure/logger/custom-logger.service';
import { JwtUser } from '../interfaces/jwt-user.interface';

@Injectable()
export class RolesGuard implements CanActivate {
  private logger = new CustomLogger('RolesGuard');

  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRoles) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    const user = request.user as JwtUser;
    const hasRole = requiredRoles.includes(user.role);

    if (!hasRole) {
      this.logger.warn(
        `Access denied for userId: ${user.id} - required roles: [${requiredRoles.join(', ')}], user role: ${user.role}`,
      );
    }

    return hasRole;
  }
}
