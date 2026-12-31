// Testet den Zugang des Assistenten (supabase/functions/shop-assistant/handler.js) mit einer Attrappen-DB.
import { handle, sha256Hex } from '../supabase/functions/shop-assistant/handler.js';
import assert from 'node:assert/strict';
let n = 0; const ck = (x, m) => { assert.ok(x, m); n++; };
const TOK = 'ab'.repeat(32), U = 'u1', G = 'g1';
const cmds = []; let share = { items: [{ id: 'a', name: 'Hafermilch', quantity: 1, done: false }], updated_at: '2026-12-30T10:00:00Z' };
const hash = await sha256Hex(TOK);
const db = {
  tokenByHash: async h => h === hash ? { user_id: U, grant_id: G } : null,
  share: async () => share,
  pending: async () => cmds.filter(c => c.status === 'pending'),
  enqueue: async (_, grant, c) => {
    const last = cmds.findLast(x => x.item_id === c.item_id && x.op === c.op);
    if (last && last.done === c.done && last.quantity === c.quantity) return {id:last.id,doppelt:true};
    if (cmds.length >= 50) return {error:'full'};
    const r = { ...c, grant_id:grant, id:'c'+(cmds.length+1), status:'pending' };
    cmds.push(r); return r;
  },
  touch: async () => {},
};
const rq = (m, tok, body) => new Request('https://x.invalid/', { method: m, headers: tok ? { authorization: 'Bearer ' + tok } : {}, body: body ? JSON.stringify(body) : undefined });
ck((await handle(rq('GET'), db)).status === 401, 'ohne Schlüssel');
ck((await handle(rq('GET', 'cd'.repeat(32)), db)).status === 401, 'falscher Schlüssel');
ck((await handle(rq('GET', 'nicht hex'), db)).status === 401, 'Format');
let r = await handle(rq('GET', TOK), db), j = await r.json();
ck(r.status === 200 && j.items.length === 1 && Object.keys(j.items[0]).sort().join() === 'done,id,name,quantity', 'Liste lesen, nur freigegebene Felder');
r = await handle(rq('POST', TOK, { item_id: 'a', op: 'set_done', done: true }), db); ck(r.status === 202 && cmds.length === 1, 'Haken anlegen');
r = await handle(rq('POST', TOK, { item_id: 'a', op: 'set_done', done: true }), db); ck(r.status === 200 && cmds.length === 1, 'Doppelte Anweisung nicht erneut');
for (const b of [{ item_id: 'zzz', op: 'remove' }, { item_id: 'a', op: 'drop' }, { item_id: 'a', op: 'set_done' }, { item_id: 'a', op: 'set_quantity', quantity: 0 }, { item_id: 'a', op: 'set_quantity', quantity: 1.5 }, { item_id: 'a', op: 'remove', done: true }, { item_id: 'a', op: 'remove', user_id: 'x' }, []])
  ck((await handle(rq('POST', TOK, b), db)).status === 400, 'abgelehnt ' + JSON.stringify(b));
ck((await handle(rq('PUT', TOK), db)).status === 405, 'Methode');
for (let i = 2; i <= 60; i++) await handle(rq('POST', TOK, { item_id: 'a', op: 'set_quantity', quantity: i }), db);
ck(cmds.filter(c => c.status === 'pending').length === 50, 'Obergrenze offener Änderungen');
ck((await handle(rq('POST', TOK, { item_id: 'a', op: 'set_quantity', quantity: 999 }), db)).status === 429, '429 bei Überlauf');
share = null; ck((await handle(rq('GET', TOK), db)).status === 403, 'Freigabe beendet');
console.log(`dot-shop handler: ${n} checks passed`);
