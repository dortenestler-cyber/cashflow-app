# Bankabgleich · Sicherheitsbericht zum Entwurf 833

**Entscheidung: Nur synthetische Tests. Keine Freigabe für echte Konten.** Der Browser bleibt beim bisherigen freiwilligen Demonstrator. Der neue Node-Handler in tools/bank-server verarbeitet Web-Requests im Testprozess, ohne Port, Bankzugang, echte Weiterleitung oder Supabase-Verbindung. Er hat keine produktive Konfiguration. Auch das SQL ist ausschließlich für flüchtiges PGlite vorgesehen. Nicht als Migration anwenden.

## Prüfbare Grenzen

| Bereich | Geprüft | Offene Freigabebedingung |
|---|---|---|
| Gerät → Backend | Nur POST an einen festen Testpfad mit exakter Origin, JSON und rotierendem einmaligem CSRF-Wert. ES256 über jose mit festem Aussteller, Audience, Algorithmus, Laufzeit, Rolle und aktiver owner/session-Bindung. Fehler ohne Zahlungsdaten. | Echte Supabase-Session und vertrauenswürdiges JWKS, Bootstrap der CSRF-Werte, sichere Wiederaufnahme nach verlorener Antwort, Logout und Sessionrotation mit zwei Geräten prüfen. |
| Einwilligung | Explizite Zustimmung, fester Redirect, state je Sitzung, fünf Minuten, atomarer Verbrauch vor Code-Austausch. Testprovider akzeptiert einmalige Testcodes. Ungültiger state, fremde Sitzung, fremdes Weiterleitungsziel und zu weiter Scope scheitern. | Tatsächlicher Browser-Redirect und Callback fehlen. Provider-Code und state müssen im Live-Flow derselben Einwilligung zugeordnet und in Zugriffslogs unterdrückt werden. Gültige Provider-Antworten und evtl. optionale Scope-Felder vorab mit Sandbox belegen. Fehlt der positive Scope-Nachweis, bricht das Modell ab. |
| Backend → Anbieter | Server signiert RS256 mit 60 Sekunden Laufzeit. Testanbieter verifiziert die Signatur. Feste .invalid-Ziele, keine Redirects, Kontonummer ausschließlich aus Sitzung. Nur Autorisierung, Sitzung, DELETE und Umsatz-GET. Keine Zahlungsinitiierung. | Schlüssel nur aus isoliertem Signierdienst oder serverseitiger Secret-Verwaltung. Testschlüssel entstehen bei jedem Lauf neu. Keine Secrets in Pages, Repo oder Chat. Rotation beider Schlüsseltypen im Test, kein Nachweis realer Schlüsselvernichtung. |
| Datenbank | PostgreSQL-Rolle ohne RLS-Bypass, erzwungene RLS, RLS für Besitzer, zusätzliche Sitzungsprüfung im Handler für Austausch und Lesen. Fremdes Lesen und Einfügen abgewiesen. Keine Umsatztabelle. | Kein Live-RLS-Test. Eigene DB-Rolle, vertrauenswürdige transaktionslokale Claims und Entzug direkter Rechte vor Produktivbetrieb prüfen. Ein Modell mit frei gesetzten Sessionvariablen ist kein Schutz gegen einen kompromittierten Backendprozess. |
| Widerruf und Replay | Lokale Sperre vor Provider-DELETE, fehlgeschlagenes DELETE erneut ausführbar. Verspätete Ergebnisse verworfen. Abgelaufene Sitzung, wiederholter state, ungültige Signatur, altes CSRF und Zugriff mit anderem Konto abgewiesen. | Sessionregister und CSRF sind pro Prozess. Verteilte atomare Speicherung, Widerruf nach Geräteverlust, Bereinigung verwaister Grants nach Absturz und abgelaufener Sessions fehlen. Ein gestohlenes Paar aus aktuellem Token und CSRF kann bis zum ersten Gebrauch nutzbar sein. |
| Klartext | Umsätze nur flüchtig. Beschränkte Antwortfelder, keine Transaktionslogs, no-store, kein Rendering als HTML. Callback-Pfad im Service Worker ausgeschlossen. | Betreiber und Proxy könnten Klartext sehen. Sessionkennungen liegen derzeit nur im Arbeitsspeicher der Testdatenbank. Keine Live-Daten vor Prüfung von Secret-Store, Protokollierung, Crash-Dumps, Telemetrie, Cache und Löschfristen. Bestehender verschlüsselter Sync bleibt getrennt. |
| Last | Maximal 1 KiB Anfragetext, 512 KiB je Providerantwort, 500 Zeilen je Seite und vier Seiten je Abgleich. Kein automatischer Hintergrunddienst. | Kontingente pro Nutzer und Provider, verteilte Zeitlimits und Lasttests fehlen. Vier Seiten sind kein Tageskontingent. Hintergrundbetrieb bleibt gesperrt. |

