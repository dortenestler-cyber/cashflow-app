// TESTENTWURF, nicht deployt. Basis: Edge Function "push" (deployte Version 9, im Kopf "v11") plus Herkunft der Inbox-Einträge.
// Änderungen gegenüber der Basis sind mit "// source:" markiert: Import, op "siri" (Schreiben), op "inbox" (Lesen), op "inbox_add".
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";
import { siriWrite, inboxRead, inboxAdd, siriKeySet, siriKeysList, siriKeyRevoke } from "./inbox-source-handlers.js"; // source:
const sb = createClient(Deno.env.get("SUPABASE_URL"), Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"));
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-cron" };
const J = (o, st = 200) => new Response(JSON.stringify(o), { status: st, headers: { ...cors, "Content-Type": "application/json" } });
const UA = { "User-Agent": "Mozilla/5.0" };
async function cfg() {
  let { data } = await sb.from("push_cfg").select("*").eq("id", 1).single();
  if (!data.vapid_public) { const k = webpush.generateVAPIDKeys(); await sb.from("push_cfg").update({ vapid_public: k.publicKey, vapid_private: k.privateKey }).eq("id", 1); data = { ...data, vapid_public: k.publicKey, vapid_private: k.privateKey }; }
  webpush.setVapidDetails("https://dortenestler-cyber.github.io/cashflow-app/", data.vapid_public, data.vapid_private); return data;
}
async function sendTo(uid, msg) {
  const { data: subs } = await sb.from("push_subs").select("*").eq("user_id", uid); let n = 0;
  for (const s of subs || []) {
    try { await webpush.sendNotification(s.sub, JSON.stringify(msg), { TTL: 86400 }); n++; }
    catch (e) { if (e.statusCode === 404 || e.statusCode === 410) await sb.from("push_subs").delete().eq("endpoint", s.endpoint); }
  }
  return n;
}
// ---- Briefing ----
function berlin(d = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Berlin", weekday: "short", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(d).map((x) => [x.type, x.value]));
  return { wd: p.weekday, ymd: p.year + "-" + p.month + "-" + p.day, min: (+p.hour % 24) * 60 + +p.minute, dm: (+p.day) + "." + (+p.month) + "." };
}
const E0 = (v) => new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(v);
const PC = (v) => (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(1).replace(".", ",") + " %";
async function move(p, ws) {
  try {
    if (p.t === "krypto") {
      if (ws) {
        const c = await (await fetch("https://api.exchange.coinbase.com/products/" + p.s.toUpperCase() + "-EUR/candles?granularity=86400", { headers: UA })).json();
        if (!Array.isArray(c) || !c.length) return null; const last = c[0][4], base = (c.find((x) => x[0] * 1000 <= ws) || c[c.length - 1])[3];
        return base ? (last / base - 1) * 100 : null;
      }
      const s = await (await fetch("https://api.exchange.coinbase.com/products/" + p.s.toUpperCase() + "-EUR/stats", { headers: UA })).json();
      const o = +s.open, l = +s.last; return o && l ? (l / o - 1) * 100 : null;
    }
    let sym = p.s;
    if (/^[A-Z]{2}[A-Z0-9]{9}[0-9]$/.test(sym)) {
      const j = await (await fetch("https://query2.finance.yahoo.com/v1/finance/search?quotesCount=6&q=" + sym, { headers: UA })).json();
      const qs = j.quotes || []; const x = qs.find((q) => /\.DE$/.test(q.symbol)) || qs[0]; if (x) sym = x.symbol;
    }
    const r = (await (await fetch("https://query1.finance.yahoo.com/v8/finance/chart/" + encodeURIComponent(sym) + "?range=" + (ws ? "1mo" : "5d") + "&interval=1d", { headers: UA })).json()).chart.result[0];
    const ts = r.timestamp || [], cl = r.indicators.quote[0].close || [], pts = ts.map((t, i) => [t * 1000, cl[i]]).filter((x) => x[1] != null); if (pts.length < 2) return null;
    const last = pts[pts.length - 1][1];
    if (ws) { const before = pts.filter((x) => x[0] < ws); const base = before.length ? before[before.length - 1][1] : pts[0][1]; return (last / base - 1) * 100; }
    return (last / pts[pts.length - 2][1] - 1) * 100;
  } catch (_) { return null; }
}
async function compose(d, kind) {
  const B = berlin(), L = [], now = Date.now();
  const age = now - (d.at || 0);
  if (d.acc && d.acc.length) L.push(d.acc.map((a) => a.n + " " + E0(a.v)).join(" · "));
  if (d.vm != null) L.push("Vermögen: +" + E0(d.vm) + " diesen Monat");
  if (kind === "e" && d.sp && d.sp.d === B.ymd) L.push("Heute ausgegeben: " + E0(d.sp.v));
  if (d.pos && d.pos.length) {
    const mv = []; let tot = 0, val = 0;
    let wsum = 0, wpc = 0; for (const p of d.pos.slice(0, 15)) { const m = await move(p); if (m == null) continue; mv.push({ n: p.n, m }); tot += (p.v || 0) * m / 100; val += p.v || 0; wsum += p.w || 0; wpc += (p.w || 0) * m; }
    if (mv.length) {
      mv.sort((a, b) => Math.abs(b.m) - Math.abs(a.m));
      L.push((kind === "m" ? "Depot Vortag: " : "Depot heute: ") + (val ? (tot >= 0 ? "+" : "−") + E0(Math.abs(tot)) + " (" + PC(tot / val * 100) + ")" : wsum ? PC(wpc / wsum) : ""));
      L.push(mv.slice(0, 5).map((x) => x.n + " " + PC(x.m)).join(" · "));
    }
    if (kind === "m" && (B.wd === "Sat" || B.wd === "Sun")) {
      const di = B.wd === "Sat" ? 5 : 6, ws = Date.parse(B.ymd + "T00:00:00Z") - di * 864e5 - 3600e3; const wv = []; let wt = 0, wval = 0;
      let ww = 0, wwp = 0; for (const p of d.pos.slice(0, 15)) { const m = await move(p, ws); if (m == null) continue; wv.push({ n: p.n, m }); wt += (p.v || 0) * m / (100 + m); wval += (p.v || 0) / (1 + m / 100); ww += p.w || 0; wwp += (p.w || 0) * m; }
      if (wv.length) { wv.sort((a, b) => b.m - a.m); L.push("Woche: " + (wval ? (wt >= 0 ? "+" : "−") + E0(Math.abs(wt)) + " (" + PC(wt / wval * 100) + ")" : ww ? PC(wwp / ww) : "")); L.push(wv.map((x) => x.n + " " + PC(x.m)).join(" · ")); }
    }
  }
  const days = kind === "m" ? 4 : 2, start = kind === "m" ? 0 : 1, ev = {};
  for (const e of d.ev || []) { const dd = Math.round((Date.parse(e.d + "T12:00:00Z") - Date.parse(B.ymd + "T12:00:00Z")) / 864e5); if (dd >= start && dd < days) (ev[dd] = ev[dd] || []).push(e.t); }
  const lab = (k) => k == 0 ? "Heute" : k == 1 ? "Morgen" : new Date(Date.parse(B.ymd + "T12:00:00Z") + k * 864e5).toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "numeric", timeZone: "Europe/Berlin" });
  const ks = Object.keys(ev).map(Number).sort((a, b) => a - b);
  if (ks.length) ks.forEach((k) => L.push(lab(k) + ": " + ev[k].slice(0, 4).join(", ")));
  else L.push(kind === "m" ? "Keine besonderen Termine in den nächsten 3 Tagen." : "Morgen steht nichts Besonderes an.");
  if (age > 12 * 3600e3) L.push("(Kontostände von " + new Date(d.at).toLocaleString("de-DE", { timeZone: "Europe/Berlin", weekday: "short", hour: "2-digit", minute: "2-digit" }) + ")");
  return { title: (kind === "m" ? "Guten Morgen ☀️ " : "Tagesbilanz 🌙 ") + B.wd.replace("Mon", "Mo").replace("Tue", "Di").replace("Wed", "Mi").replace("Thu", "Do").replace("Fri", "Fr").replace("Sat", "Sa").replace("Sun", "So") + ", " + B.dm, body: L.join("\n"), tag: "brief-" + kind };
}
async function siriPush(uid, txt, big) {
  const { data: r } = await sb.from("push_brief").select("data").eq("user_id", uid).maybeSingle(); const d = r && r.data; if (!d || !d.opt || d.opt.s === false) return;
  if (big) return void await sendTo(uid, { title: "Neuer Beleg in CashFlow", body: "Tippe, um den Eintrag zu bestätigen.", tag: "siri" });
  const l = txt.toLowerCase(), cut = (s, n) => (s = s.replace(/\s+/g, " ").replace(/^[\s:,.\-–]+|[\s:,.\-–]+$/g, "")) && s.length > n ? s.slice(0, n - 1) + "…" : s;
  const noAmt = (s) => s.replace(/\d[\d.,]*\s*(€|euro\b|eur\b|cent\b)?/gi, " ").replace(/€/g, " ").replace(/\b(ich habe|habe|hab|ausgegeben|bezahlt|gezahlt|gekauft|für|kostet|euro)\b/gi, " ");
  const show = (s) => cut((d.opt.a ? s : noAmt(s)).replace(/^\s*(bei|beim|im|in)\s+/i, ""), 80);
  let k = "", t = "", b = "";
  if (/^(notbremse|impuls|ich habe (gerade )?(einen )?(kauf)?impuls|hilfe,? ich will)/.test(l)) { k = "urge"; t = "Siri: Kaufimpuls"; b = "Beim Öffnen kurz warten."; }
  else if (/einkaufs(liste|zettel)|auf die liste|^\s*(liste|einkauf)\b/i.test(txt)) { k = "shop"; t = "Siri: Einkaufsliste"; b = cut(txt.replace(/\b(setze?|schreibe?|packe?|füge|tu|bitte|hinzu|noch)\b/gi, " ").replace(/\b(auf|zur|in)\s+(die|den)?\s*(einkaufs(liste|zettel)|liste)\b/gi, " ").replace(/^\s*(einkaufs(liste|zettel)|liste|einkauf)\b\s*:?/i, " "), 80); }
  else if (/^\s*(journal|tagebuch|konsum-?journal)\b|^ich hatte (lust|den drang|einen kaufimpuls)|^kaufimpuls\b/i.test(txt)) { k = "journal"; t = "Siri: Journal-Eintrag"; b = cut(txt.replace(/^\s*(journal|tagebuch|konsum-?journal)\s*:?/i, ""), 60); }
  else if (/^(wunsch|ich wünsche mir|wunschliste|auf die wunschliste)/.test(l)) { k = "wish"; t = "Siri: Wunsch"; b = show(txt.replace(/^(auf die wunschliste|wunschliste|ich wünsche mir|wunsch)\s*:?/i, "")); }
  else if (/\?$|^(wie ?viel|was|wann|welche|kann ich|darf ich)\b/.test(l)) { k = "ask"; t = "Siri: Frage"; b = "Bitte in der App stellen."; }
  else if (/monatlich|jährlich|vierteljährlich|wöchentlich|dauerauftrag/.test(l)) { k = "rec"; t = "Siri: Dauerauftrag"; b = "Bitte prüfen."; }
  else if (/umbuch|übertrag|\bvon\b.+\b(auf|nach|zu|ins?)\b.+\b(konto|sparen|depot|tagesgeld|rücklage)/.test(l)) { k = "tr"; t = "Siri: Umbuchung"; b = show(txt.replace(/\b(umbuchung|umbuchen|übertrag(en)?)\b\s*:?/gi, " ").replace(/\bvon\b\s*/i, "").replace(/\s+\b(auf|nach|zu|ins?)\b\s+/i, " → ")); }
  else if (/einnahme|bekommen|erhalten|gehalt|eingang|eingegangen|erstattet|erstattung|zurück ?bekommen|verdient/.test(l)) { k = "in"; t = "Siri: Einnahme"; b = show(txt.replace(/\b(einnahme|bekommen|erhalten|eingang|eingegangen|verdient)\b\s*:?/gi, " ")); }
  else if (/\d/.test(l)) { k = "out"; t = "Siri: Ausgabe"; b = show(txt.replace(/^\s*ausgabe\s*:?/i, "")); }
  else { k = "other"; t = "Neue Siri-Eingabe"; b = d.opt.a ? cut(txt, 80) : ""; }
  await sendTo(uid, { title: t, body: (b ? b + (/[.!?…]$/.test(b) ? " " : ". ") : "") + "Tippe zum Bestätigen.", tag: "siri-" + k });
}
async function payPush(uid, txt) {
  const { data: r } = await sb.from("push_brief").select("data").eq("user_id", uid).maybeSingle(); const d = r && r.data; if (!d || !d.opt || d.opt.p === false) return;
  const head = txt.replace(/^apple ?pay\s*:?\s*/i, "").split("·")[0];
  const m = head.match(/(\d{1,3}(?:\.\d{3})+,\d{2}|\d+[.,]\d{1,2}|\d+)\s*(?:€|eur\b|euro\b)?/i);
  const amt = m ? +m[1].replace(/\.(?=\d{3})/g, "").replace(",", ".") : 0;
  const shop = (m ? head.replace(m[0], " ") : head).replace(/€|\beur\b|\beuro\b/gi, " ").replace(/\s+/g, " ").trim() || "Apple Pay";
  const k = shop.toLowerCase().replace(/[0-9.,/€-]+/g, " ").replace(/\s+/g, " ").trim();
  const mb = d.mb || {}; let bn = mb[k]; if (!bn && k) { const hit = Object.keys(mb).find((x) => k.startsWith(x) || x.startsWith(k)); if (hit) bn = mb[hit]; }
  const a = bn && (d.acc || []).find((x) => x.n === bn); const EC = (v) => new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(v);
  let body = "Tippe, um die Zahlung zu bestätigen.";
  if (a) {
    if (amt > 0) { a.v = Math.round(a.v - amt); if (a.d != null && d.left) a.d = Math.max(0, Math.round(a.v / d.left)); await sb.from("push_brief").update({ data: d }).eq("user_id", uid); }
    body = d.opt.a ? bn + ": noch ca. " + E0(a.v) + (a.d != null ? " · " + E0(a.d) + " pro Tag" : "") + ". Tippe zum Bestätigen."
      : (a.v < 0 ? bn + " ist überzogen." : a.d != null && a.d < 5 ? bn + " wird knapp." : bn + " liegt im Plan.") + " Tippe zum Bestätigen.";
  }
  await sendTo(uid, { title: d.opt.a && amt ? shop + " " + EC(amt) : "Apple Pay: " + shop, body, tag: "pay" });
}
async function stale() {
  const B = berlin(); if (B.min < 600 || B.min > 1260) return;
  const { data: rows } = await sb.from("push_brief").select("user_id,data,updated_at");
  for (const r of rows || []) {
    const d = r.data || {}; if (d.st === B.ymd || Date.now() - Date.parse(r.updated_at || 0) < 48 * 3600e3) continue;
    const { count } = await sb.from("inbox").select("id", { count: "exact", head: true }).eq("user_id", r.user_id).eq("status", "offen"); if (!count) continue;
    await sendTo(r.user_id, { title: "CashFlow wartet auf dich", body: count + (count === 1 ? " Eintrag" : " Einträge") + " aus Siri oder Apple Pay " + (count === 1 ? "wartet" : "warten") + " auf Bestätigung.", tag: "stale" });
    d.st = B.ymd; await sb.from("push_brief").update({ data: d }).eq("user_id", r.user_id);
  }
}
async function briefs() {
  const B = berlin(), we = B.wd === "Sat" || B.wd === "Sun"; let n = 0;
  const { data: rows } = await sb.from("push_brief").select("*");
  for (const r of rows || []) {
    const d = r.data || {}, o = d.opt || {}, tm = we ? (o.mw != null ? +o.mw : 480) : (o.mt != null ? +o.mt : 390), te = o.et != null ? +o.et : 1080;
    if (o.m !== false && B.min >= tm && B.min < tm + 90 && r.sent_m !== B.ymd) { await sendTo(r.user_id, await compose(d, "m")); await sb.from("push_brief").update({ sent_m: B.ymd }).eq("user_id", r.user_id); n++; }
    if (o.e !== false && B.min >= te && B.min < te + 90 && r.sent_e !== B.ymd) { await sendTo(r.user_id, await compose(d, "e")); await sb.from("push_brief").update({ sent_e: B.ymd }).eq("user_id", r.user_id); n++; }
  }
  return n;
}
export async function handler(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const c = await cfg(); const qp = Object.fromEntries(new URL(req.url).searchParams); const isGet = req.method === "GET"; const body = Object.assign(isGet ? {} : await req.json().catch(() => ({})), qp.op ? qp : {});
    const SAY = (s, st = 200, extra = {}) => isGet ? new Response(s, { status: st, headers: { ...cors, "Content-Type": "text/plain; charset=utf-8" } }) : J({ say: s, ...extra }, st);
    if (req.headers.get("x-cron") && req.headers.get("x-cron") === c.secret) {
      const { data: q } = await sb.from("push_queue").select("*").eq("sent", false).lte("at", new Date().toISOString()).order("at").limit(200);
      for (const m of q || []) {
        if (Date.now() - new Date(m.at).getTime() < 6 * 3600e3) await sendTo(m.user_id, { title: m.title, body: m.body, tag: m.tag });
        await sb.from("push_queue").update({ sent: true }).eq("id", m.id);
      }
      await sb.from("push_queue").delete().eq("sent", true).lt("at", new Date(Date.now() - 7 * 864e5).toISOString());
      try { await sb.from("inbox").delete().neq("status", "offen").lt("done_at", new Date(Date.now() - 60 * 864e5).toISOString()); } catch (_) {}
      let b = 0; try { b = await briefs(); } catch (_) {} try { await stale(); } catch (_) {} try { await sb.from("push_cfg").update({ last_cron: new Date().toISOString() }).eq("id", 1); } catch (_) {}
      return J({ ok: true, n: (q || []).length, briefs: b });
    }
    if (body.op === "siri") {
      const raw = String(body.k || ""); if (raw.length < 16) return SAY("Kein gültiger CashFlow-Schlüssel im Kurzbefehl.", 401);
      const hb = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw))); const kh = Array.from(hb).map((x) => x.toString(16).padStart(2, "0")).join("");
      const { data: kr } = await sb.from("siri_keys").select("user_id,scope").eq("key_hash", kh).maybeSingle(); // source: scope des Schlüssels
      if (!kr) return SAY("Dieser Schlüssel ist nicht mehr gültig. Bitte in CashFlow unter Siri und Kurzbefehle neu erzeugen.", 401);
      const su = kr.user_id;
      /* source: Wallet-Schlüssel dürfen nur Apple-Pay-Zahlungen ablegen: keine Lese-Modi (stand, leisten, woche, ics), keine anderen Eingaben */
      if (kr.scope === "wallet" && (body.m || !/^\s*apple ?pay\b/i.test(String(body.txt || "")))) return SAY("Dieser Schlüssel gilt nur für Apple-Pay-Zahlungen.", 403);
      if (body.m === "leisten" || body.m === "woche" || body.m === "ics") {
        const { data: r } = await sb.from("push_brief").select("data").eq("user_id", su).maybeSingle(); const d = (r && r.data) || null;
        if (!d) return SAY("Noch keine Daten. Öffne CashFlow einmal mit eingeschalteten Mitteilungen.");
        const B = berlin();
        if (body.m === "woche") {
          const lim = new Date(Date.parse(B.ymd + "T12:00:00Z") + 7 * 864e5).toISOString().slice(0, 10);
          const L = (d.cal || d.ev || []).filter((e) => e.d >= B.ymd && e.d <= lim);
          return SAY(L.length ? "Diese Woche: " + L.slice(0, 8).map((e) => (e.d === B.ymd ? "heute" : new Date(e.d + "T12:00:00Z").toLocaleDateString("de-DE", { weekday: "long", timeZone: "Europe/Berlin" })) + " " + e.t).join(", ") + "." : "In den nächsten 7 Tagen steht nichts an.");
        }
        if (body.m === "leisten") {
          const t = String(body.txt || ""), mm = t.match(/(\d+(?:[.,]\d{1,2})?)/), a = mm ? +mm[1].replace(",", ".") : 0;
          if (!a) return SAY("Sag einen Betrag, zum Beispiel: 80 Euro.");
          const low = t.toLowerCase(), accs = (d.acc || []).filter((x) => x.d != null);
          const acc = accs.find((x) => low.includes(x.n.toLowerCase())) || accs.find((x) => /gönn/i.test(x.n)) || accs[0];
          if (!acc) return SAY("Ich finde kein Budget.");
          const after = acc.v - a, pd = Math.max(after, 0) / Math.max(d.left || 1, 1);
          let s = after < 0 ? "Nein. " + acc.n + " hat nur noch " + E0(acc.v) + ". Es würden " + E0(-after) + " fehlen." : (a >= 50 || pd < 5 ? "Ja, aber. " : "Ja. ") + acc.n + " hat noch " + E0(acc.v) + ". Danach blieben " + E0(after) + ", also " + E0(pd) + " pro Tag.";
          if (a >= 50) s += " Ab 50 Euro gilt deine Regel: erst auf die Wunschliste.";
          return SAY(s);
        }
        const es = (x) => String(x).replace(/[,;]/g, (c) => "\\" + c), stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
        const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//CashFlow//DE", "CALSCALE:GREGORIAN", "X-WR-CALNAME:CashFlow", "REFRESH-INTERVAL;VALUE=DURATION:PT6H", "X-PUBLISHED-TTL:PT6H"];
        (d.cal || []).forEach((e, i) => { const dt = e.d.replace(/-/g, ""), nx = new Date(Date.parse(e.d + "T12:00:00Z") + 864e5).toISOString().slice(0, 10).replace(/-/g, "");
          L.push("BEGIN:VEVENT", "UID:" + dt + "-" + (e.u || i) + "@cashflow", "DTSTAMP:" + stamp, "DTSTART;VALUE=DATE:" + dt, "DTEND;VALUE=DATE:" + nx, "SUMMARY:" + es(e.t), "TRANSP:TRANSPARENT", "END:VEVENT"); });
        L.push("END:VCALENDAR");
        return new Response(L.join("\r\n"), { headers: { ...cors, "Content-Type": "text/calendar; charset=utf-8" } });
      }
      if (body.m === "stand") {
        const { data: r } = await sb.from("push_brief").select("data,updated_at").eq("user_id", su).maybeSingle(); const d = (r && r.data) || null;
        if (!d) return SAY("Noch keine Daten. Öffne CashFlow einmal mit eingeschalteten Mitteilungen.");
        const B = berlin(), L = []; const at = d.at ? new Date(d.at) : null;
        if (d.acc && d.acc.length) L.push(d.acc.map((a) => a.n + ": noch " + E0(a.v) + (a.d != null ? ", heute " + E0(a.d) : "")).join(". ") + ".");
        if (d.sp && d.sp.d === B.ymd && d.sp.v) L.push("Heute ausgegeben: " + E0(d.sp.v) + ".");
        if (d.vm) L.push("Ins Vermögen diesen Monat: " + E0(d.vm) + ".");
        const evs = (d.ev || []).filter((e) => e.d >= B.ymd).slice(0, 4).map((e) => (e.d === B.ymd ? "heute " : "") + e.t); if (evs.length) L.push("Demnächst: " + evs.join(", ") + ".");
        if (d.pos && d.pos.length) { let ws = 0, wp = 0; for (const p of d.pos.slice(0, 10)) { const m = await move(p); if (m == null) continue; ws += p.w || 0; wp += (p.w || 0) * m; } if (ws) L.push("Depot heute " + PC(wp / ws) + "."); }
        if (at) L.push("Stand " + new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin", weekday: "long", hour: "2-digit", minute: "2-digit" }).format(at) + " Uhr.");
        return SAY(L.join(" ") || "Keine Daten vorhanden.", 200, { v: 11 });
      }
      const txt0 = String(body.txt || "").trim(), big = /^(beleg|mitteilung|mail|sms)\s*:/i.test(txt0), txt = txt0.slice(0, big ? 4000 : 300); if (!txt) return SAY("Ich habe nichts verstanden.");
      const { count } = await sb.from("inbox").select("id", { count: "exact", head: true }).eq("user_id", su).eq("status", "offen"); if ((count || 0) >= 200) return SAY("Die Ablage ist voll. Öffne CashFlow einmal, dann geht es weiter.");
      const { error } = await siriWrite(sb, su, txt, kr.scope); if (error) return SAY("Konnte nicht speichern.", 500); // source: Herkunft nur aus dem Schlüssel-Scope, nie aus dem Text
      if (/^apple ?pay/i.test(txt)) { try { await payPush(su, txt); } catch (_) {} } else { try { await siriPush(su, txt, big); } catch (_) {} }
      return SAY(big ? "In CashFlow abgelegt. Beim Öffnen bestätigen." : "Notiert: " + txt, 200, { v: 11 });
    }
    if (body.op === "ping") return J({ pong: true, v: 11 });
    const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: u } = await sb.auth.getUser(jwt); const uid = u && u.user && u.user.id;
    if (!uid) return J({ error: "not signed in" }, 401);
    if (body.op === "key") { const { data: br } = await sb.from("push_brief").select("sent_m,sent_e,updated_at").eq("user_id", uid).maybeSingle(); const { count: subs } = await sb.from("push_subs").select("endpoint", { count: "exact", head: true }).eq("user_id", uid); return J({ key: c.vapid_public, v: 11, cron: c.last_cron || null, sm: br && br.sent_m, se: br && br.sent_e, bu: br && br.updated_at, subs: subs || 0, now: berlin().ymd }); }
    if (body.op === "sub") { await sb.from("push_subs").upsert({ endpoint: body.sub.endpoint, user_id: uid, sub: body.sub }); return J({ ok: true }); }
    if (body.op === "unsub") { await sb.from("push_subs").delete().eq("endpoint", body.endpoint).eq("user_id", uid); return J({ ok: true }); }
    if (body.op === "plan") {
      await sb.from("push_queue").delete().eq("user_id", uid).eq("sent", false);
      const items = (body.items || []).slice(0, 30).map((x) => ({ user_id: uid, at: new Date(x.at).toISOString(), title: String(x.title).slice(0, 120), body: String(x.body || "").slice(0, 300), tag: x.tag || null }));
      if (items.length) await sb.from("push_queue").insert(items);
      return J({ ok: true, n: items.length, v: 11 });
    }
    if (body.op === "brief") { const { error } = await sb.from("push_brief").upsert({ user_id: uid, data: body.data, updated_at: new Date().toISOString() }); if (error) return J({ error: error.message }, 500); return J({ ok: true, v: 11 }); }
    if (body.op === "brieftest") { const { data: r } = await sb.from("push_brief").select("*").eq("user_id", uid).single(); const d = (r && r.data) || body.data || {}; const m = await compose(d, body.kind === "e" ? "e" : "m"); const n = await sendTo(uid, m); if (body.real && n) await sb.from("push_brief").update(body.kind === "e" ? { sent_e: berlin().ymd } : { sent_m: berlin().ymd }).eq("user_id", uid); return J({ ok: true, sent: n, msg: m }); }
    if (body.op === "siri_key") { const kh = String(body.h || ""); if (!/^[0-9a-f]{64}$/.test(kh)) return J({ error: "bad key" }, 400); const { error } = await siriKeySet(sb, uid, kh, body.scope); if (error) return J({ error: error.message }, 500); return J({ ok: true, v: 11 }); } // source: atomar, je scope
    if (body.op === "siri_keys") { const r = await siriKeysList(sb, uid); if (r.error) return J({ error: r.error }, 500); return J({ ...r, v: 11 }); } // source: nur Eingangsarten, nie Schlüssel
    if (body.op === "siri_key_revoke") { const r = await siriKeyRevoke(sb, uid, body.scope); if (r.error) return J({ error: r.error }, r.error === "bad scope" ? 400 : 500); return J({ ok: true, v: 11 }); } // source: Widerruf je Eingangsart
    if (body.op === "inbox") { const { data: rows, error } = await inboxRead(sb, uid, !!body.all); if (error) return J({ error: error.message }, 500); return J({ items: rows || [], v: 11 }); } // source: liefert `source` mit
    if (body.op === "inbox_set") { const ids = (body.ids || []).map(Number).filter(Boolean), st = ["gebucht", "verworfen", "erledigt", "offen"].includes(body.st) ? body.st : "erledigt"; if (ids.length) await sb.from("inbox").update({ status: st, done_at: st === "offen" ? null : new Date().toISOString() }).eq("user_id", uid).in("id", ids); return J({ ok: true, v: 11 }); }
    if (body.op === "inbox_add") { const r = await inboxAdd(sb, uid, body); if (r.error) return J({ error: r.error }, 500); return J({ items: r.items, acks: r.acks || [], v: 11 }); } // source: Client-`source` wird ignoriert, `from` wird serverseitig nachgeschlagen
    if (body.op === "inbox_del") { const ids = (body.ids || []).map(Number).filter(Boolean); if (ids.length) await sb.from("inbox").update({ status: "erledigt", done_at: new Date().toISOString() }).eq("user_id", uid).eq("status", "offen").in("id", ids); return J({ ok: true, v: 11 }); }
    if (body.op === "test") return J({ ok: true, sent: await sendTo(uid, { title: "CashFlow", body: "Mitteilungen funktionieren. 👍", tag: "test" }) });
    return J({ error: "unknown op" }, 400);
  } catch (e) { return J({ error: String(e) }, 500); }
}
if (import.meta.main !== false && Deno.env.get("PUSH_NO_SERVE") !== "1") Deno.serve(handler);
