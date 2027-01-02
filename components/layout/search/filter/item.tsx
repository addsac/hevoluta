'use client';

import clsx from 'clsx';
import { SortFilterItem } from 'lib/constants';
import { createUrl } from 'lib/utils';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import type { ListItem, PathFilterItem } from '.';

function PathFilterItem({ item, index }: { item: PathFilterItem; index: number }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const active = pathname === item.path;
  const newParams = new URLSearchParams(searchParams.toString());
  const DynamicTag = active ? 'p' : Link;

  newParams.delete('q');

  return (
    <li className={`${index !== 0 ? 'mt-2.5' : ''} flex text-ink`} key={item.title}>
      <DynamicTag
        href={createUrl(item.path, newParams)}
        className={clsx('text-sm w-full underline-offset-4 hover:text-ocean hover:underline', {
          'underline underline-offset-4': active
        })}
      >
        {item.title}
      </DynamicTag>
    </li>
  );
}

function SortFilterItem({ item, index }: { item: SortFilterItem; index: number }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const active = searchParams.get('sort') === item.slug;
  const q = searchParams.get('q');
  const href = createUrl(
    pathname,
    new URLSearchParams({
      ...(q && { q }),
      ...(item.slug && item.slug.length && { sort: item.slug })
    })
  );
  const DynamicTag = active ? 'p' : Link;

  return (
    <li className={`${index !== 0 ? 'mt-2.5' : ''} text-sm flex text-ink`} key={item.title}>
      <DynamicTag
        prefetch={!active ? false : undefined}
        href={href}
        className={clsx('w-full hover:underline hover:underline-offset-4', {
          'underline underline-offset-4': active
        })}
      >
        {item.title}
      </DynamicTag>
    </li>
  );
}

export function FilterItem({ item, index }: { item: ListItem; index: number }) {
  return 'path' in item ? (
    <PathFilterItem item={item} index={index} />
  ) : (
    <SortFilterItem item={item} index={index} />
  );
}
