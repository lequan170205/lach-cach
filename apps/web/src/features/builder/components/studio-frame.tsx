import type { ReactNode } from 'react';

/** Before there is a kit to take the colour from. */
export const bareDesk = '#d3dbe6';

/**
 * A keyboard on its desk that stays in sight, and next to it what can be done
 * with it. On a phone the desk sticks to the top. A phone on its side is too
 * low for that.
 */
export function StudioFrame({
  colour = bareDesk,
  title,
  links,
  stage,
  children,
}: {
  colour?: string;
  title: string;
  links?: ReactNode;
  stage: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="bleed">
      <div
        className="col-[full]! transition-colors duration-500 ease-out [--stage:0px] motion-reduce:transition-none max-lg:[@media(min-height:600px)]:[--stage:calc(min(100vw-2.5rem,36rem)*5/12+4.75rem)] lg:grid lg:h-[calc(100dvh-4.75rem)] lg:min-h-[40rem] lg:grid-cols-[minmax(0,1fr)_29rem] lg:grid-rows-[auto_minmax(0,1fr)] xl:grid-cols-[minmax(0,1fr)_32rem]"
        style={{ background: colour }}
      >
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-5 pt-4 sm:px-8 lg:pt-6">
          <h1 className={studioTitle}>{title}</h1>
          <div className="flex min-h-11 items-center gap-x-5 text-sm font-medium">
            {links}
          </div>
        </div>
        <div
          className="z-20 px-5 pt-2 pb-3 sm:px-8 lg:flex lg:min-h-0 lg:flex-col lg:px-10 lg:pb-7 max-lg:[@media(min-height:600px)]:sticky max-lg:[@media(min-height:600px)]:top-0"
          style={{ background: 'inherit' }}
        >
          {stage}
        </div>
        <div className="flex min-h-0 flex-col bg-desk lg:col-start-2 lg:row-span-2 lg:row-start-1">
          {children}
        </div>
      </div>
    </div>
  );
}

export const studioTitle =
  'text-xl font-extrabold tracking-tight min-[24rem]:text-2xl sm:text-3xl';

/** The same for every kit, so that nothing below ever jumps. */
export const stageSize =
  'mx-auto aspect-[12/5] w-full max-w-xl lg:aspect-auto lg:min-h-0 lg:max-w-none lg:flex-1';

/** What scrolls next to the desk. */
export const panelBody =
  'flex-1 scroll-mt-[calc(var(--stage)+3.5rem)] px-5 pt-5 pb-10 sm:px-8 lg:overflow-y-auto lg:px-6 lg:[scrollbar-gutter:stable]';

/** The total and what to do next, always within reach. */
export const panelBar =
  'sticky bottom-0 z-10 flex min-h-18 items-center justify-between gap-4 bg-ink px-5 py-3 text-tile sm:px-8 lg:static lg:px-6 [&_:focus-visible]:outline-tile';
