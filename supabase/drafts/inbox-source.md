# Testentwurf: Herkunft der Inbox-Einträge (Siri, Apple Pay, Dot)

**Status: Entwurf. In Supabase ist nichts angewendet. Migration und Merge brauchen Dodos Freigabe.**

## Ziel
Richtige Hashtag-Chips für Siri, Apple Pay und Dot, ohne Freitext zu vertrauen. Einträge ohne Herkunft bleiben „unbekannt“ (kein Chip).

## Datenfluss
1. **Schreibweg (nur serverseitig):**
   - `push` (op `siri`) setzt die Herkunft aus dem **Geltungsbereich (scope) des authentifizierten Schlüssels**: `wallet` → `applepay`, `siri` → `siri`, kein scope (alle bisherigen Schlüssel) → NULL = unbekannt. Der Text zählt nie, auch nicht mit „Apple Pay:“-Präfix.
   - Der Dot-Weg schreibt mit seiner serverseitigen Rolle `source='dot'`.
   - Client-Rollen (`anon`, `authenticated`) können `source` nicht setzen: Trigger in `inbox-source.sql` setzt es auf NULL zurück. `inbox_add` aus der App liefert damit immer NULL (unbekannt).
2. **Lesen:** `push` (op `inbox`) liefert zusätzlich `source` (Auswahlliste um `source` erweitern).
3. **Client (diese Änderung, v837):** `siriPull` merkt sich je Zeile `source` (nur `siri|applepay|dot`, alles andere = leer) unter dem Zeilenschlüssel. `clipRun` setzt `rec.src` beim Buchen, auch über die Buchungsmaske (`sx`). Die Anzeige zeigt den Chip nur aus `src`.
4. **Altbestand:** Zeilen ohne `source` und bereits gebuchte Buchungen bleiben unbekannt, nichts wird nachgetragen oder umgeschrieben.

## Patch für `push` (Entwurf)
Die vollständige Funktion steht in `supabase/drafts/push-index.ts` (deployter Stand v9 plus drei markierte Stellen, mit `// source:` gekennzeichnet). Die Handler dazu liegen in `supabase/drafts/inbox-source-handlers.js` (`siriWrite`, `inboxRead`, `inboxAdd`, `sourceForSiri`) und ersetzen die Stellen für `op: "siri"`, `"inbox"` und `"inbox_add"`. Bitte vor dem Einspielen die deployte Version erneut mit dem Entwurf vergleichen (Diff), damit zwischenzeitliche Änderungen nicht verloren gehen.
- `op "siri"`: Herkunft nur aus dem scope des Schlüssels (siehe oben). `dot` ist über diesen Zugang nie möglich. `op "siri_key"` (angemeldet) rotiert je Konto und scope atomar über `siri_key_set` (ein Upsert auf den eindeutigen Index; andere scopes und Altschlüssel ohne scope bleiben gültig; ungültiger scope ändert nichts).
- `op "inbox"`: liefert zusätzlich `source`.
- `op "inbox_add"` (Client): ein vom Client gesendetes `source` wird ignoriert. Einträge **mit** `from` laufen ausschließlich über die Datenbankfunktion `inbox_convert` (eine Transaktion, `FOR UPDATE` auf das Original, nach dem Lock erneute Suche nach `converted_from`; **nie** ein normales Einfügen als Ausweichweg). Strikte Bindung `inbox_bound`: der neue Text muss eine kanonische Zeile `Buchung: [Gutschrift ]Händler Betrag[ · Datum]` sein, Betrag und jedes Händlerwort müssen im Originaltext stehen. Antwort je Zeile ein Status in `acks`: `converted` (neue Zeile mit Herkunft, Original erledigt), `retry` (identischer Text, dieselbe Zeile), `review` (nicht bindbar: nichts eingefügt, Original unverändert), `conflict` (Original schon anders umgewandelt), `gone` (fremd/unbekannt), `error` (Datenbankfehler, alles zurückgerollt). Die App löscht das Original erst nach `converted`/`retry`/`review`; bei `review` landet die Zeile in der manuellen Prüfung (Einstellungen), bei allem anderen bleibt sie unangetastet. Ohne `from` (lokal liegengebliebene Zahlungen) wird normal ohne Herkunft eingefügt. Nur `service_role` darf die Funktionen ausführen, keine neuen Client-Policies.

