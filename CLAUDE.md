# CashFlow-App – Arbeitsregeln für Claude

## Projekt
- iPhone-Web-App (PWA) über GitHub Pages, Branch `main`.
- Aufbau seit v254 (Vanilla JS/CSS, keine Build-Schritte):
  - `index.html`: nur Grundgerüst und Verweise.
  - `css/app.css`: alle Styles.
  - `js/01-core-icons.js` … `js/12-boot.js`: klassische Skripte, die sich einen globalen
    Namensraum teilen und in Nummern-Reihenfolge geladen werden.
    01 Icons · 02 Zustand, Laden, Migrationen, calc · 03 Navigation, gemeinsame Bausteine ·
    04 Penny/Assistent/KI · 05 Ansichten (Heute, Buchungen, Planen, Rückblick) ·
    06 Werkzeuge (Abgleich, Import, Einkaufszettel, Ziele, Altersvorsorge) · 07 Mehr/Einstellungen ·
    08 render + Buchungsmaske · 09 Sync/Push/Sicherung · 10 Vermögen/Depot ·
    11 Sprache/Siri/Wechselgeld · 12 PIN, Zurück-Gesten, Start.
  - `sw.js`: Offline-Cache. Die Dateiliste `FILES` muss jede Datei aus `css/` und `js/` enthalten.
- Code, der beim Laden sofort läuft, darf nur Funktionen aus früheren Dateien aufrufen.
  Start-Code gehört in `12-boot.js`.
- Nutzerdaten liegen nur lokal auf dem Gerät, nie personenbezogene Daten ins Repo.
- Sinking Funds ist ein Bestand, kein Monatsbudget (`isStock`), und steht nicht in `BUDG`.

## Arbeitsweise (seit Version 1.0, 20.11.2026)
- Bugs immer sofort beheben und pushen. Sie zählen automatisch als Patch: 1.0.1, 1.0.2 … (`relVer()` = Build − `REL_B`).
- Änderungswünsche nur ins `BACKLOG.md`, mit Datum. Wartefrist 1 Woche: erst danach ins nächste Änderungsfenster.
- Änderungsfenster alle 14 Tage ab 04.12.2026 (`cwAt` in `03-core-ui.js`). Nur dann echte Änderungen umsetzen, nach Freigabe.
- Echte Änderung = neue Release-Version: in `js/04-penny.js` `REL` erhöhen (1.1, 1.2 …) und `REL_B` auf den neuen Build setzen; Stand als Branch `release-X.Y` sichern (Tags lassen sich hier nicht pushen).
- Im Fenster: Nutzungsauswertung (Einstellungen › Nutzung, alle Geräte) und Testset/Penny-Prüfprompt laufen lassen.
- Eins rein, eins raus – jede neue Funktion ersetzt oder streicht eine bestehende.

## Konten und Ablösung (seit 24.11.2026)
- Mehrere Claude-Konten arbeiten an diesem Repo, z. B. wenn eines sein Limit erreicht. Rolle hier: **Kasse** `[CF]`, immer nur eine Sitzung gleichzeitig.
- Gedächtnis ist `UEBERGABE.md`. Start: diese Datei lesen, Belegt-Zeile prüfen (belegt → nur nach ausdrücklicher Übernahme durch die Nutzerin), letzte Commits auf `main`, `BUGS.md`, `BACKLOG.md`, Änderungsfenster prüfen. Dann Belegt-Zeile setzen und pushen.
- Unterwegs: Übergabe nach jedem Schritt nachführen und pushen, nicht erst am Ende. Limit naht: sofort Übergabe schreiben, `· Limit erwartet`.
- Ende: Übergabe fertig, `Belegt: frei`, `git status` leer.
- Konten nur als „Konto A“ / „Konto B“, nie mit E-Mail.

## Stand und Vorlieben (seit 07.12.2026)
- Aktueller Stand und Vorlieben der Nutzerin: `UEBERGABE.md` (Abschnitte „Stand in einem Satz“, „Vorlieben“). Sitzungen laufen auch als Projekt-Threads mit PR; PRs werden direkt gemergt.
- Nutzerin gibt Änderungen oft sofort frei (Mockup vorher); „Gehalt verteilen“ nie wieder einbauen; Sparkonto-Zinsen immer anpassbar.

