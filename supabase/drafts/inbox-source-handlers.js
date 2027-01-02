// TESTENTWURF, nicht deployt. Diese Funktionen ersetzen in der Edge Function `push` die Stellen, die in `public.inbox` schreiben bzw. lesen.
// `sb` ist der serverseitige Supabase-Client (service_role). Die Herkunft kommt NUR aus dem Weg, nie aus Text oder Client-Feldern.

// Herkunft kommt NUR aus dem Geltungsbereich (scope) des authentifizierten Schlüssels, nie aus dem Text.
// Schlüssel ohne scope (alle bisherigen) ergeben source = NULL (unbekannt, kein Chip). Auch ein Text, der mit „Apple Pay:“ beginnt, ändert daran nichts.
// Getrennte Schlüssel je Eingangsart: scope 'siri' (Sprach-Kurzbefehl) und 'wallet' (Wallet-Automation). `dot` ist über diesen Zugang nie möglich.
export const SCOPE_SOURCE = { siri: "siri", wallet: "applepay" };
export const sourceForScope = (scope) => SCOPE_SOURCE[scope] || null;

export async function siriWrite(sb, su, txt, scope) {
  return sb.from("inbox").insert({ user_id: su, txt, source: sourceForScope(scope) });
}

// Dot schreibt nicht über diese Funktion, sondern über seinen autorisierten serverseitigen Weg (siehe inbox-source.md):
// reines INSERT mit source='dot' in der Rolle des Connectors. Dieses Helferlein ist nur für Tests und Dokumentation.
export async function dotWrite(sbServer, su, txt) {
  return sbServer.from("inbox").insert({ user_id: su, txt, source: "dot" });
}

// op "inbox": gibt zusätzlich `source` zurück.
export function inboxRead(sb, uid, all) {
  let q = sb.from("inbox").select("id,txt,created_at,status,done_at,source").eq("user_id", uid);
  q = all
    ? q.gte("created_at", new Date(Date.now() - 60 * 864e5).toISOString()).order("id", { ascending: false }).limit(300)
    : q.eq("status", "offen").order("id").limit(200);
  return q;
}

// op "inbox_add" (Client): `source` aus dem Client wird nie übernommen. Einträge MIT `from` laufen ausschließlich über die atomare Funktion
// inbox_convert (fail-closed: nie ein normales Einfügen als Ausweichweg). Antwort je `from` ein Status (acks): converted | retry | review | conflict | gone | error.
// Nur Einträge OHNE `from` (lokal liegengebliebene Zahlungen) werden normal und ohne Herkunft eingefügt.
export async function inboxAdd(sb, uid, body) {
  const items = (body.items || []).slice(0, 100)
    .map((x) => ({ txt: String((x && x.txt) || "").trim().slice(0, 4000), from: Number(x && x.from) || null }))
    .filter((x) => x.txt);
  if (!items.length) return { items: [], acks: [] };
  const out = [], acks = [], plain = [], seenFrom = new Set();
  for (const x of items) {
    if (!x.from) { plain.push(x); continue; }
    if (seenFrom.has(x.from)) continue;
    seenFrom.add(x.from);
    const { data, error } = await sb.rpc("inbox_convert", { p_user: uid, p_from: x.from, p_txt: x.txt });
    if (error || !data || !data.state) { acks.push({ from: x.from, state: "error", msg: error ? error.message : "leer" }); continue; }
    const row = data.row ? { id: data.row.id, txt: data.row.txt, created_at: data.row.created_at, status: data.row.status, source: data.row.source } : null;
    if (row) out.push(row);
    acks.push({ from: x.from, state: data.state, id: row ? row.id : null });
  }
  if (plain.length) {
    const L = plain.map((x) => x.txt);
    const { data: ex } = await sb.from("inbox").select("txt").eq("user_id", uid).in("txt", L);
    const have = new Set((ex || []).map((r) => r.txt));
    const seen = new Set(), add = [];
    for (const x of plain) if (!have.has(x.txt) && !seen.has(x.txt)) { seen.add(x.txt); add.push({ user_id: uid, txt: x.txt, source: null }); }
    if (add.length) {
      const { data: rows, error } = await sb.from("inbox").insert(add).select("id,txt,created_at,status,source");
      if (error) return { error: error.message };
      out.push(...(rows || []));
    }
  }
  return { items: out, acks };
}

// op "siri_key" (angemeldet): atomare Rotation je Konto und Eingangsart; andere Eingangsarten und Altschlüssel bleiben gültig.
export async function siriKeySet(sb, uid, hash, scope) {
  return sb.rpc("siri_key_set", { p_user: uid, p_hash: hash, p_scope: ["siri", "wallet"].includes(scope) ? scope : null });
}

// op "siri_keys" (angemeldet): welche Eingangsarten haben einen gültigen Schlüssel? Nie Hashes oder Schlüssel; scopes:true zeigt der App einen neuen Server an.
export async function siriKeysList(sb, uid) {
  const { data, error } = await sb.from("siri_keys").select("scope,created_at").eq("user_id", uid);
  if (error) return { error: error.message };
  return { scopes: true, keys: (data || []).map((x) => ({ scope: x.scope || null, created_at: x.created_at })) };
}

// op "siri_key_revoke" (angemeldet): Schlüssel einer Eingangsart widerrufen (scope leer = Bestandsschlüssel), atomar über die Datenbankfunktion.
export async function siriKeyRevoke(sb, uid, scope) {
  const sc = scope === undefined || scope === null || scope === "" ? null : scope;
  if (sc !== null && !["siri", "wallet"].includes(sc)) return { error: "bad scope" };
  const { error } = await sb.rpc("siri_key_revoke", { p_user: uid, p_scope: sc });
  return error ? { error: error.message } : { ok: true };
}