## Notiz ohne Quellenwort (v857)
Heute steht bei Dot-Einträgen das Wort „Dot“ vorn im Text („Buchung: 9,10 Euro Dot brezen kolb“) und damit in der Notiz. Das Wort ist kein Merkmal, jeder kann es tippen. Darum gilt:
- **Client:** Nur wenn die Zeile serverseitig `source='dot'` trägt, entfernt die App ein führendes „Dot“ aus der Notiz (Bestätigungskarte, Bearbeiten-Maske, Buchung). Die Herkunft erscheint als `#Dot` in der Bestätigungskarte, in der Maske („Quelle“) und in der Buchungsliste. Ohne Feld bleibt der Text unverändert und es gibt kein Kennzeichen.
- **Dot-Schreiber (ChatGPT-Assistent):** Muss mit der Umstellung `source='dot'` setzen. Das Wort „Dot“ im Text ist dann unnötig und sollte weggelassen werden (die App entfernt es sonst nur führend). Ohne diese Umstellung bleibt die Notiz wie heute.

## Wie Dot den vorhandenen Weg sicher nutzt
- Dot schreibt weiter in `public.inbox` über seinen autorisierten serverseitigen Weg, zusätzlich mit `source = 'dot'` (reines INSERT mit `user_id`, `txt`, `source`). Beispiel (synthetisch): `insert into public.inbox(user_id, txt, source) values ('<user>', 'Buchung: 12,34 Euro Testladen', 'dot');`
- Der Trigger lässt `source` nur für andere Rollen als `anon`/`authenticated` durch. Der Dot-Weg darf deshalb nie mit einem Nutzer-JWT laufen. Kein Service-Schlüssel in Clients, im Repo oder im Assistenten; er bleibt in der Umgebung des Connectors.
- Schlüssel (nur ein Hash in `siri_keys`) sind an Konto **und** Eingangsart gebunden. Ein `siri`-Schlüssel kann nur `siri` schreiben, ein `wallet`-Schlüssel nur `applepay`, nie `dot`. Bisherige Schlüssel ohne scope ergeben keine Herkunft.
- **Für die Siri- und Apple-Pay-Chips** braucht es je Eingangsart einen eigenen Schlüssel: zwei Kurzbefehl-Vorlagen in der App (noch nicht gebaut: UI unter Einstellungen › Siri & Kurzbefehle, beim Erzeugen `scope` mitsenden) und dass Dodo den Wallet-Kurzbefehl einmal mit dem neuen Schlüssel aktualisiert. Bis dahin bleiben Siri- und Apple-Pay-Einträge ohne Chip; alte Tags wie `#siri` erscheinen wie früher als einfache Tags.

