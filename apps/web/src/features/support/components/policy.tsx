import type { ReactNode } from 'react';

export function Policy({
  title,
  summary,
  children,
}: {
  title: string;
  /** Enough for someone who reads nothing else. */
  summary: string;
  children: ReactNode;
}) {
  return (
    <>
      <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
        {title}
      </h1>
      <p className="mt-5 text-xl leading-snug font-medium sm:text-2xl sm:leading-snug">
        {summary}
      </p>
      {children}
    </>
  );
}

export function PolicySection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="mt-10">
      <h2 className="text-xl font-bold">{title}</h2>
      <div className="mt-2 space-y-3 leading-relaxed [&_a]:font-medium [&_a]:underline [&_a]:underline-offset-4 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
        {children}
      </div>
    </section>
  );
}
