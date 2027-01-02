// Terminal 1: node tests/fixtures/shopify.cjs
// Terminal 2: SHOPIFY_STORE_DOMAIN=fixture.invalid SHOPIFY_STOREFRONT_ACCESS_TOKEN=fixture \
//   NODE_OPTIONS=--require=./tests/fixtures/shopify.cjs NEXT_TELEMETRY_DISABLED=1 npm run dev
// Set SHOPIFY_FIXTURE_PORT in both terminals to change the loopback port.
const http = require('node:http');
const { randomUUID } = require('node:crypto');
const port = Number(process.env.SHOPIFY_FIXTURE_PORT || 4899);
const origin = `http://127.0.0.1:${port}`;

// Keep state in a separate process so Next workers and hot reloads see the same carts.
function installFetch() {
  const domain = process.env.SHOPIFY_STORE_DOMAIN?.replace(/^https:\/\//, '');
  if (!domain?.endsWith('.invalid') && domain !== 'fixture.myshopify.com') {
    throw new Error('Set SHOPIFY_STORE_DOMAIN=fixture.invalid for local tests');
  }
  const original = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    const url = new URL(input.url ?? input);
    if (url.hostname === domain && url.pathname.endsWith('/graphql.json')) {
      const body = init?.body ?? (await input.text());
      return original(`${origin}/graphql`, { method: 'POST', body, redirect: 'error' });
    }
    if (url.hostname === 'api-cdn.yotpo.com') {
      return Response.json({ response: { reviews: [], bottomline: { total_review: 0 } } });
    }
    if (['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) return original(input, init);
    throw new Error(`External fetch disabled in local tests: ${url.hostname}`);
  };
}

const money = (amount) => ({ amount: amount.toFixed(2), currencyCode: 'EUR' });
const connection = (nodes = []) => ({ edges: nodes.map((node) => ({ node })) });
const variantId = (id) => `gid://shopify/ProductVariant/${id}`;
const lineId = (id) => `gid://shopify/CartLine/${id}`;
const catalog = new Map();
const products = [];
for (const [id, title, euros, stock] of [
  ['51183821947219', 'Reset Eyes', 7, 91],
  ['56066683994451', 'Lift Up Mask', 17, 20],
  ['333', 'Crema viso', 30, 50],
  ['444', 'Siero esaurito', 40, 0],
  ['555', 'Gel detergente', 50, 3],
  ['601', 'Mousse detergente viso', 25, 30],
  ['602', 'Hevolutamina C', 45, 10],
  ['603', 'Hevoluronic Peptide', 55, 10],
  ['604', 'Hevoluta viso', 60, 10],
  ['605', 'Olio viso struccante', 28, 10],
  ['606', 'Hevoluta viso notte radioso risveglio', 68, 10]
]) {
  const price = money(euros);
  const variant = {
    __typename: 'ProductVariant',
    id: variantId(id),
    title: 'Default Title',
    price,
    compareAtPrice: null,
    selectedOptions: [{ name: 'Title', value: 'Default Title' }],
    availableForSale: stock > 0,
    currentlyNotInStock: false,
    quantityAvailable: stock,
    quantityRule: { minimum: 1, maximum: null, increment: 1 }
  };
  const variants = [variant];
  if (id === '333') {
    variant.title = '30 ml';
    variant.selectedOptions = [{ name: 'Size', value: variant.title }];
    variants.push({
      ...variant,
      id: variantId('334'),
      title: '50 ml',
      selectedOptions: [{ name: 'Size', value: '50 ml' }],
      price: money(42)
    });
  }
  const images = [0, 1, 2].map((index) => ({
    url: `/img/about/flower-${((products.length + index) % 3) + 1}.png`,
    width: 500,
    height: 500,
    altText: `${title} – foto ${index + 1}`
  }));
  const product = {
    id: `gid://shopify/Product/${id}`,
    title,
    handle: title.toLowerCase().replaceAll(' ', '-'),
    availableForSale: stock > 0,
    description: title,
    descriptionHtml: title,
    seo: { title, description: title },
    priceRange: { minVariantPrice: price, maxVariantPrice: variants.at(-1).price },
    tags: [],
    options: [
      { id: '1', name: variant.selectedOptions[0].name, values: variants.map((v) => v.title) }
    ],
    collections: connection(),
    featuredImage: images[0],
    images: connection(images),
    variants: connection(variants),
    metafields: [],
    updatedAt: '2025-01-01T00:00:00Z'
  };
  products.push(product);
  for (const item of variants) catalog.set(item.id.split('/').pop(), { ...item, product });
}

const productCards = products.map(({ description, seo, metafields, ...card }) => card);
const articles = ['Ascoltare la pelle', 'La routine del mattino', 'Il gesto della sera'].map(
  (title, index) => ({
    id: `gid://shopify/Article/${index + 1}`,
    title,
    handle: title.toLowerCase().replaceAll(' ', '-'),
    tags: ['Skincare'],
    image: { url: `/img/about/about-${index + 1}.jpg`, altText: title, width: 900, height: 600 },
    publishedAt: `2025-01-0${3 - index}T00:00:00Z`
  })
);

const carts = new Map([['seeded', { 51183821947219: 2, 333: 1 }]]);

// Cart queries use nodes instead of the full product fragment used by the catalogue.
function candidate(id, overrides = {}) {
  const { product } = catalog.get(String(id));
  const { title, handle, availableForSale, tags, featuredImage, variants } = product;
  return {
    id: product.id,
    title,
    handle,
    availableForSale,
    tags,
    featuredImage,
    requiresSellingPlan: false,
    variants: { nodes: variants.edges.map(({ node }) => node) },
    ...overrides
  };
}

function cartSuggestions(variables) {
  const results = {};
  for (const [key, id] of Object.entries(variables)) {
    const index = key.slice(2);
    const source = id.split('/').pop();
    const complementary = [];
    const related = [];
    if (source !== '606') {
      // Include a product already in the cart, sold-out and hidden options, and duplicates.
      complementary.push(
        candidate(source),
        candidate(444),
        candidate(604, { tags: ['nextjs-frontend-hidden'] }),
        candidate(333),
        candidate(56066683994451)
      );
      related.push(candidate(333), candidate(555), candidate(source === '333' ? 603 : 601));
    }
    results[`complementary${index}`] = complementary;
    results[`related${index}`] = related;
  }
  return results;
}

function getCart(id) {
  if (!carts.has(id)) return null;
  let totalQuantity = 0;
  let subtotal = 0;
  const lines = Object.entries(carts.get(id)).map(([key, quantity]) => {
    const merchandise = catalog.get(key);
    const amount = Number(merchandise.price.amount) * quantity;
    totalQuantity += quantity;
    subtotal += amount;
    return { id: lineId(key), quantity, merchandise, cost: { totalAmount: money(amount) } };
  });
  return {
    id,
    lines: { ...connection(lines), pageInfo: { hasNextPage: false } },
    totalQuantity,
    cost: {
      subtotalAmount: money(subtotal),
      totalAmount: money(subtotal),
      totalTaxAmount: money(0)
    },
    checkoutUrl: `${origin}/checkout`
  };
}

function mutate(field, { cartId, lines = [], lineIds = [] }) {
  const items = carts.get(cartId);
  if (!items) throw new Error('Unknown cart');
  const warnings = [];
  for (const id of lineIds) delete items[id.split('/').pop()];
  for (const line of lines) {
    const key = (line.merchandiseId ?? line.id).split('/').pop();
    const stock = catalog.get(key).quantityAvailable;
    const before = field === 'cartLinesAdd' ? items[key] || 0 : 0;
    const requested = before + line.quantity;
    if (requested > stock) {
      warnings.push({
        code: 'MERCHANDISE_NOT_ENOUGH_STOCK',
        target: lineId(key),
        message: 'Stock'
      });
    }
    const quantity = Math.min(requested, stock);
    if (quantity > 0) items[key] = quantity;
    else delete items[key];
  }
  return { [field]: { cart: getCart(cartId), userErrors: [], warnings } };
}

function graphql({ query, variables = {} }) {
  const operation = query.match(/\b(?:query|mutation)\s+(\w+)/)?.[1];
  switch (operation) {
    case 'getMetaobjects':
      return { metaobjects: connection() };
    case 'getCollections':
      return { collections: connection() };
    case 'getPages':
      return { pages: connection() };
    case 'getArticles':
      return { articles: { ...connection(articles.slice(0, variables.first)), pageInfo: {} } };
    case 'GetArticle': {
      const article = articles.find((item) => item.id === variables.id);
      if (!article) return { node: null };
      return {
        node: {
          ...article,
          authorV2: { name: 'Redazione' },
          excerpt: `Introduzione a ${article.title}`,
          content: `Testo di ${article.title}`,
          contentHtml: `<p>Testo di ${article.title}</p>`
        }
      };
    }
    case 'getFooterProducts':
      return {
        products: connection(
          products.slice(0, 6).map(({ handle, title, tags }) => ({ handle, title, tags }))
        )
      };
    case 'getProducts':
      return { products: connection(productCards.slice(0, variables.first)) };
    case 'getHomeProducts': {
      const { query, ...handles } = variables;
      const result = { bestSellers: connection(productCards.slice(0, 8)) };
      for (const [alias, handle] of Object.entries(handles)) {
        result[alias] = productCards.find((product) => product.handle === handle) ?? null;
      }
      return result;
    }
    case 'getProduct':
      return { product: products.find((p) => p.handle === variables.handle) ?? null };
    case 'getProductRecommendations':
      return { productRecommendations: productCards.filter((p) => p.id !== variables.productId) };
    case 'CartRecommendationSources': {
      const cart = getCart(variables.cartId);
      if (!cart) return { cart: null };
      return {
        cart: {
          cost: { totalAmount: { currencyCode: cart.cost.totalAmount.currencyCode } },
          lines: {
            nodes: cart.lines.edges.map(({ node }) => ({
              merchandise: { product: { id: node.merchandise.product.id } }
            })),
            pageInfo: cart.lines.pageInfo
          }
        }
      };
    }
    case 'CartRecommendations':
      return cartSuggestions(variables);
    case 'RoutineVariants':
      return {
        nodes: variables.ids.map((id) => [...catalog.values()].find((v) => v.id === id) ?? null)
      };
    case 'getCart':
      return { cart: getCart(variables.cartId) };
    case 'createCart': {
      const cartId = `gid://shopify/Cart/${randomUUID()}?key=fixture`;
      carts.set(cartId, {});
      return mutate('cartCreate', { cartId, lines: variables.lineItems });
    }
    case 'addToCart':
      return mutate('cartLinesAdd', variables);
    case 'editCartItems':
      return mutate('cartLinesUpdate', variables);
    case 'removeFromCart':
      return mutate('cartLinesRemove', variables);
    default:
      throw new Error(`Unsupported fixture operation: ${operation}`);
  }
}

async function handle(req, res) {
  res.setHeader('content-type', 'application/json');
  try {
    if (req.url === '/carts') return res.end(JSON.stringify(Object.fromEntries(carts)));
    if (req.url === '/checkout') return res.end(JSON.stringify({ checkout: 'fixture' }));
    let raw = '';
    for await (const chunk of req) raw += chunk;
    if (req.method === 'POST' && req.url === '/seed') {
      const { cartId, items } = JSON.parse(raw);
      carts.set(cartId, items);
      return res.end(JSON.stringify({ cartId, items }));
    }
    if (req.method === 'POST' && req.url === '/graphql') {
      return res.end(JSON.stringify({ data: graphql(JSON.parse(raw)) }));
    }
    res.writeHead(404).end();
  } catch (error) {
    res.writeHead(400).end(JSON.stringify({ errors: [{ message: error.message }] }));
  }
}

if (require.main === module) {
  http
    .createServer(handle)
    .listen(port, '127.0.0.1', () => console.log(`Shopify fixture on ${origin}`));
} else {
  installFetch();
}
