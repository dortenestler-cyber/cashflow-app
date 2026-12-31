# Plausibilitätsprüfung: rechnet die App richtig, zeigen alle Ansichten dasselbe?

Kurzform für den Chat: **„Führe PLAUSI.md aus.“**

## Festlegungen (Nutzer, 17.11.2026)
- Prüfskript im Repo **und** Selbsttest in der App als Penny-Hinweis (seit v419, nur lesend, einmal pro Datenstand und Tag, nur Daten ab 01.10.2026 – Archiv bleibt außen vor).
- Testdaten: Musterdaten + Zusatzbuchungen; echter Export vorerst ausgesetzt (bliebe nur lokal, `.gitignore`).
- Rechenfehler sofort beheben und pushen, Eintrag in `BUGS.md`.
- Maßstab: Kontostand laut Bank. Toleranz 1 Cent.
- Monatsbeginn: Gehaltstag = letzter Werktag des Monats (Einstellung seit v419; geprüft mit 1, 25, 28 und letztem Werktag).
- Depot- und Krypto-Live-Kurse ausgeklammert.
- Läuft bei jedem `./bump.sh` automatisch mit (Kurzlauf).
- Reihenfolge: 1 Konten & Budgets · 2 Rückblick & Prognose · 3 Vermögen & Depot · 4 Penny.

## Aufruf
- `node tools/plausi.js` – alle Szenarien (7 Stichtage × 4 Monatsbeginne)
- `node tools/plausi.js --quick` – Kurzlauf (in `bump.sh`)
- `node tools/plausi.js --data CashFlow-Sicherung-JJJJ-MM-TT.json` – zusätzlich mit echtem Export. Datei nie committen.

Stichtage: Monatsmitte, Monatsende 23:30, Monatsanfang 00:30, 29.02.2028, Zeitumstellung Okt./März, Silvester 23:59 (Europe/Berlin).

## Regeln (`plausiRun in js/06-tools.js`, im Seitenkontext, später auch als Selbsttest nutzbar)
### 1 Konten & Budgets – umgesetzt
- Buchungen vollständig: eindeutige ID, Typ, Betrag ≥ 0, Datum, bekanntes Konto/Ziel, Ziel ≠ Quelle
- Beträge auf Cent genau (Warnung)
- Monate lückenlos ohne Überlappung, 28–31 Tage, Beginn am eingestellten Tag, heute im aktuellen Monat
- Budget: Ausgaben/Einnahmen/Umbuchungen unabhängig nachgerechnet; verfügbar − verbraucht = Rest; keine NaN
- Übertrag = Rest des Vormonats (Bestand voll, „Rest bleibt“ nur positiv, sonst 0)
- Sinking Funds ist Bestand und steht nicht in `BUDG`
- Kontostand = Vormonat + Zu- − Abflüsse (+ Zinsen) und = Start + alle Buchungen
- Geplante Buchungen zählen nicht im Ist
- Fixkosten nie doppelt, auch nicht bei erneutem Lauf; Monatsabschluss wiederholbar
- Kontoabgleich trifft den Bankstand (auch ins Minus), zweiter Abgleich bucht nichts
- Heute: „Übrig im Monat“, „Heute noch frei“ und Budget-Reste = berechnete Werte
### 2 Rückblick & Buchungen – umgesetzt seit v513
- Rein/Raus/Gespart im Rückblick = Buchungen (Quelle `flowSum`, ohne Kontoabgleich); Kopf „übrig“ = Geldfluss = Rein − Raus − Gespart; „Am Monatsende noch da“ = Konten + Budgets + Geplantes.

