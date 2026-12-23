import { bareDesk, studioTitle } from './studio-frame';

/** As tall as what replaces it. */
export const LoadingStudio = ({ title }: { title: string }) => (
  <div className="bleed">
    <div
      className="col-[full]! min-h-dvh px-5 pt-4 sm:px-8 lg:min-h-[max(40rem,calc(100dvh-4.75rem))] lg:pt-6"
      style={{ background: bareDesk }}
    >
      <div className="flex min-h-11 items-center">
        <h1 className={studioTitle}>{title}</h1>
      </div>
    </div>
  </div>
);
