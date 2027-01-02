// Läuft unter Deno (siehe run.sh). Alles synthetisch.
import { Buffer } from "node:buffer";
import { createHash } from "node:crypto";
import { createClient } from "npm:@supabase/supabase-js@2";
import { createHmac } from "node:crypto";
import { sourceForScope, siriWrite, dotWrite, inboxRead, inboxAdd } from "../../supabase/drafts/inbox-source-handlers.js";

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
const rb = sql.split("\n").filter((l) => /^--   (drop|alter|delete) /.test(l)).map((l) => l.replace(/^--\s+/, "")).join(" ");
ok(rb.includes("drop trigger") && rb.includes("drop column"), "Rollback-SQL fehlt in der Datei");
await psql(rb); ok((await psql("select count(*) from inbox")).out.trim() == before, "Rollback verliert Zeilen");
ok((await psql("select count(*) from information_schema.columns where table_name='inbox' and column_name='source'")).out.trim() == "0", "Rollback entfernt Spalte nicht");
const mig2 = await sh(`${PSQL} -f ${SQLD}/inbox-source.sql`); ok(mig2.ok, "Migration nach Rollback schlägt fehl: " + mig2.out);
await reload();

// 2) Eingänge nur über vertrauenswürdige Wege
ok(sourceForScope("wallet") == "applepay" && sourceForScope("siri") == "siri" && sourceForScope(null) === null && sourceForScope(undefined) === null && sourceForScope("dot") === null && sourceForScope("admin") === null, "sourceForScope");
let r = await siriWrite(svc, A, "Buchung: 12,34 Euro Testladen", "siri"); ok(!r.error, "siriWrite " + r.error?.message);
r = await siriWrite(svc, A, "Apple Pay: 7,00 € Kiosk · Karte: Test", "wallet"); ok(!r.error, "siriWrite pay");
r = await siriWrite(svc, A, "Buchung: 9 Euro dot Testladen", "siri"); ok(!r.error, "siriWrite dot-Text");
r = await siriWrite(svc, A, "Apple Pay: 1 Euro Spoof", null); ok(!r.error, "siriWrite ohne scope");
r = await siriWrite(svc, A, "Buchung: 2 Euro Spoof siri", "siri"); ok(!r.error, "siriWrite siri-scope mit Apple-Pay-artigem Text");
r = await siriWrite(svc, A, "Apple Pay: 3 Euro SpoofText", "siri"); ok(!r.error, "siriWrite siri-scope, Apple-Pay-Text");
r = await dotWrite(svc, A, "Buchung: 4,20 Euro dot Café"); ok(!r.error, "dotWrite " + r.error?.message);
let rows = (await inboxRead(svc, A, true)).data || [];
const by = (t: string) => rows.find((x: any) => x.txt.includes(t));
ok(by("Testladen")?.source == "siri" && by("Kiosk · Karte")?.source == "applepay" && by("dot Testladen")?.source == "siri" && by("Café")?.source == "dot", "Herkunft je Weg: " + JSON.stringify(rows.map((x: any) => [x.txt.slice(0, 20), x.source])));
ok(rows.filter((x: any) => /alt (eins|zwei)/.test(x.txt)).every((x: any) => x.source === null), "Altbestand hat Herkunft bekommen");
ok(rows.filter((x: any) => /Spoof/.test(x.txt)).length == 3 && rows.find((x: any) => x.txt.includes("1 Euro Spoof")).source === null, "Apple-Pay-Text ohne scope bekam Herkunft");
ok(rows.find((x: any) => x.txt.includes("SpoofText")).source === "siri", "siri-scope mit Apple-Pay-Text ist nicht siri");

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
const cntA = async () => Number((await psql(`select count(*) from inbox where user_id='${A}'`)).out.trim());
const st = async (id: any) => (await psql(`select status from inbox where id=${id}`)).out.trim();
const mkSmart = async (t: string) => { await siriWrite(svc, A, t, "siri"); const rr = (await inboxRead(svc, A, true)).data || []; return rr.find((x: any) => x.txt == t); };
// a) kanonische Umwandlung: Herkunft bleibt, Original erledigt, Client-source wirkt nicht
const s1 = await mkSmart("Mitteilung: Zahlung an Rewe 12,50 € am 01.01.2027"); let n0 = await cntA();
let add = await inboxAdd(svc, A, { items: [{ txt: "Buchung: Rewe 12,50 · 01.01.2027", from: s1.id, source: "dot" }] });
ok(add.items?.length == 1 && add.items[0].source == "siri" && add.acks[0].state == "converted", "Umwandlung: " + JSON.stringify(add));
ok((await cntA()) == n0 + 1 && (await st(s1.id)) == "erledigt", "Umwandlung: Zeilenzahl/Original");
// b) identischer Retry (auch gleichzeitig) liefert dieselbe Zeile, keine zweite
const s2 = await mkSmart("Mitteilung: Zahlung an Lidl 7,25 € am 02.01.2027"); n0 = await cntA();
const rt = await Promise.all([1, 2, 3].map(() => inboxAdd(svc, A, { items: [{ txt: "Buchung: Lidl 7,25 · 02.01.2027", from: s2.id }] })));
const ids2 = new Set(rt.flatMap((x: any) => (x.items || []).map((y: any) => y.id)));
ok(ids2.size == 1 && rt.every((x: any) => ["converted", "retry"].includes(x.acks[0].state)) && (await cntA()) == n0 + 1, "Gleichzeitiger Retry: " + JSON.stringify(rt.map((x: any) => x.acks)));
// c) parallel abweichende Texte: insgesamt genau eine neue Zeile, die anderen liefern review/conflict ohne Einfügen
const s3 = await mkSmart("Mitteilung: Zahlung an Edeka 20,00 € am 03.01.2027"); n0 = await cntA();
const T3 = ["Buchung: Edeka 20,00 · 03.01.2027", "Buchung: Edeka 20,00", "Buchung: Aldi 20,00", "Buchung: Edeka 99,00", "Freier Text 20,00"];
const par = await Promise.all(T3.map((t) => inboxAdd(svc, A, { items: [{ txt: t, from: s3.id }] })));
ok((await cntA()) == n0 + 1, "Parallel abweichend: Gesamtzahl " + ((await cntA()) - n0) + " neue Zeilen");
ok(par.every((p: any) => !(p.items || []).some((x: any) => x.source !== "siri")) && par.flatMap((p: any) => p.acks.map((a: any) => a.state)).filter((x: string) => x == "converted").length == 1, "Parallel: genau eine Umwandlung " + JSON.stringify(par.map((p: any) => p.acks)));
ok((await st(s3.id)) == "erledigt", "Parallel: Original nicht erledigt");
// d) Textfälschung: gleicher Betrag, anderer Händler / freier Text -> review, nichts eingefügt, Original bleibt offen
const s4 = await mkSmart("Mitteilung: Zahlung an Rossmann 5,10 € am 04.01.2027"); n0 = await cntA();
for (const t of ["Buchung: Aldi 5,10", "Buchung: Rossmann 6,10", "Buchung: dot Rossmann 5,10 extra", "Nur Text 5,10", "Buchung: Rossmann 5,10 · 04.01.2027\nBuchung: Fremd 1,00"]) {
  const sp = await inboxAdd(svc, A, { items: [{ txt: t, from: s4.id }] });
  ok(sp.items?.length == 0 && sp.acks[0].state == "review", "Fälschung erzeugt Buchung/Herkunft: " + t + " " + JSON.stringify(sp));
}
ok((await cntA()) == n0 && (await st(s4.id)) == "offen", "Fälschung: Zeilenzahl/Original verändert");
// e) fremde / unbekannte from-ID: gone, nichts eingefügt
const foreign = (await psql(`select id from inbox where user_id='${B}' limit 1`)).out.trim(); n0 = await cntA(); const nB0 = Number((await psql(`select count(*) from inbox where user_id='${B}'`)).out.trim());
const fr = await inboxAdd(svc, A, { items: [{ txt: "Buchung: Fremd 1,00", from: Number(foreign) }, { txt: "Buchung: Nix 1,00", from: 99999999 }] });
ok(fr.items.length == 0 && fr.acks.every((a: any) => a.state == "gone") && (await cntA()) == n0 && Number((await psql(`select count(*) from inbox where user_id='${B}'`)).out.trim()) == nB0, "Fremd-ID: " + JSON.stringify(fr));
// f) Schreibfehler in der Datenbank: Aufruf scheitert, Original bleibt offen, danach klappt der Retry
const s5 = await mkSmart("Mitteilung: Zahlung an Penny 3,33 € am 05.01.2027"); n0 = await cntA();
await psql(`alter table inbox add constraint tmp_fail check (txt not like '%05.01.2099%')`);
const fl = await inboxAdd(svc, A, { items: [{ txt: "Buchung: Penny 3,33 · 05.01.2099", from: s5.id }] });
ok(fl.acks[0].state == "error" && fl.items.length == 0 && (await cntA()) == n0 && (await st(s5.id)) == "offen", "Fehler: " + JSON.stringify(fl));
await psql(`alter table inbox drop constraint tmp_fail`);
const fl2 = await inboxAdd(svc, A, { items: [{ txt: "Buchung: Penny 3,33 · 05.01.2027", from: s5.id }] }); ok(fl2.acks[0].state == "converted" && (await cntA()) == n0 + 1, "Retry nach Fehler: " + JSON.stringify(fl2));
// g) anderer Text nach erfolgter Umwandlung: conflict, keine neue Zeile
const fl3 = await inboxAdd(svc, A, { items: [{ txt: "Buchung: Penny 3,33 · 06.01.2027", from: s5.id }] }); ok(fl3.acks[0].state == "conflict" && fl3.items.length == 0 && (await cntA()) == n0 + 1, "Konflikt: " + JSON.stringify(fl3));
// g2) echter Smart-Parser der App (smartTxt aus js/11-voice.js) gegen die Server-Bindung: eindeutige Fälle wandeln um, mehrdeutige gehen in die manuelle Prüfung
const vsrc = Deno.readTextFileSync(new URL("../../js/11-voice.js", import.meta.url)), tsrc = Deno.readTextFileSync(new URL("../../js/06-tools.js", import.meta.url));
const grab = (src: string, start: RegExp) => { const m = src.match(start); if (!m) throw new Error("nicht gefunden: " + start); return m[0]; };
const fnSrc = grab(tsrc, /const pNum=.*\n/) + grab(vsrc, /const SMARTRX=.*\n/) + grab(vsrc, /const SUPRX=.*\n/) + vsrc.slice(vsrc.indexOf("function smartTxt"), vsrc.indexOf("const LMON="));
const smartTxt = new Function(fnSrc + "; return smartTxt;")();
const clOf = (raw: string) => { const l = smartTxt(raw); return l ? (/\d{1,2}\.\d{1,2}\.\d{2,4}/.test(l) ? l : l + " · 02.01.2027, 12:00:00") : null; };
const SM: [string, string][] = [
  ["Mitteilung: Zahlung an Rewe 12,50 € am 01.01.2027", "converted"],
  ["Mitteilung: Zahlung an Rewe 12,50 € Tarif 0,42 €/kWh am 01.01.2027", "converted"],
  ["Beleg: Rewe\n12.05.2026\nSumme 23,47 €\nMwSt 1,53", "converted"],
  ["Mitteilung: Gutschrift von Lidl 20,00 € erhalten", "converted"],
  ["Mitteilung: Zahlung an Aldi 5,00 € Guthaben 7,00 €", "review"],
  ["Beleg: Lidl\n12.05.2026\nBrot 2,10\nMilch 1,09", "review"],
];
for (const [raw, want] of SM) {
  const row = await mkSmart(raw); const cl = clOf(raw); n0 = await cntA();
  const rr = await inboxAdd(svc, A, { items: [{ txt: cl!, from: row.id }] });
  ok(rr.acks[0].state == want && (want == "converted" ? (await cntA()) == n0 + 1 && rr.items[0].source == "siri" : (await cntA()) == n0 && (await st(row.id)) == "offen"), "Smart-Parser-Fall " + JSON.stringify(raw.slice(0, 40)) + " -> " + JSON.stringify(rr.acks) + " " + cl);
}
// Richtung verfälscht: Gutschrift-Zeile als Ausgabe bzw. Ausgabe als Gutschrift -> review
const dirA = await mkSmart("Mitteilung: Gutschrift von Norma 30,00 € erhalten"); n0 = await cntA();
ok((await inboxAdd(svc, A, { items: [{ txt: "Buchung: Norma 30,00 · 02.01.2027", from: dirA.id }] })).acks[0].state == "review", "Gutschrift als Ausgabe akzeptiert");
const dirB = await mkSmart("Mitteilung: Zahlung an Norma 30,00 € am 01.01.2027"); n0 = await cntA();
ok((await inboxAdd(svc, A, { items: [{ txt: "Buchung: Gutschrift Norma 30,00 · 01.01.2027", from: dirB.id }] })).acks[0].state == "review" && (await cntA()) == n0, "Ausgabe als Gutschrift akzeptiert");
// zwei echte Käufe mit gleichem Text: je ID genau eine Umwandlung
const twinTxt = "Mitteilung: Zahlung an Penny 4,44 € am 01.01.2027"; await siriWrite(svc, A, twinTxt, "siri"); await siriWrite(svc, A, twinTxt, "siri"); n0 = await cntA();
const twins = ((await inboxRead(svc, A, true)).data || []).filter((x: any) => x.txt == twinTxt);
const tw = await inboxAdd(svc, A, { items: twins.map((x: any) => ({ txt: "Buchung: Penny 4,44 · 01.01.2027", from: x.id })) });
ok(twins.length == 2 && tw.acks.length == 2 && tw.acks.every((a: any) => a.state == "converted") && new Set(tw.items.map((x: any) => x.id)).size == 2 && (await cntA()) == n0 + 2, "Zwei gleiche Käufe: " + JSON.stringify(tw.acks));
// h) Dot-Zeile bleibt unberührt lesbar; ohne from: normales Einfügen ohne Herkunft, Client-source ohne Wirkung
const orig = by("Café");
const add3 = await inboxAdd(svc, A, { items: [{ txt: "Buchung: 2 Euro ohne from" }, { txt: "Buchung: 3 Euro Client-source", source: "dot" }] });
ok(add3.items?.length == 2 && add3.items.every((x: any) => x.source === null), "Ohne from/Client-source: " + JSON.stringify(add3.items));
ok((await st(orig.id)) == "offen", "Dot-Zeile verändert");
const dup = await inboxAdd(svc, A, { items: [{ txt: "gleich" }, { txt: "gleich" }] }); ok(dup.items?.length == 1, "Duplikat im selben Aufruf");

