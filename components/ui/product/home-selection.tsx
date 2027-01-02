'use client';

import {
  ArrowRightIcon,
  ChevronDownIcon,
  HeartIcon,
  MoonIcon,
  SunIcon
} from '@heroicons/react/24/outline';
import { HOME_PRODUCT_HANDLES as handles } from 'lib/constants';
import type { Product } from 'lib/shopify/types';
import Link from 'next/link';
import { useState } from 'react';
import ProductCard from './product-card';

const selections: {
  title: string;
  icon: typeof HeartIcon;
  steps: [string, string][];
}[] = [
  { title: 'I più amati', icon: HeartIcon, steps: [] },
  {
    title: 'Mattina',
    icon: SunIcon,
    steps: [
      [handles.cleanser, 'Detergi'],
      [handles.vitaminC, 'Nebulizza'],
      [handles.serum, 'Idrata'],
      [handles.dayCream, 'Proteggi']
    ]
  },
  {
    title: 'Sera',
    icon: MoonIcon,
    steps: [
      [handles.oil, 'Strucca'],
      [handles.cleanser, 'Detergi'],
      [handles.serum, 'Idrata'],
      [handles.nightCream, 'Applica la crema']
    ]
  }
];

// Keep the full catalogue titles in quick shop and on the product pages.
const shortTitles: Record<string, string> = {
  [handles.dayCream]: 'Crema Viso Protettiva Anti Luce Blu',
  [handles.serum]: 'Hevoluronic Peptide',
  [handles.nightCream]: 'Crema Notte Radioso Risveglio',
  [handles.vitaminC]: 'Hevolutamina C Advanced Radiance Spray',
  [handles.cleanser]: 'Mousse Detergente Viso',
  [handles.oil]: 'Olio Viso Struccante',
  'hevolurose-spray': 'Hevolurose Spray',
  'sb-secret-beauty-cream': 'SB Secret Beauty Cream',
  'reset-eyes': 'Reset Eyes',
  'hevolurose-spray-100-ml-hevolurose-spray-ricarica': 'Hevolurose Spray con ricarica'
};

export default function HomeSelection({
  bestSellers,
  routine
}: {
  bestSellers: Product[];
  routine: Product[];
}) {
  const [selected, setSelected] = useState(selections[0].title);
  const [expanded, setExpanded] = useState(false);
  const byHandle = new Map(routine.map((product) => [product.handle, product]));
  // Only offer complete routines if a product has been retired or hidden.
  const available = selections.filter(({ steps }) =>
    steps.every(([handle]) => byHandle.has(handle))
  );
  const current = available.find((option) => option.title === selected) ?? selections[0];
  const isRoutine = current.steps.length > 0;
  const items = isRoutine
    ? current.steps.map(([handle]) => byHandle.get(handle)!)
    : expanded
    ? bestSellers
    : bestSellers.slice(0, 4);

  return (
    <>
      <div className="mb-6 grid grid-cols-[1fr_auto] items-center gap-y-5 lg:mb-9 lg:grid-cols-[1fr_auto_1fr]">
        <h2 className="section-heading" id="products">
          {available.length > 1 ? 'La tua routine' : 'I più amati'}
        </h2>
        {available.length > 1 && (
          <div
            role="group"
            aria-label="Selezione prodotti"
            className="col-span-2 row-start-2 flex w-full max-w-[28rem] rounded-full bg-mist p-1 sm:w-fit lg:col-span-1 lg:row-start-auto"
          >
            {available.map(({ title, icon: Icon }) => (
              <button
                key={title}
                type="button"
                aria-pressed={current.title === title}
                aria-controls="selection"
                onClick={() => {
                  setSelected(title);
                  setExpanded(false);
                }}
                className="flex min-h-[42px] flex-auto items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2 text-13 font-semibold text-slateblue transition-colors hover:text-ocean aria-pressed:bg-ink aria-pressed:text-white sm:gap-2 sm:px-5 sm:text-[14px]"
              >
                <Icon className="h-[18px] w-[18px] max-[365px]:hidden" />
                {title}
              </button>
            ))}
          </div>
        )}
        <Link
          href="/search"
          className="section-link justify-self-end max-[420px]:gap-1 max-[420px]:text-13 lg:col-start-3"
        >
          Tutti i prodotti <ArrowRightIcon className="h-5 w-5 max-[365px]:hidden" />
        </Link>
      </div>
      <p className="sr-only" role="status">
        {current.title}, {items.length} {isRoutine ? 'passaggi' : 'prodotti'}
      </p>
      <div
        id="selection"
        className="grid grid-cols-2 gap-x-3 gap-y-9 md:gap-x-5 lg:grid-cols-4 lg:gap-y-12"
      >
        {items.map((item, index) => (
          <ProductCard
            key={item.id}
            item={item}
            displayTitle={shortTitles[item.handle]}
            step={isRoutine ? `0${index + 1} · ${current.steps[index][1]}` : undefined}
          />
        ))}
      </div>
      {!isRoutine && bestSellers.length > 4 && (
        <div className="mt-8 flex justify-center lg:mt-10">
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls="selection"
            className="button-secondary-base !gap-3 !border-ink/30 text-[14px]"
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? 'Mostra meno' : `Mostra altri ${bestSellers.length - 4}`}
            <ChevronDownIcon className={`h-4 w-4 ${expanded ? 'rotate-180' : ''}`} />
          </button>
        </div>
      )}
    </>
  );
}
