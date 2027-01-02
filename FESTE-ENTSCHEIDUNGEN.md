# Feste Entscheidungen (Nutzer)

Diese Liste gilt vor jeder Änderung. Vor dem Umsetzen prüfen, ob die Änderung einen Punkt berührt.
Berührt sie einen Punkt oder eine Nutzereinstellung (Konten, Budgets, „Rest bleibt“, Zinsen, Wechselgeld …):
**erst beim Nutzer nachfragen, nichts überschreiben**, auch nicht per Migration. Neue Entscheidungen hier mit Datum eintragen.
Spalte „Test“: `S` = statischer Test in `tools/plausi.js` (Block „Feste Entscheidungen“), `R` = Rechentest, `–` = nur Regel.

| # | Entscheidung | Seit | Test |
|---|---|---|---|
| 1 | „Gehalt verteilen“ bleibt entfernt (Build 544), nie wieder einbauen. | 01.12.2026 | S |
| 2 | Sparkonto-Zinsen bleiben immer anpassbar (Konto › Zinsen, `aZins`). | 06.12.2026 | S |
| 3 | Sinking Funds ist ein Bestand (`isStock`), zählt nur echte Buchungen, keine automatische Zuweisung, steht nicht in `BUDG`. | 01.12.2026 | R |
| 4 | Rücklagen sammeln kein Zusatzgeld an. Lücke: einmalige Zahlung, danach Regelrate = Jahressumme ÷ 12. | 01.12.2026 | R |
| 5 | Alle Budgets/Töpfe haben „Rest bleibt“ (Migration `carryAll2`, v646). Einstellung je Konto bleibt änderbar, wird nicht erneut überschrieben. Ein Minus aus dem Vormonat wird mit übertragen (v647). | 11.12.2026 | R |
| 6 | In den Robo/ETF geht nur Wechselgeld. Den Monatsrest verteilt Nutzer selbst. | 11.12.2026 | – |
| 7 | Kopf-Kacheln überall gleich hoch und bis zum oberen Rand; Ausnahme Heute ohne Kopf-Banner. Konto-Seiten: Name oben, darunter kompakte Kachel wie auf Heute mit Betrag, kleinem Diagramm und Kennzahlen, auf allen Konten gleich hoch (v792, 25.12.2026). Buchungen und Planen › Ausblick haben dieselbe Kachel (v795). Unter der Kontoleiste keine Hinweiszeile „Enthält … Übertrag · Umbuchung“ (v796). | 10.12.2026 | S |
| 8 | Statusleiste/Safe-Area/Tabbar nur mit Test auf echtem iPhone ändern. `black-translucent` nie ohne Gerätetest. | 10.12.2026 | S |
| 9 | Nie zum Neu-Hinzufügen der App raten ohne vorherige Sicherung (Daten nur lokal). | 10.12.2026 | – |
| 10 | Jeder Bugfix bekommt einen Regressionstest (`tools/plausi.js` / `tools/qa.py`). Ohne Test gilt ein Bug nicht als behoben. | 06.12.2026 | – |
| 11 | PRs werden direkt gemergt (Threads mergen selbst). | 06.12.2026 | – |
| 12 | Änderungen oft sofort nach Freigabe (Mockup vorher bei größeren UI-Änderungen), ohne Änderungsfenster abzuwarten. | 01.12.2026 | – |
| 13 | Eins rein, eins raus: jede neue Funktion ersetzt oder streicht eine bestehende. | 20.11.2026 | – |
| 14 | Geplantes nur über `planned()`, Klassifizierung nur über `cls(e)`/`isCorrE`; keine eigenen `!x.corr`-Filter. | 09.12.2026 | S |
| 15 | Vermögen/Depot beim Öffnen verborgen. Bewusstes Einblenden beliebig oft, Bestätigung (ohne Wartezeit, auf Wunsch des Nutzers am 31.12.2026 gestrichen) und optionales Auto-Ausblenden bleiben. | 31.12.2026 | R |
| 16 | KI schlägt nur vor und führt nie selbst aus; nur Aggregate werden gesendet, keine Einzelbuchungen. Schlüssel nur als Supabase-Secret. | 2026 | – |
| 17 | Keine personenbezogenen Daten ins Repo; Claude-Konten nur als „Konto A“/„Konto B“, nie mit E-Mail. | 24.11.2026 | – |
| 18 | Penny nie kindisch: Accessoires, Reaktionen und Animationen reduzieren. | 2026 | – |
| 19 | Vermögen blendet sich nur auf Wunsch automatisch aus: Option „Automatisch ausblenden“ (Einstellungen › Vermögen einblenden), Standard aus. | 11.12.2026 | R, S |
| 20 | Das Sinking-Funds-Konto bleibt so eingestellt, wie es ist. Keine Migration (`sinkFix*`) fasst Art, Stufe oder Konsum erneut an. | 11.12.2026 | – |
| 21 | Sinking-Buchungen stehen in der Buchungsliste (als Bestandsbuchung), zählen aber nicht in Kopfrechnung und Kategorien. | 11.12.2026 | R |
| 22 | Flow und Gönn dir sind echte Konten mit eigenem Kontostand. Der Rest samt Minus aus dem Vormonat wird übertragen, damit die App den tatsächlichen Stand zeigt; Kachel „Kontostand“ ist sichtbar. | 11.12.2026 | R |
| 23 | Planänderungen: eine Liste (`S.planChg`) für Budgets, Fixkosten, Einnahmen, Rücklagen, Vermögen. Kein „Entwurf“, nur Schalter aktiv/aus. Rücklagen-Rate nicht direkt änderbar (Posten ändern, Rate folgt). | 14.12.2026 | R |
| 24 | Sparziele haben ein eigenes Konto „Ziele“ (Bestand, Rest bleibt, ohne Zinsen, nur echte Buchungen). „Zurücklegen“ bucht dorthin; Sinking Funds bleibt für Sonstiges. | 14.12.2026 | R |
| 26 | Keine Screenshot-Nacherfassung für Sport-Abo (am 17.12. eingebaut und auf Wunsch wieder entfernt); Besuche nur per Kurzbefehl, Siri oder Tipp. Regel 16 gilt ohne Ausnahme. | 17.12.2026 | S |
| 27 | Der alte Penny-Hinweis „Dein Monatsrückblick“ am Monatsanfang bleibt entfernt (Eins rein, eins raus für den Sport-Abo-Check); „Penny bewertet“ ersetzt ihn. | 17.12.2026 | S |
| 25 | Es gibt keinen Jahresplaner mehr: Termin-Posten sind Sparziele mit Zieldatum (einmalig oder jährlich), Verteilen betrifft nur das Konto „Ziele“. | 14.12.2026 | R |
| 28 | Kein Monatsabschluss mehr. Die Monatsprognose (Chart, Konten, Anstehendes) liegt in Buchungen, Planen hat nur Zukunft und Ziele, seit v795 (Freigabe 25.12.2026) in einer gemeinsamen Leiste: Ausblick, Änderungen, Rücklagen, Ziele. Der Jahreswechsel erscheint nur im Dezember, wenn er ansteht; erledigte Schritte verschwinden. | 18.12.2026 | R |
| 29 | Gehalt (Release 1.75): Tarif, Zulage als fester Betrag, Eingabe in Einstellungen › Buchen & Kategorien, Ansicht in Rückblick › Auswertung. Nur Anzeige: ändert nie Buchungen, Pläne oder Budgets. Einmalzahlungen (Prämie usw.) stehen im Verlauf, nie in der Prognose. „Dein Jahr“ ist dafür aus Mehr entfallen (weiter über Rückblick › Jahr). | 18.12.2026 | R |
| 30 | Anschaffungen „Lohnt sich das?“ (Release 1.76): Rückblick › Weitere Werkzeuge › Anschaffungen ersetzt dort „Größere Ausgaben“. Nur Auswertung (Kosten pro Monat, je Nutzung, Break-even), keine Buchungen. „Größere Ausgaben“ ist ganz entfernt, auch die Karte „Reicht Sinking Funds?“ in Planen (20.12. auf Wunsch vom Nutzer). | 19.12.2026 | R |
| 31 | Schutz vor eingeschleustem Code (v783): Content-Security-Policy in `index.html` bleibt. Keine fremden Skripte, kein `eval`. Neuer Netz-Host nur mit Eintrag in der CSP (`connect-src`/`img-src`). Inline-Skript nur mit neuem Hash. | 23.12.2026 | S |
| 32 | Look „Salbei“ (v789, ersetzt Pflaume aus v787): gedämpftes Grün mit Honig als Akzent, runde Schrift, Karten, hell und dunkel; Blur oben beim Scrollen, kein andersfarbiger Streifen hinter der Statusleiste. App-Icon: drei Balken (zwei grün, der höchste in Honig) auf fast schwarzem Grund mit Grünstich, ein Icon für hell und dunkel (v796, Freigabe 25.12.2026). Monstera-Blatt als dezentes Muster nur in der Kachel auf Heute (v790), weichgezeichnet (v793). | 25.12.2026 | S |
| 33 | Rückblick › Auswertung (Release 1.93): Zeitraum, Gruppierung und Privat/Dienstlich als Auswahlmenüs in einer Zeile statt gestapelter Leisten, Betrag als Kachel. „Nach Bezug“ als Karten mit gezeichneter Landschaft passend zum Namen, standardmäßig eingeklappt. Seit 1.94 Auswahlmenüs auch in Planen › Ziele (Ziele/Impulse in der Titelzeile), Finanzbericht und Belege; Zeitraum-Leisten unter Diagrammen bleiben. | 26.12.2026 | R |
| 34 | Ein gewählter Monat für alle Reiter (v800): Buchungen, Prognose, Planen, Rückblick und Finanzbericht zeigen denselben Monat, nie zwei Monatsleisten auf einer Seite. Rückblick kennt keine Zukunft, Prognose keine Vergangenheit. | 26.12.2026 | R |
| 32 | Einkaufsliste für den Sprachassistenten (ChatGPT): nur auf Wunsch eingeschaltet, nie automatisch. Nur Artikel-ID, Name, Menge, Haken verlassen unverschlüsselt die App (nur auf Wunsch), keine Preise/Konten/Buchungen. Eigener Zugangsschlüssel (nur Hash auf dem Server), nie der Supabase-Schlüssel beim Assistenten. Beenden löscht alles. Kein Name des Assistenten im Repo. | 30.12.2026 | R |
| 35 | Wiederkehrende buchen am Fälligkeitstag ab 9 Uhr (`REC_H`). Raten ins Altersvorsorge-Depot folgen der Sparplan-Regel wie bei den anderen Depots: eingestellter Tag, keine Verschiebung auf den Werktag, außer der Nutzer schaltet „Nur Werktage“ ein. | 01.01.2027 | R |
