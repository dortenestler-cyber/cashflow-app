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

// op "inbox_add" (Client): `source` aus dem Client wird nie übernommen. Mit `from` (ID einer eigenen, offenen Zeile) ruft der Server die
// atomare Datenbankfunktion inbox_convert auf (eine Transaktion: neue Zeile mit der Herkunft der Ursprungszeile, Ursprungszeile erledigt;
// eindeutige Referenz, an den Betrag des Originals gebunden, idempotent). Bei jedem Fehlschlag oder ohne Treffer wird normal OHNE Herkunft eingefügt
// und die Ursprungszeile bleibt unberührt.
export async function inboxAdd(sb, uid, body) {
  const items = (body.items || []).slice(0, 100)
    .map((x) => ({ txt: String((x && x.txt) || "").trim().slice(0, 4000), from: Number(x && x.from) || null }))
    .filter((x) => x.txt);
  if (!items.length) return { items: [] };
  const out = [], rest = [], seenFrom = new Set();
  for (const x of items) {
    if (x.from && !seenFrom.has(x.from)) {
      seenFrom.add(x.from);
      const { data, error } = await sb.rpc("inbox_convert", { p_user: uid, p_from: x.from, p_txt: x.txt });
      if (error) return { error: error.message }; // nichts halb erledigt: der Aufrufer wiederholt, die Ursprungszeile bleibt offen
      if (data && data.length) { out.push(...data.map((r) => ({ id: r.id, txt: r.txt, created_at: r.created_at, status: r.status, source: r.source }))); continue; }
    }
    rest.push(x);
  }
  if (rest.length) {
    const L = rest.map((x) => x.txt);
    const { data: ex } = await sb.from("inbox").select("txt").eq("user_id", uid).in("txt", L);
    const have = new Set((ex || []).map((r) => r.txt));
    const seen = new Set(), add = [];
    for (const x of rest) if (!have.has(x.txt) && !seen.has(x.txt)) { seen.add(x.txt); add.push({ user_id: uid, txt: x.txt, source: null }); }
    if (add.length) {
      const { data: rows, error } = await sb.from("inbox").insert(add).select("id,txt,created_at,status,source");
      if (error) return { error: error.message };
      out.push(...(rows || []));
    }
  }
  return { items: out };
}

// op "siri_key" (angemeldet): atomare Rotation je Konto und Eingangsart; andere Eingangsarten und Altschlüssel bleiben gültig.
export async function siriKeySet(sb, uid, hash, scope) {
  return sb.rpc("siri_key_set", { p_user: uid, p_hash: hash, p_scope: ["siri", "wallet"].includes(scope) ? scope : null });
}
