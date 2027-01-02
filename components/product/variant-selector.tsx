'use client';

import clsx from 'clsx';
import type { ProductOption, ProductVariant } from 'lib/shopify/types';
import type { useProductSelection } from './use-product-selection';

export function VariantSelector({
  options,
  variants,
  params,
  select
}: ReturnType<typeof useProductSelection> & {
  options: ProductOption[];
  variants: ProductVariant[];
}) {
  if (!options.length || (options.length === 1 && options[0].values.length === 1)) {
    return null;
  }

  return options.map((option) => (
    <dl key={option.id} className="w-full">
      <dt className="mb-3 text-[14px] font-semibold">
        {option.name.toLowerCase() === 'size' ? 'Formato' : option.name}
      </dt>
      <dd className="flex items-center justify-center gap-2.5">
        {option.values.map((value) => {
          const key = option.name.toLowerCase();
          const isActive = params.get(key) === value;

          // Check this value against the other valid product choices, ignoring unrelated URL params.
          const isAvailableForSale = variants.some(
            (variant) =>
              variant.availableForSale &&
              variant.selectedOptions.every((choice) => {
                if (choice.name === option.name) return choice.value === value;
                const current = params.get(choice.name.toLowerCase());
                const other = options.find((item) => item.name === choice.name);
                return !current || !other?.values.includes(current) || choice.value === current;
              })
          );

          return (
            <button
              type="button"
              key={value}
              aria-pressed={isActive}
              disabled={!isAvailableForSale}
              onClick={() => select(key, value)}
              title={`${option.name} ${value}${!isAvailableForSale ? ' (Esaurito)' : ''}`}
              className={clsx(
                'button-no-scale flex w-full items-center justify-center gap-2.5 rounded-full border px-2.5 py-3 transition-colors',
                {
                  'border-ocean bg-mist text-ocean': isActive,
                  'border-line hover:border-ocean': !isActive,
                  'cursor-not-allowed': !isAvailableForSale
                }
              )}
            >
              <span
                className={clsx('h-1.5 w-1.5 rounded-full', isActive ? 'bg-ocean' : 'bg-ink/20')}
              />
              {value}
            </button>
          );
        })}
      </dd>
    </dl>
  ));
}
