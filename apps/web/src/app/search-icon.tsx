export function SearchIcon({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      className={`fill-none stroke-current stroke-2 ${className}`}
      aria-hidden="true"
    >
      <circle cx="8.5" cy="8.5" r="5.5" />
      <path d="m13 13 4.5 4.5" strokeLinecap="round" />
    </svg>
  );
}
