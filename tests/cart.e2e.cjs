// Requires the app and mock store from tests/fixtures/shopify.cjs, never a live cart.
// NODE_PATH=/tmp/hevoluta-tests/node_modules PORT=3000 node --test tests/cart.e2e.cjs
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { test } = require('node:test');
const { chromium } = require('playwright-core');

const origin = `http://127.0.0.1:${Number(process.env.PORT || 3000)}`;
const fixture = `http://127.0.0.1:${Number(process.env.SHOPIFY_FIXTURE_PORT || 4899)}`;
const endpoint = '/api/cart/recommendations';

async function setup(t, items, width = 1366) {
  const cartId = randomUUID();
  const response = await fetch(fixture + '/seed', {
    method: 'POST',
    body: JSON.stringify({ cartId, items })
  });
  assert.equal(response.status, 200);
  const browser = await chromium.launch(
    process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }
  );
  t.after(() => browser.close());
  const page = await browser.newPage({
    baseURL: origin,
    viewport: { width, height: width < 600 ? 720 : 768 },
    hasTouch: true,
    reducedMotion: 'reduce'
  });
  await page.context().addCookies([
    { name: 'showCookie', value: 'true', url: origin },
    { name: 'cartId', value: cartId, url: origin }
  ]);
  const errors = [];
  const requests = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', (request) => {
    if (new URL(request.url()).pathname === endpoint) requests.push(request.method());
  });
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    return url.origin === origin || url.href === fixture + '/checkout'
      ? route.continue()
      : route.abort();
  });
  await page.goto('/manifesto', { waitUntil: 'networkidle' });
  assert.deepEqual(requests, [], 'Closed cart must not load suggestions');
  const dialog = page.getByRole('dialog', { name: 'Il tuo carrello' });
  const button = (name) => page.getByRole('button', { name, exact: true });
  const suggestions = dialog.getByRole('region', { name: 'Completa la tua routine' });
  const checkout = button('Procedi al pagamento');
  const lines = async () => {
    const response = await fetch(fixture + '/carts');
    return (await response.json())[cartId];
  };
  const open = async () => {
    await button('Apri il carrello').click();
    await button('Chiudi il carrello').waitFor();
  };
  return { page, dialog, button, suggestions, checkout, lines, requests, errors, open };
}

