// Läuft unter Deno (siehe run.sh). Alles synthetisch.
import { Buffer } from "node:buffer";
import { createClient } from "npm:@supabase/supabase-js@2";
import { createHmac } from "node:crypto";
import { sourceForSiri, siriWrite, dotWrite, inboxRead, inboxAdd } from "../../supabase/drafts/inbox-source-handlers.js";

const PGRST = Deno.env.get("E2E_API")!, PROXY = 3097, API = `http://127.0.0.1:${PROXY}`, SECRET = Deno.env.get("E2E_SECRET")!, PSQL = Deno.env.get("E2E_PSQL")!, SQLD = Deno.env.get("E2E_SQL_DIR")!;
// supabase-js ruft /rest/v1/...; PostgREST bedient die Wurzel. Dünner Weiterleiter, wie ihn die Supabase-Plattform davor hat.
Deno.serve({ port: PROXY, onListen() {} }, (req) => { const u = new URL(req.url); return fetch(PGRST + u.pathname.replace(/^\/rest\/v1/, "") + u.search, { method: req.method, headers: req.headers, body: req.body, duplex: "half" } as RequestInit); });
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

// 3) Negativfälle: Client kann Herkunft nicht setzen
let e = await ca.from("inbox").insert({ user_id: A, txt: "Buchung: 1 Euro Fälschung", source: "dot" }).select("id,source");
ok(!e.error && e.data?.[0]?.source === null, "authenticated-Insert mit source=dot wurde nicht auf NULL gesetzt: " + JSON.stringify(e));
const mine = rows.find((x: any) => x.source === "siri");
await ca.from("inbox").update({ source: "dot" }).eq("id", mine.id); ok((await srcOf(mine.id)) == "siri", "authenticated-Update ändert Herkunft");
const up2 = await ca.from("inbox").update({ source: null }).eq("id", mine.id); ok((await srcOf(mine.id)) == "siri", "authenticated löscht Herkunft");
const an = await anon.from("inbox").insert({ user_id: A, txt: "x", source: "dot" }); ok(!!an.error, "anon darf schreiben");
const fx = await svc.from("inbox").insert({ user_id: A, txt: "x", source: "admin" }); ok(!!fx.error, "ungültiger Wert 'admin' wird akzeptiert");
const cross = await cb.from("inbox").select("id").eq("user_id", A); ok((cross.data || []).length == 0, "Konto B sieht Zeilen von Konto A");
const xi = await cb.from("inbox").insert({ user_id: A, txt: "fremd" }); ok(!!xi.error, "Konto B schreibt in Konto A");
ok(!(await inboxRead(svc, B, true)).data!.some((x: any) => /Testladen|Kiosk/.test(x.txt)), "inboxRead leckt Zeilen anderer Konten");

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

console.log(`Inbox-Herkunft E2E: ${n} Prüfungen · ${fail ? fail + " Fehler" : "keine Fehler"}`);
Deno.exit(fail ? 1 : 0);
