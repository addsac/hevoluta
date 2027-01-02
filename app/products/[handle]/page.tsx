import ProductAccordion from 'components/product/product-accordion';
import { Gallery } from 'components/product/gallery';
import { ProductDescription } from 'components/product/product-description';
import ProductDetails from 'components/product/product-details';
import ProductReviews from 'components/product/product-reviews';
import ProductStars from 'components/product/product-stars';
import ProductRows from 'components/ui/product/product-rows';
import { HIDDEN_PRODUCT_TAG } from 'lib/constants';
import { getProduct, getProductRecommendations } from 'lib/shopify';
import { Review } from 'lib/judgeme/types';
import { Image, Product } from 'lib/shopify/types';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';

export async function generateMetadata({
  params
}: {
  params: { handle: string };
}): Promise<Metadata> {
  const product = await getProduct(params.handle);

  if (!product) return { title: 'Prodotto non disponibile', robots: { index: false } };

  const { url, width, height, altText: alt } = product?.featuredImage || {};
  const indexable = !product?.tags.includes(HIDDEN_PRODUCT_TAG);

  return {
    title: `Hevoluta – ${product?.seo.title || product?.title}`,
    description: product?.seo.description || product?.description,
    robots: {
      index: indexable,
      follow: indexable,
      googleBot: {
        index: indexable,
        follow: indexable
      }
    },
    openGraph: url
      ? {
          images: [
            {
              url,
              width,
              height,
              alt
            }
          ]
        }
      : null
  };
}

export default async function ProductPage({ params }: { params: { handle: string } }) {
  const product = await getProduct(params.handle);

  if (!product) return ErrorPage();

  const reviews = loadReviews(product.id);
  const { metafields, ...summary } = product;

  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product?.title,
    description: product.description.slice(0, 200),
    image: product?.featuredImage?.url,
    offers: {
      '@type': 'AggregateOffer',
      availability: product?.availableForSale
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
      priceCurrency: product?.priceRange.minVariantPrice.currencyCode,
      highPrice: product?.priceRange.maxVariantPrice.amount,
      lowPrice: product?.priceRange.minVariantPrice.amount
    }
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(productJsonLd)
        }}
      />

      <div className="grid grid-cols-1 items-start gap-8 px-[5vw] py-8 lg:grid-cols-2 lg:gap-[4vw] lg:py-[4vw]">
        {/* photos */}
        <Suspense fallback={null}>
          <Gallery
            images={product.images.map((image: Image) => ({
              src: image.url,
              altText: image.altText
            }))}
          />
        </Suspense>

        <Suspense fallback={null}>
          <ProductDescription
            product={summary}
            accordion={<ProductAccordion metafields={metafields} />}
          >
            <Suspense fallback={null}>
              <ReviewSummary reviews={reviews} />
            </Suspense>
          </ProductDescription>
        </Suspense>
      </div>

      <ProductDetails story={metafields.find((field) => field?.key === 'storia')?.value} />

      <Suspense fallback={null}>
        <Reviews product={summary} reviews={reviews} />
      </Suspense>

      <Suspense fallback={null}>
        <RelatedProducts id={product.id} />
      </Suspense>
    </>
  );
}

// Both sections share one request. A slow review service must not hold up the gallery or checkout.
type ReviewsData = { reviews: Review[]; bottomline?: { average_score?: number } };

async function loadReviews(id: string): Promise<ReviewsData | null> {
  const productId = id.split('/').pop();
  const url = `https://api-cdn.yotpo.com/v1/widget/${process.env.YOTPO_APP_KEY}/products/${productId}/reviews.json?per_page=100&page=1&direction=asc`;
  try {
    const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(5000) });
    if (!response.ok) return null;
    const { response: data } = await response.json();
    return Array.isArray(data?.reviews) ? data : null;
  } catch {
    return null;
  }
}

async function ReviewSummary({ reviews }: { reviews: Promise<ReviewsData | null> }) {
  const data = await reviews;
  if (!data?.reviews.length) return null;
  return (
    <a href="#reviews-wrapper" className="flex items-center gap-2.5 py-2 hover:underline">
      <span className="flex">
        <ProductStars averageScore={Number(data.bottomline?.average_score)} />
      </span>
      Leggi {data.reviews.length} recensioni
    </a>
  );
}

async function Reviews({
  product,
  reviews
}: {
  product: Product;
  reviews: Promise<ReviewsData | null>;
}) {
  const data = await reviews;
  if (!data) return null;
  return <ProductReviews product={product} reviews={data.reviews} />;
}

async function RelatedProducts({ id }: { id: string }) {
  const relatedProducts = await getProductRecommendations(id);
  if (!relatedProducts.length) return null;
  return (
    <section className="px-[5vw] py-14 lg:py-[5vw]">
      <h2 className="section-heading mb-8">Prodotti correlati</h2>
      <ProductRows items={relatedProducts.slice(0, 4)} />
      <div className="mt-10 text-center">
        <Link href="/search" className="button-secondary-base">
          Vedi tutti i prodotti
        </Link>
      </div>
    </section>
  );
}

const ErrorPage = () => {
  return (
    <>
      <div className="mb-10 mt-24 flex w-screen flex-col items-center justify-center gap-8 px-5 text-center">
        <p className="text-title-4">Questo prodotto non è più disponibile</p>
        <p>Ritorna alla lista di prodotti per vedere quelli esistenti.</p>
      </div>
      <Suspense fallback={null}>
        <div className="flex w-screen justify-center">
          <Link href="/search">
            <button className="button-primary-base">Torna ai prodotti</button>
          </Link>
        </div>
      </Suspense>
    </>
  );
};
