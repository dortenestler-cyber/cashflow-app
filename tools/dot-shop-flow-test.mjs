// Run in its own Node 24 process. Only synthetic fixtures, no live Supabase.
// Real browser UI, native encrypted sync, Edge handler and SQL. The Deno host,
// PostgREST transport and authenticated session are local test doubles.
import { chromium } from 'playwright';
import { PGlite } from '@electric-sql/pglite';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { sha256Hex } from '../supabase/functions/shop-assistant/handler.js';
const actor = '11111111-1111-4111-8111-111111111111',
  fixture = 'a'.repeat(64);
const db = new PGlite();
const sql = async (s, args = []) => (await db.query(s, args)).rows;
const br = await chromium.launch();
try {
  await db.exec(
    "create role anon;create role authenticated;create role service_role;create schema auth;create table auth.users(id uuid primary key);insert into auth.users values('" +
      actor +
      "');create function auth.uid() returns uuid language sql as $$select '" +
      actor +
      "'::uuid$$;create table cashflow(user_id uuid primary key,rev bigint not null,data text,iv text)",
  );
  await db.exec(
    fs.readFileSync(
      new URL('../supabase/migrations/20261230184400_dot_shop_share.sql', import.meta.url),
      'utf8',
    ),
  );
  let edge;
  globalThis.Deno = { env: { get: () => 'https://fixture.invalid' }, serve: (cb) => (edge = cb) };
  await import('../supabase/functions/shop-assistant/index.ts');
  // Narrow adapter for the paths exercised by this flow. Separate tests cover SQL roles.
  const request = async (path, method, body) => {
    const url = new URL(path, 'https://fixture.invalid'),
      table = url.pathname.replace('/rest/v1/', ''),
      args = url.searchParams,
      b = JSON.parse(body || '{}');
    if (table === 'cashflow') {
      if (method === 'POST')
        return sql('insert into cashflow values($1,$2,$3,$4) returning rev', [
          actor,
          b.rev,
          b.data,
          b.iv,
        ]);
      if (method === 'PATCH')
        return sql('update cashflow set rev=$1,data=$2,iv=$3 where rev=$4 returning rev', [
          b.rev,
          b.data,
          b.iv,
          args.get('rev').slice(3),
        ]);
      return sql('select rev::int,iv,data from cashflow');
    }
    if (table === 'rpc/dot_shop_enable')
      return (
        await sql('select dot_shop_enable($1,$2,$3) as g', [
          JSON.stringify(b.p_items),
          b.p_source_rev,
          b.p_token_hash,
        ])
      )[0].g;
    if (table === 'dot_shop_share')
      return sql('select grant_id,items,updated_at,source_rev::int from dot_shop_share');
    if (table === 'dot_shop_token')
      return method === 'PATCH'
        ? null
        : sql('select user_id,grant_id from dot_shop_token where token_hash=$1', [
            args.get('token_hash').slice(3),
          ]);
    if (table === 'dot_shop_commands') {
      if (args.get('select') === 'id,status') {
        return sql('select id,status from dot_shop_commands where user_id=$1 and grant_id=$2 and id=$3',
          ['user_id','grant_id','id'].map(key=>args.get(key).slice(3)));
      }
      assert.equal(args.get('order'), 'queue_no.asc');
      return sql(
        "select id,grant_id,item_id,op,quantity,done from dot_shop_commands where status='pending' order by queue_no",
      );
    }
    if (table === 'rpc/dot_shop_enqueue')
      return (
        await sql('select dot_shop_enqueue($1,$2,$3) as result', [b.p_hash, b.p_grant, b.p_command])
      )[0].result;
    if (table === 'rpc/dot_shop_publish')
      return (
        await sql('select dot_shop_publish($1,$2,$3,$4) as result', [
          b.p_grant,
          JSON.stringify(b.p_items),
          b.p_source_rev,
          JSON.stringify(b.p_receipts),
        ])
      )[0].result;
    throw Error(table);
  };
  globalThis.fetch = async (url, opt) => Response.json(await request(url, opt.method, opt.body));
  const c = await br.newContext({
    serviceWorkers: 'block',
    viewport: { width: 390, height: 844 },
    isMobile: true,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1',
    hasTouch: true,
  });
  const p = await c.newPage();
  p.on('pageerror', (e) => console.log('browser error', e.message));
  await p.route(/^https?:/, (r) => r.abort());
  await p.exposeFunction('fakeRest', request);
  await p.goto(new URL('../index.html', import.meta.url).href);
  await p.evaluate(
    async ({ actor, h }) => {
      S.onb = true;
      $('sheetRoot').replaceChildren();
      $('modalRoot').replaceChildren();
      S.shop = {
        items: [{ id: 'pear', n: 'Birne', q: 1, p: 4, done: false }],
        acct: BUDG[0],
        prices: {},
        hist: {},
        lastSync: Date.now(),
      };
      SY = {
        url: 'https://fixture.invalid',
        key: 'test',
        refresh: 'test',
        uid: actor,
        at: 0,
        rev: null,
      };
      syKey = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, [
        'encrypt',
        'decrypt',
      ]);
      syFetch = async (path, opt = {}) =>
        Response.json(await window.fakeRest(path, opt.method || 'GET', opt.body));
      dotShopNewToken = async () => ({ tok: 'Platzhalter', hash: h });
      saveNow();
      await sync();
      clearTimeout(syTimer); // Keep the next sync under test control.
      if (!SY.rev || SY.h !== syHash()) throw Error('Initial sync failed');
      tab = 'more';
      setView = 'shop';
      render();
      setView='shopShare';render();
      await dotShopTick(true);
    },
    { actor, h: await sha256Hex(fixture) },
  );
  let confirmations = 0;
  p.on('dialog', async d => { confirmations++; await d.accept(); });
  const toggle = p.locator('#dotShopToggle');
  const countShares = async () => (await sql('select count(*)::int as n from dot_shop_share'))[0].n;
  // Rendering created the optional shop defaults without marking the state dirty.
  assert.deepEqual(await p.evaluate(() => [SY.h === syHash(), S._m <= SY.at, !!S.shop.unk]), [false,true,true]);
  await p.evaluate(async () => {
    const fetchLocal = syFetch;
    let started;
    const ready = new Promise(resolve => { started = resolve; });
    syFetch = async (path,opt) => {
      if(path.startsWith('/rest/v1/cashflow?')){
        syFetch = fetchLocal;
        await new Promise(resolve => { window.releaseRead = resolve; started(); });
      }
      return fetchLocal(path,opt);
    };
    window.currentSync = sync();
    await ready;
  });
  await toggle.tap();
  await p.waitForFunction(() => !DOTSHOP.busy && $('dotShopStatus').textContent.includes('Sync läuft'));
  await p.evaluate(async () => { window.releaseRead(); await window.currentSync; await dotShopTick(true); render(); });
  assert.match(await p.locator('#dotShopStatus').innerText(), /Sync läuft/);
  assert.equal(await countShares(), 0);
  await toggle.tap();
  await p.locator('#dtDone').click({ timeout: 30000 });
  assert.equal(confirmations, 2);
  assert.equal(await countShares(), 1);
  assert.equal(await p.evaluate(() => SY.rev > 1 && SY.h === syHash()), true);
  console.log('Activation OK: busy sync, persistent hint, explicit retry, confirmed native revision');
  await p.evaluate(()=>{setView='shop';render()});
  // GET / POST go through the real Edge entry point.
  const invoke = async (body,id) => {
    const r = await edge(
      new Request('https://fixture.invalid', {
        headers: { Authorization: 'Bearer ' + fixture, ...(id ? {'x-shop-command':id} : {}) },
        method: body ? 'POST' : 'GET',
        body: body ? JSON.stringify(body) : undefined,
      }),
    );
    assert.equal(r.status, body ? 202 : 200);
    return r.json();
  };
  assert.deepEqual((await invoke()).items, [
    { id: 'pear', name: 'Birne', quantity: 1, done: false },
  ]);
  console.log('opt-in and GET OK');
  const apply = async (body, offline = false) => {
    const cmd = await invoke({ item_id: 'pear', ...body });
    const queued=await invoke(null,cmd.id);
    assert.equal(queued.pending[0].id,cmd.id);
    assert.deepEqual(queued.receipt,{id:cmd.id,status:'pending'});
    if (offline) {
      await p.evaluate(() => dotShopTick(true));
      assert.equal((await invoke()).pending.length, 1);
      await c.setOffline(false);
    }
    for (let i = 0; i < 4; i++) {
      await p.waitForTimeout(350);
      await p.evaluate(() => dotShopTick(true));
      if (!(await invoke()).pending.length) break;
    }
    assert.equal(
      (await sql('select status from dot_shop_commands where id=$1', [cmd.id]))[0].status,
      'applied',
    );
    assert.equal(
      await p.evaluate(async (id) => (await syDec(await syGet())).shop.dotReceipts[id], cmd.id),
      'applied',
    );
    assert.equal((await invoke()).pending.length, 0);
    assert.deepEqual((await invoke(null,cmd.id)).receipt,{id:cmd.id,status:'applied'});
    console.log('receipt + encrypted sync OK', body);
  };
  await apply({ op: 'set_done', done: true });
  assert.equal(await p.locator('[data-sw="pear"] .shrow.done').count(), 1);
  await p.evaluate(() => shopModeOn());
  assert.equal(await p.locator('#dotShopToggle').count(), 0);
  await c.setOffline(true);
  await apply({ op: 'set_done', done: false }, true);
  assert.equal((await invoke()).items[0].done, false);
  assert.equal(await p.locator('[data-sw="pear"] .shrow.done').count(), 0);
  await apply({ op: 'set_quantity', quantity: 3 });
  assert.equal((await invoke()).items[0].quantity, 3);
  await apply({ op: 'remove' });
  assert.equal((await invoke()).items.length, 0);
  console.log('PIN-free + reconnect OK');
} finally {
  await br.close();
  await db.close();
}
