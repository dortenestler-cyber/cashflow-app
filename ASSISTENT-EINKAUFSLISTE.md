# Einkaufsliste für einen externen Assistenten (z. B. ChatGPT)

Optional und aus, bis du es in der App einschaltest (Einstellungen › Assistent & Mitteilungen › Einkaufszettel – Sprachassistent).

## Was der Assistent sieht und darf
- Sieht nur: Artikel-ID, Name, Menge, Abhakstatus. Keine Preise, Konten, Buchungen, Schlüssel. Diese Kopie ist **nicht Ende-zu-Ende-verschlüsselt**, die App-Daten bleiben es.
- Darf nur: Liste lesen und Befehle ablegen (`set_done`, `set_quantity`, `remove`). Die App führt sie beim nächsten Abgleich aus und quittiert. Bis dahin gilt „wartet auf die App“.
- Eigener Zugangsschlüssel (64 Hex-Zeichen), wird in der App erzeugt und nur einmal angezeigt. Auf dem Server liegt nur sein SHA-256. Neuer Schlüssel macht den alten ungültig. „Freigabe beenden“ löscht Kopie, Befehle und Schlüssel.
- Der Assistent bekommt **nie** den Supabase-Schlüssel. Den (service_role) nutzt nur die Funktion `shop-assistant` serverseitig.

## Einrichtung (einmalig, durch den Nutzer)
1. Migration `supabase/migrations/20261230184400_dot_shop_share.sql` im Supabase-SQL-Editor ausführen (neue Tabellen, ändert nichts Bestehendes, legt keine Freigabe an).
2. Funktion deployen: `supabase functions deploy shop-assistant --no-verify-jwt`.
3. App aktualisieren, Einstellungen › Assistent & Mitteilungen › Einkaufszettel – Sprachassistent › Freigabe einschalten, Schlüssel kopieren.
4. Beim Assistenten eine Aktion mit unten stehender Beschreibung anlegen, Authentifizierung „API-Schlüssel / Bearer“ mit dem Schlüssel. `<PROJEKT-URL>` durch die eigene Supabase-URL ersetzen.

## Verhalten für den Assistenten
- Vor jeder Aussage zuerst `GET` aufrufen und `updated_at` nennen. Offene Änderungen (`pending`) als „wartet auf die App“ bezeichnen, nie als erledigt.
- Nur ausdrücklich gewünschte Änderungen senden, nie raten. Bei mehrdeutigem Namen nachfragen. Nur den letzten offenen Wert je Artikel und Feld vergleichen. Eine spätere Korrektur immer in der gewünschten Reihenfolge senden. Die Datenbank vergibt die Reihenfolge und prüft die Grenze von 50 offenen Befehlen pro Freigabe in derselben Transaktion.

## Schnittstelle (OpenAPI)
```yaml
openapi: 3.1.0
info: {title: Einkaufsliste, version: "1"}
servers: [{url: "https://<PROJEKT-URL>/functions/v1"}]
paths:
  /shop-assistant:
    get:
      operationId: readList
      summary: Freigegebene Einkaufsliste lesen
      responses: {"200": {description: "items, pending, updated_at"}}
    post:
      operationId: sendCommand
      summary: Eine Änderung vormerken (wird von der App bestätigt)
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [item_id, op]
              additionalProperties: false
              properties:
                item_id: {type: string}
                op: {type: string, enum: [set_done, set_quantity, remove]}
                done: {type: boolean, description: nur bei set_done}
                quantity: {type: integer, minimum: 1, maximum: 9999, description: nur bei set_quantity}
      responses: {"200": {description: Bereits vorgemerkt}, "202": {description: pending}, "429": {description: Warteschlange voll}}
```

## Tests
`npm test --prefix tools`: Plausi, Browser (Freigabe, Schlüssel einmalig, Rotation, Widerruf), PostgreSQL-Rechte (isoliert), Funktion (Schlüssel, Validierung, Obergrenze 50 offene Befehle).

Die noch unveröffentlichte Migration enthält auch `dot_shop_enqueue`. App, Edge Function und Datenbank müssen denselben Stand verwenden. Die App liest die Befehle nach `queue_no`. Die Funktion vergleicht nur den letzten offenen Befehl derselben Art für den Artikel. Eine verspätete erneute Übermittlung nach einer abweichenden Korrektur zählt als neue Anweisung. Deshalb bei unklarer Antwort zuerst die Liste neu lesen.

Beim Sperren, Wechsel in den Einkaufsmodus oder Verlassen der Ansicht schließt sich der Dialog. Ist die Aktion inzwischen abgeschlossen, bei Bedarf nach dem Entsperren einen neuen Zugang erzeugen.