test('cart recommends available products, adds selected formats and updates shipping in place', async (t) => {
  const initial = { 51183821947219: 5 }; // 5 × Reset Eyes = 35 EUR.
  const { page, dialog, button, suggestions, checkout, lines, requests, errors, open } =
    await setup(t, initial);
  const navigations = [];
  page.on('request', (request) => {
    if (request.isNavigationRequest()) navigations.push(request.url());
  });

  const requested = page.waitForResponse(endpoint);
  await open();
  const response = await requested;
  assert.equal(response.status(), 200);
  assert.match(response.headers()['cache-control'], /no-store/);
  const { products } = await response.json();
  assert.deepEqual(
    products.map(({ handle }) => handle),
    ['crema-viso', 'lift-up-mask', 'gel-detergente', 'mousse-detergente-viso']
  );
  await suggestions.waitFor();
  assert.deepEqual(requests, ['GET']);
  assert.equal(await suggestions.getByRole('article').count(), 4);
  const peptide = button('Aggiungi Hevoluronic Peptide');
  assert.equal(await peptide.count(), 0);
  assert.equal(await checkout.isEnabled(), true);
  assert.equal(await dialog.evaluate((el) => el.contains(document.activeElement)), true);

  const format = suggestions.getByRole('combobox', { name: 'Formato di Crema viso' });
  const cream = button('Aggiungi Crema viso');
  assert.equal(await cream.isDisabled(), true);
  const addBox = await cream.boundingBox();
  const footer = await dialog.locator('footer').boundingBox();
  assert.ok(addBox.y + addBox.height <= footer.y, 'Suggestions fit above the checkout on a laptop');
  const previous = button('Suggerimento precedente');
  assert.equal(await previous.isDisabled(), true);
  await button('Suggerimento successivo').click();
  await previous.click();
  await suggestions.locator('button[aria-label="Suggerimento precedente"]:disabled').waitFor();
  await format.selectOption({ label: '50 ml' });
  await suggestions
    .getByText(/42[,.]00/)
    .first()
    .waitFor();
  await format.selectOption({ label: '30 ml' });
  assert.equal(await cream.isEnabled(), true);
  assert.deepEqual(await lines(), initial, 'Selecting a variant does not add it');
  await cream.click();
  await button('Rimuovi Crema viso').waitFor();
  await dialog.locator('a[href="/products/crema-viso?size=30+ml"]').first().waitFor();
  assert.deepEqual(await lines(), { ...initial, 333: 1 });
  const free = dialog.getByText('La spedizione è gratuita!');
  await free.waitFor();
  assert.match(await dialog.innerText(), /65[,.]00/);
  await cream.waitFor({ state: 'hidden' });
  // Only the newly added cream recommends Hevoluronic Peptide.
  await peptide.waitFor();
  const requestCount = requests.length;

  // One less pack drops the total to 58 EUR. One more restores free delivery at exactly 65 EUR.
  await button('Riduci quantità di Reset Eyes').click();
  await dialog.getByText(/58[,.]00/).waitFor();
  assert.equal(await free.count(), 0);
  assert.match(await dialog.innerText(), /Ancora 7[,.]00/);
  assert.deepEqual(await lines(), { 51183821947219: 4, 333: 1 });
  await button('Aumenta quantità di Reset Eyes').click();
  await free.waitFor();
  assert.deepEqual(await lines(), { ...initial, 333: 1 });
  assert.equal(requests.length, requestCount, 'Quantity alone does not affect recommendations');

  await page.setViewportSize({ width: 320, height: 720 });
  await button('Aggiungi Lift Up Mask').tap();
  await button('Rimuovi Lift Up Mask').waitFor();
  await button('Aggiungi Lift Up Mask').waitFor({ state: 'hidden' });
  assert.deepEqual(await lines(), { ...initial, 333: 1, 56066683994451: 1 });
  assert.equal(await checkout.isEnabled(), true);
  const box = await checkout.boundingBox();
  assert.ok(box.x >= 0 && box.x + box.width <= 320 && box.y + box.height <= 720);
  await button('Rimuovi Crema viso').click();
  await button('Rimuovi Crema viso').waitFor({ state: 'hidden' });
  await cream.waitFor();
  await peptide.waitFor({ state: 'hidden' });
  assert.deepEqual(await lines(), { ...initial, 56066683994451: 1 });
  assert.deepEqual(navigations, []);
  assert.equal(page.url(), origin + '/manifesto');
  await page.keyboard.press('Escape');
  await button('Chiudi il carrello').waitFor({ state: 'hidden' });
  assert.deepEqual(errors, []);
});

test('empty cart does not request suggestions', async (t) => {
  const { open, button, requests, suggestions, errors } = await setup(t, {}, 390);
  await open();
  assert.equal(await suggestions.count(), 0);
  await button('Chiudi il carrello').click();
  assert.deepEqual(requests, []);
  assert.deepEqual(errors, []);
});

test('checkout remains usable when no related products exist', async (t) => {
  const { page, open, suggestions, checkout, errors } = await setup(t, { 606: 1 }, 390);
  const response = page.waitForResponse(endpoint);
  await open();
  assert.deepEqual((await (await response).json()).products, []);
  assert.equal(await suggestions.count(), 0);
  assert.equal(await checkout.isEnabled(), true);
  await checkout.click();
  await page.waitForURL(fixture + '/checkout');
  assert.deepEqual(errors, []);
});

test('a failed recommendations request never blocks the cart', async (t) => {
  const { page, open, suggestions, checkout, errors, button } = await setup(t, { 333: 1 });
  await page.route(endpoint, (route) => route.fulfill({ status: 503 }));
  const response = page.waitForResponse(endpoint);
  await open();
  assert.equal((await response).status(), 503);
  assert.equal(await suggestions.count(), 0);
  assert.equal(await checkout.isEnabled(), true);
  await button('Rimuovi Crema viso').click();
  await page.getByText('Il tuo carrello è vuoto.').waitFor();
  assert.equal(await checkout.count(), 0);
  assert.deepEqual(errors, []);
});
