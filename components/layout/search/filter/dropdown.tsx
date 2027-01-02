'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { ChevronDownIcon } from '@heroicons/react/24/outline';
import type { ListItem } from '.';
import { FilterItem } from './item';

export default function FilterItemDropdown({ list }: { list: ListItem[] }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const active =
    list.find((item) =>
      'path' in item ? pathname === item.path : searchParams.get('sort') === item.slug
    )?.title ?? list[0]?.title;
  const [openSelect, setOpenSelect] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setOpenSelect(false);
      }
    };

    window.addEventListener('click', handleClickOutside);
    return () => window.removeEventListener('click', handleClickOutside);
  }, []);

  return (
    <div
      className="relative w-full lg:w-[280px]"
      ref={ref}
      onKeyDown={(event) => {
        if (event.key === 'Escape') setOpenSelect(false);
      }}
    >
      <button
        type="button"
        aria-expanded={openSelect}
        onClick={() => setOpenSelect(!openSelect)}
        className="drop-base flex w-full items-center justify-between"
      >
        <span className="truncate">{active}</span>
        <ChevronDownIcon className="mr-3 h-4 shrink-0" />
      </button>
      {openSelect && (
        <ul
          onClick={() => setOpenSelect(false)}
          className="absolute z-10 mt-2 max-h-80 w-full overflow-y-auto border border-line bg-white p-4 shadow-md"
        >
          {list.map((item, index) => (
            <FilterItem key={item.title} item={item} index={index} />
          ))}
        </ul>
      )}
    </div>
  );
}
