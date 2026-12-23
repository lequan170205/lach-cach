import Link from 'next/link';

export default function AdminNotFound() {
  return (
    <div className="py-16">
      <h1 className="text-3xl font-extrabold">Page not found</h1>
      <p className="mt-3 text-muted">
        The address is mistyped, or your account may not see this page.
      </p>
      <Link
        href="/admin"
        className="keycap mt-8 inline-block px-5 py-3 font-medium"
      >
        Back to the overview
      </Link>
    </div>
  );
}
