import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { loadEnv } from './config/env.js';

const app = await NestFactory.create(AppModule, {
  // Webhook signatures cover the exact bytes that were sent.
  rawBody: true,
});
app.enableShutdownHooks();
await app.listen(loadEnv().PORT);
