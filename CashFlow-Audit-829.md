# CashFlow 829 · Qualitätsaudit

**Prüfstand** d59be2be94ca5a27136fd40ead3819044b3a6fe3, Draft #290. Getrennte Arbeitskopie codex/audit829. Nur erfundene Daten, Europe/Berlin. Kein Eingriff in Produktion, Konten, PIN, Verschlüsselung oder Puffer.

## Entscheidung

**Go für den eng begrenzten Änderungsumfang nach Freigabe durch die Nutzerin. Kein uneingeschränktes Go für alle Monatswechsel und parallele Listenänderungen.** Zwei reproduzierbare Probleme in bereits bestehendem Code. Keines ist durch die neue Vermögensanzeige oder die Aktivierungskorrektur eingeführt worden. Kein nachgewiesener kritischer Verlust von Finanzbuchungen. Kein automatischer Rollout.

## Ergebnisse

**Lokaler vollständiger Lauf bestanden.** 239 Plausi-Szenarien × 39 Regeln ohne Fehler. 12 Browser-, 27 SQL-, 18 Handler- und 6 UI-Prüfungen bestanden. Queue-, Integrations- und Listenbrowser-Programm ebenfalls grün. Für den lokalen Lauf nutzte Chromium eine lokale Playwright-Route für die App-Dateien. Der separate Cachetest nutzte den echten Service Worker.

