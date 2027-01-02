# Build 857 · Lokaler Test mit Enable Banking Mock ASPSP

**Nur Sandbox.** Ausgeführt wurden hier synthetische Tests. Carlo hat die bestehende Sandbox, den aktiven Status, AIS, die Testbank und den Empfang einer Startantwort getrennt bestätigt. Keine Neuregistrierung und keine Änderung an den registrierten URLs. Die Freigabe für eine echte Bank fehlt.

## Offline reproduzieren

Mit Node 24 im Checkout nach Prüfung des Codes und der gepinnten Abhängigkeiten ausführen. Für die Testläufe keine Anbieter-Konfiguration verwenden.

```sh
npm ci --prefix tools
tools/node_modules/.bin/playwright install chromium
node tools/bank-server/sandbox/pilot-test.mjs
```

Der Browser testet einen echten Loopback-Server auf Port 8787 und eine abgefangene synthetische Anbieterseite. Der HTTPS-Transport im Test ist eine Funktion mit Testantworten. Die Testschlüssel werden lokal erzeugt und wieder entfernt. Das ist kein Nachweis über die externe Antwort oder die reale Anmeldung.

## Optionaler Betreiberlauf auf dem Rechner mit dem Sandbox-Signer

Nur in einer sauberen lokalen Umgebung ohne Debugging, Netzwerkmitschnitt, Zertifikatsausnahmen oder fremde Zugangsdaten. Abhängigkeiten vorher ohne eingebundene Schlüssel installieren. Kein Schlüssel in der Shell-Historie, im Projekt, in einer geteilten Datei oder im Chat. Über die lokale Prozesskonfiguration bereitstellen:

| Variable | Vorgabe |
|---|---|
| BANK_PILOT | MOCK_ONLY |
| BANK_ENV | SANDBOX |
| BANK_APP_ID | öffentliche ID der vorhandenen Sandbox-Anwendung |
| BANK_ASPSP | Mock ASPSP |
| BANK_REDIRECT_URL | http://localhost:8787/bank/callback |
| BANK_PRIVATE_KEY_FILE | absoluter Pfad zum lokalen RSA-Testschlüssel, mindestens 2048 Bit |
| BANK_PSEUDONYM_KEY_FILE | absoluter Pfad zu separatem zufälligem Testmaterial, mindestens 32 Byte |

Beide Dateien außerhalb des Repos und ohne Symlinks, unter Unix Modus 600. Der lokale Signer erstellt kurzlebige RS256-JWTs. Keine Schlüssel in den Browser übertragen. Der Pilot ist für einen vertrauenswürdigen Einzelplatz mit freiem Port und lokalem IPv4-Loopback bestimmt.

1. Zuerst `node tools/bank-server/sandbox/run-local.mjs --check`. Nur GET /application und GET /aspsps?country=DE. Das API-Ziel ist für beide Anbieterumgebungen identisch. Deshalb ausschließlich den bekannten Sandbox-Signer einsetzen. Stimmen kid, SANDBOX, active, AIS, die einzelne Callback-Adresse, Bank, Land, Personentyp oder Mindestgültigkeit nicht überein, endet die Prüfung.
2. Nur für einen gewollten Mock-Versuch `node tools/bank-server/sandbox/run-local.mjs --callback`. Die Prüfung läuft erneut. Auf demselben Rechner die im Terminal genannte lokale Startseite in einem frischen privaten Browserfenster direkt öffnen. Durch Bestätigung erfolgt einmalig POST /auth mit 15 Minuten Laufzeit, nur Umsatzanfrage. Betriebssystem oder Browser dürfen localhost nicht auf einen anderen Rechner umleiten.
3. Den Link zur Mock-Seite im selben Browserprofil öffnen. Falls nötig regulär am Enable-Banking-Control-Panel anmelden, ausschließlich synthetische Mock-Daten auswählen oder dort anlegen. Bei echten Bankangeboten abbrechen. Keine Adresszeile, Screenshots, Cookies, Codes oder Rohantworten weitergeben.
4. Der Rückweg muss innerhalb von fünf Minuten in dasselbe Browserprofil führen. Der Empfänger prüft Host, Pfad, einmaligen state und Browser-Cookie. Er verwirft den Code sofort und leitet auf eine lokale Ergebnisseite ohne Query weiter. Nur den Erfolg oder Abbruch melden. Bei Abbruch keine automatische Wiederholung. Im Anbieterportal die Testeinwilligung beenden, sofern verfügbar, sonst Ablauf kontrollieren. Das private Fenster schließen.

## Grenzen

- Die [API-Referenz](https://enablebanking.com/docs/api/reference/) beschreibt Anwendungsprofil, ASPSPs, Autorisierung und JWT. Die von Carlo beobachtete Startadresse ist ausschließlich https://tilisy-sandbox.enablebanking.com/ais/start. Der Pilot erwartet als strikte Testannahme genau den Parameter sessionid mit dem Wert von authorization_id und einen hexadezimalen PSU-Hash. Abweichungen blockieren den Test. Keine weiteren Ziele, Zahlungs- oder Kontorouten. [Sandbox-Hinweise](https://enablebanking.com/docs/api/sandbox/).
- Der localhost-Empfänger hat eine andere Origin als die Anbieterseite. Start und Ergebnis teilen dieselbe lokale Origin. Die private authentifizierte Cloud-HTTPS-Vorschau hat eine andere Origin und keine hier belegte Garantie über vertrauliche Query-Parameter. Sie passt nicht zur registrierten URI. Kein Tunnel und keine Weitergabe einer Rückleitungs-URL.
- **P0 offen.** Browserbindung und state allein beweisen nicht die Zugehörigkeit des Codes. Der Pilot kann weder POST /sessions noch Konten oder Umsätze abrufen. Ein erfolgreicher Callback belegt ausschließlich den Rückweg. Vor einem separaten Austauschversuch müssen die garantierte Anbieterbindung, getrennte synthetische Einwilligungen, der Umgang mit vertauschten Codes, Replay, Antwortverlust und Widerruf unabhängig geprüft werden. Das simulierte attest im separaten Testserver ist kein Anbieterbeleg.
