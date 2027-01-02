'use client';

import { ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/outline';
import { ShopifyMetaobject } from 'lib/shopify/types';
import Link from 'next/link';
import { useEffect, useState } from 'react';

export default function BlackStripe({ announcements }: { announcements: ShopifyMetaobject[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const items = announcements
    .map(({ fields }) => Object.fromEntries(fields.map(({ key, value }) => [key, value])))
    .filter((item) => item.testo);
  const count = items.length;

  useEffect(() => {
    if (paused || count < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      return;
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % count), 8000);
    return () => window.clearInterval(timer);
  }, [paused, count]);

  if (!count) return null;
  const item = items[index % count];

  return (
    <div
      className="min-h-9 flex items-center justify-center bg-ink px-1 text-center text-[11px] font-medium tracking-wide text-white sm:text-12"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {count > 1 && (
        <button
          aria-label="Annuncio precedente"
          className="grid h-9 w-9 place-items-center"
          onClick={() => setIndex((index + count - 1) % count)}
        >
          <ChevronLeftIcon className="h-4 w-4" />
        </button>
      )}
      <div className="w-[min(23rem,76vw)] py-1">
        {item.link ? (
          <Link className="hover:underline" href={item.link}>
            {item.testo}
          </Link>
        ) : item.target === 'Newsletter' ? (
          <button
            className="hover:underline"
            onClick={() => document.getElementById('email-newsletter')?.focus()}
          >
            {item.testo}
          </button>
        ) : item.target === 'Delivery' ? (
          <Link className="hover:underline" href="/policy/delivery">
            {item.testo}
          </Link>
        ) : (
          item.testo
        )}
      </div>
      {count > 1 && (
        <button
          aria-label="Annuncio successivo"
          className="grid h-9 w-9 place-items-center"
          onClick={() => setIndex((index + 1) % count)}
        >
          <ChevronRightIcon className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