// 5) Offline/Retry der Client-Seite: dieselbe Zeile liefert beim erneuten Lesen dieselbe Herkunft
const again = (await inboxRead(svc, A, true)).data || []; ok(again.find((x: any) => x.id == orig.id)?.source == "dot", "erneutes Lesen ändert Herkunft");

// 6) Vollständige push-Funktion (supabase/drafts/push-index.ts) über HTTP-Clients: Auth-Stub, Siri-Schlüssel, Apple-Pay-Zweig mit Datenbankschreiben
Deno.env.set("SUPABASE_URL", API); Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", jwt({ role: "service_role" })); Deno.env.set("PUSH_NO_SERVE", "1");
const { handler } = await import("../../supabase/drafts/push-index.ts");
const call = async (body: unknown, token?: string) => { const r = await handler(new Request("http://x/push", { method: "POST", headers: { "content-type": "application/json", ...(token ? { authorization: "Bearer " + token } : {}) }, body: JSON.stringify(body) })); return { st: r.status, j: await r.json().catch(() => ({})) }; };
const sha = (k: string) => createHash("sha256").update(k).digest("hex");
const shortcutKey = "k-synthetic-shortcut-key-0001", siriKey = "k-synthetic-siri-scope-key-0002", walletKey = "k-synthetic-wallet-scope-key-03";
await psql(`insert into siri_keys(user_id,key_hash,scope) values ('${A}','${sha(shortcutKey)}',null),('${A}','${sha(siriKey)}','siri'),('${A}','${sha(walletKey)}','wallet')`);
await psql(`insert into push_brief(user_id,data) values ('${A}', '{"opt":{"s":true,"p":true,"a":true},"acc":[{"n":"Flow","v":100,"d":10}],"mb":{"kiosk":"Flow"},"left":10}')`);
const mid = (await psql("select coalesce(max(id),0) from inbox")).out.trim();
let pr = await call({ op: "siri", k: siriKey, txt: "Buchung: 3 Euro dot Laden" }); ok(pr.st == 200, "push siri " + JSON.stringify(pr));
pr = await call({ op: "siri", k: walletKey, txt: "Apple Pay: 7,00 € Kiosk · Karte: Test" }); ok(pr.st == 200, "push wallet " + JSON.stringify(pr));
pr = await call({ op: "siri", k: shortcutKey, txt: "Apple Pay: 5,00 € Altschluessel · Karte: Test" }); ok(pr.st == 200, "push Altschlüssel");
pr = await call({ op: "siri", k: siriKey, txt: "Apple Pay: 6,00 € Spoofladen · Karte: Test" }); ok(pr.st == 200, "push siri-Schlüssel mit Apple-Pay-Text");
pr = await call({ op: "siri", k: walletKey, txt: "Buchung: 8 Euro Wallet ohne Praefix" }); ok(pr.st == 403, "push wallet-Schlüssel mit normalem Text wird nicht abgelehnt");
const prow = (await psql(`select txt||'|'||coalesce(source,'NULL') from inbox where id>${mid} order by id`)).out.trim().split("\n");
const has = (frag: string, s: string) => prow.some((x) => x.includes(frag) && x.endsWith("|" + s));
ok(prow.length == 4 && has("dot Laden", "siri") && has("Kiosk", "applepay") && has("Altschluessel", "NULL") && has("Spoofladen", "siri"), "Herkunft nur aus Schlüssel-Scope: " + prow.join(" ; "));
ok((await psql(`select (data->'acc'->0->>'v') from push_brief where user_id='${A}'`)).out.trim() == "93", "Apple-Pay-Zweig hat Brief nicht aktualisiert (Benachrichtigungspfad)");
pr = await call({ op: "siri", k: "falscher-schluessel-0000000", txt: "x 1" }); ok(pr.st == 401, "falscher Siri-Schlüssel nicht abgelehnt");
pr = await call({ op: "siri", k: "kurz", txt: "x 1" }); ok(pr.st == 401, "zu kurzer Siri-Schlüssel nicht abgelehnt");
pr = await call({ op: "siri", k: siriKey, txt: "Buchung: 1 Euro", source: "dot", scope: "wallet" }); ok(pr.st == 200 && (await psql(`select source from inbox where txt='Buchung: 1 Euro'`)).out.trim() == "siri", "Body-source/-scope beeinflusst Herkunft");
const tokA0 = jwt({ role: "authenticated", sub: A });
pr = await call({ op: "siri_key", h: sha("k-neuer-wallet-schluessel-00004"), scope: "wallet" }, tokA0); ok(pr.st == 200, "siri_key wallet");
ok((await psql(`select count(*) from siri_keys where user_id='${A}'`)).out.trim() == "3" && (await psql(`select count(*) from siri_keys where user_id='${A}' and scope is null`)).out.trim() == "1", "siri_key ersetzt Schlüssel anderer Scopes");
pr = await call({ op: "siri", k: walletKey, txt: "Apple Pay: 1 Euro alt" }); ok(pr.st == 401, "alter wallet-Schlüssel nach Ersetzen noch gültig");
const tokA = jwt({ role: "authenticated", sub: A }), tokB = jwt({ role: "authenticated", sub: B });
pr = await call({ op: "inbox", all: true }); ok(pr.st == 401, "inbox ohne Anmeldung");
pr = await call({ op: "inbox", all: true }, "kein.gueltiges.token"); ok(pr.st == 401, "inbox mit ungültigem Token");
pr = await call({ op: "inbox", all: true }, tokA); ok(pr.st == 200 && pr.j.items.some((x: any) => x.source == "dot") && pr.j.items.some((x: any) => x.source == "applepay") && pr.j.items.every((x: any) => "source" in x), "inbox liefert source nicht: " + JSON.stringify(pr.j).slice(0, 200));
pr = await call({ op: "inbox", all: true }, tokB); ok(pr.st == 200 && pr.j.items.every((x: any) => !/Kiosk|Laden|Café/.test(x.txt)), "inbox von B zeigt Zeilen von A");
const dotRow = (await call({ op: "inbox", all: true }, tokA)).j.items.find((x: any) => x.source == "dot");
pr = await call({ op: "inbox_add", items: [{ txt: "Buchung: Café 4,20 · 31.12.2026", from: dotRow.id, source: "siri" }] }, tokA); ok(pr.st == 200 && pr.j.items[0].source == "dot" && pr.j.acks[0].state == "converted", "Wiedereinreihung über push verliert Herkunft");
pr = await call({ op: "inbox_add", items: [{ txt: "Buchung: Café 4,20 · 31.12.2026", from: dotRow.id }] }, tokA); ok(pr.st == 200 && pr.j.items.length == 1 && pr.j.items[0].source == "dot" && pr.j.acks[0].state == "retry", "Retry über push: nicht dieselbe Zeile");
pr = await call({ op: "inbox_add", items: [{ txt: "Buchung: Fremd 4,20", from: dotRow.id }] }, tokA); ok(pr.st == 200 && pr.j.items.length == 0 && pr.j.acks[0].state == "conflict", "Anderer Text nach Umwandlung über push");
pr = await call({ op: "inbox_add", items: [{ txt: "Buchung: 2 Euro fremd", from: dotRow.id, source: "dot" }] }, tokB); ok(pr.st == 200 && pr.j.items.length == 0 && pr.j.acks[0].state == "gone", "Konto B erbt Herkunft von Konto A");
const st0 = (await psql(`select status from inbox where id=${dotRow.id}`)).out.trim();
pr = await call({ op: "inbox_set", ids: [dotRow.id], st: "gebucht" }, tokB); ok((await psql(`select status from inbox where id=${dotRow.id}`)).out.trim() == st0 && st0 != "gebucht", "Konto B ändert Status fremder Zeile");
pr = await call({ op: "inbox_set", ids: [dotRow.id], st: "gebucht" }, tokA); ok((await psql(`select status||'|'||source from inbox where id=${dotRow.id}`)).out.trim() == "gebucht|dot", "Statuswechsel verändert Herkunft");

