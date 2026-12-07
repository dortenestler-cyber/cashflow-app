# Übergabe · Kasse (CF)
Belegt: frei
Zuletzt aktualisiert: 2026-12-07

Zuständig für das ganze Repo cashflow-app. Jedes Claude-Konto darf diese Rolle übernehmen, aber immer nur eine Sitzung gleichzeitig. Regeln: `CLAUDE.md`, Abschnitt „Konten und Ablösung“.

Belegt-Zeile: `Belegt: Konto A · Sitzung <Link> · seit JJJJ-MM-TT HH:MM` oder `Belegt: frei`. Beim Start zuerst setzen und pushen, beim Ende auf `frei`. Bei nahendem Limit `· Limit erwartet` anhängen, bei Übernahme `· übernommen von Konto A`. Konten nur als „Konto A“ / „Konto B“, nie mit E-Mail.

## Stand in einem Satz
Patch 1.26.3 (Build 598, 07.12.): Selbsttest „Sinking Funds ist Bestand“ meldet Sinking als Konto (mit Zinsen) nicht mehr als Fehler; Regressionstest erweitert.
Patch 1.26.2 (Build 597, 07.12.): Bug – v596 stellte Sinking Funds (Art „Konto“) per Migration auf Budget um; beim Öffnen am Desktop verschwanden Buchungen und Zinsanzeige, Sync trug es aufs iPhone. Umstellung und Sperre des Art-Umschalters entfernt; Migration `sinkFix3` stellt Art „Konto“ wieder her, wenn Zinssätze (`rates`) hinterlegt sind. Regressionstest.
Release 1.26.1 (Build 596, 07.12.): Sinking Funds mit Art „Konto“ wird per Migration (`sinkFix2` in `js/02-core-state.js`) zum Bestand zurückgestellt, Umschalter Art dafür gesperrt; Regressionstest.
Release 1.26 (Build 595, 07.12.): Vermögen/Depot höchstens 3× pro Tag einblenden (`wlDay`/`wlLim`/`wlReveal`/`wlHide` in `js/10-vermoegen.js`, `S.wl`, Limit 1–5 einstellbar), danach bleibt der Stand bis Mitternacht verborgen („Pause“), Auto-Ausblenden, Zähler und Wochenrückblick unter Einstellungen › PIN-Schutz › „Vermögen einblenden“. Builds 593/594: Konto-Leiste im Detail vom Vermögen-Reiter zeigt nur Vermögenskonten; Cache-Version nach zwei parallelen Ständen angehoben.
Build 592 (06.12.): Tabu-Vermögenskonto zeigt im Detail Chart und Prognose, wenn eingeblendet.
Builds 585–590 (06.12.): Prognose mit Sparplan in drei Schichten (585), Vermögens-Prognose 12 Monate (586), Prognose-Horizont im Vermögen einstellbar 3/6/12/24/60 Monate, Raten bis 60 Monate (587/588, Regressionstest), Vermögens-Chart, Prognose und Zinsinfo im Kontodetail des Sparkontos (589), Zusammensetzung verlinkt Vermögen und Depot auf ihre Detailseiten, Depot-Block vom Reiter entfernt (590). Builds 575–583: Zinssatz auch für Töpfe, Zinsprognose im Vermögen, Zinsen als zweite Schicht, Rückzahlungen bei zukünftigen Buchungen und im Konto-/Budget-Detail.
Release 1.25 (Build 593, 06.12.): Depot gesamt › Überblick: Liste „Positionen“ zeigt je Position Bestand (€ · Stück) und Gewinn/Verlust (€ und %), Summenzeile Bestand/G/V/Rendite oben (`posGvSum`); Gewinn-Balken entfällt (Freigabe Variante A, Mockup `cashflow/depot/bestand-gv`). Regressionstest „Depot gesamt zeigt Bestand und G/V“.
Release 1.24 (Build 591, 06.12.): Vermögen-Reiter in zwei Ebenen – „Vermögensaufbau" (nur gewählte Posten, Standard Sparkonten + Depot) und „Reserven & Töpfe" (Puffer-Konto, Sinking, mit Ziel/Fortschritt, nicht in Summe/Chart/Anteilen), klein „Gesamt inkl. Reserven". Auswahl in Einstellungen › Buchen & Kategorien › „Vermögen zählt …" (`S.vzIn`, `vzCand`/`vzOn`/`wRes`/`viewVz` in `js/10-vermoegen.js`). Mockup `cashflow/vermoegen/`. Freigabe Nutzerin 06.12.
Release 1.23 (Build 572, 06.12.): Konto-Ansicht (Bank- und Vermögenskonten, `viewKonto`) zeigt bei aktivem Zinssatz Zeile „+x % p. a. · ca. N € in 12 Monaten“ (`zinsLine`) und fünfte Kachel „Zinsen“ im Zeitraum (`zinsKpi`); ohne Zinssatz unverändert. Mockup `cashflow/mockups/zinsen-kontokarte.html`, Variante D, Freigabe Nutzerin 06.12.
Build 571 (06.12.): Konten gut auffindbar – Einstellungen › Buchen & Kategorien › „Konten“ (ganz oben, auch über Suche „Zinsen“), Liste zeigt jetzt auch Sparkonten samt Zinssatz, „Sparkonto anlegen“ neben „Konto hinzufügen“, im Konto neue Zeile „Zinsen“ (`aZins` → `openVaultBase([Konto])`, Zinssatz mit „gilt ab“ für jedes Bankkonto). Freigabe Nutzerin 06.12.
Release 1.22 (Build 570, 06.12.): Depot gesamt hat Reiter Überblick/Positionen/Trades (`posTab`, `posOvHtml`/`posTblHtml`/`posTrHtml` in `js/10-vermoegen.js`), Positionskarte hat Block „Entwicklung“ (`posDev`). Eins raus: flache Transaktionsliste in Depot gesamt und Sortier-Umschalter „24 Std./Bestand“. Freigabe Nutzerin 06.12., Mockup `cashflow/depot/mockup.html`.
Build 569 (06.12.): Zinssätze/Bestand bleiben änderbar – Chip „Bestand & Zinsen“ im Vermögen-Menü (`vbBtn` → `openVaultBase`), dort auch Jahresziel (`S.vaultGoal`); Notfall-Polster (`S.ng.target`) entfällt, hatte keinen Verbraucher mehr. Release 1.21 (Build 568, 06.12.): Aufräumen Paket B (Freigabe Nutzerin 06.12.): Spracheingabe per Langdruck auf Plus (`voiceGo`) entfernt, Plus öffnet nur noch die Buchungsmaske; Werkzeug Sparkonten (`viewNg`, `bindVaultSet`) entfernt, Zurück aus Vermögens-Konto führt nach Vermögen, Schalter „Stand immer anzeigen“ (`S.showWealth`) jetzt unter Einstellungen › PIN-Schutz; Projekte abgeschaltet (`featOn('proj')` immer aus, `projActive()` leer, Einträge in Werkzeuge/Suche/Funktionen entfernt), Daten `S.projects` und Hilfscode (`projStat`, `pjBal`, `shParts`) bleiben vorerst liegen. Darunter der ältere Stand:
Release 1.20 (Build 567, 04.12.): Aufräumen nach Nutzung (Paket A, Freigabe Nutzerin 04.12.): Werkzeug-Einträge Jahresplaner/Monatswechsel (`yplan`/`close` als eigene Werkzeug-Ansicht, ohne Einstieg) und tote Zähler-Labels (Wünsche Offen/Verzicht/Journal, Zeitachse, Fixkosten) aus Nutzungsliste/`useKey` entfernt, Siri-Tipp „Monatsabschluss“ führt nach Planen › Monat, technische Namen in „Nutzung“ lesbar (`useLab`). Offen, nur mit Ja: Projekte, Spracheingabe, Sparkonten-Einstieg (Paket B). Darunter der ältere Stand:
Release 1.19 (Build 561, 03.12.): Verkaufte Depot-Positionen (Bestand 0, mind. ein Verkauf) sind in Vermögen › Depot standardmäßig ausgeblendet, Schalter „Verkaufte zeigen“ (`S.showSold`, `isSold`). Dazu Bug 52: Verkauf/Kauf ohne Zielkonto erzeugte keine Buchung. Freigabe Nutzerin 03.12.
Release 1.18 (Build 560, 03.12.): Budget-Ansicht: Hintergrund-Chart zeigt laufenden Monat, Vormonat und Plan (`histBgB`); die Sektion „Verlauf diesen Monat“ (cumChart) entfällt dort; Tipp zeigt Zahlen.
Release 1.17 (Build 558, 03.12.): Tipp auf die Verlaufsfläche zeigt die Zahlen je Monat (`window.HBON`, Klick-Handler in `12-boot.js`).
Release 1.16 (Build 557, 03.12.): Verlauf 6 Monate liegt als dezenter Hintergrund in der Kopffläche der Konto-Ansicht und Cash/Bestand (`histBg` in `js/05-views.js`), die eigene Chart-Sektion `histSecH` entfällt in der Ansicht (Funktion bleibt). Freigabe Nutzerin 03.12.
Release 1.15 (Build 547, 01.12.): Rücklagen-Karte ist eigener Reiter Planen › Zukunft › „Rücklagen“ (`zukV='Rl'`, nicht mehr unter Monat › Anstehend); Jahresplaner liegt unter Planen › Ziele › „Jahresplaner“ (`zielV='Jahr'`, alter Weg `zukV='Jahr'` wird in `render()` umgeleitet). `rlPlan`: reicht ein höherer Dauerauftrag, Empfehlung „bis <Monat> lassen, ab <Monat> auf Regelrate senken“ statt Einmalzahlung. Freigabe der Nutzerin am 01.12.2026. Darunter der ältere Stand:
Release 1.14 (Build 545, 01.12.): Rücklagen-Karte zeigt einen Plan statt Mindestbetrag (`rlPlan` in `js/06-tools.js`): dauerhaft die Regelrate (`rlMonthly`, Jahressumme ÷ 12, nichts sammelt sich), Lücke einmalig ausgleichen (von der Nutzerin bevorzugt), Alternative befristet erhöhen bis zum tiefsten Monat (`rlAct('alt')`), Überschuss ab 20 € zurück (`rlAct('back')`); „So umsetzen“ = `rlAct('plan')`. Was wäre wenn zeigt „Dauerhaft nötig“ und „Einmalig jetzt“. Konzept: Claude Doc „Konzept: Rücklagen sauber durchlaufen lassen“. Freigabe der Nutzerin am 01.12.2026. Darunter der ältere Stand:
Release 1.13 (Build 544, 01.12.): „Gehalt verteilen“ auf Wunsch der Nutzerin komplett entfernt (Verteilplan, Monatswechsel-Schritt, Zahltag-Vorschau, Penny-Hinweis); Monatswechsel hat 2 Schritte. Darunter der ältere Stand:
Patch 1.12.1 (Build 543, 01.12.): Rücklagen-Karte nach Mockup – Kopf „Mindestens nötig pro Monat“ (`rlHeroH`: rlMin(0), Dauerauftrag, erhöhen/senken, „Auf X € setzen“ = rlAct raise), „Was wäre wenn“ mit gestalteten Feldern (`.rlin`), Kacheln immer sichtbar, „+ Neue Zahlung“ mit Rhythmus/erstem Monat (`rlNewRec`, Vorschau über `rlPrevF`), Anteil pro Monat je Zahlung. Freigabe der Nutzerin am 01.12.2026. Darunter der ältere Stand:
Release 1.12 (Build 542, 01.12.): App-Review umgesetzt (BACKLOG Punkt 30) – Totcode/CSS/Versionskommentare raus, Offline-Cache für `?v=`-Dateien, `onShow`/`onHide` in `js/02-core-state.js`, Penny-Fazit im Monatswechsel, Plausi Vermögen/Prognose, Selbsttest im Hintergrund (Bug 50), `tools/tempo.js`. Darunter der ältere Stand:
Patch 1.11.1 (Build 541, 01.12.): Rücklagen – Statuszeile rechnete 24 Monate, Chart 12 (Text „fehlen 187 €“ vs. Tiefstand −88 €): `rlStatH` nennt jetzt den 12-Monats-Tiefstand wie der Chart, spätere Lücke als „danach im <Monat Jahr>“, `rlMonL` ab 13. Monat mit Jahr. „Was wäre wenn“ (Zahlung wählen, neuer Betrag → Dauerauftrag nötig, tiefster Stand, Vorschau-Linie) sitzt direkt unter dem Chart (`rlwUpd`), Stift/Editor je Zeile entfallen. Nach Mockup freigegeben am 01.12.2026. Darunter der ältere Stand:
Release 1.11 (Build 540, 01.12.): Rücklagen-Karte – Betrag je Zahlung antippen und durchspielen (`rlPrev`/`rlPrevH`, Override `RLW` in `rlDues`/`rlMonthly`), zeigt neue Monatsrate, nötigen Dauerauftrag und Vorschau-Linie (gestrichelt = bisher), „Übernehmen“ setzt den Betrag. Eins raus: Aufklapper „Weitere Möglichkeiten“ (3/6/12 Monate). Freigabe der Nutzerin am 01.12.2026. Darunter der ältere Stand:
Patch 1.10.1 (Build 539, 01.12.): App-Review – Kopieren meldet Fehler, KI-Test ohne Sync mit klarer Meldung, Journal-Uhrzeit über Zeitumstellung (Bugs 47–49); Streich- und Verbesserungsliste in BACKLOG.md Punkt 30. Darunter der ältere Stand:
Release 1.10 (Build 538, 01.12.): Planen › Monat, Rücklagen-Chart – grüne Verlaufslinie des Stands am Monatsende über den Balken „fällig“ (gleiche €-Skala, Tiefstand rot umkreist, Höchststand beschriftet), ersetzt die Zahlenzeile; Berechnung (`rlSim`) unverändert, Chart in `rlCardH` (`js/06-tools.js`). Freigabe der Nutzerin am 01.12.2026, außerhalb des Fensters. `tools/qa.py` nimmt Chrome-Pfad aus `CHROME`. Darunter der ältere Stand:
Build 536 (01.12.), auf Wunsch der Nutzerin: Budgets sind eigene Konten, der Rest wird immer in den Folgemonat übertragen (`rest='bleibt'`, einmalige Umstellung `carryAll1` in `ensureFlags`); Budget-Detail zeigt „Kontostand“ statt „Pro Woche“; Plausi-Szenario „Budget-Restübertrag“. „Restgeld verteilen“ im Monatsabschluss bleibt für Budgets, die wieder auf „→ Ziel“ gestellt werden. Darunter der ältere Stand:
Patch 1.9.22 (Build 535, 01.12.): „verplant“ in Heute zog über Rücklagen angesparte Zahlungen voll ab, ohne die Rückbuchung aus der Rücklage gegenzurechnen (`todayFree`, Bug 46); Plausi-Szenario „Rücklagen-Zahlung heute“. Darunter der ältere Stand:
Patch 1.9.20 (Build 533, 01.12.): Zuweisungstag – Budgets/Ausblick warteten bis zur Uhrzeit der Zuteilung (12:00) auf den Vormonat; `fundAt` in `js/02-core-state.js` zählt jetzt ab 0 Uhr des Zuweisungstags, neue Plausi-Regel „Zuweisungstag“. Darunter der ältere Stand:
Patch 1.9.19 (Build 532, 30.11.): Gesamtprüfung – Zeitumstellung (Tagesindex, Chart-Beschriftungen, Wochenränder, Zinsen: `dayAt` in `js/02-core-state.js`), Nachholbuchung am Monatsletzten, Schuldenfrei-Suchbegriff mit Sonderzeichen (`debtRe`); Bugs 40–43, Regressionen in `tools/plausi.js`. Darunter der ältere Stand:
Patch 1.9.7 (Build 526 – Zuweisung von morgen zählt auch dann nicht, wenn heute schon manuell aufs Budget umgebucht wurde; Build 525 – Heute: bis zum Zuweisungstag zählt der Vormonatsrest als „Monat“ (`fundAt` in `js/02-core-state.js`, `todayFree` in `js/03-core-ui.js`); Build 524 – Sinking Funds zählen den Monatszufluss erst ab wirksamer Zuweisung; Build 523, + Live-Aktualisierung `liveTick` in `js/12-boot.js`; Build 522, 30.11.): Neuer Monat vor Gehaltseingang zeigt Vormonatsrest statt Monatsbudget (`fundWait` in `js/02-core-state.js`), Bug 39. Darunter der ältere Stand:
Patch 1.9.6 (Build 519, 29.11.): Finanzbericht „Alle“ zählte nur Gesamtbudgets (`TOT`), jetzt alle Konten/Budgets über `flowSum`, „Übrig“ = Rein − Raus − Gespart, Bug 38. Darunter der ältere Stand:
Patch 1.9.5 (Build 518, 28.11.): Bericht, Summe-Ansicht, Jahresbilanz und Monatswechsel rechnen mit `flowSum` (Bug 37); drei neue Plausi-Quervergleiche. Darunter der ältere Stand:
Patch 1.9.4 (Build 517, 28.11.): Auszug „Gesamt“ nutzt flowSum wie Buchungen (`stmtGes` in `js/06-tools.js`), Saldo rückwärts vom heutigen Kontostand, Bug 36; zuvor 1.9.2, Bug 34; Bericht nutzte bereits alle Buchungen. Darunter der ältere Stand:
Patch 1.9.3 (Build 516, 28.11.): Auszug „Gesamt“ listet Budget-Buchungen nur grau (neutral), Saldo wieder nur aus Konten, Bug 35 (v515 zog Budget-Ausgaben doppelt ab); zuvor 1.9.2, Bug 34; Bericht nutzte bereits alle Buchungen. Darunter der ältere Stand:
Release 1.9 (Build 513, 28.11.): Rein/Raus/Gespart/übrig kommen in Buchungen, Kalender und Rückblick aus einer Quelle `flowSum` (Bug 32, Kontoabgleich/Bestände); neue Kennzahl „Am Monatsende noch da“ (`monthEndLeft` in `js/05-views.js`: Konten + Budgets ohne Vermögen/Depot/Rücklagen/Sinking Funds, plus Geplantes) ersetzt „Sparquote voraussichtl.“ im Rückblick › Monat. Freigabe der Nutzerin am 28.11.2026. Darunter der ältere Stand:
Release 1.8 (Build 512, 28.11.): Kontoauszug liegt als Umschalter „Bericht | Auszug“ im Finanzbericht (Rückblick), Zeitraum Monat/Quartal/Jahr/Frei; Einstieg unter Mehr entfällt, im Konto bleibt er. Freigabe der Nutzerin am 28.11.2026. Darunter der ältere Stand:
Release 1.7 (Build 511, 28.11.): Kontoauszug (Mehr › Kontoauszug und im Konto) pro Monat, Gesamt oder je Konto, mit Saldo je Zeile, Prüfzeile, Druck/PDF und CSV-Teilen; ersetzt die CSV-Exporte (Alle Buchungen in Export & Backup, Monats-CSV im Rückblick, CSV im Finanzbericht). Freigabe der Nutzerin am 28.11.2026, außerhalb des Fensters. Darunter der ältere Stand:
Release 1.6 (Build 509, 28.11.): Umbuchungen auf Vermögen/Bestand verkleinern den Rest in Buchungen (blau „Gespart“) und werden im Tagesbudget vorab reserviert; Penny-Hinweiszeile im Buchungen-Kopf entfällt. Freigabe der Nutzerin am 28.11.2026, außerhalb des Fensters. Darunter der ältere Stand:
Version 1.5.1 (Build 508, 28.11.) – Zahltag-Vorschau in Planen statt toter Button; zuvor 1.5 (Build 507, 25.11.) läuft – Heute-Nebenzeile als Kennzahlenzeile, keine offenen Bugs in `BUGS.md`.

