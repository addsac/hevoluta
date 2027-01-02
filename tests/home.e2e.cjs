// Run with the same local fixture and Chrome setup as tests/gallery.e2e.cjs.
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { chromium } = require('playwright-core');

test('home routines, quick shop and slides work without page navigation', async (t) => {
  const origin = `http://127.0.0.1:${Number(process.env.PORT || 3000)}`;
  const browser = await chromium.launch(
    process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }
  );
  t.after(() => browser.close());
  const page = await browser.newPage({ baseURL: origin, viewport: { width: 390, height: 844 } });
  await page.context().addCookies([{ name: 'showCookie', value: 'true', url: origin }]);
  await page.route('**/*', (route) =>
    new URL(route.request().url()).origin === origin ? route.continue() : route.abort()
  );
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/', { waitUntil: 'networkidle' });
  const button = (name) => page.getByRole('button', { name, exact: true });
  const cards = page.locator('#selection article');
  const links = () => cards.locator('a').evaluateAll((nodes) => nodes.map((node) => node.pathname));
  const navigations = [];
  page.on('request', (request) => {
    const headers = request.headers();
    if (
      request.isNavigationRequest() ||
      (headers.rsc === '1' && !headers['next-router-prefetch'])
    ) {
      navigations.push(request.url());
    }
  });

  const hero = page.getByRole('region', { name: 'La filosofia Hevoluta' });
  const firstTitle = await hero.getByRole('heading').innerText();
  const cream = hero.getByRole('link', { name: 'Scopri Crema Viso Protettiva' });
  assert.equal(await cream.getAttribute('href'), '/products/hevoluta-viso');
  const checkHeroPhoto = async (filename) => {
    const photo = hero.getByRole('img');
    await photo.waitFor({ state: 'visible' });
    const src = await photo.evaluate(async (image) => {
      await image.decode();
      return new URL(image.currentSrc).pathname;
    });
    assert.equal(src, '/img/home/' + filename);
  };
  await button('Principio successivo').click();
  assert.match(await hero.getByRole('heading').innerText(), /scienza/);
  await checkHeroPhoto('laboratorio.webp');
  await button('Principio successivo').click();
  assert.match(await hero.getByRole('heading').innerText(), /mentre cambio/);
  await checkHeroPhoto('cura-quotidiana.webp');
  await button('Principio precedente').click();
  await checkHeroPhoto('laboratorio.webp');
  await button('Principio precedente').click();
  assert.equal(await hero.getByRole('heading').innerText(), firstTitle);
  assert.equal(await cards.count(), 4);
  await button('Mostra altri 4').click();
  assert.equal(await cards.count(), 8);
  await button('Mostra meno').click();
  await button('Mattina').click();
  assert.deepEqual(await links(), [
    '/products/mousse-detergente-viso',
    '/products/hevolutamina-c',
    '/products/hevoluronic-peptide',
    '/products/hevoluta-viso'
  ]);
  await button('Sera').click();
  assert.deepEqual(await links(), [
    '/products/olio-viso-struccante',
    '/products/mousse-detergente-viso',
    '/products/hevoluronic-peptide',
    '/products/hevoluta-viso-notte-radioso-risveglio'
  ]);
  await button('Acquisto rapido di Hevoluronic Peptide').click();
  await button('Mostra foto 2 di 3').click();
  await button('Chiudi acquisto rapido').click();
  assert.equal(await button('Sera').getAttribute('aria-pressed'), 'true');
  await button('I più amati').click();
  assert.equal(await cards.count(), 4);
  assert.equal(page.url(), origin + '/');
  assert.deepEqual(navigations, []);
  assert.deepEqual(errors, []);
});
