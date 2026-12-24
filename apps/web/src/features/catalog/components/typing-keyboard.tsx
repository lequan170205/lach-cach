'use client';

import { typingView } from '@/features/model/camera';
import { LiveKeyboard } from '@/features/model/components/live-keyboard';
import type { WholeBuild } from '@/features/model/scene';
import { SoundFailed } from '@/features/sound/components/sound-failed';
import { setupOf } from '@/features/sound/setup';
import { useKeySound } from '@/features/sound/use-key-sound';
import { TypeLine } from '@/features/typing/components/type-line';
import { darken } from '@/shared/colour';
import { KeyboardCase, Keycap } from '../art/keyboard-art';
import { layoutOf } from '@/features/model/layouts';
import { PictureOf } from '../art/picture-of';
import { BUILD_WIDTHS, type Picture } from '../art/pictures';

/** The keys on screen go down with the ones under the visitor's fingers. */
export function TypingKeyboard({
  picture,
  kit,
  switches,
  keycaps,
}: WholeBuild & { picture: Picture | null }) {
  const build = { kit, switches, keycaps };
  const { isOn, hasFailed, pressed, setKey, keyProps, buttonProps } =
    useKeySound(
      setupOf({ kit, switches, keycaps: keycaps.specs }),
      layoutOf(kit.slug, kit.specs.layout),
    );

  return (
    <div>
      <LiveKeyboard
        build={build}
        view={typingView}
        pressed={pressed}
        onKey={setKey}
        className="aspect-[5/2] w-full lg:max-h-[44dvh] lg:min-h-80"
        poster={
          picture && (
            <PictureOf
              picture={picture}
              widths={BUILD_WIDTHS}
              sizes="(min-width: 76rem) 62rem, 100vw"
              isMain
              className="size-full object-contain"
            />
          )
        }
      >
        <Drawing build={build} keyProps={keyProps} />
      </LiveKeyboard>
      <div className="mt-4 flex flex-col items-center gap-x-8 gap-y-4 rounded-2xl bg-desk/45 px-5 py-4 sm:flex-row lg:mt-5 lg:px-7">
        <div className="w-full flex-1">
          <TypeLine setKey={setKey} />
          {hasFailed && <SoundFailed className="mt-2" />}
        </div>
        <button
          type="button"
          {...buttonProps}
          className="keycap min-h-12 shrink-0 cursor-pointer px-5 font-semibold"
        >
          {isOn ? 'Turn the sound off' : 'Turn the sound on'}
        </button>
      </div>
    </div>
  );
}

function Drawing({
  build: { kit, keycaps },
  keyProps,
}: {
  build: WholeBuild;
  keyProps: ReturnType<typeof useKeySound>['keyProps'];
}) {
  const layout = layoutOf(kit.slug, kit.specs.layout);
  return (
    <KeyboardCase
      layout={layout}
      colours={kit.appearance}
      plate={darken(kit.appearance.base, 38)}
      className="mx-auto h-full max-w-full touch-manipulation select-none"
    >
      {layout.keys.map((key) => (
        <g key={key.code} className="key" {...keyProps(key.code)}>
          <Keycap keyDef={key} colours={keycaps.appearance} />
        </g>
      ))}
    </KeyboardCase>
  );
}
