import { describe, expect, it } from 'vitest';
import { listHref, parseSearchParams } from './search-params';

describe('parseSearchParams', () => {
  it('reads filters from the URL', () => {
    expect(parseSearchParams({ kind: 'switch', page: '2' })).toMatchObject({
      kind: 'switch',
      page: 2,
      sort: 'newest',
    });
  });

  it('ignores empty fields, which a submitted search form can contain', () => {
    expect(parseSearchParams({ q: '', brand: '' })).toEqual(
      parseSearchParams({}),
    );
  });

  it('falls back to the full list when the URL is invalid', () => {
    expect(parseSearchParams({ kind: 'mouse', page: '-4' })).toEqual(
      parseSearchParams({}),
    );
  });
});

describe('listHref', () => {
  const query = parseSearchParams({ kind: 'switch', page: '3' });

  it('returns to page 1 when a filter changes', () => {
    expect(listHref(query, { sort: 'price-asc' })).toBe(
      '/san-pham?kind=switch&sort=price-asc',
    );
  });

  it('keeps the filters when the page changes', () => {
    expect(listHref(query, { page: 2 })).toBe('/san-pham?kind=switch&page=2');
  });

  it('gives the full list a clean URL', () => {
    expect(listHref(query, { kind: undefined })).toBe('/san-pham');
  });
});
