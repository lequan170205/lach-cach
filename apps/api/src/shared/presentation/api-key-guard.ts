import { createHash, timingSafeEqual } from 'node:crypto';
import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { loadEnv } from '../../config/env.js';

const NEEDS_NO_KEY = 'needsNoApiKey';

/** For callers other than our web server. The route has to protect itself. */
export const NeedsNoApiKey = () => SetMetadata(NEEDS_NO_KEY, true);

/**
 * Lets in only our own web server, once API_KEY is set. Runs for every route,
 * so that a new one is closed to strangers unless it says otherwise.
 */
@Injectable()
export class ApiKeyGuard implements CanActivate {
  private readonly expected = loadEnv().API_KEY;

  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    if (!this.expected) return true;
    const needsNoKey = this.reflector.getAllAndOverride<boolean | undefined>(
      NEEDS_NO_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (needsNoKey) return true;

    const request = context.switchToHttp().getRequest<Request>();
    const actual = request.header('x-api-key') ?? '';
    // Not a 401, which would send staff to the login page.
    if (!timingSafeEqual(digest(actual), digest(this.expected))) {
      throw new ForbiddenException('Wrong or missing API key');
    }
    return true;
  }
}

/** Gives both sides the same length, which the comparison needs. */
const digest = (text: string) => createHash('sha256').update(text).digest();
