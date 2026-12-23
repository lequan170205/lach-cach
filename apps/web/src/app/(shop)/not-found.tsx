import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="py-24">
      <h1 className="text-4xl font-extrabold">Không tìm thấy trang này</h1>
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
