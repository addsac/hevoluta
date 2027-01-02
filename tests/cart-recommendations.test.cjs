// Run with node --test tests/cart-recommendations.test.cjs. No Shopify credentials required.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const { compileFunction } = require('node:vm');
const ts = require('typescript');

const hidden = 'nextjs-frontend-hidden';
const filename = require.resolve('../lib/shopify/cart-recommendations.ts');
const { outputText } = ts.transpileModule(readFileSync(filename, 'utf8'), {
  fileName: filename,
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
});
const load = compileFunction(outputText, ['exports', 'require'], { filename });

function fakeShopify(ids, matches = {}, hasNextPage = false) {
  const calls = [];
  const cart = ids && {
    lines: {
      nodes: ids.map((id) => ({ merchandise: { product: { id } } })),
      pageInfo: { hasNextPage }
    },
    cost: { totalAmount: { currencyCode: 'EUR' } }
  };
  const shopifyFetch = async (request) => {
    calls.push(request);
    assert.equal(request.cache, 'no-store');
    return { body: { data: calls.length === 1 ? { cart } : matches } };
  };
  const api = {};
  load(api, (name) => {
    if (name === './index') return { shopifyFetch };
    if (name === 'lib/constants') return { HIDDEN_PRODUCT_TAG: hidden };
    if (name === './fragments/image') return { default: 'fragment image on Image { url }' };
    throw new Error(name);
  });
  return { calls, suggest: () => api.getCartRecommendations('cart-key') };
}

function variant(id, overrides = {}) {
  return {
    id,
    title: '30 ml',
    price: { amount: '20.00', currencyCode: 'EUR' },
    availableForSale: true,
    currentlyNotInStock: false,
    quantityRule: { minimum: 1, maximum: null, increment: 1 },
    ...overrides
  };
}

function product(id, overrides = {}) {
  return {
    id,
    title: 'Prodotto ' + id,
    handle: id,
    tags: [],
    availableForSale: true,
    variants: { nodes: [variant(id + '-30')] },
    ...overrides
  };
}

test('do not ask Shopify for recommendations on empty, expired or incomplete carts', async () => {
  for (const [ids, partial] of [
    [[], false],
    [null, false],
    [[null], false],
    [['a'], true]
  ]) {
    const { calls, suggest } = fakeShopify(ids, {}, partial);
    assert.deepEqual(await suggest(), []);
    assert.equal(calls.length, 1);
  }
});

test('one batch, one slot per source per round and curated suggestions before related ones', async () => {
  const { calls, suggest } = fakeShopify(['a', 'a', 'b', 'c', 'd', 'e'], {
    complementary0: [product('a'), product('f'), product('h')],
    complementary1: [product('f'), product('e'), product('g')],
    related0: [product('g'), product('i')],
    related1: [product('j')]
  });
  const result = await suggest();
  assert.deepEqual(
    result.map((item) => item.id),
    ['f', 'g', 'h', 'i']
  );
  assert.equal(calls.length, 2);
  assert.deepEqual(calls[0].variables, { cartId: 'cart-key' });
  assert.deepEqual(calls[1].variables, { id0: 'a', id1: 'b', id2: 'c', id3: 'd' });
  assert.doesNotMatch(calls[1].query, /cart-key/);
});

test('keep only one-off purchasable variants, with valid current prices in the cart currency', async () => {
  const { suggest } = fakeShopify(['a'], {
    complementary0: null,
    related0: [
      product('hidden', { tags: [hidden] }),
      product('sold-out', { availableForSale: false }),
      product('subscription', { requiresSellingPlan: true }),
      product('invalid', { variants: null }),
      product('unavailable', {
        variants: { nodes: [variant('sold', { availableForSale: false })] }
      }),
      product('b', {
        variants: {
          nodes: [
            variant('preorder', { currentlyNotInStock: true }),
            variant('bulk', { quantityRule: { minimum: 2, maximum: null, increment: 1 } }),
            variant('packs', { quantityRule: { minimum: 1, maximum: 6, increment: 2 } }),
            variant('usd', { price: { amount: '3', currencyCode: 'USD' } }),
            variant('invalid', { price: { amount: '', currencyCode: 'EUR' } }),
            variant('small', { compareAtPrice: { amount: '25', currencyCode: 'EUR' } }),
            variant('large', { title: '50 ml' })
          ]
        }
      })
    ]
  });
  const result = await suggest();
  assert.deepEqual(
    result.map((item) => item.id),
    ['b']
  );
  assert.deepEqual(
    result[0].variants.map((v) => v.id),
    ['small', 'large']
  );
  assert.equal(result[0].variants[0].compareAtPrice.amount, '25');
  assert.equal(result[0].variants[1].compareAtPrice, null);
  assert.equal('quantityRule' in result[0].variants[0], false);
});
