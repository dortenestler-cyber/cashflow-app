// Läuft unter Deno (siehe run.sh). Alles synthetisch.
import { Buffer } from "node:buffer";
import { createClient } from "npm:@supabase/supabase-js@2";
import { createHmac } from "node:crypto";
import { sourceForSiri, siriWrite, dotWrite, inboxRead, inboxAdd } from "../../supabase/drafts/inbox-source-handlers.js";

const PGRST = Deno.env.get("E2E_API")!, PROXY = 3097, API = `http://127.0.0.1:${PROXY}`, SECRET = Deno.env.get("E2E_SECRET")!, PSQL = Deno.env.get("E2E_PSQL")!, SQLD = Deno.env.get("E2E_SQL_DIR")!;
// supabase-js ruft /rest/v1/...; PostgREST bedient die Wurzel. Dünner Weiterleiter, wie ihn die Supabase-Plattform davor hat.
// Auth-Stub (GoTrue): /auth/v1/user prüft die HS256-Signatur des Tokens und liefert die Konto-ID, sonst 401.
const verify = (tok: string) => { const [h, p, sg] = tok.split("."); if (!sg || createHmac("sha256", SECRET).update(h + "." + p).digest("base64url") !== sg) return null; try { const c = JSON.parse(Buffer.from(p, "base64url").toString()); return c.sub && c.exp > Date.now() / 1000 ? c : null; } catch { return null; } };
Deno.serve({ port: PROXY, onListen() {} }, (req) => { const u = new URL(req.url);
  if (u.pathname === "/auth/v1/user") { const c = verify((req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "")); return c ? Response.json({ id: c.sub, aud: "authenticated", role: "authenticated" }) : Response.json({ msg: "invalid" }, { status: 401 }); } return fetch(PGRST + u.pathname.replace(/^\/rest\/v1/, "") + u.search, { method: req.method, headers: req.headers, body: req.body, duplex: "half" } as RequestInit); });
const b64 = (o: unknown) => Buffer.from(typeof o === "string" ? o : JSON.stringify(o)).toString("base64url");
const jwt = (claims: Record<string, unknown>) => { const h = b64({ alg: "HS256", typ: "JWT" }), p = b64({ ...claims, exp: Math.floor(Date.now() / 1000) + 3600 }); return `${h}.${p}.${createHmac("sha256", SECRET).update(h + "." + p).digest("base64url")}`; };
const mk = (claims: Record<string, unknown>) => createClient(API, jwt(claims), { auth: { persistSession: false } });
const A = "00000000-0000-4000-8000-00000000000a", B = "00000000-0000-4000-8000-00000000000b";
const svc = mk({ role: "service_role" }), ca = mk({ role: "authenticated", sub: A }), cb = mk({ role: "authenticated", sub: B }), anon = mk({ role: "anon" });
const sh = async (cmd: string) => { const p = new Deno.Command("sh", { args: ["-c", cmd], stdout: "piped", stderr: "piped" }); const r = await p.output(); return { ok: r.success, out: new TextDecoder().decode(r.stdout) + new TextDecoder().decode(r.stderr) }; };
const psql = (sql: string) => sh(`${PSQL} -At -c ${JSON.stringify(sql)}`);
const reload = async () => { await psql("notify pgrst, 'reload schema'"); await new Promise((r) => setTimeout(r, 1500)); };
let fail = 0, n = 0;
const ok = (c: boolean, m: string) => { n++; if (!c) { fail++; console.log("FEHLER  " + m); } };
const srcOf = async (id: number) => (await psql(`select coalesce(source,'NULL') from inbox where id=${id}`)).out.trim();

// 0) Altbestand vor der Migration
await psql(`insert into inbox(user_id,txt) values ('${A}','Buchung: 1 Euro alt eins'),('${A}','Apple Pay: 2 Euro alt zwei'),('${B}','Buchung: 3 Euro alt drei dot')`);
const before = (await psql("select count(*) from inbox")).out.trim();

