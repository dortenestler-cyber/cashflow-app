// TESTENTWURF, nicht deployt. Diese Funktionen ersetzen in der Edge Function `push` die Stellen, die in `public.inbox` schreiben bzw. lesen.
// `sb` ist der serverseitige Supabase-Client (service_role). Die Herkunft kommt NUR aus dem Weg, nie aus Text oder Client-Feldern.

// Siri-Kurzbefehl-Zugang (op "siri"): der Zugang kennt nur `siri` und `applepay`. `dot` kann hier nie entstehen.
export const sourceForSiri = (txt) => (/^\s*apple ?pay\b/i.test(String(txt)) ? "applepay" : "siri");

export async function siriWrite(sb, su, txt) {
  return sb.from("inbox").insert({ user_id: su, txt, source: sourceForSiri(txt) });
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

// op "inbox_add" (Client): `source` aus dem Client wird nie übernommen. Nur `from` (ID einer eigenen, bereits vorhandenen Zeile)
// wird serverseitig nachgeschlagen, damit eine wieder eingereihte Zeile ihre Herkunft behält. Fremde IDs ergeben NULL.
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
    const { data: o } = await sb.from("inbox").select("id,source").eq("user_id", uid).in("id", ids);
    (o || []).forEach((r) => { src[r.id] = r.source; });
  }
  const { data: rows, error } = await sb.from("inbox")
    .insert(add.map((x) => ({ user_id: uid, txt: x.txt, source: (x.from && src[x.from]) || null })))
    .select("id,txt,created_at,status,source");
  if (error) return { error: error.message };
  return { items: rows || [] };
}