## Bankprofile

Die Serverkonfiguration wählt ausschließlich Testprofile. Der detaillierte Test nutzt den bestehenden lokalen Filter ohne Zugriff auf das persönliche Journal. Ein Ergebnis „Vorschlag“ ist ohne späteren Vergleich mit lokalen Buchungen keine Aussage, dass ein echter Kauf fehlt. Für den sparsamen Test nach [Enable Banking Deutschland](https://enablebanking.com/docs/markets/de/) kommen nur Betrag, Währung und Buchungsdatum an. Laut Anbieter gilt diese Beschränkung für Trade Republic seit August 2026. Zwei gleiche Zeilen bleiben zwei manuelle Prüffälle. Keine Annahmen über Händler, Richtung, Identität, Kartentyp, Depot oder Wertpapierbestände. Keine echte TR-Anbindung.

## Reproduktion und verbleibende Risiken

- Node 24, npm ci --prefix tools, Chromium installieren, npm test --prefix tools. Einzeln mit node tools/bank-server/test.mjs, node tools/bank-test.cjs und node tools/audit-cache.cjs. 97 Serverprüfungen, 71 Abgleich-, Regelmodell- und mobile Prüfungen, sechs Cacheprüfungen.
- Negativtests verwenden ausschließlich isolierte Testidentitäten. Ein Händlername mit inertem HTML bleibt Text. Ein lokaler Callback ist offline nicht im Cache oder als App-Shell verfügbar. Die eigene Origin für einen späteren Callback darf keinen Service Worker haben.
- Die Skriptprüfung sucht in den eingebundenen JS-Dateien nach ausgewählten privaten Schlüsselformaten und Tokenmustern. Keine vollständige Secret- oder Historienprüfung. npm audit meldete zum Prüfzeitpunkt keine bekannten Schwachstellen. Keine Garantie gegen kompromittierte Auslieferung. Werkzeuge im Repository können bei Pages öffentlich lesbar sein und enthalten deshalb keine echten Geheimnisse. Vor Live-Betrieb separate Auslieferungs-Allowlist und unabhängige Artefaktprüfung.
- **Verpflichtendes Gate:** Unabhängiger Review von Auth, RLS, Callback, Replay, Schlüsselrotation, XSS/CSP, Lieferkette und Recovery samt dokumentierter Behebung aller kritischen Befunde. Erst danach separate Freigabe für einen echten Anschluss. Weitere Prioritäten und Quellen in [REVOLUT-TEST.md](REVOLUT-TEST.md) und [Enable Banking Quick Start](https://enablebanking.com/docs/api/quick-start/).

## Nachprüfung zu 02885e5

1. Die [API-Referenz](https://enablebanking.com/docs/api/reference/) beschreibt beim Start über POST /auth die Felder authorization_id und psu_id_hash. Ohne psu_id kann dieser Hash auf einem Zufallswert beruhen. Er belegt allein keine Kontoinhaberschaft. Das Beispiel zu POST /sessions zeigt Code, Sitzung, Konten, ASPSP, PSU-Typ und Zugriff. Eine garantierte Rückgabe beider Startkennungen oder eine vorab bekannte Session-ID ist dort nicht belegt. **attest ist ausschließlich eine interne Testzusage des simulierten Providers.** Sie bindet Code, state, Besitzer, Startkennungen, Konto und reservierte Sitzung. Ohne sie scheitert der Abschluss. Vor Live-Betrieb muss der Anbieter eine gleichwertige überprüfbare Bindung und sichere Rücknahme unbekannter Sitzungen ermöglichen. Keine Abbildung durch Browserangaben. Auch UUID-Codeformat, Zugriffsfelder, Kontostabilität und konkrete Bankprofile sind Testannahmen.
2. Ein Eigentümer hat eine Freigabe. Zweitgeräte können deren zufällige Generation per status abrufen und gezielt widerrufen. Neuanmeldung erfolgt über Widerruf und neue Einwilligung. Ein veralteter Widerruf scheitert bei einer neuen Generation. Löschen und Vormerken der Bereinigung sind lokal atomar. Wiederholung über revoke oder begin. Die Simulation behandelt DELETE 404 als bereits entfernt. Vor Live-Betrieb Semantik prüfen, dauerhafte verschlüsselte Auftragsablage, Wiederholungsdienst und Abgleich nach Prozessabbruch oder verspätetem Provider-Erfolg vorsehen. PGlite im RAM überlebt keinen Neustart.
3. Eine akzeptierte Einmalanfrage liefert auch bei fachlichem Fehler den nächsten CSRF-Wert. Nach Antwortverlust tauscht ausschließlich der vertrauenswürdige Sitzungsdienst nach erneuter Authentifizierung die Sitzung per Objektvergleich aus. Dies ist ein Modell ohne produktiven Login-Endpunkt. Verteilter atomarer Sitzungsspeicher, Nachweis der erneuten Anmeldung und gerätegebundene Wiederherstellung bleiben offen.
4. Jede Seite zählt vor dem Abruf gegen vier Versuche in rollierenden 24 Stunden je Besitzer, Profil und Testkonto über Freigaben hinweg. 429 sperrt zusätzlich gemäß Retry-After, mindestens 60 Sekunden, ohne verwertbare Angabe einen Tag. Globales Zeitbudget 15 Sekunden einschließlich Body, Request-Abbruch an Transport weitergereicht. Keine Behauptung von Nutzerpräsenz. Vor Live-Betrieb stabile Kontokennung über neue Sitzungen, reale Anbieterlimits, gruppenweite Drosselung, DB-Timeouts und parallele Prozesse prüfen.
5. Der Worker speichert nur exakt aufgeführte Shell-URLs. Keine dynamische Logo-Zwischenspeicherung mehr. Unbekannte URLs gehen ohne Shell-Ersatz ans Netz. Auch dort müssen vertrauliche Antworten no-store setzen. Rückleitung nur auf separater Origin ohne Service Worker, Logs oder Fremdskripte. Alte Cachebestände, Benachrichtigungslinks und Update-Verhalten auf einem echten Gerät vor Freigabe prüfen.
6. Der detaillierte Adapter lässt die Referenz für den lokalen Vergleich stehen. Vergleich mit synthetischen Journalzeilen im CashFlow-Format mit Berliner Kalendertag, Centbeträgen und EUR als Journalstandard. Keine Verbindung zum persönlichen Journal. Das sparsame Profil bleibt manuell. Keine Buchung oder Rundung ausgelöst.

## Separater Migrationsplan für lokale Bestandsdaten

Die vorhandene lokale Speicherung von S und SY.k kann bei Zugriff auf das Browserprofil oder bei kompromittiertem Frontend sensible Inhalte offenlegen. Der verschlüsselte Transport löst dieses lokale Risiko nicht. Dieser Zweig ändert die Bestandsablage nicht.

1. Separat Speicherorte, Backups, PWA-Versionen und Gerätewechsel mit Testprofilen inventarisieren. Wiederherstellbarkeit und unabhängiges Backup zuerst prüfen.
2. Versioniertes verschlüsseltes Format mit etablierten Bibliotheken, getrenntem Entsperrgeheimnis und geprüftem Recovery-Verfahren entwerfen. Kein dauerhafter frei zugänglicher Schlüssel neben dem Datenbestand. XSS während entsperrter Nutzung separat durch CSP, sichere DOM-Ausgabe und Lieferkettenkontrollen begrenzen.
3. Migration nur entsperrt und nach Bestätigung. Zunächst neue Kopie schreiben, erneut öffnen, Vollständigkeit überprüfen, danach atomar umschalten. Abbruch, Speicherknappheit, gesperrtes Gerät und alte Clients simulieren. Alte Klartextkopien erst nach erfolgreicher Wiederherstellungsprobe entfernen. Keine Zusage physisch sicherer Löschung durch den Browser.
4. Eigener Review und gestufter Rollout mit Rückfallplan ohne erneute Klartextablage.

## Unabhängiger Review 31.12.2026 · priorisierte Risiken und Negativtests

Geprüft auf Stand 2ac7721, nur lesend, ohne Live-Verbindung, ohne echte Schlüssel oder Konten. Grundlauf vor dem Review: 80 Server-, 71 Abgleichs- und alle Cacheprüfungen grün. Das Playwright-Paket wartet auf eine eigene Chromium-Version. Lokal mit `CHROME=<Pfad zur Chromium-Datei>` starten.

| Prio | Befund | Stand |
|---|---|---|
| P0 | **Code-zu-Einwilligung live nicht belegt.** Die Bindung von Code, state, Besitzer und Kontoinhaber stützt sich auf das nur simulierte `attest`. Fehlt dem echten Anbieter ein gleichwertiger Nachweis, kann ein fremder Code über eine andere Sitzung eingelöst werden (Login-CSRF auf dem Callback). | Offen, Gate vor jedem Live-Anschluss. Ein negativer Sandbox-Test mit fremdem Code ist Pflicht. |
| P1 | **Abrufkontingent hing an der Konto-ID des Anbieters.** Wechselt sie mit jeder Sitzung, setzt Widerruf plus neue Einwilligung das 4-Abrufe-Limit zurück. | **Behoben.** Schlüssel jetzt Besitzer und Bank. Test „quota survives new provider account id" scheitert am alten Code. |
| P1 | **`psu_id` war die Nutzerkennung der App** und ging im Klartext an den Anbieter. | **Im Testmodell behoben.** HMAC-SHA256 mit Serverschlüssel (mindestens 32 Byte, ohne Schlüssel startet der Server nicht). Test prüft, dass keine Roh-ID im Anfragetext steht und Roh-ID oder fremdes Pseudonym als Besitzer im Nachweis scheitern. Live: Schlüssel nur im Secret-Speicher, Rotation würde die Zuordnung ändern und braucht neue Einwilligungen. |
| P1 | **CSRF-Wiederaufnahme** nach verlorener Antwort ist nur als Testfunktion `recoverAfterLogin` modelliert. Ohne echten Login-Endpunkt hängt das Gerät fest und fordert eine neue Anmeldung. | Offen. Verhalten (neue Anmeldung statt stiller Wiederholung) ist sicher, aber nicht komfortabel. |
| P1 | **Widerruf nach Gerätewechsel**: Besitzer kann nach Verlust des Geräts aus einer neuen Sitzung widerrufen, die alte Sitzung bleibt gesperrt. | Im Testmodell getestet. Ohne jedes Gerät bleibt nur das Portal des Anbieters. Widerruf im Anbieter-Portal als Notfallweg dokumentieren, Laufzeit kurz halten (heute höchstens 15 Minuten bis zur Sitzungsprüfung, `valid_until` 900 s). |
| P2 | Sitzungsregister, CSRF und Datenbank liegen im Prozess. Parallele Instanzen oder Neustart teilen sie nicht. | Offen, nur im Modell vertretbar. |
| P2 | Stabile Umsatzreferenz: `entry_reference` ist nur im Kontokontext eindeutig und kann sich ändern. Entscheidungen müssen an Konto, Referenz, Version und lokale Buchungs-ID gebunden werden, und Referenzen ohne Wert bleiben ohne Auto-Zuordnung. | Im Abgleich umgesetzt, Persistenz fehlt bewusst. |
| P2 | Trade Republic liefert nur Betrag, Währung, Buchungsdatum. Gleiche Zeilen und Zeilen ohne Händler werden nie automatisch zugeordnet („Manuell prüfen“). | Umgesetzt und getestet. |
| P2 | PR 295 ist gegenüber main (Build 834) nicht mergebar (Konflikte in Version, sw.js, 04, 07, 08). Die endgültige Buildnummer vergibt der Merge. | Beim Merge lösen, nicht vorab. |

**Neue Negativtests (tools/bank-server/test.mjs):** Konto-ID wechselt zwischen Sitzungen, Kontingent bleibt; Fortsetzungsschlüssel über 512 Zeichen, mehr als 500 Zeilen je Seite und Antwort über 512 KiB werden abgewiesen. Bereits vorhanden und gezielt geprüft: fremder state/Code, abgelaufener state, doppelter Abschluss, fremdes Konto, fremde Sitzung, veralteter Widerruf, altes CSRF, Antwortverlust, Provider-429, globaler Timeout, Schlüsselrotation, Replay nach Sitzungsende, Cache ohne Callback.

## Mock gegen echte Sandbox

| Nachweis | Mock (hier getestet) | Echte Sandbox (offen) |
|---|---|---|
| Code, state, Besitzer, Konto gebunden | `attest` ist eine Testzusage | Anbieter muss `authorization_id`/Pseudonym-Hash beim Abschluss liefern. Fremdcode-Test: Code aus Sitzung A in Sitzung B einlösen muss scheitern. |
| Konto-ID | stabil oder wechselnd, beides getestet | Verhalten über neue Sitzungen beobachten |
| Verlorene Antwort | Bereinigung des reservierten Handles, neue Einwilligung | Idempotenz beim Anbieter und DELETE-Semantik prüfen. Stille Wiederholung ist nicht umgesetzt, Entscheidung: neue Einwilligung statt erneutem Austausch. |
| Limits | 4 Seiten je 24 h im Modell | reale Anbieter- und Bankgrenzen, 429-Verhalten |

## Voraussetzungen für die echte Sandbox-Prüfung (nichts davon ist ausgelöst)

1. Entscheidung des Kontoinhabers, ob eine Sandbox-Registrierung beim Anbieter erlaubt ist. Kosten und Nutzungsbedingungen vorher prüfen.
2. Eigene, vom Repo getrennte Umgebung für das Backend mit Secret-Speicher. Anwendungsschlüssel und Pseudonym-Schlüssel entstehen dort, nie im Repo, Chat oder Browser.
3. Eine eigene Callback-Origin ohne Service Worker, Logs mit Query-Unterdrückung und ohne Drittskripte.
4. Testbenutzer und Testkonten des Anbieters, keine echte Bankanmeldung.
5. Zwei Testidentitäten und zwei Geräte für Fremdcode-, Widerrufs- und Replay-Tests.
6. Freigabe für einen unabhängigen Review der Ergebnisse vor jeder Live-Entscheidung.
