'use server';

import { sendMessageSchema } from '@shop/contracts';
import { refresh } from 'next/cache';
import { ApiError } from '@/shared/api';
import * as supportApi from './api';

const fieldMessages = {
  name: 'Nhập tên của bạn.',
  phone: 'Nhập số di động Việt Nam, ví dụ 0912 345 678.',
  text: 'Viết ít nhất 10 ký tự để shop hiểu bạn cần gì.',
};

export type MessageField = keyof typeof fieldMessages;

export interface MessageState {
  /** Given back so that a failed submit does not empty the form. */
  values: Partial<Record<MessageField, string>>;
  fieldErrors: Partial<Record<MessageField, string>>;
  error?: string;
  /** The phone number the shop will call. */
  sentFrom?: string;
}

export async function sendMessage(
  _previous: MessageState,
  form: FormData,
): Promise<MessageState> {
  const values = Object.fromEntries(
    Object.keys(fieldMessages).map((field) => [
      field,
      String(form.get(field) ?? ''),
    ]),
  );
  const message = sendMessageSchema.safeParse(values);
  if (!message.success) {
    const invalid = new Set(message.error.issues.map(({ path }) => path[0]));
    return {
      values,
      fieldErrors: Object.fromEntries(
        Object.entries(fieldMessages).filter(([field]) => invalid.has(field)),
      ),
    };
  }

  try {
    await supportApi.sendMessage(message.data);
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return {
      values,
      fieldErrors: {},
      error:
        error.code === 'TOO_MANY_MESSAGES'
          ? 'Shop đang nhận quá nhiều tin nhắn. Gửi lại sau một giờ nhé.'
          : 'Chưa gửi được tin nhắn. Thử lại sau ít phút.',
    };
  }
  return { values: {}, fieldErrors: {}, sentFrom: message.data.phone };
}

export async function markAnswered(id: number): Promise<void> {
  await supportApi.markAnswered(id);
  refresh();
}
