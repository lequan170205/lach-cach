import type { AuditEntry } from '@shop/contracts';
import Link from 'next/link';
import { formatShortDateTime } from '@/shared/format';
import { toQuery } from '@/shared/search-params';
import { describe } from '../describe';

export function AuditTrail({
  entries,
  hideSubject = false,
}: {
  entries: AuditEntry[];
  /** On the page of the order or product itself. */
  hideSubject?: boolean;
}) {
  return (
    <ol className="divide-y divide-line border-y border-line">
      {entries.map((entry) => {
        const { action, details } = describe(entry);
        return (
          <li key={entry.id} className="py-3">
            <p className="flex flex-wrap justify-between gap-x-6">
              <span>
                <span className="font-medium">{action}</span>
                {!hideSubject && (
                  <>
                    {' '}
                    <Link
                      href={subjectHref(entry)}
                      className="underline underline-offset-4"
                    >
                      {entry.subject}
                    </Link>
                  </>
                )}
              </span>
              <span className="text-sm text-muted">
                {entry.staffName},{' '}
                <time dateTime={entry.at}>{formatShortDateTime(entry.at)}</time>
              </span>
            </p>
            {details.length > 0 && (
              <ul className="mt-1 text-sm text-muted">
                {details.map((detail) => (
                  <li key={detail}>{detail}</li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ol>
  );
}

const subjectHref = ({ action, subject }: AuditEntry) =>
  action.startsWith('order.')
    ? `/quan-tri/don-hang${toQuery({ q: subject })}`
    : `/quan-tri/san-pham${toQuery({ q: subject })}`;
