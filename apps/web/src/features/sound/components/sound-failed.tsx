/** Silence alone would look as if the button did nothing. */
export function SoundFailed({ className = '' }: { className?: string }) {
  return (
    <p role="alert" className={`text-sm font-medium text-esc ${className}`}>
      The sound could not be loaded. Check your connection and try again.
    </p>
  );
}
