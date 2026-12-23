'use client';

export default function ErrorPage({
  retry,
}: {
  error: Error;
  retry: () => void;
}) {
  return (
    <div className="py-24">
      <h1 className="text-4xl font-extrabold">Trang này chưa tải được</h1>
      <p className="mt-3 text-muted">
        Cửa hàng đang không phản hồi. Đợi một chút rồi thử lại.
      </p>
      <button
        onClick={retry}
        className="keycap mt-8 cursor-pointer px-5 py-3 font-medium"
      >
        Thử lại
      </button>
    </div>
  );
}
