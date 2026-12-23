import type { Appearance, ProductSpecs } from '@shop/contracts';
import { getProduct } from '@/features/catalog/api';
import {
  keyboardLayouts,
  layoutOf,
  shownLayout,
} from '@/features/model/layouts';
import { matOf } from '@/features/catalog/art/mat';
import {
  KeycapSetDrawing,
  KitDrawing,
} from '@/features/catalog/art/product-drawing';
import { pictureOf } from '@/features/catalog/art/pictures';
import { ServiceArt } from '@/features/catalog/art/service-art';
import { SwitchArt } from '@/features/catalog/art/switch-art';
import { shareImage } from '@/features/catalog/share-image';

export async function GET(
  _request: Request,
  { params }: RouteContext<'/products/[slug]/image'>,
) {
  const product = await getProduct((await params).slug);
  const appearance = product?.variants[0]?.appearance;
  if (!product || !appearance) return new Response(null, { status: 404 });

  const { slug, specs } = product;
  const picture = pictureOf(slug, specs, appearance);
  return shareImage({
    ...(picture ? { picture } : { drawing: draw(slug, specs, appearance) }),
    mat: matOf(appearance),
    title: `${product.name}, ${product.brand}`,
  });
}

function draw(slug: string, specs: ProductSpecs, colours: Appearance) {
  switch (specs.kind) {
    case 'keyboard-kit':
      return (
        <KitDrawing layout={layoutOf(slug, specs.layout)} colours={colours} />
      );
    case 'switch':
      return <SwitchArt colours={colours} />;
    case 'keycap-set':
      return (
        <KeycapSetDrawing
          id="set"
          layout={keyboardLayouts[shownLayout(specs.layouts)]}
          colours={colours}
          whole
          blank
        />
      );
    case 'service':
      return <ServiceArt colours={colours} />;
  }
}
