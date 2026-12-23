import { createProductSchema } from '@shop/contracts';
import { describe, expect, it } from 'vitest';
import { emptyDraft, parseWhole, slugify, toDraft, toInput } from './draft';

describe('slugify', () => {
  it.each([
    ['Nhịp Đỏ 35', 'nhip-do-35'],
    ['  Sương 65 (v2)  ', 'suong-65-v2'],
    ['ĐÊM', 'dem'],
    ['!!!', ''],
  ])('turns "%s" into "%s"', (text, slug) => {
    expect(slugify(text)).toBe(slug);
  });
});

describe('parseWhole', () => {
  it.each(['175.000', '175,000', '175000', '175 000 ₫', '175.000đ'])(
    'reads "%s"',
    (text) => {
      expect(parseWhole(text)).toBe(175_000);
    },
  );

  it.each(['', 'miễn phí', '-5', '1e5'])('refuses "%s"', (text) => {
    expect(parseWhole(text)).toBeNaN();
  });
});

describe('a draft', () => {
  const variant = {
    sku: 'A-1',
    name: 'Hộp',
    priceVnd: 1_250_000,
    packSize: 35,
    appearance: { base: '#111111', accent: '#222222', detail: '#333333' },
  };
  const { specs } = emptyDraft('switch');
  const content = {
    slug: 'a',
    name: 'A',
    brand: 'B',
    description: 'C',
    specs,
    status: 'published' as const,
    variants: [variant],
  };

  it('is sent back unchanged when nobody edits it', () => {
    const product = { ...content, id: crypto.randomUUID(), version: 3 };
    expect(toInput(toDraft(product))).toEqual(content);
  });

  it('sells kits one by one, whatever was typed for a switch before', () => {
    const draft = { ...emptyDraft('keyboard-kit') };
    draft.variants = draft.variants.map((each) => ({
      ...each,
      packSize: '35',
    }));
    expect(toInput(draft).variants[0]?.packSize).toBe(1);
  });

  it.each(['keyboard-kit', 'switch', 'keycap-set'] as const)(
    'starts with valid specs for a %s',
    (kind) => {
      const input = { ...content, specs: emptyDraft(kind).specs };
      expect(createProductSchema.safeParse(input).success).toBe(true);
    },
  );
});