## Feste Entscheidungen (seit 11.12.2026)
- Vor jeder Änderung `FESTE-ENTSCHEIDUNGEN.md` lesen und prüfen, ob die Änderung einen Punkt oder eine Nutzereinstellung berührt.
- Berührt sie einen Punkt: **erst bei Nutzer nachfragen**, nichts überschreiben (auch nicht per Migration, z. B. „Rest bleibt“, Zinsen, „umbuchen“).
- Neue feste Entscheidung von Nutzer: am selben Tag in die Liste, mit Test in `tools/plausi.js` (Block „Feste Entscheidungen“), wo möglich.
- Im PR kurz nennen: „Feste Entscheidungen geprüft“.

## Sparsam arbeiten
- Dateien NIE komplett lesen. Erst mit grep die relevante Stelle suchen,
  dann nur diese Zeilen lesen (offset/limit).
- Änderungen nur per gezieltem Edit, Dateien nie neu schreiben.
- Keine Rückfragen bei kleinen, eindeutigen Aufgaben. Einfach umsetzen.
- Nur bei größeren oder mehrdeutigen Änderungen kurz nachfragen.

## Regressionsschutz (seit 06.12.2026)
- Jeder Bugfix bekommt einen festen Testfall in `tools/plausi.js` (Block `REG(...)`, mit Versionskommentar). Ohne Test gilt ein Bug nicht als behoben.
- `./bump.sh` führt `tools/plausi.js --quick` aus und bricht bei Fehlern ab. Dann nicht committen oder pushen, erst beheben.
- Bei Änderungen an Heute, Buchungen oder Konto-/Budget-Detail immer `node tools/plausi.js` komplett laufen lassen.
- Abgedeckt: Rückzahlungen (Geplant, Heute, Konto-Detail), Sinking als Bestand, Umbuchungen, Kontoabgleich, Rücklagen, Monatswechsel/Zuweisungstag, Sommerzeit, Nachholbuchung, Zinsen, Schuldenfrei.

## Neue Buchungsart oder neues Feld (seit 09.12.2026)
Ursache wiederkehrender Schieflagen: Ansichten rechnen „geplant“ und „Ausgabe“ einzeln. Darum gilt:
- Geplantes (Wiederkehrende, Geplante, Rückzahlungen, Rücklagen, Projekte) nur über `planned()` lesen, Klassifizierung (Ausgabe/Einnahme/Umbuchung/Korrektur/Bestand) nur über `cls(e)`. Keine eigenen Filter wie `!e.corr` oder eigene `recDue`-Schleifen in Ansichten.
- Bei jeder neuen Buchungsart oder jedem neuen Feld vor dem Merge abhaken und im PR nennen: `cls()`/`planned()` · Buchungen (Liste, Geplant-Block, Köpfe) · Heute (Tagesbudget, Kennzahlen) · Planen (Anstehend, Rücklagen, Prognose, Puffer, Simulator) · Rückblick (Monat, Verlauf, Jahr, Kategorien) · Konto-/Budget-Detail · Vermögen · Penny · Siri/Wechselgeld · Sicherung/Sync/Import.
- Dazu: ein Fall im Konsistenztest (`tools/plausi.js`, Block „Konsistenz“) und, falls neues Feld, ein Eintrag in `FELDER` (`js/02-core-state.js`), bei Bedarf Migration über `SCHEMA`-Zähler.
- Plan und Begründung: Projektordner `cashflow/architektur/umbauplan.md`.

## Nach jeder Änderung
1. `./bump.sh NNN TT.MM.` ausführen. Das setzt die Version in `sw.js` (`cashflow-vNNN`),
   in `APP_VER` und in allen `?v=`-Verweisen und prüft die JS-Syntax.
2. Neue Datei in `css/` oder `js/`? Dann in `index.html` und in `FILES` in `sw.js` eintragen.
3. Commit direkt auf `main`, Nachricht: `vNNN: <kurz, deutsch>`.
4. Push.

## Antworten
- Deutsch, kurz: 1–3 Sätze, was geändert wurde und welche Version.
- Kein Code im Chat, keine Zusammenfassung der Arbeitsschritte.
