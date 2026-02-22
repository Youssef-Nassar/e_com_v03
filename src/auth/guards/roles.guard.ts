import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { CustomLogger } from '../../logger/custom-logger.service';

@Injectable()
export class RolesGuard implements CanActivate {
    private logger = new CustomLogger('RolesGuard');

    constructor(private reflector: Reflector) { }

    canActivate(context: ExecutionContext): boolean {
        const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
            context.getHandler(),
            context.getClass(),
        ]);

        if (!requiredRoles) {
            return true;
        }

        const { user } = context.switchToHttp().getRequest();
        const hasRole = requiredRoles.includes(user.role);

        if (!hasRole) {
            this.logger.warn(`Access denied for userId: ${user.id} - required roles: [${requiredRoles.join(', ')}], user role: ${user.role}`);
        }

        return hasRole;
    }
}
