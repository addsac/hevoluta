import { ArrowRightIcon, ArrowUpRightIcon } from '@heroicons/react/24/outline';
import HeroSectionAnimated from 'components/ui/hero-section-animated';
import HomeSelection from 'components/ui/product/home-selection';
import ProductRowsSkeleton from 'components/ui/product/product-rows-skeleton';
import { getArticles, getHomeProducts } from 'lib/shopify';
import Image from 'next/image';
import Link from 'next/link';
import { Suspense } from 'react';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: { absolute: 'Hevoluta | Cosmetica funzionale italiana' },
  description:
    'Scopri la cosmetica funzionale di Hevoluta. Formule studiate e prodotte in Italia per prenderti cura della tua pelle a ogni età.',
  openGraph: { type: 'website' }
};

export default function HomePage() {
  return (
    <>
      <HeroSectionAnimated />
      <section className="px-[5vw] py-12 lg:py-[4vw]" aria-labelledby="products">
        <Suspense
          fallback={
            <>
              <h2
                className="section-heading mb-6 min-h-[104px] lg:mb-9 lg:min-h-[50px]"
                id="products"
              >
                La tua routine
              </h2>
              <ProductRowsSkeleton />
            </>
          }
        >
          <Products />
        </Suspense>
      </section>
      <section className="grid bg-mist lg:grid-cols-2" aria-labelledby="vision">
        <div className="relative aspect-[1.4] lg:aspect-auto">
          <Image
            src="/img/background/background-1.jpg"
            alt="Due donne di generazioni diverse, fianco a fianco"
            fill
            sizes="(min-width: 1024px) 90vw, 170vw"
            className="object-cover"
          />
        </div>
        <div className="px-[5vw] py-12 lg:py-[5vw]">
          <p className="eyebrow">La nostra visione</p>
          <h2 className="section-heading mt-6" id="vision">
            Semina la bellezza,
            <br />
            <span className="text-ocean">raccogli la salute.</span>
          </h2>
          <p className="mt-6 max-w-xl text-17 leading-relaxed text-slateblue">
            Moira ha chiamato <strong className="font-semibold text-ink">Bellessere</strong> il
            legame tra bellezza, benessere e salute. È l’idea da cui nasce Hevoluta. Per ogni
            formula partiamo da un’esigenza della pelle, studiamo gli attivi e produciamo in piccoli
            lotti in Italia.
          </p>
          <Link href="/manifesto" className="section-link mt-7">
            I 17 principi del Manifesto <ArrowRightIcon className="h-5 w-5" />
          </Link>
          <div className="mt-9 border-t border-ink/[0.15] pt-5">
            <Link href="/about" className="inline-flex items-center gap-4 hover:text-ocean">
              <Image
                src="/img/home/moira-bonaldo.webp"
                unoptimized
                width={64}
                height={84}
                alt=""
                className="h-16 w-16 rounded-full object-cover object-top"
              />
              <div>
                <p className="flex items-center gap-2 font-semibold">
                  Moira Bonaldo <ArrowUpRightIcon className="h-4 w-4" />
                </p>
                <p className="text-[14px] text-slateblue">Fondatrice di Hevoluta</p>
              </div>
            </Link>
          </div>
        </div>
      </section>
      <Suspense fallback={null}>
        <Journal />
      </Suspense>
    </>
  );
}

async function Products() {
  const { bestSellers, routine } = await getHomeProducts();
  if (!bestSellers.length) {
    return (
      <Link id="products" className="button-secondary-base" href="/search">
        Esplora il catalogo
      </Link>
    );
  }
  return <HomeSelection bestSellers={bestSellers} routine={routine} />;
}

async function Journal() {
  const { edges } = await getArticles({
    first: 3,
    title: `title:${process.env.BLOG_TITLE}`,
    sortKey: 'PUBLISHED_AT',
    reverse: true
  });
  if (!edges.length) return null;
  return (
    <section aria-labelledby="journal" className="px-[5vw] pt-14 lg:pt-[6vw]">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-5 lg:mb-10">
        <h2 className="section-heading" id="journal">
          Conoscere la pelle
        </h2>
        <Link href="/blog" className="section-link">
          Vai al blog <ArrowRightIcon className="h-5 w-5" />
        </Link>
      </div>
      <div className="grid gap-8 md:grid-cols-3 md:gap-5">
        {edges.map((article) => (
          <Link
            key={article.id}
            href={`/blog/${article.handle}/${article.id.split('/').pop()}`}
            className="group"
          >
            <div className="relative aspect-[1.55] overflow-hidden bg-mist">
              <Image
                src={article.image?.url || '/img/about/about-2.jpg'}
                alt=""
                fill
                sizes="(min-width: 768px) 30vw, 90vw"
                className="object-cover motion-safe:transition-transform motion-safe:group-hover:scale-105"
              />
            </div>
            <h3 className="text-title-5 mt-5 flex items-start justify-between gap-6 group-hover:text-ocean">
              {article.title}
              <ArrowUpRightIcon className="mt-1 h-5 w-5 shrink-0" />
            </h3>
          </Link>
        ))}
      </div>
    </section>
  );
}