## In Arbeit
- Nichts.

## Wartet auf
- Nutzerin: Status der fehlenden 2. Apple-Pay-Zahlung vom 24.11. im Protokoll (Einstellungen › Siri & Kurzbefehle). Fehlt sie dort, kam sie nie beim Server an (kein Netz/iOS-Automation).

## Nächstes Änderungsfenster
- Fenster 04.12. war; nächstes 18.12.2026 (`cwAt` in `js/03-core-ui.js`, alle 14 Tage). In der Praxis gibt die Nutzerin Änderungen aber meist sofort frei (vorher gern Mockup, Ablage `cashflow/<thema>/` im Projektordner). Im Fenster Nutzungsauswertung und Penny-Prüfprompt laufen lassen.

## Entscheidungen
- 2026-11-24 · Nutzerin: Alle Claude-Konten dürfen auf beiden Repos arbeiten, z. B. wenn ein Konto sein Limit erreicht. Abstimmung nur über Belegt-Zeile und Übergabe-Datei · Grund: Sitzungen verschiedener Konten können sich keine Nachrichten schicken

- 2026-11-25 · Nutzerin: Neues App-Symbol „Pegel“ (Münze mit Wasserstand) sofort umsetzen, außerhalb des Änderungsfensters · Grund: ausdrücklicher Wunsch