## Lokaler End-to-End-Test (ohne Supabase, nur synthetisch)
`tools/inbox-source-e2e/run.sh` startet ein frisches Postgres 16 mit Rollen `anon`, `authenticated`, `service_role`, PostgREST 12 und führt `test.ts` unter Deno mit supabase-js über HTTP aus (JWTs je Rolle). Voraussetzungen: Postgres-Binärdateien (`PGBIN`), `postgrest`, `deno`. Geprüft (60 Prüfungen mit der echten, fail-closed RLS-Konfiguration; zweiter Lauf `E2E_POLICIES=1` mit 59 Prüfungen zeigt, dass der Trigger auch greift, falls später Client-Policies ergänzt werden; davon 16 mit der vollständigen `push-index.ts` über einen Auth-Stub: Siri-Schlüssel gültig/falsch/zu kurz, Herkunft vom Weg, Body-`source` wirkungslos, Apple-Pay-Zweig mit Datenbankschreiben, `inbox` mit/ohne/ungültiger Anmeldung, Konto-Trennung, Wiedereinreihung und Retry über die Funktion, Statuswechsel ändert Herkunft nicht):
- Migration, Rollback (keine Zeilenverluste, Spalte weg), erneute Migration; Altbestand bleibt NULL.
- Herkunft nur aus dem Schlüssel-Scope (`siri`, `wallet`→`applepay`, ohne scope NULL) und dem Dot-Weg (`dot`); Text („Apple Pay:“, „dot“) ändert nie etwas; Schlüsselersatz je scope.
- Reale Konfiguration (RLS aktiv, keine Policies, Grants für alle drei Rollen): `authenticated` und `anon` können weder lesen noch schreiben, ändern oder löschen; nur die `push`-Handler mit Konto-Bindung funktionieren. Client-Rollen können `source` weder setzen noch ändern noch löschen; `anon` kann nicht schreiben; ungültiger Wert wird abgelehnt; Konto B sieht und beschreibt Konto A nicht.
- Wiedereinreihung behält die Herkunft, Wiederholung legt kein Duplikat an, Fremd-ID und Client-`source` ergeben NULL.
- Gegenprobe: ohne Trigger schlagen drei Prüfungen fehl.
Nicht Teil des Tests: der echte Web-Push-Versand (web-push erlaubt nur https-Endpunkte; geprüft wird, dass der Benachrichtigungspfad läuft und in die Datenbank schreibt), die echte Supabase-Auth (ein Stub prüft die JWT-Signatur), das echte Supabase-Schema mit echten RLS-Regeln, iPhone.

## Kleinster kompatibler Ablauf und Rollback
Jeder Schritt ist für sich kompatibel; zwischen den Schritten bleibt die App benutzbar.
1. **Client ausliefern** (dieser PR, nach Freigabe). Ohne Feld: Apple Pay (Wallet-Format), Einkaufszettel und Wechselgeld zeigen Chips, Siri/Dot nicht. Nichts bricht.
2. **SQL** (`inbox-source.sql`) einspielen: nullable Spalte, Check, Trigger. Die alte `push`-Version v9 schreibt weiter ohne `source` (NULL = unbekannt). Prüfen: Negativtests aus dem SQL-Kommentar.
3. **`push` ersetzen** durch `push-index.ts` (vorher Diff gegen die deployte Version). Neue Zeilen tragen `siri`/`applepay` nur, wenn sie über einen Schlüssel mit scope kommen (sonst NULL). Der Client zeigt dann Siri- und Apple-Pay-Chips auch für den Kurzbefehl.
4. **Dot-Weg** auf `source='dot'` umstellen. Erst danach erscheinen Dot-Chips.
5. Optional: diesen E2E-Lauf gegen eine Test-Instanz mit dem echten Schema wiederholen, bevor Schritt 2 produktiv läuft.

**Rollback (umgekehrt):** Dot-Weg ohne `source` → `push` auf v9 zurück → Rollback-SQL (Trigger, Funktion, Spalte). Der Client bleibt in jedem Zustand kompatibel. Bereits gebuchte Buchungen behalten ihr lokales `src`. Der Rollback wurde im E2E-Test ohne Zeilenverlust geprüft.

## Restrisiken
- Wer den Service-Schlüssel hat, kann jede Herkunft setzen. Schlüssel nie in Clients, Repo oder Assistenten.
- Zeilen, die die App ohne `from` neu einreiht, verlieren die Herkunft (werden unbekannt).
- Ohne getrennte Schlüssel je Eingangsart gibt es keine nachweisbare Siri- oder Apple-Pay-Herkunft (bewusst kein Chip statt eines geratenen).
- Das echte RLS-Regelwerk wurde anhand der von Dodo gemeldeten Metadaten nachgebildet (keine Policies, Grants für alle Rollen), nicht gegen die echte Datenbank geprüft. Echtes RLS-Staging, echtes Supabase-Auth und echter Push sind Freigabekriterien.
- Test läuft bisher nicht in der CI (braucht Postgres, PostgREST, Deno).


