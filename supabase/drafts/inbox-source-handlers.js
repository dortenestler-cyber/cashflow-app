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

// op "inbox_add" (Client): `source` aus dem Client wird nie übernommen. Nur `from` (ID einer eigenen, noch OFFENEN Zeile) wird
// serverseitig nachgeschlagen; die Herkunft wird dann genau einmal weitergegeben und die Ursprungszeile im selben Schritt als erledigt
// markiert (Umwandlung „Smart-Zeile -> Buchungszeile“). Dieselbe Herkunft lässt sich so nicht auf beliebig viele neue Texte kopieren.
export async function inboxAdd(sb, uid, body) {
  const items = (body.items || []).slice(0, 100)
    .map((x) => ({ txt: String((x && x.txt) || "").trim().slice(0, 4000), from: Number(x && x.from) || null }))
    .filter((x) => x.txt);
  if (!items.length) return { items: [] };
  const L = items.map((x) => x.txt);
  const { data: ex } = await sb.from("inbox").select("txt").eq("user_id", uid).in("txt", L);
  const have = new Set((ex || []).map((r) => r.txt));
  const seen = new Set(), add = [];
  for (const x of items) if (!have.has(x.txt) && !seen.has(x.txt)) { seen.add(x.txt); add.push(x); }
  if (!add.length) return { items: [] };
  const ids = [...new Set(add.map((x) => x.from).filter(Boolean))];
  const src = {};
  if (ids.length) {
    const { data: o } = await sb.from("inbox").select("id,source").eq("user_id", uid).eq("status", "offen").in("id", ids);
    (o || []).forEach((r) => { src[r.id] = r.source; });
  }
  const used = new Set();
  const rowsIn = add.map((x) => {
    const ok = x.from && x.from in src && !used.has(x.from);
    if (ok) used.add(x.from);
    return { user_id: uid, txt: x.txt, source: ok ? src[x.from] || null : null };
  });
  const { data: rows, error } = await sb.from("inbox").insert(rowsIn).select("id,txt,created_at,status,source");
  if (error) return { error: error.message };
  if (used.size) await sb.from("inbox").update({ status: "erledigt", done_at: new Date().toISOString() }).eq("user_id", uid).eq("status", "offen").in("id", [...used]);
  return { items: rows || [] };
}