- 2026-11-28 · Nutzerin: Umbuchungen auf Vermögen im Monatsrest (Kopfzeile + Tagesbudget) sofort umsetzen · Grund: ausdrücklicher Wunsch; `isSpar()` in `02-core-state.js`

## Vorlieben der Nutzerin (Nutzer)
- Sofortige Umsetzung nach Freigabe statt Änderungsfenster abzuwarten; bei größeren UI-Änderungen vorher Mockup.
- PRs werden direkt gemergt (Threads mergen selbst, Branch `claude/project-thread-…`, Titel `vNNN: …`); Gedächtnis liegt zusätzlich im Projektgedächtnis.
- Jeder Bugfix bekommt einen Regressionstest in `tools/plausi.js` bzw. `tools/qa.py`; Fixes vor Meldung mit realistischen Daten prüfen. Behobene Fehler dürfen nicht wiederkommen.
- Sparkonto-Zinsen müssen immer anpassbar bleiben (Einstellungen › Konten, Chip „Bestand & Zinsen“).
- „Gehalt verteilen“ ist entfernt (Build 544), nicht wieder einbauen. Rücklagen: kein Geld ansammeln, Lücke einmalig ausgleichen, danach Regelrate. Sinking Funds zählt nur echte Buchungen und ist Bestand.

