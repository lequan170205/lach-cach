import { listMessagesQuerySchema } from '@shop/contracts';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { markAnswered } from '@/features/support/actions';
import { listMessages } from '@/features/support/api';
import { formatShortDateTime } from '@/shared/format';
import { LoadingBlock } from '@/shared/loading-block';
import { parseParams, toQuery } from '@/shared/search-params';
import { SubmitButton } from '@/shared/submit-button';

export const metadata: Metadata = { title: 'Messages' };

type Props = PageProps<'/admin/messages'>;
const PATH = '/admin/messages';

export default function MessagesPage(props: Props) {
  return (
    <>
      <h1 className="text-3xl font-extrabold tracking-tight">Messages</h1>
      <Suspense fallback={<LoadingBlock />}>
        <Messages {...props} />
      </Suspense>
    </>
  );
}

async function Messages({ searchParams }: Props) {
  const query = parseParams(listMessagesQuerySchema, await searchParams);
  const { items, next, open } = await listMessages(query);
  const tabs = [
    { filter: 'open', label: `Waiting ${open}` },
    { filter: 'all', label: 'All' },
  ];

  return (
    <div className="mt-6 max-w-3xl">
      <ul className="flex flex-wrap gap-2.5">
        {tabs.map(({ filter, label }) => (
          <li key={filter}>
            <Link
              href={`${PATH}${toQuery({ filter })}`}
              aria-current={query.filter === filter ? 'true' : undefined}
              className="keycap block px-3 py-2 text-sm font-medium"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
      {items.length === 0 ? (
        <p className="mt-6 rounded-xl bg-tile p-8 text-muted">
          {query.filter === 'open'
            ? 'No messages are waiting for an answer.'
            : 'No customer has written yet.'}
        </p>
      ) : (
        <ul className="mt-6 divide-y divide-line overflow-hidden rounded-xl bg-tile">
          {items.map(({ id, name, phone, text, sentAt, answered }) => (
            <li key={id} className="px-4 py-4 sm:px-5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <h2 className="font-semibold">
                  {name},{' '}
                  <a
                    href={`tel:${phone}`}
                    className="underline underline-offset-4"
                  >
                    {phone}
                  </a>
                </h2>
                <time dateTime={sentAt} className="text-sm text-muted">
                  {formatShortDateTime(sentAt)}
                </time>
              </div>
              <p className="mt-2 whitespace-pre-line wrap-anywhere">{text}</p>
              {answered ? (
                <p className="mt-3 text-sm text-muted">
                  Answered by {answered.by},{' '}
                  <time dateTime={answered.at}>
                    {formatShortDateTime(answered.at)}
                  </time>
                </p>
              ) : (
                <form action={markAnswered.bind(null, id)} className="mt-3">
                  <SubmitButton className="keycap min-h-10 cursor-pointer px-4 text-sm font-medium">
                    Mark as answered
                  </SubmitButton>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
      {next && (
        <Link
          href={`${PATH}${toQuery({ ...query, before: next })}`}
          className="keycap mt-6 inline-block px-4 py-2.5 text-sm font-medium"
        >
          Older
        </Link>
      )}
    </div>
  );
}
