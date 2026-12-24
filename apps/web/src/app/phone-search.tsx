'use client';

import Form from 'next/form';
import { useRef, useState } from 'react';
import { SearchIcon } from './search-icon';

/** A phone has no room for a field, so it opens over the name of the shop. */
export function PhoneSearch() {
  const [isOpen, setIsOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const close = () => {
    setIsOpen(false);
    button.current?.focus();
  };

  return (
    <div className="sm:hidden">
      <button
        ref={button}
        type="button"
        aria-label="Search products"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(true)}
        className="keycap grid size-11 cursor-pointer place-items-center"
      >
        <SearchIcon className="size-5" />
      </button>
      {isOpen && (
        <Form
          action="/products"
          role="search"
          onSubmit={() => setIsOpen(false)}
          onKeyDown={({ key }) => {
            if (key === 'Escape') close();
          }}
          className="absolute inset-x-0 top-0 z-20 flex gap-2 bg-desk"
        >
          <input
            name="q"
            type="search"
            aria-label="Search products"
            // The visitor has just asked for it.
            autoFocus
            maxLength={100}
            placeholder="Cherry red, gasket, 65%"
            enterKeyHint="search"
            className="h-11 min-w-0 flex-1 rounded-[9px] bg-white px-3 ring-1 ring-line placeholder:text-muted"
          />
          <button
            type="button"
            onClick={close}
            className="keycap min-h-11 cursor-pointer px-3 text-sm font-semibold"
          >
            Close
          </button>
        </Form>
      )}
    </div>
  );
}
