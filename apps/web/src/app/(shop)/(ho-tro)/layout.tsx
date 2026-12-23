import { Suspense, type ReactNode } from 'react';
import { SupportNav, SupportLinks } from './support-nav';

export default function SupportLayout({ children }: { children: ReactNode }) {
  return (
    <div className="gap-x-16 pt-8 lg:grid lg:grid-cols-[13rem_1fr] lg:pt-12">
      {/* A phone has the same links in the footer, one thumb away. */}
      <aside className="hidden pt-1.5 lg:block">
        <Suspense fallback={<SupportLinks />}>
          <SupportNav />
        </Suspense>
      </aside>
      <div className="max-w-2xl">{children}</div>
    </div>
  );
}
