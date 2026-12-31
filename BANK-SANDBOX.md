# Bank-Sandbox · Vorbereitung (nur lokal, nur Mock-Bank, nur lesend)

Stand 31.12.2026. Es wurde nichts registriert, kein Schlüssel erzeugt, kein Server angelegt, keine Verbindung aufgebaut. Alles hier ist Konfiguration und Prüfung für einen späteren lokalen Lauf.

## Registrierung bei Enable Banking (Sandbox)
Quellen: [Quick Start](https://enablebanking.com/docs/api/quick-start/), [Sandbox](https://enablebanking.com/docs/api/sandbox).

| Feld | Wert |
|---|---|
| Umgebung | Sandbox (Standard) |
| Privater Schlüssel | im Browser erzeugen lassen. Die .pem-Datei bleibt auf dem Gerät des Registrierenden, außerhalb des Repos, nie in Chat, Log oder Repo |
| Anwendungsname | `CashFlow Sandbox Test` (wird Endnutzern angezeigt, keine persönlichen Angaben) |
| Redirect-URL (genau eine) | `http://localhost:8787/bank/callback` |
| Ausweich 1 (falls das Formular ablehnt) | `https://localhost:8787/bank/callback` mit selbst erzeugtem Zertifikat |
| Ausweich 2 | `http://127.0.0.1:8787/bank/callback` bzw. `https://127.0.0.1:8787/bank/callback` |
| Nicht nötig | Datenschutz-Mail, Datenschutzerklärung, Nutzungsbedingungen (erst Produktion) |
| Testbank | Mock ASPSP, Umsätze in 10er-Blöcken, keine Zahlungsauslösung |

Die offizielle Doku sagt nicht, ob eine lokale Adresse erlaubt ist. Das Formular entscheidet beim Speichern. Die Adresse in der Registrierung und in `BANK_REDIRECT_URL` muss Zeichen für Zeichen übereinstimmen, sonst startet die Konfiguration nicht. Ein Tunnel über einen Drittanbieter ist ausgeschlossen.

## Fail-closed Umgebung (`tools/bank-server/sandbox/config.mjs`)
Start nur, wenn alles gilt, sonst Abbruch ohne Geheimnis in der Meldung:
- `BANK_ENV` ist genau `SANDBOX`, `NODE_ENV` nicht `production`.
- Keine Fremdgeheimnisse in der Umgebung (Supabase-Service-Key, Datenbank-URL, KI-Schlüssel).
- `BANK_REDIRECT_URL` aus fester Loopback-Liste, Port 8787, Pfad `/bank/callback`.
- `BANK_APP_ID` (UUID, nicht geheim), `BANK_ASPSP` nur `Mock ASPSP`.
- `BANK_PRIVATE_KEY_FILE`: absoluter Pfad außerhalb des Repos, nur für den Besitzer lesbar, RSA mindestens 2048 Bit.
- `BANK_PSEUDONYM_KEY_FILE`: mindestens 32 Byte, gleiche Regeln. Rotation ändert alle Pseudonyme und verlangt neue Einwilligungen.
- Bei `https://` zusätzlich `BANK_TLS_KEY_FILE` und `BANK_TLS_CERT_FILE` (selbst erzeugt, Schlüssel geschützt). Bei `http://` dürfen sie nicht gesetzt sein.
- Der Geltungsbereich ist fest: nur Umsätze, keine Salden, keine Zahlung.

Der lokale Empfänger (`callback.mjs`) lauscht nur auf 127.0.0.1, liefert nur GET auf den Callback-Pfad, keine App-Dateien, keinen Service Worker, kein Drittinhalt, loggt keine Query, nimmt nur einen vorher angemeldeten state einmalig und nur mit den Parametern state und code an.

## Test-Ready-Gates
1. **Registrierung:** Formular akzeptiert eine der Redirect-Adressen. Notieren, welche.
2. **Lokale Dateien:** Schlüssel, Pseudonymschlüssel (und bei https das Zertifikat) liegen außerhalb des Repos mit Rechten 600. Die Konfigurationsprüfung läuft ohne Fehler.
3. **Mock bleibt grün:** `npm test --prefix tools` (97 Server-, 47 Sandbox-, Abgleichs- und Cacheprüfungen).
4. **Code-Bindung live (P0):** Welche Felder liefert die Sandbox bei POST /auth und /sessions (authorization_id, Pseudonym-Hash, Konto, Sitzung)? Ohne belegte Bindung bleibt der Abschluss gesperrt. Fremdcode-Test: Code aus Sitzung A in Sitzung B einlösen muss scheitern.
5. **Antwortverlust:** Wiederholung desselben Codes beim Anbieter beobachten. Bis dahin gilt: Handle bereinigen, neue Einwilligung.
6. **Konto-ID und Limits:** Ändert sich die Konto-ID je Sitzung? Wie antwortet der Anbieter bei 429?
7. **Dann erst** ein einmaliger Lauf mit Mock-Daten, danach Widerruf und Löschen des Test-Schlüssels.

## Falls später ein Server nötig wird
Kostenfreier Vorschlag, noch nicht angelegt: Lauf nur auf dem eigenen Rechner. Ein Server außerhalb wäre erst bei Produktion nötig und braucht dann einen eigenen Review.
