import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { loadEnv } from './config/env.js';

const app = await NestFactory.create<NestExpressApplication>(AppModule, {
  // Webhook signatures cover the exact bytes that were sent.
  rawBody: true,
});
// Nobody outside needs to know what the API is built with.
app.disable('x-powered-by');
app.enableShutdownHooks();
await app.listen(loadEnv().PORT);