// siri_key_set atomar: parallele Rotation ergibt genau einen Schlüssel je Scope; ungültiger Scope ändert nichts; Altschlüssel (scope NULL) bleibt gültig
await Promise.all([1, 2, 3, 4, 5].map((k) => svc.rpc("siri_key_set", { p_user: A, p_hash: sha("rot-" + k), p_scope: "siri" })));
ok((await psql(`select count(*) from siri_keys where user_id='${A}' and scope='siri'`)).out.trim() == "1", "Parallele Rotation: mehrere Schlüssel im Scope");
const keysBefore = (await psql(`select string_agg(coalesce(scope,'-')||key_hash, ',' order by coalesce(scope,'')) from siri_keys where user_id='${A}'`)).out.trim();
const badr = await svc.rpc("siri_key_set", { p_user: A, p_hash: sha("x-bad"), p_scope: "nope" }); ok(!!badr.error, "Ungültiger Scope akzeptiert");
ok((await psql(`select string_agg(coalesce(scope,'-')||key_hash, ',' order by coalesce(scope,'')) from siri_keys where user_id='${A}'`)).out.trim() == keysBefore, "Fehlgeschlagene Rotation änderte Schlüssel");
ok((await psql(`select count(*) from siri_keys where user_id='${A}' and scope is null and key_hash='${sha(shortcutKey)}'`)).out.trim() == "1", "Altschlüssel (scope NULL) verloren");
const anonRpc = await ca.rpc("siri_key_set", { p_user: A, p_hash: sha("evil"), p_scope: "siri" }); ok(!!anonRpc.error, "siri_key_set über Nutzer-API aufrufbar");
const anonConv = await ca.rpc("inbox_convert", { p_user: A, p_from: 1, p_txt: "x" }); ok(!!anonConv.error, "inbox_convert über Nutzer-API aufrufbar");
// Schlüssel-Verwaltung der App (siri_keys, siri_key je Eingangsart, siri_key_revoke): Bestandsschutz, Rotation/Widerruf je Eingangsart, keine Schlüssel in Antworten
const kSiri = "k-synthetic-app-siri-key-000000001", kWal = "k-synthetic-app-wallet-key-0000001", kOld = "k-synthetic-app-legacy-key-0000001";
await psql(`delete from siri_keys where user_id='${A}'`);
await psql(`insert into siri_keys(user_id,key_hash,scope) values ('${A}','${sha(kOld)}',null)`);
pr = await call({ op: "siri_keys" }, tokA); ok(pr.st == 200 && pr.j.scopes === true && pr.j.keys.length == 1 && pr.j.keys[0].scope === null && !/key_hash|[0-9a-f]{64}/.test(JSON.stringify(pr.j)), "siri_keys: " + JSON.stringify(pr.j));
pr = await call({ op: "siri_keys" }); ok(pr.st == 401, "siri_keys ohne Anmeldung");
pr = await call({ op: "siri_key", h: sha(kSiri), scope: "siri" }, tokA); ok(pr.st == 200, "siri_key siri");
pr = await call({ op: "siri_key", h: sha(kWal), scope: "wallet" }, tokA); ok(pr.st == 200, "siri_key wallet neu");
ok((await call({ op: "siri", k: kOld, txt: "Buchung: 1 Euro alt-ok" })).st == 200, "Bestandsschlüssel nach Anlegen der Scopes ungültig");
pr = await call({ op: "siri_keys" }, tokA); ok(pr.j.keys.length == 3, "siri_keys zählt nicht alle drei: " + JSON.stringify(pr.j.keys));
// Rotation nur der eigenen Eingangsart
const kSiri2 = "k-synthetic-app-siri-key-000000002";
pr = await call({ op: "siri_key", h: sha(kSiri2), scope: "siri" }, tokA);
ok((await call({ op: "siri", k: kSiri, txt: "Buchung: 1 Euro x" })).st == 401 && (await call({ op: "siri", k: kSiri2, txt: "Buchung: 1 Euro siri-neu" })).st == 200 && (await call({ op: "siri", k: kWal, txt: "Apple Pay: 1 Euro wal-ok" })).st == 200 && (await call({ op: "siri", k: kOld, txt: "Buchung: 1 Euro alt-ok2" })).st == 200, "Rotation siri berührt andere Schlüssel");
// Wallet-Schlüssel nur für Apple-Pay-Eingang: keine Lese-Modi, keine anderen Eingaben; Siri- und Bestandsschlüssel bleiben unverändert nutzbar
const kWal2 = kWal;
for (const m of ["stand", "leisten", "woche", "ics", "beliebig"]) { const rr = await call({ op: "siri", k: kWal2, m, txt: "Apple Pay: 1 Euro x" }); ok(rr.st == 403, "Wallet-Schlüssel darf Modus " + m + ": " + rr.st); }
ok((await call({ op: "siri", k: kWal2, txt: "Buchung: 1 Euro Fremdeingabe" })).st == 403, "Wallet-Schlüssel schreibt beliebigen Text");
ok((await call({ op: "siri", k: kWal2, txt: "Einkaufsliste Milch" })).st == 403, "Wallet-Schlüssel schreibt Einkaufsliste");
ok((await call({ op: "siri", k: kWal2, txt: "Apple Pay: 2 Euro Kiosk · Karte: Test" })).st == 200 && (await psql(`select source from inbox where txt='Apple Pay: 2 Euro Kiosk · Karte: Test' order by id desc limit 1`)).out.trim() == "applepay", "Wallet-Schlüssel mit Apple-Pay-Text geht nicht");
ok((await call({ op: "siri", k: kSiri2, m: "stand" })).st == 200 && (await call({ op: "siri", k: kOld, m: "stand" })).st == 200, "Siri-/Bestandsschlüssel Lesemodus beeinträchtigt");
ok((await call({ op: "siri", k: kWal2, op2: "x", txt: "Apple Pay: 3 Euro Post" })).st == 200, "Wallet-POST mit Schlüssel im Body");
ok((await call({ op: "inbox", k: kWal2, all: true })).st == 401, "Wallet-Schlüssel ersetzt Anmeldung");
// Widerruf je Eingangsart
pr = await call({ op: "siri_key_revoke", scope: "bogus" }, tokA); ok(pr.st == 400, "Widerruf mit ungültigem Scope");
pr = await call({ op: "siri_key_revoke", scope: "wallet" }, tokB); ok(pr.st == 200 && (await call({ op: "siri", k: kWal, txt: "Apple Pay: 1 Euro wal-b" })).st == 200, "Konto B widerruft Schlüssel von Konto A");
pr = await call({ op: "siri_key_revoke", scope: "wallet" }, tokA); ok(pr.st == 200 && (await call({ op: "siri", k: kWal, txt: "Apple Pay: 1 Euro wal-weg" })).st == 401 && (await call({ op: "siri", k: kSiri2, txt: "Buchung: 1 Euro siri-ok" })).st == 200, "Widerruf wallet");
pr = await call({ op: "siri_key_revoke" }, tokA); ok(pr.st == 200 && (await call({ op: "siri", k: kOld, txt: "Buchung: 1 Euro alt-weg" })).st == 401 && (await call({ op: "siri", k: kSiri2, txt: "Buchung: 1 Euro siri-ok2" })).st == 200, "Widerruf Bestandsschlüssel");
pr = await call({ op: "siri_keys" }, tokA); ok(pr.j.keys.length == 1 && pr.j.keys[0].scope == "siri", "siri_keys nach Widerruf: " + JSON.stringify(pr.j.keys));
ok((await ca.rpc("siri_key_revoke", { p_user: A, p_scope: "siri" })).error != null, "siri_key_revoke über Nutzer-API aufrufbar");
// die Schlüssel tauchen in keinem Server-Log auf (der Handler schreibt nichts nach console)
ok(!/console\./.test(Deno.readTextFileSync(new URL("../../supabase/drafts/push-index.ts", import.meta.url)) + Deno.readTextFileSync(new URL("../../supabase/drafts/inbox-source-handlers.js", import.meta.url))), "console-Ausgabe im Server-Entwurf");
console.log(`Inbox-Herkunft E2E: ${n} Prüfungen · ${fail ? fail + " Fehler" : "keine Fehler"}`);
Deno.exit(fail ? 1 : 0);
