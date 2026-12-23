import type { Recording } from '../recording';

/** Says what is playing and whose work it is. */
export function Heard({ recording: { of, author } }: { recording: Recording }) {
  return (
    <>
      You hear real {of}, recorded {author.year && `in ${author.year} `}by{' '}
      <a
        href={author.href}
        rel="noopener"
        target="_blank"
        className="underline underline-offset-4"
      >
        {author.name}
      </a>{' '}
      ({author.licence}).
    </>
  );
}
