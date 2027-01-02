'use client';

import { PlusIcon } from '@heroicons/react/24/outline';
import { productImageLoader } from 'components/product/image-loader';
import Price from 'components/price';
import { Product } from 'lib/shopify/types';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';

const QuickShop = dynamic(() => import('./quick-shop'));

export default function ProductCard({
  item,
  displayTitle,
  step
}: {
  item: Product;
  displayTitle?: string;
  step?: string;
}) {
  const [isOpen, setOpen] = useState(false);
  const [preview, setPreview] = useState(false);
  const [image, alternate] = item.images;
  const price = item.priceRange.minVariantPrice;
  const compareAtPrice = item.variants.find((variant) => variant.price.amount === price.amount)
    ?.compareAtPrice;
  const hasDiscount = Number(compareAtPrice?.amount) > Number(price.amount);
  const collections = item.collections?.edges.map(({ node }) => node.title).join(' · ');

  return (
    <article className="relative min-w-0">
      <Link
        href={`/products/${item.handle}`}
        className="group flex h-full flex-col items-start"
        prefetch={false}
        onPointerEnter={(event) => {
          if (event.pointerType === 'mouse') setPreview(true);
        }}
      >
        <div className="relative mb-4 aspect-square w-full overflow-hidden bg-gradient-to-br from-[#f7fbfd] to-[#e9f3f8]">
          {image ? (
            <Image
              src={image.url}
              loader={productImageLoader(image.url)}
              alt={image.altText || item.title}
              fill
              sizes="(min-width: 1024px) 23vw, 46vw"
              className="object-contain mix-blend-multiply"
            />
          ) : (
            <span className="grid h-full place-items-center text-13 text-slateblue">
              Foto non disponibile
            </span>
          )}
          {preview && alternate && (
            <Image
              src={alternate.url}
              loader={productImageLoader(alternate.url)}
              alt=""
              fill
              sizes="(min-width: 1024px) 23vw, 46vw"
              className="bg-[#f3f8fa] object-contain opacity-0 transition-opacity group-hover:opacity-100"
            />
          )}
          {!item.availableForSale && (
            <span className="absolute left-3 top-3 bg-white px-2 py-1 text-12 font-semibold">
              Esaurito
            </span>
          )}
        </div>
        {step ? (
          <p className="mb-1.5 text-12 font-bold text-ocean sm:text-[14px]">{step}</p>
        ) : collections ? (
          <p className="mb-1.5 line-clamp-1 text-12 text-slateblue">{collections}</p>
        ) : null}
        <h3 className="mb-3 text-[14px] font-semibold leading-snug tracking-[-0.015em] group-hover:text-ocean sm:text-17">
          {displayTitle ?? item.title}
        </h3>
        <div className="mt-auto flex flex-wrap items-baseline gap-2 text-[14px] font-medium">
          {Number(item.priceRange.maxVariantPrice.amount) > Number(price.amount) && <span>Da</span>}
          {hasDiscount && <Price {...compareAtPrice} className="text-slateblue line-through" />}
          <Price {...price} className={hasDiscount ? 'text-ocean' : undefined} />
        </div>
      </Link>
      <div className="pointer-events-none absolute inset-x-0 top-0 flex aspect-square items-end justify-end p-2 sm:p-4">
        <button
          type="button"
          className="pointer-events-auto grid h-10 w-10 place-items-center rounded-full border border-line bg-white transition-colors hover:bg-ink hover:text-white sm:h-11 sm:w-11"
          aria-label={`Acquisto rapido di ${item.title}`}
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
        >
          <PlusIcon className="h-5 w-5" />
        </button>
      </div>
      {isOpen && <QuickShop item={item} onClose={() => setOpen(false)} />}
    </article>
  );
}