- [GitHub Actions](https://github.com/dortenestler-cyber/cashflow-app/actions/runs/52927848825) hat den vollständigen npm-Test auf dem genannten Stand bestanden. Das umfasst Plausi und sieben Funktionsprogramme. Der erste neue Vermögenstest lief fälschlich außerhalb des Vermögen-Tabs. Die Korrektur im letzten Commit betrifft nur den Test.
- Zusätzlich 28 eigene Prüfungen in audit829.cjs, davon 26 bestanden, zwei Abweichungen unten. Weitere 3 von 3 Prüfungen in audit-cache.cjs bestanden. Das sind zusammen 29 von 31. Die zehn manuellen Anzeigezyklen im simulierten Mobilbrowser sind separat gezählt.
- Alten Zähler synthetisch auf fünf gesetzt, danach per Bestätigung Anzeigen 6 bis 15 erfolgreich. Übersicht, Depot, Verbergen über Auge bzw. Tabwechsel und Neustart aus sichtbarem Zustand geprüft. Stand nach Reload verborgen. Wochenhistorie und optionale Automatik bleiben. Keine automatisierte Offenlegung.
- Mobil 390 × 844 und Desktop 1366 × 844 in Chromium. Jeweils Nullbetrag blockiert und Fehlermeldung vorhanden, 12,34 gebucht, auf 9,99 geändert, nach Reload genau einmal vorhanden, gelöscht, keine unbehandelten Seitenfehler. Kein echtes iPhone.
- Service Worker auf lokalem Loopback mit leerem v828-Cache. Neuer Cache aktiv, alter entfernt. Eine Testbuchung blieb beim Offline-Start und nach Wiederverbindung genau einmal vorhanden. Kein Test eines produktiven Rollouts bei offener alter App.
- Einkauf über die bestehende isolierte Testkette mit verschlüsseltem Sync und lokalem Serverersatz, Haken setzen und zurücknehmen, Menge ändern, entfernen, Rückmeldung, PIN-freie Ansicht, Wiederverbindung. Wiederholungen, Reihenfolge und Kapazität der Befehle sind separat getestet. Der zweite Befund betrifft den normalen Gerätesync.
- CSV mit Semikolon, Anführungszeichen, eingebettetem Trenner und Dezimalkomma korrekt gelesen. Kein kompletter Fremdbank-Import.

## Unabhängige Sollwerte

| Fall | Soll | Ist |
|---|---:|---:|
| Budgetänderung durch −33,33 + 2,15 − 10 + 4 | −37,18 | −37,18 |
| Gebuchte Zeilen ohne spätere Ausgabe 12,00 | 4 | 4 |
| Zusätzliche Überziehung | −10.000,00 | −10.000,00 |
| Depot 1,25 × 12,40 | 15,50 | 15,50 |
| Kredit 600 abzüglich Rate 60 ohne Zins | 540 | 540 |
| Rückblick mit dieser Rate und geplanter Ausgabe 7,11 | 60 | 60 |
| Prognose gegenüber Ist im selben Fall | −7,11 | −7,11 |
| Zwei unabhängige neue IDs auf fünf Buchungen | 7 | 7 |
| Finanzmonat ab 1. Dezember | Ende exklusiv 1. Januar | gleich |
| Gehalt fehlt nach Ablauf der Wartezeit im November | 25.11. | 25.11. |
| Dezembergehalt vier Tage spät | 29.12. | 29.12. |

Heute und Buchungen sind durch die bestehenden Plausi-Vergleiche abgedeckt. Rückblick nutzt flowSum, die Monatsprognose berücksichtigt zusätzlich offene Zahlungen. Der erzeugte Briefing-Kontowert entsprach dem auf volle Euro gerundeten Budgetrest. Penny gab bei verborgenem Vermögen keinen Stand aus. Bestehende Szenarien ergänzen Überträge, Monatsabschluss, Fixkosten bei Wiederholung, Sinking Funds als Bestand, Zielgeld, Teilrückzahlungen, Kredit mit Zins und historische Budgets. Für Planen, Sparziele und sämtliche Filterkombinationen fehlt eine vollständige unabhängige End-to-End-Gegenrechnung.

## P1 · Gehaltsgrenze bei Winterzeit

Finanzmonat ab 25., Gehaltserkennung aktiv, sieben Tage warten. Gehalt am 01.11.2026 mittags. Erwartet wird der 01.11. als Start, tatsächlich liefert mStart den 25.10. Damit können Buchungen dem falschen Finanzmonat zugerechnet werden. Der Fall betrifft eine Wartefrist über die Zeitumstellung. Die Einstellung letzter Werktag war nicht Teil dieser Reproduktion.

In js/02-core-state.js verwenden mStart und salWaiting feste 86.400.000 Millisekunden pro Tag. Ab 25.10. um 00 Uhr endet das Fenster nach der Zeitumstellung am 31.10. um 23 Uhr. Die auf Mitternacht normalisierte Zahlung liegt außerhalb. Abhilfe durch lokale Kalendergrenzen mit setDate für beide Fenster einschließlich Vorlauf, gemeinsame Berechnung und unveränderte Fachregel am letzten Tag. Regression mit dem enthaltenen Test und zusätzlich März, Oktober, Tag davor und danach, ohne Eingang sowie period(-1).e gleich period(0).s. Eigener Fix mit erneuter vollständiger Suite erforderlich.

## P2 · Gleichzeitige Änderungen desselben Artikels

Basis mit Menge 1 und offen. Gerät A hakt ab, Gerät B erhöht unabhängig die Menge auf 3 und synchronisiert mit neuerem Zeitstempel. Erwartet Menge 3 und abgehakt. syMerge liefert Menge 3 und offen. Ein abgehakter Artikel kann wieder auf der Einkaufsliste erscheinen. Getestet direkt am echten Merge mit zwei synthetischen Zuständen, ohne zwei physische Geräte.

js/09-sync.js wählt bei beidseitigen Änderungen dasselbe Objekt als Ganzes anhand des neueren Zustands aus. Bisheriger Basishash reicht für einen feldweisen Vergleich nicht aus. Für shop.items separat pro Feld den gemeinsamen Ausgangsstand vergleichen. Nur bei Konflikt desselben Feldes eine festgelegte Reihenfolge anwenden. Löschen, Wiederholung und Quittungen gezielt prüfen. Keine pauschale Änderung der Finanzbuchungslogik. Bis dahin Änderungen desselben Artikels nacheinander synchronisieren.

## Hinweise und Grenzen

Die Einstellung für Beträge in Mitteilungen betrifft die Anzeige. briefData erstellt auch ohne sichtbare Beträge gerundete Kontowerte, Spartotale und Händlerzuordnungen für den separaten Briefingpfad. Hinweistext und notwendige Felder prüfen. Dies ist eine statische Beobachtung, keine Feststellung über produktive Übertragungen. Die Listenfreigabe hat einen eigenen minimalen Datensatz. Keine bestätigte zusätzliche Komfortstörung. Keine Tests mit realen Schlüsseln, fremden Konten, echten Kursen, Live-Push, Bankdaten, Siri oder laufender Einkaufssitzung.

## Wiederholbarer Releaseplan

1. Saubere Arbeitskopie und Commit protokollieren. Beide Zusatzskripte unter tools ablegen. npm ci --prefix tools und tools/node_modules/.bin/playwright install chromium ausführen.
2. npm test --prefix tools vollständig laufen lassen. Anschließend node tools/audit829.cjs und separat node tools/audit-cache.cjs. Optional CHROME auf lokales Chromium setzen. Der erste Zusatztest endet bis zur Korrektur der beiden Befunde absichtlich mit Exit 1. Der Cachetest setzt einen älteren v828-Cache voraus und bindet nur Loopback.
3. Vor jedem Release zusätzlich auf iOS und Desktop die Grenztage mit fehlendem und verspätetem Gehalt, Rest behalten und umbuchen, Wiederholungsbuchung zweimal, Teilrückzahlung und Zieltransfers mit unabhängiger Cent-Tabelle prüfen. Je Filter Ist, Planung und Push-Vorschau mit derselben Uhrzeit vergleichen.
4. Auf zwei Testgeräten Offline-Änderungen an getrennten und gemeinsamen IDs, Konflikt mit Löschen, erneute Zustellung, PIN-Sperre und Opt-in/Widerruf mit Dummy-Liste prüfen. Alte geöffnete PWA aktualisieren und offline neu starten. Keine realen Daten verwenden.
5. Abweichungen einzeln festhalten. Bei ungeklärter Doppelbuchung, falschem regulären Monatsabschluss, Datenverlust oder unerwünschter Offenlegung stoppen. Korrekturen getrennt prüfen und den kompletten Lauf wiederholen.
