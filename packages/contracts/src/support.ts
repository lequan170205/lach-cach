import { z } from 'zod';
import { phoneSchema } from './ordering.js';

export const sendMessageSchema = z.object({
  name: z.string().trim().min(1).max(100),
  /** The shop answers by phone. */
  phone: phoneSchema,
  text: z.string().trim().min(10).max(2000),
});

export const messageSchema = z.object({
  id: z.int().positive(),
  name: z.string(),
  phone: z.string(),
  text: z.string(),
  sentAt: z.iso.datetime(),
  answered: z.object({ at: z.iso.datetime(), by: z.string() }).nullable(),
});

export const messageIdSchema = z.coerce.number().int().positive();

export const listMessagesQuerySchema = z.object({
  filter: z.enum(['open', 'all']).default('open'),
  /** `next` of the previous page. */
  before: z.coerce.number().int().positive().optional(),
});

export const messagePageSchema = z.object({
  items: z.array(messageSchema),
  next: z.int().positive().nullable(),
  /** How many wait for an answer, whatever the filter. */
  open: z.int().nonnegative(),
});

export type SendMessage = z.infer<typeof sendMessageSchema>;
export type Message = z.infer<typeof messageSchema>;
export type ListMessagesQuery = z.infer<typeof listMessagesQuerySchema>;
export type MessagePage = z.infer<typeof messagePageSchema>;
