# Testentwurf: Herkunft der Inbox-Einträge (Siri, Apple Pay, Dot)

**Status: Entwurf. In Supabase ist nichts angewendet. Migration und Merge brauchen Dodos Freigabe.**

## Ziel
Richtige Hashtag-Chips für Siri, Apple Pay und Dot, ohne Freitext zu vertrauen. Einträge ohne Herkunft bleiben „unbekannt“ (kein Chip).

## Datenfluss
1. **Schreibweg (nur serverseitig):**
   - `push` (op `siri`) setzt `source='applepay'` bei Wallet-Format (Text beginnt mit „Apple Pay“), sonst `source='siri'`.
   - Der Dot-Weg schreibt mit seiner serverseitigen Rolle `source='dot'`.
   - Client-Rollen (`anon`, `authenticated`) können `source` nicht setzen: Trigger in `inbox-source.sql` setzt es auf NULL zurück. `inbox_add` aus der App liefert damit immer NULL (unbekannt).
2. **Lesen:** `push` (op `inbox`) liefert zusätzlich `source` (Auswahlliste um `source` erweitern).
3. **Client (diese Änderung, v837):** `siriPull` merkt sich je Zeile `source` (nur `siri|applepay|dot`, alles andere = leer) unter dem Zeilenschlüssel. `clipRun` setzt `rec.src` beim Buchen, auch über die Buchungsmaske (`sx`). Die Anzeige zeigt den Chip nur aus `src`.
4. **Altbestand:** Zeilen ohne `source` und bereits gebuchte Buchungen bleiben unbekannt, nichts wird nachgetragen oder umgeschrieben.

## Patch für `push` (Entwurf)
Die Handler stehen als lauffähiger Code in `supabase/drafts/inbox-source-handlers.js` (`siriWrite`, `inboxRead`, `inboxAdd`, `sourceForSiri`) und ersetzen in `push` die Stellen für `op: "siri"`, `"inbox"` und `"inbox_add"`.
- `op "siri"`: Herkunft kommt vom Weg: Text beginnt mit „Apple Pay“ → `applepay`, sonst `siri`. `dot` ist über diesen Zugang nie möglich.
- `op "inbox"`: liefert zusätzlich `source`.
- `op "inbox_add"` (Client): ein vom Client gesendetes `source` wird ignoriert. Mit `from` (ID einer eigenen Zeile) schlägt der Server die Herkunft nach, damit wieder eingereihte Smart-Zeilen sie behalten. Fremde IDs ergeben NULL.

## Wie Dot den vorhandenen Weg sicher nutzt
- Dot schreibt weiter in `public.inbox` über seinen autorisierten serverseitigen Weg, zusätzlich mit `source = 'dot'` (reines INSERT mit `user_id`, `txt`, `source`). Beispiel (synthetisch): `insert into public.inbox(user_id, txt, source) values ('<user>', 'Buchung: 12,34 Euro Testladen', 'dot');`
- Der Trigger lässt `source` nur für andere Rollen als `anon`/`authenticated` durch. Der Dot-Weg darf deshalb nie mit einem Nutzer-JWT laufen. Kein Service-Schlüssel in Clients, im Repo oder im Assistenten; er bleibt in der Umgebung des Connectors.
- Der Siri-Kurzbefehl-Schlüssel (nur ein Hash in `siri_keys`) ist an das Konto gebunden, nicht an die Herkunft. Wer ihn hat, kann `siri` oder `applepay` schreiben, aber nie `dot`. `applepay` unterscheidet sich von `siri` nur durch das Textformat; beides ist derselbe Vertrauensgrad.

## Lokaler End-to-End-Test (ohne Supabase, nur synthetisch)
`tools/inbox-source-e2e/run.sh` startet ein frisches Postgres 16 mit Rollen `anon`, `authenticated`, `service_role`, PostgREST 12 und führt `test.ts` unter Deno mit supabase-js über HTTP aus (JWTs je Rolle). Voraussetzungen: Postgres-Binärdateien (`PGBIN`), `postgrest`, `deno`. Geprüft (26 Prüfungen):
- Migration, Rollback (keine Zeilenverluste, Spalte weg), erneute Migration; Altbestand bleibt NULL.
- Herkunft je Weg (`siri`, `applepay`, `dot`), Text „dot“ über Siri bleibt `siri`.
- Client-Rollen können `source` weder setzen noch ändern noch löschen; `anon` kann nicht schreiben; ungültiger Wert wird abgelehnt; Konto B sieht und beschreibt Konto A nicht.
- Wiedereinreihung behält die Herkunft, Wiederholung legt kein Duplikat an, Fremd-ID und Client-`source` ergeben NULL.
- Gegenprobe: ohne Trigger schlagen drei Prüfungen fehl.
Nicht Teil des Tests: die echte `push`-Funktion samt Web-Push und Supabase-Auth (die Handler laufen mit demselben Client, aber ohne die Gesamtfunktion), das echte Supabase-Schema und echte RLS-Regeln.

## Reihenfolge (kompatibel)
1. **Client v837 ausliefern.** Funktioniert ohne Feld (kein Chip für Siri/Dot, Apple Pay wie bisher).
2. **SQL einspielen** (`inbox-source.sql`): nur additive Spalte und Trigger. Alte `push`-Version v9 läuft weiter.
3. **`push` neu deployen** mit dem Patch oben. Ab jetzt tragen neue Siri/Apple-Pay-Zeilen eine Herkunft.
4. **Dot-Weg** stellt auf `source='dot'` um.
5. `tools/inbox-source-e2e/run.sh` gegen den Entwurf, danach dieselben Negativtests gegen eine Test-Instanz mit dem echten Schema, dann erst produktiv.

## Rollback
Umgekehrt: Dot-Weg ohne `source`, `push` auf v9 zurück, dann Trigger, Funktion und Spalte löschen (Rollback-SQL in der Datei). Der Client bleibt kompatibel. Bereits gebuchte Buchungen behalten ihr lokales `src`, es sind keine Daten betroffen.

## Restrisiken
- Wer den Service-Schlüssel hat, kann jede Herkunft setzen. Schlüssel nie in Clients oder Assistenten.
- Zeilen, die die App selbst neu einreiht (Smart-Zeilen über `inbox_add`), verlieren ihre Herkunft (werden unbekannt).
- Echter Test mit iPhone und Supabase steht aus.
