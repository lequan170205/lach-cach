import { MAX_LINE_QUANTITY, type CartQuote } from '@shop/contracts';
import Link from 'next/link';
import { ProductTile } from '@/features/catalog/art/product-art';
import { formatVnd } from '@/shared/format';
import { SubmitButton } from '@/shared/submit-button';
import { changeQuantity, removeFromCart } from '../actions';

export function CartLine({ line }: { line: CartQuote['lines'][number] }) {
  const isShort = line.quantity > line.available;

  return (
    <li className="grid grid-cols-[7rem_1fr] gap-x-4 gap-y-3 border-b border-line py-5 sm:grid-cols-[10rem_1fr_auto] sm:gap-x-6">
      <ProductTile
        slug={line.productSlug}
        specs={line.specs}
        appearance={line.appearance}
        className="self-start rounded-lg"
      />
      <div>
        <h2 className="text-lg leading-snug font-semibold">
          <Link
            href={`/products/${line.productSlug}`}
            className="underline-offset-4 hover:underline"
          >
            {line.productName}
          </Link>
        </h2>
        <p className="text-sm text-muted">{line.variantName}</p>
        <p className="mt-1 text-sm tabular-nums">
          {formatVnd(line.unitPriceVnd)}
        </p>
        {isShort && (
          <p className="mt-2 text-sm font-medium text-esc">
            {line.available === 0
              ? 'Sold out. Remove it to order the rest.'
              : `Only ${line.available} left. Lower the quantity to check out.`}
          </p>
        )}
      </div>
      <div className="col-span-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 sm:col-span-1 sm:col-start-3 sm:flex-col sm:items-end">
        <p className="order-last font-semibold tabular-nums sm:order-first">
          {formatVnd(line.lineTotalVnd)}
        </p>
        <div className="flex items-center gap-4">
          {/* Plain forms, so the cart works while the scripts are still loading. */}
          <form action={changeQuantity} className="flex items-center gap-2">
            <input type="hidden" name="sku" value={line.sku} />
            <SubmitButton
              name="quantity"
              value={line.quantity - 1}
              aria-label={`One less ${line.productName}`}
              className="keycap size-11 cursor-pointer text-lg leading-none"
            >
              −
            </SubmitButton>
            <span className="w-7 text-center font-medium tabular-nums">
              <span className="sr-only">Quantity: </span>
              {line.quantity}
            </span>
            <SubmitButton
              name="quantity"
              value={line.quantity + 1}
              disabled={
                line.quantity >= Math.min(line.available, MAX_LINE_QUANTITY)
              }
              aria-label={`One more ${line.productName}`}
              className="keycap size-11 cursor-pointer text-lg leading-none disabled:cursor-not-allowed disabled:opacity-40"
            >
              +
            </SubmitButton>
          </form>
          <form action={removeFromCart}>
            <input type="hidden" name="sku" value={line.sku} />
            <SubmitButton
              aria-label={`Remove ${line.productName} from the cart`}
              className="cursor-pointer py-2 text-sm underline underline-offset-4"
            >
              Remove
            </SubmitButton>
          </form>
        </div>
      </div>
    </li>
  );
}