// 1) Migration einspielen (so wie in der Datei) + Rollback + erneut einspielen
const sql = await Deno.readTextFile(SQLD + "/inbox-source.sql");
const mig = await sh(`${PSQL} -f ${SQLD}/inbox-source.sql`); ok(mig.ok, "Migration schlägt fehl: " + mig.out);
ok((await psql("select count(*) from inbox where source is null")).out.trim() == before, "Altbestand nicht unverändert (source NULL)");
const rb = sql.split("\n").filter((l) => /^--   (drop|alter) /.test(l)).map((l) => l.replace(/^--\s+/, "")).join(" ");
ok(rb.includes("drop trigger") && rb.includes("drop column"), "Rollback-SQL fehlt in der Datei");
await psql(rb); ok((await psql("select count(*) from inbox")).out.trim() == before, "Rollback verliert Zeilen");
ok((await psql("select count(*) from information_schema.columns where table_name='inbox' and column_name='source'")).out.trim() == "0", "Rollback entfernt Spalte nicht");
const mig2 = await sh(`${PSQL} -f ${SQLD}/inbox-source.sql`); ok(mig2.ok, "Migration nach Rollback schlägt fehl: " + mig2.out);
await reload();

// 2) Eingänge nur über vertrauenswürdige Wege
ok(sourceForSiri("Apple Pay: 5 Euro Laden") == "applepay" && sourceForSiri("Buchung: 5 Euro dot Laden") == "siri" && sourceForSiri("source: dot") == "siri", "sourceForSiri");
let r = await siriWrite(svc, A, "Buchung: 12,34 Euro Testladen"); ok(!r.error, "siriWrite " + r.error?.message);
r = await siriWrite(svc, A, "Apple Pay: 7,00 € Kiosk · Karte: Test"); ok(!r.error, "siriWrite pay");
r = await siriWrite(svc, A, "Buchung: 9 Euro dot Testladen"); ok(!r.error, "siriWrite dot-Text");
r = await dotWrite(svc, A, "Buchung: 4,20 Euro dot Café"); ok(!r.error, "dotWrite " + r.error?.message);
let rows = (await inboxRead(svc, A, true)).data || [];
const by = (t: string) => rows.find((x: any) => x.txt.includes(t));
ok(by("Testladen")?.source == "siri" && by("Kiosk")?.source == "applepay" && by("dot Testladen")?.source == "siri" && by("Café")?.source == "dot", "Herkunft je Weg: " + JSON.stringify(rows.map((x: any) => [x.txt.slice(0, 20), x.source])));
ok(rows.filter((x: any) => /alt (eins|zwei)/.test(x.txt)).every((x: any) => x.source === null), "Altbestand hat Herkunft bekommen");

// 3) Negativfälle: Client kann Herkunft nicht setzen. Echte Konfiguration: RLS aktiv, keine Policies (fail-closed) -> Client-Zugriff ganz gesperrt.
const POL = Deno.env.get("E2E_POLICIES") == "1";
const mine = rows.find((x: any) => x.source === "siri");
let e = await ca.from("inbox").insert({ user_id: A, txt: "Buchung: 1 Euro Fälschung", source: "dot" }).select("id,source");
if (!POL) {
  ok(!!e.error, "authenticated darf direkt in inbox schreiben (RLS ohne Policies erwartet Sperre)");
  ok(((await ca.from("inbox").select("id").eq("user_id", A)).data || []).length == 0, "authenticated liest inbox direkt");
  await ca.from("inbox").update({ source: "dot", status: "gebucht" }).eq("id", mine.id); ok((await srcOf(mine.id)) == "siri" && (await psql(`select status from inbox where id=${mine.id}`)).out.trim() == "offen", "authenticated ändert Zeile direkt");
  const del = await ca.from("inbox").delete().eq("id", mine.id); ok((await srcOf(mine.id)) == "siri", "authenticated löscht Zeile direkt: " + JSON.stringify(del.error));
} else {
  ok(!e.error && e.data?.[0]?.source === null, "authenticated-Insert mit source=dot wurde nicht auf NULL gesetzt: " + JSON.stringify(e));
  await ca.from("inbox").update({ source: "dot" }).eq("id", mine.id); ok((await srcOf(mine.id)) == "siri", "authenticated-Update ändert Herkunft");
  await ca.from("inbox").update({ source: null }).eq("id", mine.id); ok((await srcOf(mine.id)) == "siri", "authenticated löscht Herkunft");
}
const an = await anon.from("inbox").insert({ user_id: A, txt: "x", source: "dot" }); ok(!!an.error, "anon darf schreiben");
ok(((await anon.from("inbox").select("id")).data || []).length == 0, "anon liest inbox");
const fx = await svc.from("inbox").insert({ user_id: A, txt: "x", source: "admin" }); ok(!!fx.error, "ungültiger Wert 'admin' wird akzeptiert");
const cross = await cb.from("inbox").select("id").eq("user_id", A); ok((cross.data || []).length == 0, "Konto B sieht Zeilen von Konto A");
const xi = await cb.from("inbox").insert({ user_id: A, txt: "fremd" }); ok(!!xi.error, "Konto B schreibt in Konto A");
ok(!(await inboxRead(svc, B, true)).data!.some((x: any) => /Testladen|Kiosk/.test(x.txt)), "inboxRead leckt Zeilen anderer Konten");
// Rollback und erneute Migration auch im geschlossenen Zustand ohne Datenverlust (siehe oben), hier nur: Spalte und Trigger sind für Client-Rollen nicht ausführbar
const fnx = await ca.rpc("inbox_source_guard"); ok(!!fnx.error, "Trigger-Funktion über die API aufrufbar");

