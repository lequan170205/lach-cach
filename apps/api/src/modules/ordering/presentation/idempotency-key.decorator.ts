import { idempotencyKeySchema } from '@shop/contracts';
import {
  BadRequestException,
  createParamDecorator,
  type ExecutionContext,
} from '@nestjs/common';
import type { Request } from 'express';

export const IdempotencyKey = createParamDecorator(
  (_data: unknown, context: ExecutionContext): string => {
    const request = context.switchToHttp().getRequest<Request>();
    const key = idempotencyKeySchema.safeParse(
      request.headers['idempotency-key'],
    );
    if (!key.success) {
      throw new BadRequestException(
        'The Idempotency-Key header must be a UUID',
      );
    }
    return key.data;
  },
);
