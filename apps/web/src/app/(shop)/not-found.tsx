import Link from 'next/link';
import { KeycapWord } from '@/features/catalog/art/keycap-word';
import { showcase, spark } from '@/features/catalog/art/showcase';

export default function NotFound() {
  return (
    <div className="py-14 lg:py-20">
      <KeycapWord
        word="404"
        colours={{ ...showcase.keycaps.appearance, detail: spark }}
        className="w-full max-w-md"
      />
      <h1 className="mt-10 text-4xl font-extrabold tracking-tight sm:text-5xl">
        Page not found
      </h1>
      <p className="mt-3 text-muted">
        The product may no longer be on sale, or the address may be mistyped.
      </p>
      <Link
        href="/products"
        className="keycap mt-8 inline-block px-5 py-3 font-medium"
      >
        Browse products
      </Link>
    </div>
  );
}
