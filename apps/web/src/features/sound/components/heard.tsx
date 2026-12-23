import type { Recording } from '../recording';
import type { Setup } from '../setup';

/** Says what is playing and whose work it is. */
export function Heard({
  setup: { board, switches, isKitItself, isComplete },
}: {
  setup: Setup;
}) {
  return (
    <>
      You hear a real {board.of}
      {isComplete && ` with ${switches.of} switches`}, recorded by{' '}
      <By recording={board} />
      {!isKitItself && ', because it is built like this kit'}.{' '}
      {!isComplete && (
        <>
          Mixed with real {switches.of} switches, recorded by{' '}
          <By recording={switches} />.
        </>
      )}
    </>
  );
}

function By({ recording: { author } }: { recording: Recording }) {
  return (
    <>
      <a
        href={author.href}
        rel="noopener"
        target="_blank"
        className="underline underline-offset-4"
      >
        {author.name}
      </a>{' '}
      ({author.year && `${author.year}, `}
      {author.licence})
    </>
  );
}
