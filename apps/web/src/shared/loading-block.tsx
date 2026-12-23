/** Holds the place of content that is still on its way. */
export function LoadingBlock() {
  return <div aria-hidden="true" className="mt-6 h-96 rounded-xl bg-tile" />;
}

/**
 * For content that fills the screen. Keeps the footer below it, because a
 * footer that shows up first jumps away under the reader's eyes.
 */
export function LoadingScreen() {
  return (
    <div className="min-h-dvh">
      <LoadingBlock />
    </div>
  );
}