## Teststand Build 826
Mit Node 24, `npm ci --prefix tools` und `tools/node_modules/.bin/playwright install chromium` vorbereiten. Für den gesamten Testlauf `npm test --prefix tools` ausführen. Der Ablauf lässt sich auch einzeln mit `node tools/dot-shop-flow-test.mjs` testen. Er läuft mit erfundenen Artikeln und einer flüchtigen PostgreSQL-Datenbank. Die App und der Einstiegspunkt der Edge Function verwenden lokale Ersatzdienste für Anmeldung, Deno und PostgREST. Geprüft werden Freigabe, Lesen, Abhaken, Wiederöffnen nach Wiederverbindung, Menge, Löschen und die Quittungen im verschlüsselten Sync.

Die hier beschriebene externe Aktion setzt einen passenden Client mit geschützter Bearer-Konfiguration voraus. Für den persönlichen Dot ist diese Einrichtung nicht bestätigt. Die bestehende allgemeine SQL-Verwaltungsverbindung ist nicht auf eine einzelne Listenfreigabe beschränkt. Für sie wurde kein Zugriffspfad eingerichtet. Keine Zugangsdaten in den Chat schreiben.

## Separate Browseransicht ab Build 827

Der vorgesehene Einstieg ist `https://dortenestler-cyber.github.io/cashflow-app/liste/` mit abschließendem Schrägstrich, ohne Parameter oder Fragment. Die Seite lädt nur ihr eigenes JavaScript und CSS. Sie bindet keine CashFlow-Konten, keine Anmeldung der Finanz-App und keine Datenbankwerkzeuge ein. Sie verwendet die veröffentlichte Pages-Origin der App. Die Pfade auf dieser Origin sind keine getrennten Sicherheitsbereiche. Auch andere Seiten derselben Origin müssen vertrauenswürdig bleiben.

1. Erst nach der Einführung in der entsperrten CashFlow-App die freiwillige Listenfreigabe aktivieren.
2. Die Listenadresse in einem eigenen Tab öffnen. Den separaten Listenzugang selbst im Passwortfeld eingeben. Keine Chatnachricht, keine URL-Parameter, kein Speichern im Passwortmanager. Bei einem geteilten Browser nur eine bestätigte private Eingabeübergabe verwenden. Die Übergabe an einen persönlichen Dot ist noch nicht verifiziert.
3. Nach einer Änderung auf „Aktualisieren“ tippen. Solange CashFlow offline ist, kann die Änderung ausstehen. Nur die Quittung „bestätigt“ bedeutet, dass die App den Befehl als angewendet gemeldet hat. Eine später manuell geänderte Menge kann davon abweichen.
4. „Abmelden“ beendet die Sitzung im Tab und leert die Ansicht. Das passiert auch beim Neuladen und Verlassen. Die Listeneinwilligung selbst wird nur in CashFlow widerrufen. Bei Verlust des Zugangs in der App den Schlüssel wechseln oder die Freigabe beenden.

### Technik und Einführung
Die Listenansicht spricht ausschließlich `https://yyltagrgzrjteltnkolw.supabase.co/functions/v1/shop-assistant` über HTTPS mit Authorization-Header an. Die Edge Function beantwortet Browseranfragen nur von `https://dortenestler-cyber.github.io`. Die bestehende Bearer-Prüfung bleibt für GET und POST erforderlich. OPTIONS überträgt keine Listendaten. Ohne Origin bleibt der bestehende API-Client möglich. Optional kann GET im Header `X-Shop-Command` die UUID eines eingegebenen Befehls übergeben. Nur für die zugehörige Nutzer- und Freigabe-ID liefert `receipt` die Felder `id` und `status` (pending, applied oder missing), sonst null. Ohne diesen Header bleibt die Antwort unverändert.

Die statischen Dateien enthalten keine Zugangsdaten. Der Client verwendet keinen lokalen Sitzungsspeicher, keine Cookies und kein Tracking. API-Antworten und Anfragen verwenden no-store. Die Listenroute ist vom App-Cache ausgenommen. Die Infrastruktur muss Authorization-Header und sensible Inhalte aus Diagnoseprotokollen heraushalten. Weder Browsererweiterungen noch externe Aufzeichnungen werden durch die Seite kontrolliert.

Vor der Veröffentlichung die unveränderte Migration einmal anwenden, anschließend `supabase/functions/shop-assistant/index.ts` gemeinsam mit `handler.js` als Funktion `shop-assistant` mit eigener Bearer-Prüfung bereitstellen. Dann mit isolierten Testdaten Browser-Origin, Preflight, GET, POST und Quittung auf dem Zielsystem prüfen. Erst danach Build 827 als Einheit veröffentlichen. Bei abweichendem Host müssen Zieladresse, Origin, CSP und Tests zusammen aktualisiert werden.

### Ausführbare Tests
Unter Node 24 nach Einrichtung der Testabhängigkeiten läuft `node tools/dot-shop-list-test.mjs` mit simulierten Antworten im mobilen Chromium. Alle Browseranfragen werden lokal abgefangen. `node tools/dot-shop-flow-test.mjs` verwendet den Edge-Einstiegspunkt und eine flüchtige Datenbank für die App-Quittung. Beide sind Bestandteil von `npm test --prefix tools`.
