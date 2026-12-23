import type { Appearance, ProductSpecs } from '@shop/contracts';
import { getProduct } from '@/features/catalog/api';
import { matOf } from '@/features/catalog/art/mat';
import {
  KeycapSetDrawing,
  KitDrawing,
  shownLayout,
} from '@/features/catalog/art/product-drawing';
import { SwitchArt } from '@/features/catalog/art/switch-art';
import { shareImage } from '@/features/catalog/share-image';

export async function GET(
  _request: Request,
  { params }: RouteContext<'/products/[slug]/image'>,
) {
  const product = await getProduct((await params).slug);
  const appearance = product?.variants[0]?.appearance;
  if (!product || !appearance) return new Response(null, { status: 404 });

  return shareImage({
    drawing: draw(product.specs, appearance),
    mat: matOf(appearance),
    title: `${product.name}, ${product.brand}`,
  });
}

function draw(specs: ProductSpecs, colours: Appearance) {
  switch (specs.kind) {
    case 'keyboard-kit':
      return <KitDrawing layout={specs.layout} colours={colours} />;
    case 'switch':
      return <SwitchArt colours={colours} />;
    case 'keycap-set':
      return (
        <KeycapSetDrawing
          id="set"
          layout={shownLayout(specs.layouts)}
          colours={colours}
          whole
          blank
        />
      );
  }
}
