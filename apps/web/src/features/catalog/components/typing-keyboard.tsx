'use client';

import { typingView } from '@/features/model/camera';
import { LiveKeyboard } from '@/features/model/components/live-keyboard';
import type { WholeBuild } from '@/features/model/scene';
import { darken } from '@/shared/colour';
import { KeyboardCase, Keycap } from '../art/keyboard-art';
import { layoutOf } from '@/features/model/layouts';
import { PictureOf } from '../art/picture-of';
import { BUILD_WIDTHS, type Picture } from '../art/pictures';
import { usePressedKeys } from './use-pressed-keys';

/** The keys on screen go down with the ones under the visitor's fingers. */
export function TypingKeyboard({
  picture,
  kit,
  switches,
  keycaps,
}: WholeBuild & { picture: Picture | null }) {
  const build = { kit, switches, keycaps };
  const { pressed, setKey, keyProps } = usePressedKeys();

  return (
    <LiveKeyboard
      build={build}
      view={typingView}
      pressed={pressed}
      onKey={setKey}
      className="aspect-[5/2]"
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
  );
}

function Drawing({
  build: { kit, keycaps },
  keyProps,
}: {
  build: WholeBuild;
  keyProps: ReturnType<typeof usePressedKeys>['keyProps'];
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
