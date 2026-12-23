import 'server-only';
import {
  messageIdSchema,
  messagePageSchema,
  type ListMessagesQuery,
  type SendMessage,
} from '@shop/contracts';
import { z } from 'zod';
import { adminApi } from '@/features/staff/session';
import { api } from '@/shared/api';
import { toQuery } from '@/shared/search-params';

export const sendMessage = (message: SendMessage) =>
  api(z.void(), '/messages', { body: message });

export const listMessages = (query: ListMessagesQuery) =>
  adminApi(messagePageSchema, `/admin/messages${toQuery(query)}`);

export const markAnswered = (id: number) =>
  adminApi(z.void(), `/admin/messages/${messageIdSchema.parse(id)}/answered`, {
    method: 'POST',
  });
