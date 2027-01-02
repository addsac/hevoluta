'use client';

import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ChevronDownIcon,
  PlusIcon
} from '@heroicons/react/24/outline';
import Price from 'components/price';
import { productImageLoader } from 'components/product/image-loader';
import { DEFAULT_OPTION } from 'lib/constants';
import type { CartSuggestion } from 'lib/shopify/cart-recommendations';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

type Actions = {
  onAdd: React.Dispatch<string>;
  onClose: () => void;
  pending: string;
};

function Suggestion({ product, pending, onClose, onAdd }: Actions & { product: CartSuggestion }) {
  const { handle, title, variants, featuredImage } = product;
  const [selectedId, setSelectedId] = useState('');
  const selected =
    variants.length === 1 ? variants[0] : variants.find((variant) => variant.id === selectedId);
  const cheapest = variants.reduce((a, b) =>
    Number(a.price.amount) < Number(b.price.amount) ? a : b
  );
  const { price, compareAtPrice } = selected ?? cheapest;

  return (
    <article className="flex min-w-0 shrink-0 basis-[calc(50%-6px)] snap-start flex-col">
      <Link
        href={`/products/${handle}`}
        prefetch={false}
        onClick={onClose}
        className="group flex flex-1 flex-col items-start"
      >
        <div className="relative h-[var(--suggestion-image)] w-full overflow-hidden rounded-xl bg-gradient-to-br from-[#f7fbfd] to-[#e9f3f8]">
          {featuredImage ? (
            <Image
              src={featuredImage.url}
              loader={productImageLoader(featuredImage.url)}
              alt=""
              fill
              sizes="(max-width: 500px) 140px, 160px"
              className="object-contain mix-blend-multiply motion-safe:transition-transform motion-safe:group-hover:scale-105"
            />
          ) : (
            <span className="grid h-full place-items-center text-12 text-slateblue">Hevoluta</span>
          )}
        </div>
        <h4
          className="mb-1.5 mt-3 line-clamp-3 text-13 font-semibold leading-snug tracking-[-0.01em] group-hover:text-ocean sm:text-[14px]"
          title={title}
        >
          {title}
        </h4>
        {variants.length === 1 && selected.title !== DEFAULT_OPTION && (
          <span className="mb-1 text-12 text-slateblue">{selected.title}</span>
        )}
      </Link>
      <div className="flex min-h-[36px] flex-wrap items-center justify-between gap-x-1 gap-y-1">
        <div
          className="flex flex-wrap items-baseline gap-x-1 text-13 font-semibold tabular-nums"
          aria-live="polite"
        >
          {!selected && <span>Da</span>}
          <Price {...price} />
          {compareAtPrice && (
            <Price
              {...compareAtPrice}
              className="text-12 font-normal text-slateblue line-through"
            />
          )}
        </div>
        {variants.length > 1 && (
          <div className="relative max-w-full">
            <select
              className="h-9 max-w-full appearance-none rounded-lg border border-line bg-white pl-2 pr-5 text-12 font-medium hover:border-ocean"
              aria-label={`Formato di ${title}`}
              value={selectedId}
              onChange={(event) => setSelectedId(event.target.value)}
              disabled={Boolean(pending)}
            >
              <option value="" disabled>
                Formato
              </option>
              {variants.map((variant) => (
                <option key={variant.id} value={variant.id}>
                  {variant.title}
                </option>
              ))}
            </select>
            <ChevronDownIcon className="pointer-events-none absolute right-1.5 top-1/2 h-3 w-3 -translate-y-1/2" />
          </div>
        )}
      </div>
      <button
        type="button"
        aria-label={`Aggiungi ${title}`}
        disabled={!selected || Boolean(pending)}
        onClick={() => onAdd(selected.id)}
        className="mt-2 flex h-10 w-full items-center justify-center gap-1.5 rounded-full border border-ocean text-13 font-semibold text-ocean transition-colors enabled:hover:bg-ocean enabled:hover:text-white"
      >
        {pending === selected?.id ? (
          'Aggiunta…'
        ) : (
          <>
            <PlusIcon className="h-4 w-4" />
            Aggiungi
          </>
        )}
      </button>
    </article>
  );
}

export default function Recommendations(actions: Actions) {
  const [products, setProducts] = useState<CartSuggestion[]>([]);
  const list = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 6500);
    async function load() {
      try {
        const response = await fetch('/api/cart/recommendations', {
          cache: 'no-store',
          signal: controller.signal
        });
        if (!response.ok) return;
        const { products } = await response.json();
        if (!controller.signal.aborted && Array.isArray(products)) setProducts(products);
      } catch {
        // Suggestions are optional. Keep the drawer and checkout usable on slow connections.
      } finally {
        window.clearTimeout(timeout);
      }
    }
    const frame = window.requestAnimationFrame(load);
    return () => {
      window.cancelAnimationFrame(frame);
      controller.abort();
      window.clearTimeout(timeout);
    };
  }, []);

  if (!products.length) return null;
  const hasMore = products.length > 2;
  const stride = () => list.current.clientWidth / 2;

  return (
    <section
      aria-labelledby="cart-suggestions"
      className="px-[var(--gutter)] pb-5 pt-[var(--item-space)]"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 id="cart-suggestions" className="text-17 font-semibold tracking-[-0.025em] sm:text-20">
          Completa la tua routine
        </h3>
        {hasMore && (
          <div className="flex shrink-0 gap-1.5">
            {[-1, 1].map((direction) => {
              const back = direction < 0;
              const Icon = back ? ArrowLeftIcon : ArrowRightIcon;
              return (
                <button
                  key={direction}
                  aria-label={back ? 'Suggerimento precedente' : 'Suggerimento successivo'}
                  type="button"
                  disabled={back ? index <= 0 : index >= products.length - 2}
                  className="grid h-9 w-9 place-items-center rounded-full border border-line enabled:hover:bg-mist"
                  onClick={() => list.current.scrollBy({ left: direction * stride() })}
                >
                  <Icon className="h-4 w-4" />
                </button>
              );
            })}
          </div>
        )}
      </div>
      <div
        ref={list}
        onScroll={(event) => setIndex(Math.round(event.currentTarget.scrollLeft / stride()))}
        className="-m-1.5 flex snap-x snap-mandatory scroll-px-1.5 gap-3 overflow-x-auto overscroll-x-contain p-1.5 [scrollbar-width:none] motion-safe:scroll-smooth [&::-webkit-scrollbar]:hidden"
      >
        {products.map((product) => (
          <Suggestion key={product.id} product={product} {...actions} />
        ))}
      </div>
    </section>
  );
}
