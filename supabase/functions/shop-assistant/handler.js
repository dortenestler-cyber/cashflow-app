// Schmaler Zugang für einen externen Assistenten (z. B. ChatGPT Action): nur die freigegebene Einkaufsliste lesen
// und einzelne Befehle ablegen. Eigener Zugangsschlüssel, nicht der Supabase-Schlüssel. Nur dessen SHA-256 liegt in der DB.
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
export async function sha256Hex(s) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('');
}
const OPS = ['set_done', 'set_quantity', 'remove'];
export function validateCommand(b, items) {
  if (!b || typeof b !== 'object' || Array.isArray(b)) return 'Ungültiger Befehl.';
  const keys = Object.keys(b).filter(k => !['item_id', 'op', 'done', 'quantity'].includes(k));
  if (keys.length) return 'Unbekannte Felder.';
  if (typeof b.item_id !== 'string' || !items.some(x => x.id === b.item_id)) return 'Artikel unbekannt. Erst die Liste lesen und die item_id übernehmen.';
  if (!OPS.includes(b.op)) return 'op muss set_done, set_quantity oder remove sein.';
  if (b.op === 'set_done' && (typeof b.done !== 'boolean' || 'quantity' in b)) return 'set_done braucht done (true/false).';
  if (b.op === 'set_quantity' && (!Number.isInteger(b.quantity) || b.quantity < 1 || b.quantity > 9999 || 'done' in b)) return 'set_quantity braucht quantity 1–9999.';
  if (b.op === 'remove' && ('done' in b || 'quantity' in b)) return 'remove hat keinen Wert.';
  return null;
}
/* db: {tokenByHash(hash)->{user_id,grant_id}|null, share(user,grant)->{items,updated_at}|null, pending(user,grant)->[cmd], receipt(user,grant,id)->{id,status}|null, enqueue(hash,grant,command)->{id,doppelt}|{error}, touch(hash)} */
const LIST_ORIGIN = 'https://dortenestler-cyber.github.io';
export async function handle(req, db) {
  const origin = req.headers.get('origin');
  if (origin !== null && origin !== LIST_ORIGIN) return json({error:'Origin nicht erlaubt.'},403);
  if (req.method === 'OPTIONS') {
    if (origin !== LIST_ORIGIN) return json({error:'Origin fehlt.'},403);
    return new Response(null,{status:204,headers:{
      'access-control-allow-origin':LIST_ORIGIN,
      'access-control-allow-methods':'GET, POST',
      'access-control-allow-headers':'authorization, content-type, x-shop-command',
      'cache-control':'no-store',vary:'Origin'
    }});
  }
  let response;
  try { response = await authenticated(req,db); }
  catch { response = json({error:'Serverfehler.'},500); }
  response.headers.set('vary','Origin');
  if (origin === LIST_ORIGIN) response.headers.set('access-control-allow-origin',LIST_ORIGIN);
  return response;
}
async function authenticated(req, db) {
  const auth = req.headers.get('authorization') || '';
  const m = /^Bearer ([0-9a-f]{64})$/.exec(auth);
  if (!m) return json({ error: 'Nicht autorisiert.' }, 401);
  const hash = await sha256Hex(m[1]);
  const t = await db.tokenByHash(hash);
  if (!t) return json({ error: 'Nicht autorisiert.' }, 401);
  // Acknowledgement and snapshot commit together. Read the receipt first so a
  // positive acknowledgement cannot be accompanied by an older snapshot.
  const id = req.method === 'GET' ? req.headers.get('x-shop-command') : null;
  if (id !== null && !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id))
    return json({error:'Ungültige Befehls-ID.'},400);
  const receipt = id ? await db.receipt(t.user_id,t.grant_id,id) : undefined;
  const share = await db.share(t.user_id, t.grant_id);
  if (!share) return json({ error: 'Freigabe beendet.' }, 403);
  await db.touch(hash).catch(() => {});
  if (req.method === 'GET') {
    const pending = await db.pending(t.user_id, t.grant_id);
    return json({ receipt, updated_at: share.updated_at, hinweis: 'Stand zum angegebenen Zeitpunkt. Änderungen gelten erst, wenn die App sie bestätigt hat (pending = wartet auf die App).', items: share.items, pending: pending.map(p => ({ id: p.id, item_id: p.item_id, op: p.op, done: p.done, quantity: p.quantity })) });
  }
  if (req.method === 'POST') {
    let b; try { b = await req.json(); } catch { return json({ error: 'Ungültiges JSON.' }, 400); }
    const err = validateCommand(b, share.items);
    if (err) return json({ error: err }, 400);
    const row = await db.enqueue(hash, t.grant_id, b);
    if (row.error === 'full') return json({ error: 'Zu viele offene Änderungen. Bitte die App öffnen.' }, 429);
    if (row.error) return json({ error: 'Freigabe geändert.' }, 403);
    if (row.doppelt) return json({ id: row.id, status: 'pending', doppelt: true });
    return json({ id: row.id, status: 'pending' }, 202);
  }
  return json({ error: 'Methode nicht erlaubt.' }, 405);
}
