'use client';

import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { typingView, type View } from '../camera';
import type { Build, KeyboardScene } from '../scene';

/** Further than this and a finger is not pressing a key any more. */
const DRAG_FROM = 8;
const DEGREES_PER_PIXEL = 0.35;
/** A device that loses it again this soon cannot really show it. */
const TOO_SOON_MS = 10_000;
const MAX_TRIES = 3;

interface Finger {
  x: number;
  y: number;
  /** The key it holds down. */
  code: string | null;
  isTurning: boolean;
}

/**
 * A keyboard to turn around and to type on. Where a device cannot show it, it
 * stays a picture or a drawing.
 */
export function LiveKeyboard({
  build,
  view: firstView = typingView,
  sameScale,
  hasViews,
  pressed,
  onKey,
  className,
  poster,
  children,
}: {
  build: Build;
  /** Where the camera starts. */
  view?: View;
  sameScale?: boolean;
  /** Buttons to look from another side, for whoever does not drag. */
  hasViews?: boolean;
  pressed?: ReadonlySet<string>;
  onKey?: (code: string, isDown: boolean) => void;
  /** Has to give it a size. */
  className?: string;
  /** Shown instead of the drawing, until somebody types. */
  poster?: ReactNode;
  children?: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState<KeyboardScene | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [isDrawn, setIsDrawn] = useState(false);
  const fingers = useRef(new Map<number, Finger>());
  const [view, setView] = useState(firstView);
  const firstLook = useRef({ view, sameScale });

  useEffect(() => {
    const element = box.current!;
    let tries = 0;
    let close = () => {};

    const start = () => {
      const canvas = document.createElement('canvas');
      canvas.className = 'absolute inset-0 size-full';
      let opened: KeyboardScene | null = null;
      let openedAt = 0;
      let isGone = false;

      const open = async () => {
        const { openScene } = await import('../scene');
        const next = await openScene(canvas, {
          ...firstLook.current,
          isCalm: matchMedia('(prefers-reduced-motion: reduce)').matches,
        });
        if (isGone) return next.close();
        opened = next;
        openedAt = performance.now();
        element.append(canvas);
        setScene(next);
      };
      const stopWaiting = whenNeeded(element, () => {
        open().catch(() => {
          // Without a graphics card or a network.
          if (isGone) return;
          close();
          setHasFailed(true);
        });
      });
      // Phones take the memory back from a page that nobody looks at.
      const startAgain = () => {
        close();
        tries = performance.now() - openedAt < TOO_SOON_MS ? tries + 1 : 1;
        if (tries < MAX_TRIES) start();
        else setHasFailed(true);
      };
      canvas.addEventListener('webglcontextlost', startAgain);
      close = () => {
        if (isGone) return;
        isGone = true;
        stopWaiting();
        canvas.removeEventListener('webglcontextlost', startAgain);
        // Browsers show a canvas that has failed as a broken picture.
        canvas.remove();
        opened?.close();
        setScene(null);
      };
    };
    start();
    return () => close();
  }, []);

  const buildId = JSON.stringify(build);
  useEffect(() => {
    scene?.show(JSON.parse(buildId) as Build);
  }, [scene, buildId]);
  useEffect(() => {
    if (pressed) scene?.setPressed(pressed);
  }, [scene, pressed]);
  useEffect(() => scene?.turnTo(view), [scene, view]);
  useEffect(() => {
    if (!scene) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry!.contentRect;
      if (width > 0 && height > 0) scene.resize(width, height);
    });
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, [scene]);

  // Keys cannot go down in a picture, but in a drawing they can.
  if (hasFailed && !isDrawn && pressed && pressed.size > 0) setIsDrawn(true);

  const letGo = ({ pointerId }: PointerEvent) => {
    const code = fingers.current.get(pointerId)?.code;
    if (code) onKey?.(code, false);
    fingers.current.delete(pointerId);
  };

  const stage = (
    <div
      ref={box}
      data-live={scene !== null}
      className={`group/live relative ${scene ? 'cursor-grab touch-pan-y select-none active:cursor-grabbing' : ''} ${className ?? ''}`}
      onPointerUp={letGo}
      onPointerCancel={letGo}
      {...(scene && {
        onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
          if (event.button !== 0) return;
          const { left, top, width, height } =
            event.currentTarget.getBoundingClientRect();
          event.currentTarget.setPointerCapture(event.pointerId);
          const code =
            onKey &&
            scene.keyAt(
              (event.clientX - left) / width,
              (event.clientY - top) / height,
            );
          fingers.current.set(event.pointerId, {
            ...{ x: event.clientX, y: event.clientY },
            ...{ code: code ?? null, isTurning: false },
          });
          if (code) onKey?.(code, true);
        },
        onPointerMove: (event: PointerEvent<HTMLDivElement>) => {
          const from = fingers.current.get(event.pointerId);
          if (!from) return;
          const [x, y] = [event.clientX - from.x, event.clientY - from.y];
          if (!from.isTurning && Math.hypot(x, y) < DRAG_FROM) return;
          if (from.code) onKey?.(from.code, false);
          fingers.current.set(event.pointerId, {
            ...{ x: event.clientX, y: event.clientY },
            ...{ code: null, isTurning: true },
          });
          scene.turnBy(-x * DEGREES_PER_PIXEL, y * DEGREES_PER_PIXEL);
        },
      })}
    >
      <div
        className={`size-full transition-opacity duration-300 motion-reduce:transition-none ${scene ? 'opacity-0' : ''}`}
      >
        {isDrawn || !poster ? children : poster}
      </div>
    </div>
  );
  if (!hasViews) return stage;
  if (hasFailed) {
    return (
      <>
        {stage}
        <p className="mt-3 text-center text-sm" role="status">
          This device cannot show it in 3D.
        </p>
      </>
    );
  }
  return (
    <>
      {stage}
      {/* Keeps its place while the keyboard loads. */}
      <div
        className={`mt-3 flex flex-wrap items-center justify-center gap-2 ${scene ? '' : 'invisible'}`}
      >
        <span className="w-full text-center text-sm font-medium sm:mr-1 sm:w-auto">
          Drag it, or look from
        </span>
        {views.map(([name, each]) => (
          <button
            key={name}
            type="button"
            // A new object, so that it also turns back after a drag.
            onClick={() => setView({ ...each })}
            className="keycap min-h-11 cursor-pointer px-3 text-sm font-medium"
          >
            {name}
          </button>
        ))}
      </div>
    </>
  );
}

const views: [name: string, view: View][] = [
  ['Front', typingView],
  ['Above', { turn: 0, height: 89 }],
  ['Side', { turn: 78, height: 14 }],
  ['Back', { turn: 156, height: 30 }],
];

/** Waits until it can be seen and the page has nothing better to do. */
function whenNeeded(element: Element, load: () => void): () => void {
  let cancel = () => {};
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry!.isIntersecting) return;
      observer.disconnect();
      if (typeof requestIdleCallback === 'function') {
        const id = requestIdleCallback(load, { timeout: 2500 });
        cancel = () => cancelIdleCallback(id);
      } else {
        const id = setTimeout(load, 600);
        cancel = () => clearTimeout(id);
      }
    },
    { rootMargin: '200px' },
  );
  observer.observe(element);
  return () => {
    observer.disconnect();
    cancel();
  };
}
