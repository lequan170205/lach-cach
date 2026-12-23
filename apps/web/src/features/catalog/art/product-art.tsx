import type { Appearance, ProductSpecs } from '@shop/contracts';
import { KeycapSetArt, KitArt } from './keyboard-art';
import { SwitchArt } from './switch-art';

/** Draws a product from its own data: specs give the shape, the variant the colours. */
export function ProductArt({
  specs,
  appearance,
}: {
  specs: ProductSpecs;
  appearance: Appearance;
}) {
  switch (specs.kind) {
    case 'keyboard-kit':
      return (
        <div className="flex size-full items-center p-[7%]">
          <KitArt
            layout={specs.layout}
            colours={appearance}
            className="w-full"
          />
        </div>
      );
    case 'switch':
      return (
        <div className="flex size-full items-center justify-center">
          <SwitchArt colours={appearance} className="h-[78%]" />
        </div>
      );
    case 'keycap-set':
      return (
        <KeycapSetArt
          layout={specs.layouts.includes('65') ? '65' : '60'}
          colours={appearance}
          className="size-full"
        />
      );
  }
}
