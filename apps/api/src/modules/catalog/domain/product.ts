import {
  ConflictError,
  DomainError,
} from '../../../shared/domain/domain-error.js';
import { Money } from '../../../shared/domain/money.js';
import type { ProductKind, ProductSpecs } from './product-specs.js';

export type ProductStatus = 'draft' | 'published' | 'archived';

export interface Appearance {
  base: string;
  accent: string;
  detail: string;
}

export interface Variant {
  sku: string;
  name: string;
  price: Money;
  /** Pieces in the box. */
  packSize: number;
  appearance: Appearance;
}

export interface ProductProps {
  id: string;
  slug: string;
  name: string;
  brand: string;
  description: string;
  specs: ProductSpecs;
}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SKU = /^[A-Z0-9]+(?:-[A-Z0-9]+)*$/;

/** Everything about a product at one moment. */
export interface ProductSnapshot extends ProductProps {
  status: ProductStatus;
  variants: readonly Variant[];
}

/** Aggregate root: variants are only ever changed through their product. */
export class Product {
  private constructor(
    private props: ProductProps,
    private _variants: readonly Variant[],
    private _status: ProductStatus,
    private _version: number,
  ) {}

  static draft(props: ProductProps): Product {
    checkProps(props);
    return new Product(props, [], 'draft', 1);
  }

  /** Rebuilds a stored product. Its rules were checked when it was saved. */
  static restore(
    { status, variants, ...props }: ProductSnapshot,
    version: number,
  ): Product {
    return new Product(props, variants, status, version);
  }

  get id() {
    return this.props.id;
  }
  get slug() {
    return this.props.slug;
  }
  get name() {
    return this.props.name;
  }
  get brand() {
    return this.props.brand;
  }
  get description() {
    return this.props.description;
  }
  get specs() {
    return this.props.specs;
  }
  get status() {
    return this._status;
  }
  get variants() {
    return this._variants;
  }
  /** Goes up with every saved change, to notice edits made at the same time. */
  get version() {
    return this._version;
  }

  snapshot(): ProductSnapshot {
    return { ...this.props, status: this._status, variants: this._variants };
  }

  /** Replaces the whole description of the product, or nothing at all. */
  revise(changes: Omit<ProductProps, 'id'>, variants: Variant[]): void {
    const props = { ...changes, id: this.id };
    checkProps(props);
    checkVariants(variants, props.specs.kind);
    if (changes.specs.kind !== this.specs.kind) {
      throw new DomainError(
        'KIND_IS_FIXED',
        'A product cannot turn into another kind of product',
      );
    }
    if (this._status === 'published' && variants.length === 0) {
      throw nothingToSell();
    }
    this.props = props;
    this._variants = variants;
  }

  changeStatus(status: ProductStatus): void {
    if (status === 'published' && this._variants.length === 0) {
      throw nothingToSell();
    }
    if (status === 'draft' && this._status !== 'draft') {
      throw new ConflictError(
        'ALREADY_PUBLISHED',
        'A product that was on sale can be archived, but is no draft any more',
      );
    }
    this._status = status;
  }

  nextVersion(): void {
    this._version += 1;
  }
}

function checkProps({ slug, name, specs }: ProductProps): void {
  if (!SLUG.test(slug)) {
    throw new DomainError('INVALID_SLUG', `Invalid slug "${slug}"`);
  }
  if (name.trim() === '') {
    throw new DomainError('INVALID_NAME', 'A product needs a name');
  }
  if (specs.kind === 'keycap-set' && specs.layouts.length === 0) {
    throw new DomainError(
      'KEYCAPS_WITHOUT_LAYOUT',
      'A keycap set must support at least one layout',
    );
  }
  if (specs.kind === 'keyboard-kit' && specs.otherMounts) {
    const mounts = [specs.mount, ...specs.otherMounts];
    if (new Set(mounts).size < mounts.length) {
      throw new DomainError('DUPLICATE_MOUNT', 'A mount is named twice');
    }
  }
}

function checkVariants(variants: Variant[], kind: ProductKind): void {
  const seen = new Set<string>();
  for (const { sku, packSize } of variants) {
    if (!SKU.test(sku)) {
      throw new DomainError('INVALID_SKU', `Invalid SKU "${sku}"`);
    }
    if (seen.has(sku)) {
      throw new DomainError('DUPLICATE_SKU', `SKU "${sku}" appears twice`);
    }
    seen.add(sku);
    if (!Number.isInteger(packSize) || packSize < 1) {
      throw new DomainError('INVALID_PACK_SIZE', `"${sku}" is an empty box`);
    }
    if (packSize > 1 && kind !== 'switch') {
      throw new DomainError(
        'NOT_SOLD_IN_PACKS',
        'Only switches come in boxes of more than one',
      );
    }
  }
}

const nothingToSell = () =>
  new DomainError(
    'NOTHING_TO_SELL',
    'A product on sale needs at least one variant',
  );
