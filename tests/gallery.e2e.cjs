// Run against the local Shopify fixture (see tests/fixtures/shopify.cjs), with Chrome installed.
// npm install --prefix /tmp/hevoluta-tests playwright-core
// NODE_PATH=/tmp/hevoluta-tests/node_modules PORT=3000 node --test tests/gallery.e2e.cjs
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { chromium } = require('playwright-core');

const origin = `http://127.0.0.1:${Number(process.env.PORT || 3000)}`;

test('product photos and formats update locally and preserve shareable links', async (t) => {
  const browser = await chromium.launch(
    process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }
  );
  t.after(() => browser.close());

  const page = await browser.newPage({
    baseURL: origin,
    viewport: { width: 1366, height: 900 },
    hasTouch: true
  });
  await page.context().addCookies([{ name: 'showCookie', value: 'true', url: origin }]);
  const pending = [];
  let holdPhotos = false;
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (holdPhotos && url.pathname === '/_next/image' && Number(url.searchParams.get('w')) >= 500) {
      await new Promise((resume) => pending.push(resume));
    }
    return route.continue();
  });
  await page.goto('/products/crema-viso?size=30+ml&image=1&campaign=demo#details', {
    waitUntil: 'networkidle'
  });

  const gallery = page.getByRole('region', { name: 'Galleria prodotto' });
  const price = page.locator('main h1 + p').first();
  const button = (name) => page.getByRole('button', { name, exact: true });
  const photo = (n) => button(`Mostra foto ${n} di 3`);
  const historyLength = () => page.evaluate(() => window.history.length);
  assert.match(await gallery.getByRole('img').getAttribute('alt'), /Crema viso – foto 2/);
  assert.match(await gallery.getByRole('img').getAttribute('src'), /flower-1\.png/);
  assert.equal(await button('30 ml').getAttribute('aria-pressed'), 'true');
  assert.match(await price.innerText(), /30[,.]00/);
  const before = await historyLength();
  const navigations = [];
  const track = (request) => {
    const headers = request.headers();
    // Scrolling to a related card also brings unrelated links into Next's prefetch viewport.
    const unrelatedPrefetch =
      headers['next-router-prefetch'] === '1' &&
      !new URL(request.url()).pathname.startsWith('/products/');
    if (request.isNavigationRequest() || (headers.rsc === '1' && !unrelatedPrefetch)) {
      navigations.push(request.url());
    }
  };
  page.on('request', track);

  // Hold the first request for photo 3 too, so it cannot load before the preview check.
  holdPhotos = true;
  await button('Foto successiva').click();
  assert.equal(await photo(3).getAttribute('aria-pressed'), 'true');
  await button('Foto precedente').click();
  assert.equal(await photo(2).getAttribute('aria-pressed'), 'true');

  // Change photos rapidly with the larger files still in flight.
  const times = [];
  for (const n of [3, 1, 2, 1, 3]) {
    const ms = await photo(n).evaluate((element) => {
      const start = performance.now();
      element.click();
      return new Promise((resolve) => {
        requestAnimationFrame(() => resolve(performance.now() - start));
      });
    });
    times.push(ms.toFixed(1));
    assert.equal(await photo(n).getAttribute('aria-pressed'), 'true');
    assert.equal(await gallery.getByRole('img').getAttribute('alt'), `Crema viso – foto ${n}`);
  }
  t.diagnostic(`Click to next animation frame (ms): ${times.join(', ')}`);
  const preview = gallery.locator('img[alt=""][loading="eager"]');
  assert.ok(pending.length > 0);
  assert.equal(
    await preview.getAttribute('src'),
    await photo(3).locator('img').getAttribute('src')
  );
  await preview.evaluate((image) => image.decode());
  holdPhotos = false;
  pending.forEach((resume) => resume());
  await gallery.getByRole('img').evaluate((image) => image.decode());
  await preview.waitFor({ state: 'detached' });
  await button('50 ml').click();
  assert.match(await price.innerText(), /42[,.]00/);
  await page.keyboard.press('ArrowLeft');
  assert.equal(await photo(3).getAttribute('aria-pressed'), 'true');
  await photo(1).press('Enter');
  await page.keyboard.press('ArrowLeft');
  assert.equal(await photo(3).getAttribute('aria-pressed'), 'true');
  assert.equal(await photo(3).evaluate((element) => element.matches(':focus')), true);
  await page.keyboard.press('ArrowRight');
  assert.equal(await photo(1).getAttribute('aria-pressed'), 'true');
  assert.equal(await photo(1).evaluate((element) => element.matches(':focus')), true);
  const link = new URL(page.url());
  assert.equal(link.searchParams.get('image'), '0');
  assert.equal(link.searchParams.get('size'), '50 ml');
  assert.equal(link.searchParams.get('campaign'), 'demo');
  assert.equal(link.hash, '#details');
  assert.equal(await historyLength(), before);
  assert.deepEqual(navigations, []);
  page.off('request', track);

  // The cart action refreshes the server tree. The selected variant and photo must survive.
  await button('Aggiungi al carrello').click();
  await button('Chiudi il carrello').waitFor();
  await page.locator('a[href="/products/crema-viso?size=50+ml"]').first().waitFor();
  await button('Chiudi il carrello').click();
  assert.equal(page.url(), link.href);

  await page.reload({ waitUntil: 'networkidle' });
  assert.equal(await photo(1).getAttribute('aria-pressed'), 'true');
  assert.equal(await button('50 ml').getAttribute('aria-pressed'), 'true');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/products/reset-eyes?image=999&size=30+ml', { waitUntil: 'networkidle' });
  // Dispatch browser touch input so scrolling and gesture cancellation stay native.
  const session = await page.context().newCDPSession(page);
  const swipe = async (target, dx, dy) => {
    const image = target.getByRole('img');
    await image.scrollIntoViewIfNeeded();
    const box = await image.boundingBox();
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    const touch = (type, touchPoints) =>
      session.send('Input.dispatchTouchEvent', { type, touchPoints });
    await touch('touchStart', [{ x, y }]);
    await touch('touchMove', [{ x: x + dx, y: y + dy }]);
    await touch('touchEnd', []);
  };
  page.on('request', track);
  await swipe(gallery, -15, 0);
  assert.equal(await photo(1).getAttribute('aria-pressed'), 'true');
  await swipe(gallery, -90, 2);
  assert.equal(await photo(2).getAttribute('aria-pressed'), 'true');
  assert.equal(await gallery.getByText('2 / 3', { exact: true }).isVisible(), true);
  await swipe(gallery, 90, 0);
  assert.equal(await photo(1).getAttribute('aria-pressed'), 'true');
  await swipe(gallery, 5, -90);
  await page.waitForFunction(() => window.scrollY > 0);
  assert.equal(await photo(1).getAttribute('aria-pressed'), 'true');
  await photo(3).click();
  const original = page.url();
  await button('Acquisto rapido di Crema viso').click();
  assert.equal(await button('Scegli un formato').isDisabled(), true);
  await photo(2).last().click();
  await button('50 ml').click();
  assert.equal(await photo(2).last().getAttribute('aria-pressed'), 'true');
  await swipe(page.getByRole('dialog').getByRole('region'), -85, 0);
  assert.equal(await photo(3).last().getAttribute('aria-pressed'), 'true');
  assert.equal(await button('50 ml').getAttribute('aria-pressed'), 'true');
  await button('Chiudi acquisto rapido').click();
  await button('Chiudi acquisto rapido').waitFor({ state: 'hidden' });
  assert.equal(page.url(), original);
  assert.equal(await photo(3).getAttribute('aria-pressed'), 'true');
  assert.deepEqual(navigations, []);
  page.off('request', track);

  await page.goBack({ waitUntil: 'networkidle' });
  assert.equal(page.url(), link.href);
  await page.goForward({ waitUntil: 'networkidle' });
  assert.equal(page.url(), original);
  assert.equal(await photo(3).getAttribute('aria-pressed'), 'true');
});
