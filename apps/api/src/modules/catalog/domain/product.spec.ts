import { Money } from '../../../shared/domain/money.js';
import { Product, type ProductProps, type Variant } from './product.js';

const props: ProductProps = {
  id: '5b0f7e2c-3c9e-4c55-9d5c-0d9f0a3c1a11',
  slug: 'neo-65',
  name: 'Neo65',
  brand: 'Qwertykeys',
  description: 'Kit 65%',
  specs: {
    kind: 'keyboard-kit',
    layout: '65',
    mount: 'gasket',
    caseMaterial: 'aluminium',
    switchPins: 5,
    wireless: true,
  },
};

const variant = (sku = 'NEO65-NAVY'): Variant => ({
  sku,
  name: 'Navy',
  price: Money.vnd(2_890_000),
  packSize: 1,
  appearance: { base: '#223', accent: '#f43', detail: '#eee' },
});

describe('Product', () => {
  it('starts as a draft without variants', () => {
    const product = Product.draft(props);

    expect(product.status).toBe('draft');
    expect(product.variants).toEqual([]);
  });

  it.each(['Neo-65', 'neo 65', '-neo', 'neo--65', ''])(
    'rejects the slug "%s"',
    (slug) => {
      expect(() => Product.draft({ ...props, slug })).toThrow('Invalid slug');
    },
  );

  it('rejects a keycap set that fits no layout', () => {
    expect(() =>
      Product.draft({
        ...props,
        specs: {
          kind: 'keycap-set',
          profile: 'cherry',
          material: 'pbt',
          layouts: [],
        },
      }),
    ).toThrow('at least one layout');
  });

  describe('boxes', () => {
    const switches: ProductProps = {
      ...props,
      specs: {
        kind: 'switch',
        feel: 'linear',
        pins: 5,
        actuationGrams: 45,
        travelMm: 4,
        silent: false,
      },
    };
    const boxOf = (packSize: number) => [{ ...variant(), packSize }];

    it('may hold many switches', () => {
      const product = Product.draft(switches);
      product.revise(switches, boxOf(70));
      expect(product.variants[0]?.packSize).toBe(70);
    });

    it('hold a single kit', () => {
      expect(() => Product.draft(props).revise(props, boxOf(2))).toThrow(
        'Only switches',
      );
    });

    it.each([0, -35, 3.5])('cannot hold %d pieces', (packSize) => {
      expect(() =>
        Product.draft(switches).revise(switches, boxOf(packSize)),
      ).toThrow('empty box');
    });
  });

  it('cannot go on sale with nothing to sell', () => {
    const product = Product.draft(props);

    expect(() => product.changeStatus('published')).toThrow(
      'at least one variant',
    );
    expect(product.status).toBe('draft');
  });

  describe('on sale', () => {
    const published = () => {
      const product = Product.draft(props);
      product.revise(props, [variant()]);
      product.changeStatus('published');
      return product;
    };

    it('can be taken off sale and put back', () => {
      const product = published();
      product.changeStatus('archived');
      product.changeStatus('published');
      expect(product.status).toBe('published');
    });

    it('is no draft any more', () => {
      expect(() => published().changeStatus('draft')).toThrow('no draft');
    });

    it('keeps at least one variant', () => {
      const product = published();
      expect(() => product.revise(props, [])).toThrow('at least one variant');
      expect(product.variants).toHaveLength(1);
    });
  });

  it('changes nothing if one part of the change is wrong', () => {
    const product = Product.draft(props);
    const before = product.snapshot();

    expect(() =>
      product.revise({ ...props, name: 'Neo65 Cu' }, [variant(), variant()]),
    ).toThrow('appears twice');
    expect(product.snapshot()).toEqual(before);
  });

  it('names every mount of a kit once', () => {
    const { specs } = props;
    if (specs.kind !== 'keyboard-kit') throw new Error('Not a kit');
    const withMounts = (
      ...otherMounts: NonNullable<typeof specs.otherMounts>
    ) => Product.draft({ ...props, specs: { ...specs, otherMounts } });
    expect(withMounts('top').specs).toMatchObject({ otherMounts: ['top'] });
    expect(() => withMounts('top', 'top')).toThrow('named twice');
    expect(() => withMounts('gasket')).toThrow('named twice');
  });

  it('never turns into another kind of product', () => {
    const product = Product.draft(props);
    expect(() =>
      product.revise(
        {
          ...props,
          specs: {
            kind: 'keycap-set',
            profile: 'cherry',
            material: 'pbt',
            layouts: ['65'],
          },
        },
        [],
      ),
    ).toThrow('another kind');
  });
});
