# Private Rückleitungsprobe

Eigenständige Simulation für eine persönliche Codex-HTTP-Vorschau. Keine CashFlow-Dateien werden ausgeliefert. Kein API-Client, Anbieterlogin, Konto, Schlüssel, Service Worker oder externer Inhalt. Keine Verwendung als OAuth-Callback.

## Zugang und Start

In diesem Chat unter **Edit Environment → HTTP Previews** Port **3000** ergänzen, Enter, **Apply** und **Apply to this chat**. Andere Ports unverändert lassen. Erst nach Bestätigung des privaten Portals den von Codex ausgewiesenen HTTPS-Host exakt als CODEX_PREVIEW_HOST übergeben. Keine Wildcards und kein aus eingehenden Headers abgeleiteter Host. Bei fehlender Portfreigabe keinen öffentlichen Dienst starten.

Für die Cloud-Vorschau server.mjs alleine in einem eigenen Verzeichnis unter /workspace bereitstellen. Von dort den Cloud-Launcher mit dem bestätigten Host ausführen. Er startet den Server auch nach erneutem Aufwachen. Vor Freigabe des Links die Antwort mit passendem Host und die Sitzung über das private Portal prüfen. Wenn das Portal den Host umschreibt oder Cookies filtert, die Prüfung anhalten. Keine Lockerung der Prüfungen.

```sh
CODEX_PREVIEW_HOST="$preview_host" /usr/bin/python3 -IS /run/codex/preview.py start 3000 node server.mjs
```

Die Eigentümerin öffnet die private HTTPS-Vorschau, startet den Test und klickt auf „Rückleitung testen“ oder „Test widerrufen“. Der Server verwaltet zufällige Testwerte nur im Arbeitsspeicher, höchstens fünf Minuten. Eine neue Startseite ersetzt die Sitzung dieses Browsers. Nach dem erfolgreichen Rückweg wird die Sitzung gelöscht. Beim Neustart verfallen alle offenen Tests.

## Prüfgrenze

Die [Codex-Dokumentation](https://learn.chatgpt.com/docs/environments/cloud-environments#preview-an-app-or-connect-over-ssh) beschreibt die Vorschau als nur für die Eigentümerin zugänglich. Das Portal übernimmt die Benutzeranmeldung. Der Dienst selbst bindet die Probe zusätzlich an eine kurzlebige Browser-Sitzung mit Secure-, HttpOnly- und SameSite-Cookie, exakter Origin und Einmalwerten. Er kann die Identität des angemeldeten Codex-Kontos nicht selbst attestieren.

Der Dienst protokolliert keine Anfragen. Für die vorgelagerte Infrastruktur und den Browserverlauf ist keine Unterdrückung von Query-Parametern belegt. Daher nur künstliche Werte auf /simulation/return. Der echte Callback-Pfad wird abgewiesen. Keine Anbieter-Codes oder sonstigen vertraulichen Daten an diese Vorschau senden. Keine Änderung der Registrierung. Ein anderes Hosting ist für die Simulation nicht erforderlich.

Lokaler Test mit Node 24 und den gepinnten Testabhängigkeiten über `node tools/private-preview/test.mjs`. Chromium verwendet einen isolierten lokalen Testproxy auf einem flüchtigen Port. Er bildet die Test-Origin auf eine synthetische HTTPS-Origin ab. Die Tests prüfen die Browserlogik, nicht die Anmeldung am Cloud-Portal.
