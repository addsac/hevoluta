import FilterItemDropdown from 'components/layout/search/filter/dropdown';
import ProductCategories from 'components/layout/search/product-categories';
import ProductRowsSkeleton from 'components/ui/product/product-rows-skeleton';
import { sorting } from 'lib/constants';
import { getCollections } from 'lib/shopify';
import { Suspense } from 'react';

export const dynamic = 'force-dynamic';

export default async function SearchLayout({ children }: { children: React.ReactNode }) {
  const collections = await getCollections();

  return (
    <section className="px-[5vw] pt-10 lg:pt-16">
      <p className="eyebrow">Cosmetica funzionale italiana</p>
      <h1 className="section-heading mt-5">I nostri prodotti</h1>
      <div
        id="products-container"
        className="mb-9 mt-6 grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_auto] lg:gap-8"
      >
        <ProductCategories collections={collections} />
        <div className="flex min-w-0 flex-col gap-2 lg:hidden">
          <p className="text-13 font-semibold text-slateblue">Filtra per categoria</p>
          <FilterItemDropdown list={collections} />
        </div>
        <div className="flex flex-col gap-2">
          <p className="text-13 font-semibold text-slateblue lg:sr-only">Ordina per</p>
          <FilterItemDropdown list={sorting} />
        </div>
      </div>
      <Suspense fallback={<ProductRowsSkeleton />}>{children}</Suspense>
    </section>
  );
}
