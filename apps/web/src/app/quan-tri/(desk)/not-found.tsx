import Link from 'next/link';

export default function AdminNotFound() {
  return (
    <div className="py-16">
      <h1 className="text-3xl font-extrabold">Không có trang này</h1>
      <p className="mt-3 text-muted">
        Đường dẫn bị gõ nhầm, hoặc tài khoản của bạn không được xem.
      </p>
      <Link
        href="/quan-tri"
        className="keycap mt-8 inline-block px-5 py-3 font-medium"
      >
        Về trang tổng quan
      </Link>
    </div>
  );
}
