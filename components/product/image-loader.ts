import type { ImageLoaderProps } from 'next/image';

function resizeShopifyImage({ src, width }: ImageLoaderProps) {
  const url = new URL(src);
  url.searchParams.set('width', String(width));
  return url.href;
}

// Keep Next's responsive srcset, but let Shopify resize its own product assets at the edge.
export function productImageLoader(src: string) {
  return src.startsWith('https://cdn.shopify.com/s/files/') ? resizeShopifyImage : undefined;
}
