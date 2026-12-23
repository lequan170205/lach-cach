import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { ProductForm } from '@/features/product-desk/components/product-form';
import { getStaff } from '@/features/staff/session';
import { LoadingBlock } from '@/shared/loading-block';

export const metadata: Metadata = { title: 'Thêm sản phẩm' };

export default function NewProductPage() {
  return (
    <Suspense fallback={<LoadingBlock />}>
      <NewProduct />
    </Suspense>
  );
}

async function NewProduct() {
  if ((await getStaff()).role !== 'admin') notFound();
  return (
    <>
      <h1 className="mb-8 text-3xl font-extrabold tracking-tight">
        Thêm sản phẩm
      </h1>
      <ProductForm />
    </>
  );
}
