// Edge Function shop-assistant. Deploy: supabase functions deploy shop-assistant --no-verify-jwt
// (eigener Zugangsschlüssel statt Supabase-JWT). Nutzt den service_role-Schlüssel nur serverseitig, nie im Assistenten.
import { handle } from './handler.js';
const URL_ = Deno.env.get('SUPABASE_URL')!, KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const H = { apikey: KEY, authorization: 'Bearer ' + KEY, 'content-type': 'application/json' };
const q = async (path: string, init: RequestInit = {}) => {
  const r = await fetch(URL_ + '/rest/v1/' + path, { ...init, headers: { ...H, ...(init.headers || {}) } });
  if (!r.ok) throw new Error('db ' + r.status);
  return r.status === 204 ? null : r.json();
};
const db = {
  tokenByHash: async (h: string) => (await q('dot_shop_token?token_hash=eq.' + h + '&select=user_id,grant_id'))[0] || null,
  share: async (u: string, g: string) => (await q(`dot_shop_share?user_id=eq.${u}&grant_id=eq.${g}&select=items,updated_at`))[0] || null,
  receipt: async (u: string, g: string, id: string) =>
    (await q(`dot_shop_commands?user_id=eq.${u}&grant_id=eq.${g}&id=eq.${id}&select=id,status&limit=1`))[0] || null,
  pending: (u: string, g: string) => q(`dot_shop_commands?user_id=eq.${u}&grant_id=eq.${g}&status=eq.pending&select=id,item_id,op,done,quantity&order=queue_no.asc&limit=50`),
  enqueue: (hash: string, grant: string, command: unknown) => q('rpc/dot_shop_enqueue', {
    method: 'POST', body: JSON.stringify({ p_hash: hash, p_grant: grant, p_command: command }),
  }),
  touch: (h: string) => q('dot_shop_token?token_hash=eq.' + h, { method: 'PATCH', body: JSON.stringify({ last_used_at: new Date().toISOString() }) }),
};
Deno.serve((req) => handle(req, db).catch(() => new Response(JSON.stringify({ error: 'Serverfehler.' }), { status: 500 })));