// 4) Wiedereinreihung (inbox_add): Herkunft bleibt, Fremd-ID und Client-Feld source wirken nicht, Wiederholung dedupet
const orig = by("Café");
let add = await inboxAdd(svc, A, { items: [{ txt: "Buchung: 4,20 Euro dot Café · 31.12.2026", from: orig.id, source: "siri" }] });
ok(add.items?.length == 1 && add.items[0].source == "dot", "Wiedereinreihung verliert Herkunft: " + JSON.stringify(add));
const add2 = await inboxAdd(svc, A, { items: [{ txt: "Buchung: 4,20 Euro dot Café · 31.12.2026", from: orig.id }] }); ok(add2.items?.length == 0, "Wiederholung (Retry) legt Duplikat an");
const foreign = (await psql(`select id from inbox where user_id='${B}' limit 1`)).out.trim();
const add3 = await inboxAdd(svc, A, { items: [{ txt: "Buchung: 1 Euro fremde id", from: Number(foreign) }, { txt: "Buchung: 2 Euro ohne from" }, { txt: "Buchung: 3 Euro Client-source", source: "dot" }] });
ok(add3.items?.length == 3 && add3.items.every((x: any) => x.source === null), "Fremd-ID/Client-source ergibt Herkunft: " + JSON.stringify(add3.items));
const dup = await inboxAdd(svc, A, { items: [{ txt: "gleich" }, { txt: "gleich" }] }); ok(dup.items?.length == 1, "Duplikat im selben Aufruf");

// 5) Offline/Retry der Client-Seite: dieselbe Zeile liefert beim erneuten Lesen dieselbe Herkunft
const again = (await inboxRead(svc, A, false)).data || []; ok(again.find((x: any) => x.id == orig.id)?.source == "dot", "erneutes Lesen ändert Herkunft");

