'use client';

export default function ErrorPage({
  retry,
}: {
  error: Error;
  retry: () => void;
}) {
  return (
    <div className="py-24">
      <h1 className="text-4xl font-extrabold">This page did not load</h1>
      <p className="mt-3 text-muted">
        The shop is not responding. Wait a moment, then try again.
      </p>
      <button
        onClick={retry}
        className="keycap mt-8 cursor-pointer px-5 py-3 font-medium"
      >
        Try again
      </button>
    </div>
  );
}
