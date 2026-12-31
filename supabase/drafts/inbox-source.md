# Testentwurf: Herkunftsfeld für die Inbox (NICHT angewendet)

Stand: Entwurf für die Prüfung. Nichts davon ist in Supabase eingespielt, und der Client braucht es nicht.

## Problem
Siri-Kurzbefehle, Apple-Pay-Automation und der Dot-Eingang schreiben in dieselbe Tabelle `public.inbox` (`user_id`, `txt`, `status`). Es gibt kein Herkunftsmerkmal. Freitext wie „dot“ ist kein Merkmal, weil jeder ihn tippen kann.

## Vorschlag
- Neue Spalte `source text` mit Check `source in ('siri','applepay','dot')`, Standard NULL (= unbekannt).
- Schreibpfad kontrolliert: `push` (op `siri`) setzt `siri`, bzw. `applepay` beim Wallet-Format. Der Dot-Pfad setzt `dot` serverseitig mit eigenem Schlüssel. Clients (`inbox_add`) dürfen `source` nie setzen.
- Spalte bei bestehenden Zeilen unverändert lassen (NULL), keine Rückfüllung.

```sql
alter table public.inbox add column if not exists source text
  check (source is null or source in ('siri','applepay','dot'));
```

## Client
- Ohne das Feld (heute): nur Apple Pay (Wallet-Format) und Einkaufszettel/Wechselgeld bekommen einen Quellen-Chip. Siri/Dot-Einträge bekommen keinen, Text bleibt unverändert.
- Mit dem Feld: `source` müsste durch die textbasierte Abholung (`payLine`/`clipRun`) bis in `clipCommit` durchgereicht werden, dort `rec.src = source`. Das ist noch nicht gebaut und braucht einen eigenen Schritt samt Test.

## Negativtests (vor Einführung)
- `inbox_add` mit eigenem `source` wird abgelehnt oder ignoriert.
- Text „Buchung: … dot …“ ohne `source` ergibt keinen Dot-Chip.
- Wiederholter Abruf derselben Zeile bucht nicht doppelt und ändert `src` nicht.
