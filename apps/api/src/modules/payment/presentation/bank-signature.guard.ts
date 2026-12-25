import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  type RawBodyRequest,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { loadEnv } from '../../../config/env.js';
import {
  isAuthentic,
  SIGNATURE_HEADER,
  TIMESTAMP_HEADER,
} from './webhook-signature.js';

/** Lets only SePay, or whoever plays it, report payments. */
@Injectable()
export class BankSignatureGuard implements CanActivate {
  private readonly secret = loadEnv().BANK_WEBHOOK_SECRET;

  canActivate(context: ExecutionContext): boolean {
    const request = context
      .switchToHttp()
      .getRequest<RawBodyRequest<Request>>();
    const authentic = isAuthentic(this.secret, {
      timestamp: request.header(TIMESTAMP_HEADER) ?? '',
      signature: request.header(SIGNATURE_HEADER) ?? '',
      body: request.rawBody ?? Buffer.alloc(0),
    });
    if (!authentic) throw new UnauthorizedException('Invalid signature');
    return true;
  }
}