## Nachtrag v860: Bindung, Mehrzeilen-Rückweg, Übergang v9 → v11
- **Bindung** (`inbox_bound`): nur eindeutige Fälle wandeln automatisch um. Betragskandidaten sind Dezimalbeträge ohne Datum, Uhrzeit und Einzelpreise (ct/kWh, €/Min.); bei mehreren Kandidaten muss der gewählte Betrag direkt hinter einem Summenwort stehen, sonst `review`. Die Richtung muss passen: `Gutschrift` nur bei Eingangswort im Original (wie in der App), sonst `review`. Jedes Händlerwort muss im Original stehen.
- **Rückweg je unveränderlicher Inbox-ID**: die App führt Umwandlungen als `{txt, from}` je ID (zwei echte Käufe mit gleichem Text überschreiben sich nicht). Gelöscht wird nur nach `converted`/`retry`/`review`. Die manuelle Prüfung bekommt die feste ID `rv<Inbox-ID>`, wiederholte Abrufe oder verlorene Löschantworten legen sie nicht doppelt an.
- **Übergang**: deployter push v9 liefert kein `acks`. Die App behandelt das als älteren Server (Zeile wurde bereits eingefügt, Original wird wie bisher gelöscht). Neuer Server mit alter App: die alte App sendet kein `from`, es wird normal ohne Herkunft eingefügt. Reihenfolge wie oben (App zuerst, dann SQL, dann push).
- **Tests**: E2E nutzt den echten `smartTxt` der App gegen die Server-Bindung (eindeutige Fälle, mehrdeutige Belege, Tarif, Gutschrift/Richtung, zwei gleiche Käufe). Plausi prüft den Client-Rückweg (Ack je ID, Netzabbruch, älterer Server, doppelte Prüfung).
- **Nicht staging-nah geprüft**: echte Supabase-Auth/Web-Push, echtes RLS-Staging, Schlüssel-UI je Eingangsart (noch nicht gebaut), iPhone. Bis dahin kein Live-Schritt.
- **Rollback**: pro Schritt umkehrbar, Reihenfolge umgekehrt (push v9 zurück, SQL-Rollback-Zeilen in `inbox-source.sql`, App-Stand zurück). Vorhandene Buchungen und Zeilen bleiben erhalten (`source` und `converted_from` sind nullable Zusatzspalten).

## Nachtrag: Wallet-Schlüssel nur für Apple-Pay-Eingang
- Ein Schlüssel mit scope `wallet` darf ausschließlich Texte ablegen, die mit `Apple Pay` beginnen. Jeder Lesemodus (`m=stand|leisten|woche|ics`, jeder andere `m`) und jede andere Eingabe liefert 403 (Tests in `test.ts`). Siri- und Bestandsschlüssel bleiben unverändert. Auf alle anderen Operationen (Posteingang, Schlüsselverwaltung, Push) hat kein Kurzbefehl-Schlüssel Zugriff, dafür ist die Anmeldung nötig.
- Server nimmt den Schlüssel auch im POST-Body (`{"op":"siri","k":…,"txt":…}`) entgegen. Für die Wallet-Automation ist das der bevorzugte Weg (Kurzbefehl „Inhalte von URL abrufen“, Methode POST, JSON-Text), weil Adressen mit Schlüssel in Plattform- und Proxy-Protokollen landen können. Bestehende Kurzbefehle mit Schlüssel in der Adresse funktionieren weiter, bis sie umgestellt werden. Eigene Protokollierung: keine (`console` kommt im Server-Entwurf nicht vor); Plattform-URL-Protokolle von Supabase lassen sich nicht ausschließen.
- Lokale Ablage: Schlüssel liegen im `localStorage` dieses Geräts (`cf_siri`, `cf_siri_sc`), wie bisher der Bestandsschlüssel. Sie werden nicht in Sicherung/Sync geschrieben und nicht protokolliert.
