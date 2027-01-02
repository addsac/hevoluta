import { HIDDEN_PRODUCT_TAG } from 'lib/constants';
import { shopifyFetch } from './index';
import imageFragment from './fragments/image';
import type { Image, Money } from './types';

export type CartSuggestion = {
  id: string;
  handle: string;
  title: string;
  featuredImage: Image | null;
  variants: {
    id: string;
    title: string;
    price: Money;
    compareAtPrice: Money | null;
  }[];
};

type CartSources = {
  variables: { cartId: string };
  data: {
    cart: {
      cost: { totalAmount: { currencyCode: string } };
      lines: {
        nodes: { merchandise: { product: { id: string } } }[];
        pageInfo: { hasNextPage: boolean };
      };
    } | null;
  };
};

type Candidate = Omit<CartSuggestion, 'variants'> & {
  tags: string[];
  availableForSale: boolean;
  requiresSellingPlan: boolean;
  variants: {
    nodes: (CartSuggestion['variants'][number] & {
      availableForSale: boolean;
      currentlyNotInStock: boolean;
      quantityRule: { minimum: number; maximum: number | null; increment: number };
    })[];
  };
};

type CartRecommendations = {
  variables: Record<string, string>;
  data: Record<string, Candidate[] | null>;
};

const sourcesQuery = /* GraphQL */ `
  query CartRecommendationSources($cartId: ID!) {
    cart(id: $cartId) {
      cost {
        totalAmount {
          currencyCode
        }
      }
      lines(first: 250) {
        nodes {
          merchandise {
            ... on ProductVariant {
              product {
                id
              }
            }
          }
        }
        pageInfo {
          hasNextPage
        }
      }
    }
  }
`;

const limit = 4;

// Only numeric indexes are interpolated. The IDs from the cart are passed as variables.
function recommendationsQuery(sources: string[]) {
  return /* GraphQL */ `
    query CartRecommendations(${sources.map((_, i) => `$id${i}: ID!`).join(', ')}) {
      ${sources
        .map(
          (_, i) => `
        complementary${i}: productRecommendations(productId: $id${i}, intent: COMPLEMENTARY) { ...suggestion }
        related${i}: productRecommendations(productId: $id${i}, intent: RELATED) { ...suggestion }
      `
        )
        .join('\n')}
    }
    fragment suggestion on Product {
      id
      title
      handle
      tags
      availableForSale
      requiresSellingPlan
      featuredImage { ...image }
      variants(first: 12) {
        nodes {
          id
          title
          availableForSale
          currentlyNotInStock
          quantityRule { minimum maximum increment }
          price { amount currencyCode }
          compareAtPrice { amount currencyCode }
        }
      }
    }
    ${imageFragment}
  `;
}

function validPrice(price: Money | null, currency: string) {
  return (
    price?.currencyCode === currency &&
    typeof price.amount === 'string' &&
    /^\d+(?:\.\d+)?$/.test(price.amount) &&
    Number.isFinite(Number(price.amount))
  );
}

function suggestion(product: Candidate, currency: string): CartSuggestion | null {
  if (
    !product?.availableForSale ||
    product.requiresSellingPlan ||
    !product.id ||
    !product.title?.trim() ||
    !product.handle?.trim() ||
    !Array.isArray(product.variants?.nodes) ||
    !Array.isArray(product.tags) ||
    product.tags.includes(HIDDEN_PRODUCT_TAG)
  )
    return null;

  const variants = product.variants.nodes
    .filter((variant) => {
      const rule = variant?.quantityRule;
      return (
        variant?.availableForSale &&
        !variant.currentlyNotInStock &&
        variant.id &&
        variant.title?.trim() &&
        validPrice(variant.price, currency) &&
        rule?.minimum === 1 &&
        rule.increment === 1 &&
        (rule.maximum === null || rule.maximum >= 1)
      );
    })
    .map(({ id, title, price, compareAtPrice }) => ({
      id,
      title,
      price,
      compareAtPrice:
        validPrice(compareAtPrice, currency) && Number(compareAtPrice.amount) > Number(price.amount)
          ? compareAtPrice
          : null
    }));

  if (!variants.length) return null;
  const { id, title, handle, featuredImage } = product;
  return { id, title, handle, featuredImage: featuredImage ?? null, variants };
}

export async function getCartRecommendations(cartId: string): Promise<CartSuggestion[]> {
  const { body } = await shopifyFetch<CartSources>({
    query: sourcesQuery,
    variables: { cartId },
    cache: 'no-store'
  });
  const cart = body.data.cart;
  // Never suggest a duplicate when the complete cart cannot be checked.
  if (!cart?.lines.nodes.length || cart.lines.pageInfo.hasNextPage) return [];
  const currency = cart.cost.totalAmount.currencyCode;
  if (!currency) return [];
  const ids = cart.lines.nodes.map(({ merchandise }) => merchandise?.product?.id);
  if (ids.some((id) => !id)) return [];
  const excluded = new Set(ids);
  const sources = Array.from(excluded).slice(0, limit);
  const {
    body: { data }
  } = await shopifyFetch<CartRecommendations>({
    query: recommendationsQuery(sources),
    variables: Object.fromEntries(sources.map((id, i) => [`id${i}`, id])),
    cache: 'no-store'
  });

  const results: CartSuggestion[] = [];
  // Respect curated pairings first. Give each source one slot per round, skipping duplicates.
  for (const intent of ['complementary', 'related']) {
    const queues = sources.map((_, i) => (data[intent + i] ?? []).slice());
    while (queues.some((queue) => queue.length)) {
      for (const queue of queues) {
        while (queue.length) {
          const product = queue.shift();
          if (!product || excluded.has(product.id)) continue;
          const item = suggestion(product, currency);
          if (!item) continue;
          excluded.add(item.id);
          results.push(item);
          if (results.length === limit) return results;
          break;
        }
      }
    }
  }
  return results;
}
