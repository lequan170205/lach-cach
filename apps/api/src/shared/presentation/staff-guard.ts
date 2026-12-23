import type { StaffRole } from '@shop/contracts';
import {
  type CanActivate,
  createParamDecorator,
  type ExecutionContext,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import {
  type Staff,
  StaffAuthenticator,
} from '../application/staff-authenticator.js';
import {
  ForbiddenError,
  UnauthenticatedError,
} from '../domain/domain-error.js';

const REQUIRED_ROLE = 'requiredRole';

type StaffRequest = Request & { staff?: Staff };

/** Anyone who works here. Works on a controller or a single route. */
export const StaffOnly = () => SetMetadata(REQUIRED_ROLE, 'staff');
/** On a route, this wins over `StaffOnly` on its controller. */
export const AdminOnly = () => SetMetadata(REQUIRED_ROLE, 'admin');

/** Runs for every route. Those without a required role are open to anyone. */
@Injectable()
export class StaffGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly authenticator: StaffAuthenticator,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const role = this.reflector.getAllAndOverride<StaffRole | undefined>(
      REQUIRED_ROLE,
      [context.getHandler(), context.getClass()],
    );
    if (!role) return true;

    const request = context.switchToHttp().getRequest<StaffRequest>();
    const token = bearerToken(request);
    const staff = token ? await this.authenticator.authenticate(token) : null;
    if (!staff) {
      throw new UnauthenticatedError('NOT_LOGGED_IN', 'Log in first');
    }
    if (role === 'admin' && staff.role !== 'admin') {
      throw new ForbiddenError('ADMIN_ONLY', 'Only an admin may do this');
    }
    request.staff = staff;
    return true;
  }
}

export function bearerToken(request: Request): string | null {
  return (
    /^Bearer (\S+)$/.exec(request.header('authorization') ?? '')?.[1] ?? null
  );
}

/** The person making the request. Only for routes that require a role. */
export const CurrentStaff = createParamDecorator(
  (_data: unknown, context: ExecutionContext): Staff => {
    const { staff } = context.switchToHttp().getRequest<StaffRequest>();
    if (!staff) throw new Error('CurrentStaff used on a route open to anyone');
    return staff;
  },
);
