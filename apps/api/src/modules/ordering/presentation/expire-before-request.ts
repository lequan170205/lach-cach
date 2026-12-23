import { Injectable, Logger, type NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { ExpireOrders } from '../application/expire-orders.js';

const INTERVAL_MS = 5_000;

/**
 * Expires overdue orders on the way to answering a request, at most once every
 * few seconds. Whoever looks at an order or its stock sees the truth, and no
 * timer has to run: some hosts pause the process between requests.
 *
 * Safe to run on several instances at once: each order is locked by one.
 */
@Injectable()
export class ExpireBeforeRequest implements NestMiddleware {
  private readonly logger = new Logger(ExpireBeforeRequest.name);
  private nextRunAt = 0;

  constructor(private readonly expireOrders: ExpireOrders) {}

  async use(
    _request: Request,
    _response: Response,
    next: NextFunction,
  ): Promise<void> {
    if (Date.now() >= this.nextRunAt) {
      this.nextRunAt = Date.now() + INTERVAL_MS;
      await this.run();
    }
    next();
  }

  private async run(): Promise<void> {
    try {
      const expired = await this.expireOrders.execute();
      if (expired > 0) this.logger.log(`${expired} unpaid orders expired`);
    } catch (error) {
      // The request may still succeed, and a later one tries this again.
      this.logger.error('Expiring orders failed', error);
    }
  }
}
