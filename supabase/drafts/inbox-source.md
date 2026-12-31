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
- Beim Einfügen im Zweig `op === "siri"`: `insert({ user_id: su, txt, source: /^apple ?pay/i.test(txt) ? "applepay" : "siri" })`.
- Im Zweig `op === "inbox"`: `select("id,txt,created_at,status,done_at,source")` und in der Nicht-`all`-Variante ebenso.
- `inbox_add` bleibt unverändert (Trigger setzt NULL).

## Reihenfolge (kompatibel)
1. **Client v837 ausliefern.** Funktioniert ohne Feld (kein Chip für Siri/Dot, Apple Pay wie bisher).
2. **SQL einspielen** (`inbox-source.sql`): nur additive Spalte und Trigger. Alte `push`-Version v9 läuft weiter.
3. **`push` neu deployen** mit dem Patch oben. Ab jetzt tragen neue Siri/Apple-Pay-Zeilen eine Herkunft.
4. **Dot-Weg** stellt auf `source='dot'` um.
5. Negativtests aus dem SQL-Kommentar gegen eine Test-Instanz, dann erst produktiv.

## Rollback
Umgekehrt: Dot-Weg ohne `source`, `push` auf v9 zurück, dann Trigger, Funktion und Spalte löschen (Rollback-SQL in der Datei). Der Client bleibt kompatibel. Bereits gebuchte Buchungen behalten ihr lokales `src`, es sind keine Daten betroffen.

## Restrisiken
- Wer den Service-Schlüssel hat, kann jede Herkunft setzen. Schlüssel nie in Clients oder Assistenten.
- Zeilen, die die App selbst neu einreiht (Smart-Zeilen über `inbox_add`), verlieren ihre Herkunft (werden unbekannt).
- Echter Test mit iPhone und Supabase steht aus.
