import Link from 'next/link';
import { KeycapWord } from '@/features/catalog/art/keycap-word';
import { showcase } from '@/features/catalog/art/showcase';

export default function NotFound() {
  return (
    <div className="py-14 lg:py-20">
      <KeycapWord
        word="404"
        colours={{ ...showcase.keycaps, detail: showcase.body.accent }}
        className="w-full max-w-md"
      />
      <h1 className="mt-10 text-4xl font-extrabold tracking-tight sm:text-5xl">
        Không tìm thấy trang này
      </h1>
      <p className="mt-3 text-muted">
        Sản phẩm có thể đã ngừng bán, hoặc đường dẫn bị gõ nhầm.
      </p>
      <Link
        href="/san-pham"
        className="keycap mt-8 inline-block px-5 py-3 font-medium"
      >
        Xem sản phẩm đang bán
      </Link>
    </div>
  );
}
