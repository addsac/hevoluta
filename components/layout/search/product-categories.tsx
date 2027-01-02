'use client';

import clsx from 'clsx';
import { Collection } from 'lib/shopify/types';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';

export default function ProductCategories({ collections }: { collections: Collection[] }) {
  const pathname = usePathname();
  const sort = useSearchParams().get('sort');
  if (collections.length < 2) return <div className="hidden lg:block" />;

  return (
    <nav aria-label="Categorie" className="hidden flex-wrap gap-2 lg:flex">
      {collections.map(({ handle, title, path }) => {
        const active = pathname === path;
        return (
          <Link
            key={handle}
            href={sort ? { pathname: path, query: { sort } } : path}
            aria-current={active ? 'page' : undefined}
            prefetch={false}
            className={clsx(
              'shrink-0 rounded-full border px-5 py-3 text-[14px] font-medium focus-visible:-outline-offset-4',
              active ? 'border-ocean bg-mist text-ocean' : 'border-line hover:border-ocean'
            )}
          >
            {title}
          </Link>
        );
      })}
    </nav>
  );
}