## Fallstricke
- Mehrere Threads arbeiten parallel (PRs): vor dem Push `origin/main` einmergen und die nächste freie Build-Nummer erst kurz davor nehmen, sonst doppelte Builds (v593 war doppelt).
- Prüfumgebung in der Cloud: `pip install playwright` für `tools/qa.py`; `node tools/plausi.js` und `node tools/tempo.js` laufen direkt.
- Direkt auf `main`: nie zwei Sitzungen gleichzeitig, vor jedem Commit `git fetch origin main` und abgleichen.
- `./bump.sh` läuft auch den Plausi-Kurzlauf (`tools/plausi.js --quick`) und bricht bei Rechenfehlern ab.

## Erledigt seit letzter Übergabe
v506: Offene Rückzahlungen mit Erwartet-bis im Finanzmonat zählen ins Tagesbudget
- v487: Neues App-Symbol „Pegel“ (alle PNG-Größen inkl. maskable). Aufs iPhone kommt es erst nach Löschen und neu „Zum Home-Bildschirm“.
- v488: Leeren Knopf „Genauer mit KI“ unter Pennys festen Antworten entfernt.
- v489: Monatschart auf Heute: Tippen zeigt Markierung mit Datum und Ausgabenstand direkt im Chart (4 s).
- v490: Rücklagen-Balken (Planen): Inhalt beim Tippen direkt unter dem Chart statt als Meldung oben, Balken hervorgehoben.
- v491 = Version 1.1: Buchungen-Kopf nach Konzept 25 (Monat + Zeitraum, Hauptzahl mit Rein/Raus-Leiste, Geplant als eine Zeile, Rückzahlung als Chip, Tageskopf „Heute · Mi 25.11.“, Chart-Symbol entfällt). Auf Wunsch der Nutzerin sofort statt im Fenster. Branch `release-1.1`.
- v492 (noch Version 1.1, `REL_B`=492): Konzept 25 auf Kalender, Rückblick (Monat, Verlauf, Jahr), Wiederkehrende, Planen › Zukunft und Impulse übertragen (Backlog 26).
- v493: Rückblick › Ausgaben: Bereiche (Nach Bereichen) zugeklappt, Antippen klappt die Buchungen des Bereichs auf.
- v494: Bereiche im Rückblick klappen erst ihre Kategorien auf, jede Kategorie dann ihre Buchungen.
- v495: Vermögen › Sparkonten-Chart mit eigener Zeitraum-Auswahl (1W, 1M, 3M, 6M, YTD, 1J), `vRange`.
- v496: Sparkonten-Chart zeigt Zinsen im Zeitraum als goldene Fläche (eigene Skala, unteres Drittel), per Legende „Zinsen bisher“ ein-/ausblendbar (`vOff.__zins`).
- v497 = Version 1.2: Schuldenfrei neu (Ring, Ratenkette, Restschuld-Leiste mit Zinsanteil, Meilensteine, Eckdaten-Zeile), Erklärtext unten entfällt. Branch `release-1.2`.
- v498 = Version 1.3: Depot-Chart standardmäßig nur Depotwert + Eingezahlt mit Gewinnfläche, Umschalter Gesamt/Einzelne Positionen/Anteile (`depMode`), Positionsliste mit Mini-Kurve, Antippen fokussiert eine Position (`depFocus`); Kennzahl-Kacheln als eine Zeile. Branch `release-1.3`.
- v499: Kreisdiagramm „Aufteilung“ im Depot entfernt (Anteile stecken jetzt im Depot-Chart und in der Anteilsleiste).
- v500: Untere Positionsliste im Depot entfernt. Positionen nur noch in der Liste unter dem Chart: Antippen = Chart-Fokus, nach links wischen = Details (Depot-Karte) / Bearbeiten, am Computer Stift-Symbol. Abgleichen und + Position stehen über der Liste; „kein Kurs“/„veraltet“ in der Unterzeile.
- v501 = Version 1.4: Tagesbudget reserviert geplante Ausgaben bis Monatsende (`todayFree`: plan je Budget, Rückgabe plan/rest), Heute-Zeile „verplant“. Branch `release-1.4`.
- v502: Depot-Chart am Computer (ab 1000 px) breiter gezeichnet (760×240) statt hochskaliert, neu zeichnen beim Größenwechsel.
- v503: Sparkonten-Chart am Computer ebenfalls breiter (760×220) statt hochskaliert.
- v504: iPad: Depot- und Sparkonten-Chart ab 700 px mit eigener Breite (`chW()`: 340/600/760), Hauptzahl-Blöcke auf zweispaltigen Seiten über die volle Breite. Geprüft: iPad hoch/quer und Computer für Buchungen, Kalender, Rückblick, Planen › Zukunft, Wiederkehrende, Schuldenfrei, Vermögen.
- v485/v486: Apple Pay – zweite Zahlung kurz nach der ersten, gleiche Zahlungen, „schon gebucht“-Markierung, Datum als Betrag (BUGS Nr. 29, 30).
- Übergabe-Datei angelegt (24.11.).