### 2 Rückblick & Prognose – teilweise umgesetzt seit v541
- Zukunft (`tresorProj`): Start = heutiger Stand (Depot + Sparkonten), lückenlos ohne NaN, Einzahlungen sinken nie (1, 5, 10 Jahre).
- Rücklagen: Fälligkeiten je Monat (`rlMonths`) = Plan (`rlDues`), Verlauf (`rlSim`) = Stand + Raten − Fälligkeiten.
- Rückblick-Summen und Jahr = Σ Monate: siehe Teil 2 Rückblick & Buchungen.
- Offen: Monatsprognose = Stand + Fixkosten + Geplantes (teilweise über „Am Monatsende noch da“).
### 3 Vermögen & Depot – umgesetzt seit v541 (ohne Live-Kurse und Sync)
- Je Teil Wert heute = Verlaufsformel heute; Chart endet in jedem Zeitraum beim Gesamtwert; Restschuld zwischen 0 und Kreditsumme; Sparkonten im Vermögen = Startwert in Zukunft; Sicherung verlustfrei (JSON hin und zurück).
- Offen: Sync-Verschlüsselung hin und zurück (braucht Supabase).
### 4 Penny – offen
Zahlen in Penny-Antworten und -Hinweisen = calc-Werte.

## Ablauf
1. Skript laufen lassen, jede `FEHLER`-Zeile nachstellen, beheben, `./bump.sh`, Commit, Push, `BUGS.md`.
2. `WARNUNG` prüfen: echter Fehler oder bewusst so? Begründung in den Bericht.
3. Neue Regel bei jedem behobenen Rechenfehler ergänzen, damit er nicht wiederkommt.

## Dauerhafter Releasecheck ab Build 831

1. Auf sauberem Stand Commit und Build festhalten. Mit den gepinnten Abhängigkeiten die vollständige Suite über `npm test --prefix tools` ausführen. Keine echten Daten oder Konten verwenden.
2. Zusätzlich `node tools/audit829.cjs` und `node tools/audit-cache.cjs` ausführen. Erwartet werden 28 und 3 erfolgreiche Prüfungen. Der Name erinnert an den ursprünglichen Audit. Der Cachetest bindet nur Loopback und simuliert einen alten leeren Cache. Bei Bedarf den Chromium-Pfad als CHROME angeben.
3. Finanzmonat am 25. mit sieben Wartetagen vor und nach beiden Zeitumstellungen sowie Silvester prüfen. Untere Grenze zehn lokale Kalendertage vor dem Sollbeginn, oberer Eingangstag inklusive. Ohne Eingang endet das Warten zu Beginn des Grenztags. Keine Lücke zwischen benachbarten Perioden. Auch den Hinweis für Dezember am 1. Januar prüfen.
4. Monatsplanung und Ist trennen. Die einmalige Januaränderung 123,45 darf Dezember und Februar nicht ändern. Ziel 200 abzüglich 50,25 und 29,74 ergibt bei drei Monaten 41 ganze Euro Mindestrate. Bei Ausgaben 10,25 und 5,50 sowie Transfer 3,15 die Filter A, B und beide prüfen. Der Transfer ist nur über beide zusammen intern. Geplante 10,95 Abgang und 6,70 Zugang getrennt von Ist halten. 50 am 1. Januar zählen erst im Januar.
5. Nach gemeinsamer Synchronisierung auf zwei Testgeräten offline Haken und Menge desselben Artikels ändern, dann in beiden Reihenfolgen verbinden. Beide Änderungen erhalten. Bei gleichem Feld zählt der neuere Dokumentzeitstempel, bei Gleichstand der Server. Entfernen gewinnt gegen Bearbeiten. Fehlende Altmetadaten nutzen die alte Regel bis eine neue Basis gespeichert wurde. Wiederholung nach Quittung darf eine manuelle Korrektur nicht überschreiben. Separat mit alter Version und neuem Gerät prüfen.
6. Vor Rollout weiterhin auf echten Testgeräten prüfen. iOS-Hintergrundwechsel, parallele Geräte mit Live-Transport, bestehende geöffnete PWA beim Update, echte Push-Zustellung, Siri, Kursdienst und Bankimport sind durch lokale Chromium-, Merge- und Serverersatztests nicht belegt. Produktivkonten und echte Schlüssel bleiben außen vor.
