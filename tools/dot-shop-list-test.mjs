// Local fixtures only. Playwright handles every request, including the HTML document.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { handle } from '../supabase/functions/shop-assistant/handler.js';
const origin = 'https://dortenestler-cyber.github.io';
const base = origin + '/cashflow-app/liste/';
const endpoint = 'https://yyltagrgzrjteltnkolw.supabase.co/functions/v1/shop-assistant';
const files = new Map([
  [base, 'index.html'],
  [base + 'liste.js?v=827', 'liste.js'],
  [base + 'liste.css?v=827', 'liste.css'],
]);
const headers = { 'X-Content-Type-Options': 'nosniff' };
const receipts = new Map();
const items = [{ id: 'pear', name: 'Birne', done: false, quantity: 1 }];
const pending = [];
const db = {
  tokenByHash: async () => ({ user_id: 'fixture', grant_id: 'sample' }),
  share: async () => ({ items, updated_at: '2026-12-30T11:00:00Z' }),
  pending: async () => pending,
  receipt: async (u, g, id) => {
    assert.equal(u, 'fixture');
    assert.equal(g, 'sample');
    return { id, status: receipts.get(id) || 'pending' };
  },
  touch: async () => {},
  enqueue: async (_hash, _grant, command) => {
    const row = { ...command, id: randomUUID() };
    pending.push(row);
    return row;
  },
};
const preflight = await handle(
  new Request(endpoint, {
    method: 'OPTIONS',
    headers: { origin, 'access-control-request-method': 'POST' },
  }),
  db,
);
assert.equal(preflight.status, 204);
assert.equal(preflight.headers.get('access-control-allow-origin'), origin);
assert.match(preflight.headers.get('access-control-allow-headers'), /x-shop-command/);
const browser = await chromium.launch();
try {
  const context = await browser.newContext({
    viewport: { width: 375, height: 720 },
    hasTouch: true,
    isMobile: true,
    serviceWorkers: 'block',
  });
  const page = await context.newPage();
  const problems = [];
  let hold = null;
  page.on('pageerror', () => problems.push('browser error'));
  await context.route('**/*', async (route) => {
    const request = route.request(),
      url = new URL(request.url());
    const file = files.get(url.href);
    if (file)
      return route.fulfill({
        path: new URL('../liste/' + file, import.meta.url).pathname,
        headers,
      });
    if (url.href !== endpoint) {
      problems.push('unexpected destination');
      return route.abort();
    }
    if (hold) await hold;
    const response = await handle(
      new Request(url, {
        method: request.method(),
        headers: request.headers(),
        body: request.postData(),
      }),
      db,
    );
    if (response.headers.get('access-control-allow-origin') !== origin) problems.push('CORS');
    if (response.headers.get('cache-control') !== 'no-store') problems.push('cache');
    return route.fulfill({
      status: response.status,
      headers: Object.fromEntries(response.headers),
      body: response.status === 204 ? undefined : await response.text(),
    });
  });
  const byText = (text) => page.getByRole('button', { name: text, exact: true });
  const login = async () => {
    await page.locator('#access').fill('a'.repeat(64));
    await byText('Liste öffnen').tap();
    await page.locator('#shop').waitFor();
  };
  await page.goto(base);
  await login();
  assert.equal(await page.locator('#count').textContent(), '1 offen');
  await byText('Abhaken').tap();
  await page.locator('#pending').getByText('Birne · Abhaken').waitFor();
  await byText('Wieder öffnen').tap();
  await page.locator('#pending').getByText('Birne · Wieder öffnen').waitFor();
  await byText('Abhaken').tap();
  await page.locator('#pending').getByText('Wartet auf die App · 3').waitFor();
  assert.deepEqual(
    pending.map((c) => c.done),
    [true, false, true],
  );
  await page.getByLabel('Menge für Birne').fill('3');
  await byText('Menge setzen').tap();
  await page.locator('#pending').getByText('Birne · Menge 3').waitFor();
  assert.equal(pending[3].quantity, 3);
  assert.match(await page.locator('#message').textContent(), /wartet auf die App/);
  assert.equal(await page.locator('#count').textContent(), '1 offen');
  // Simulate the native app committing the two requested values.
  for (const cmd of pending) receipts.set(cmd.id, 'applied');
  items[0].done = true;
  items[0].quantity = 3;
  pending.length = 0;
  await byText('Aktualisieren').tap();
  await page.getByText('3 × Birne').waitFor();
  assert.equal(await page.locator('#count').textContent(), '0 offen');
  assert.equal(await page.locator('#pending').textContent(), '');
  assert.match(await page.locator('#message').textContent(), /von CashFlow bestätigt/);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 375);
  assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);
  await byText('Wieder öffnen').tap();
  await page.locator('#pending').getByText('Birne · Wieder öffnen').waitFor();
  receipts.set(pending[0].id, 'missing');
  pending.length = 0;
  await byText('Aktualisieren').tap();
  await page.getByText('CashFlow konnte den Artikel nicht mehr finden.').waitFor();
  let release;
  hold = new Promise((r) => {
    release = r;
  });
  await byText('Aktualisieren').tap();
  await byText('Abmelden').tap();
  release();
  hold = null;
  await page.locator('#login').waitFor();
  assert.equal(await page.locator('#items').textContent(), '');
  await login();
  await page.reload();
  await page.locator('#login').waitFor();
  assert.equal(await page.locator('#shop').isVisible(), false);
  assert.equal(page.url(), base);
  assert.deepEqual(problems, []);
  console.log(
    'OK: mobile UI, CORS, applied and missing receipts, pending order, quantity, refresh, logout during request, reload, no storage',
  );
} finally {
  await browser.close();
}
