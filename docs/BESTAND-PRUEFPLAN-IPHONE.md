# Prüfplan iPhone / WebKit für den Bestandsschutz (#297)

Stand: 31.12.2026. Die automatischen Tests laufen in Chromium über `http://localhost`. WebKit/iOS ist damit nicht abgedeckt. Dieser Plan nutzt nur synthetische Daten. Keine echte Sicherungsdatei importieren.

## Vorbereitung (einmalig)
1. Getrennte Vorschau: Branch nicht in die echte App-Adresse laden, sondern auf einer eigenen Adresse (z. B. eigener Pages-Zweig). Eigene Adresse = eigener Speicher, die echten Daten bleiben unberührt. Hosting nur mit ausdrücklicher Freigabe.
2. Auf dem iPhone die Vorschau im Safari öffnen und zum Home-Bildschirm hinzufügen (eigene Web-App).
3. In der Vorschau-App „Beispieldaten“ lassen, ein paar Buchungen und einen Beleg-Foto anlegen (nur Testmaterial).

## Fälle
| # | Handlung | Erwartung |
|---|---|---|
| 1 | Einstellungen › Daten & Sync › Backup › „Verschlüsselte Sicherung“, Passwort zweimal eingeben, in Dateien sichern | Datei entsteht, Hinweis zu Belegen sichtbar, „Letzte Sicherung“ aktualisiert |
| 2 | Einige Buchungen löschen, Sicherung aus Datei wiederherstellen, Passwort | Vorschau mit Zahlen, „Einspielen“, danach alte Buchungen wieder da |
| 3 | Falsches Passwort, dann Datei mit geändertem Inhalt (Text in der Datei ändern) | Fehlermeldung, Stand unverändert |
| 4 | Nach Fall 2 „Stand vor dem letzten Einspielen zurückholen“ | Zustand wie vor Fall 2 |
| 5 | App beenden (nach oben wischen), neu öffnen, 3× wiederholen | Daten unverändert, keine Rettungsansicht |
| 6 | App in den Hintergrund legen, 1 Minute warten, zurück | Daten unverändert |
| 7 | Zwei Instanzen (Safari-Tab und Web-App) offen, in der einen Sicherung einspielen | Andere lädt neu und zeigt den eingespielten Stand, überschreibt ihn nicht |
| 8 | Safari-Websitedaten der Vorschau löschen (Einstellungen › Safari › Erweitert › Websitedaten) und App öffnen | Erststart wie bisher, keine Rückfrage (auch IndexedDB ist weg) |
| 9 | Nur den Hauptwert fehlt: nicht auslösbar ohne Entwicklerwerkzeuge. Optional über Mac-Safari, Web-Inspektor am iPhone: `localStorage.removeItem('dodo4')`, App neu öffnen | Rettungsansicht „Daten fehlen“ mit Sicherungskopie; „Wiederherstellen“ klappt |
| 10 | Beleg-Foto anlegen, Sicherung einspielen (älter), Beleg-Datei noch da, Rückgängig | Datei vorhanden |

## Bewertung
Jeder Fall bestanden/nicht bestanden mit kurzem Vermerk. Fehlschlag in 5–7 oder 9 ist Release-Blocker. Die Vorschau wird danach wieder entfernt.