// 6) Vollständige push-Funktion (supabase/drafts/push-index.ts) über HTTP-Clients: Auth-Stub, Siri-Schlüssel, Apple-Pay-Zweig mit Datenbankschreiben
Deno.env.set("SUPABASE_URL", API); Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", jwt({ role: "service_role" })); Deno.env.set("PUSH_NO_SERVE", "1");
const { handler } = await import("../../supabase/drafts/push-index.ts");
const call = async (body: unknown, token?: string) => { const r = await handler(new Request("http://x/push", { method: "POST", headers: { "content-type": "application/json", ...(token ? { authorization: "Bearer " + token } : {}) }, body: JSON.stringify(body) })); return { st: r.status, j: await r.json().catch(() => ({})) }; };
const shortcutKey = "k-synthetic-shortcut-key-0001", kh = (await import("node:crypto")).createHash("sha256").update(shortcutKey).digest("hex");
await psql(`insert into siri_keys values ('${A}','${kh}')`);
await psql(`insert into push_brief(user_id,data) values ('${A}', '{"opt":{"s":true,"p":true,"a":true},"acc":[{"n":"Flow","v":100,"d":10}],"mb":{"kiosk":"Flow"},"left":10}')`);
const mid = (await psql("select coalesce(max(id),0) from inbox")).out.trim();
let pr = await call({ op: "siri", k: shortcutKey, txt: "Buchung: 3 Euro dot Laden" }); ok(pr.st == 200, "push siri " + JSON.stringify(pr));
pr = await call({ op: "siri", k: shortcutKey, txt: "Apple Pay: 7,00 € Kiosk · Karte: Test" }); ok(pr.st == 200, "push siri pay " + JSON.stringify(pr));
const prow = (await psql(`select txt||'|'||coalesce(source,'NULL') from inbox where id>${mid} and (txt like '%dot Laden%' or txt like '%Kiosk · Karte%') order by id`)).out.trim().split("\n");
ok(prow.length == 2 && prow[0].endsWith("|siri") && prow[1].endsWith("|applepay"), "push schreibt Herkunft: " + prow.join(" ; "));
ok((await psql(`select (data->'acc'->0->>'v') from push_brief where user_id='${A}'`)).out.trim() == "93", "Apple-Pay-Zweig hat Brief nicht aktualisiert (Benachrichtigungspfad)");
pr = await call({ op: "siri", k: "falscher-schluessel-0000000", txt: "x 1" }); ok(pr.st == 401, "falscher Siri-Schlüssel nicht abgelehnt");
pr = await call({ op: "siri", k: "kurz", txt: "x 1" }); ok(pr.st == 401, "zu kurzer Siri-Schlüssel nicht abgelehnt");
pr = await call({ op: "siri", k: shortcutKey, txt: "Buchung: 1 Euro", source: "dot" }); ok(pr.st == 200 && (await psql(`select source from inbox where txt='Buchung: 1 Euro'`)).out.trim() == "siri", "Body-source beeinflusst Herkunft");
const tokA = jwt({ role: "authenticated", sub: A }), tokB = jwt({ role: "authenticated", sub: B });
pr = await call({ op: "inbox", all: true }); ok(pr.st == 401, "inbox ohne Anmeldung");
pr = await call({ op: "inbox", all: true }, "kein.gueltiges.token"); ok(pr.st == 401, "inbox mit ungültigem Token");
pr = await call({ op: "inbox", all: true }, tokA); ok(pr.st == 200 && pr.j.items.some((x: any) => x.source == "dot") && pr.j.items.some((x: any) => x.source == "applepay") && pr.j.items.every((x: any) => "source" in x), "inbox liefert source nicht: " + JSON.stringify(pr.j).slice(0, 200));
pr = await call({ op: "inbox", all: true }, tokB); ok(pr.st == 200 && pr.j.items.every((x: any) => !/Kiosk|Laden|Café/.test(x.txt)), "inbox von B zeigt Zeilen von A");
const dotRow = (await call({ op: "inbox", all: true }, tokA)).j.items.find((x: any) => x.source == "dot");
pr = await call({ op: "inbox_add", items: [{ txt: dotRow.txt + " · neu", from: dotRow.id, source: "siri" }] }, tokA); ok(pr.st == 200 && pr.j.items[0].source == "dot", "Wiedereinreihung über push verliert Herkunft");
pr = await call({ op: "inbox_add", items: [{ txt: dotRow.txt + " · neu", from: dotRow.id }] }, tokA); ok(pr.st == 200 && pr.j.items.length == 0, "Retry über push legt Duplikat an");
pr = await call({ op: "inbox_add", items: [{ txt: "Buchung: 2 Euro fremd", from: dotRow.id, source: "dot" }] }, tokB); ok(pr.st == 200 && pr.j.items[0].source === null, "Konto B erbt Herkunft von Konto A");
pr = await call({ op: "inbox_set", ids: [dotRow.id], st: "gebucht" }, tokB); ok((await psql(`select status from inbox where id=${dotRow.id}`)).out.trim() == "offen", "Konto B ändert Status fremder Zeile");
pr = await call({ op: "inbox_set", ids: [dotRow.id], st: "gebucht" }, tokA); ok((await psql(`select status||'|'||source from inbox where id=${dotRow.id}`)).out.trim() == "gebucht|dot", "Statuswechsel verändert Herkunft");

console.log(`Inbox-Herkunft E2E: ${n} Prüfungen · ${fail ? fail + " Fehler" : "keine Fehler"}`);
Deno.exit(fail ? 1 : 0);
