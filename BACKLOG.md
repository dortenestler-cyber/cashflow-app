# Backlog – gesammelte Änderungswünsche

Umsetzung erst nach Freigabe (siehe CLAUDE.md).

## 1. Einkauf mit Einkaufszettel abgleichen (umgesetzt in v147)

**Ziel:** Eine per Kurzbefehl erfasste Buchung (z. B. „Norma 25 €“ über Apple Pay oder Siri) wird mit dem Einkaufszettel verglichen: Was war geplant, was hat es wirklich gekostet?

**Auslöser**
- Eine Buchung aus Siri/Apple Pay in der Kategorie Lebensmittel (oder bei einem bekannten Supermarkt) wird gesichert.
- Auf dem Einkaufszettel sind Artikel abgehakt („Im Wagen“) oder noch offen.
- Ohne Zettel: kein Abgleich, nur die normale Buchung.

**Ablauf im Assistenten**
- „Norma 25,00 € · geplant ca. 19,40 € (8 Artikel im Wagen) · +5,60 € (+29 %)“
- Knöpfe:
  - **Zettel abschließen**: Abgehakte Artikel kommen in den Verlauf, offene bleiben stehen.
  - **Mehr als geplant gekauft**: Die Differenz wird als Spontankauf vermerkt und zählt im Impuls-Rückblick.
  - **Passt so**: Abgleich ohne Markierung speichern.

**Preise lernen**
- Fehlt genau ein Preis, ergibt die Differenz seinen Preis. Die App fragt: „Haferdrink also ca. 1,95 €?“
- Bei mehreren unbekannten Artikeln lernt die App nichts, sie markiert sie nur.
- Preise werden pro Händler gemerkt (Norma ≠ Rewe).

**Auswertung**
- Planabweichung je Einkauf und im Monatsschnitt („Du kaufst im Schnitt 18 % mehr als geplant“).
- Korbvergleich je Händler: gleicher Zettel, was kostet er bei Norma im Vergleich zu Rewe.
- Platz: Auswertung › Einkauf oder als Abschnitt in Future (Hebel).

**Daten**
- Pro Einkauf ein Eintrag: Datum, Händler, Buchungs-ID, Artikel (Name, Menge, geschätzter Preis), Summe geplant, Summe tatsächlich.
- Die Buchung verweist auf den Einkauf, damit der Abgleich später noch einmal geöffnet werden kann.

**Entscheidungen (2026-11-07)**
- Nachfragen ab ±10 % oder 3 € Abweichung.
- „Zettel abschließen“ entfernt nur die abgehakten Artikel.
- Mehrere Läden: Jede Zahlung wird mit den seit dem letzten Abgleich abgehakten Artikeln verglichen. Kommen mehrere Zahlungen gleichzeitig, wird die Summe verglichen („Norma + Rewe: 33,47 € · geplant ca. 29 €“).

## 2. Apple Pay: mehrere Zahlungen sammeln (umgesetzt in v147)

**Problem:** In der Zwischenablage liegt nur die letzte Zahlung. Zwei Zahlungen ohne Öffnen der App dazwischen bedeuten, dass eine verloren geht.

**Lösung**
- Kurzbefehl: „Zwischenablage abrufen“, dann Text `[Zwischenablage]` ⏎ `Apple Pay [Händler] [Betrag] [Aktuelles Datum mit Uhrzeit]`, dann „In Zwischenablage kopieren“.
- App: liest alle Zeilen, die mit „Apple Pay“ beginnen, und ignoriert alle anderen. Bereits übernommene Zeilen (Händler + Betrag + Uhrzeit) merkt sie sich und bucht sie nicht doppelt.
- Der Assistent zeigt alle neuen Zahlungen in einer Vorschau: „Alle buchen“ oder jede einzeln bearbeiten.
- Die Uhrzeit wird als Buchungszeit übernommen, statt der Zeit des Öffnens.

## 3. Wechselgeld (Aufrunden) als Split-Buchung (umgesetzt in v148)

**Ziel:** Revolut rundet jede Kartenzahlung auf und legt die Differenz im Robo-Advisor an. Die App bildet das automatisch ab: Jede passende Zahlung erzeugt die Ausgabe und eine verknüpfte Umbuchung.

**Beispiel:** Norma 21,37 € → Ausgabe 21,37 € (Lebensmittel, von Flow) + Umbuchung 0,63 € Flow → Robo-Advisor.

**Regeln (Einstellungen › Wechselgeld)**
- Ein/aus, mehrere Regeln möglich (z. B. je Karte ein anderes Ziel).
- Gilt für: Apple-Pay-Zahlungen, bestimmte Karten (Kartenname aus der Wallet-Automation), optional auch manuelle Buchungen von einem gewählten Konto.
- Aufrunden: auf volle 1 € und Multiplikator ×1 / ×2 / ×5 / ×10, wie bei Revolut. Glatte Beträge ergeben 0 €, dann entsteht keine Umbuchung.
- Quelle: wie die Ausgabe (Standard) oder ein festes Konto.
- Ziel: frei wählbar (Standard Robo-Advisor), auch Tresor- oder Sparkonto. Ist das Ziel ein Depot-Konto, wächst der Depotwert mit.
- Notfallbremse: Wechselgeld in ein gesperrtes Konto ist erlaubt, weil Geld hineingeht und nicht heraus.

**Verknüpfung**
- Ausgabe und Umbuchung zeigen aufeinander. Wird der Betrag geändert, rechnet die App das Wechselgeld neu. Beim Löschen der Ausgabe fragt sie, ob die Umbuchung mitgelöscht wird (Standard: ja).
- Buchungsmaske: Chip „Wechselgeld 0,63 € → Robo-Advisor“, pro Buchung abschaltbar und Ziel änderbar.
- Rückgängig im Assistenten nimmt beide Buchungen zurück.

**Über die ganze App**
- Budgets: Wechselgeld ist eine Umbuchung, kein Konsum. Es zählt nicht als Ausgabe in Kategorien und Auswertungen, verringert aber den freien Betrag der Quelle.
- Einkaufszettel: Der Abgleich vergleicht den Einkaufsbetrag ohne Wechselgeld. Im Verlauf steht es extra („+0,63 € angelegt“). Der Budget-Check rechnet das erwartete Wechselgeld (Ø der letzten Einkäufe) mit ein, wenn die Quelle das Einkaufsbudget ist.
- Future: Ø Wechselgeld pro Monat zählt als Sparrate (Unabhängigkeit, Ziel-Rechner). Eigene Zeile „Wechselgeld in 20 Jahren“.
- Auswertung/Übersicht: „Wechselgeld diesen Monat: 12,40 € in 23 Zahlungen“.
- Apple-Pay-Kurzbefehl: optional zusätzlich „Transaktion › Karte“ in die Zeile, damit Regeln je Karte greifen.

**Entscheidungen (2026-11-07)**
- Ziel: der Robo-Advisor, der als Depot in der App existiert. Die Umbuchung geht auf das Depot-Konto und ist mit der Robo-Advisor-Position verknüpft (wie ein Sparplan), damit der Depotwert mitwächst.
- Multiplikator: aktuell ×1, in den Regeln wählbar (×1 bis ×10), Änderung jederzeit.
- Quelle: immer das Budget der jeweiligen Ausgabe (Flow-Einkauf → Wechselgeld aus Flow, Gönn-dir-Einkauf → aus Gönn dir).

## 4. Alle Kurzbefehle sammeln in der Zwischenablage (umgesetzt in v148)

**Problem:** „Einkauf“ und „Buchung“ überschreiben die Zwischenablage. Was vorher drin lag (z. B. eine Apple-Pay-Zahlung), geht verloren.

**Lösung**
- Alle drei Kurzbefehle: „Zwischenablage abrufen“, dann Text `[Zwischenablage]` ⏎ `Stichwort: … · [Aktuelles Datum]`, dann „In Zwischenablage kopieren“.
- Stichworte: `Einkauf:`, `Buchung:`, `Apple Pay`.
- Die App verarbeitet jede Zeile einzeln nach ihrem Stichwort und merkt sich übernommene Zeilen (inklusive Uhrzeit), damit nichts doppelt ankommt.
- Der Assistent zeigt eine Sammelübersicht („2 Artikel · 1 Apple-Pay-Zahlung · 1 Buchung“) mit „Alles übernehmen“ oder einzeln bearbeiten.
- Zeilen ohne Stichwort werden wie bisher erkannt.
- Grenze: Kopiert man selbst etwas, ist alles Nicht-Übernommene weg. Verlustsicher wäre nur die Server-Ablage („Siri & Kurzbefehle“).

**Nachgezogen in v149:** Regeln je Karte und Wechselgeld-Zeile in der Übersicht.

## 5. Buchungsmaske neu, nach Vorlage (umgesetzt in v153)

- Farbiger Kopf je Typ (Ausgabe rot, Einnahme grün, Umbuchung blau), ✕ links, ✓ rechts, Typ-Umschalter, großer Betrag, Wirkung darunter.
- Tastatur als eigenes Panel mit AC + − × ÷ =; offen nur bei neuen Buchungen, schließt per Wischen oder beim Antippen eines Feldes. Dabei „Zuletzt verwendete Kategorien“ im Kopf.
- Kacheln mit Auswahlliste: Datum, Kategorie | Konto (Umbuchung: Von | Nach), Person | Projekt, Notiz + Belegfoto.
- Schnell erfassen im Notizfeld (Mikrofon, Vorschläge): „Rewe 25“ füllt nur leere Felder.
- Alles andere unter „Weitere Angaben“.

## 6. Wechselgeld nur über Einstellungen (umgesetzt in v154)

- Einstellungen › Wechselgeld › „Von diesen Konten und Budgets“: Auswahl gilt für Apple Pay, Siri und manuelle Buchungen. Cash/Bargeld ist anfangs abgewählt.
- Buchungsmaske ohne Wechselgeld-Knopf, nur Infozeile im Kopf („+ 0,63 € Wechselgeld → Ziel“).

## 7. Altersvorsorge in die Prognose, Future ausgeblendet (umgesetzt in v155)

- Auswertung › Prognose hat unten den Bereich „Altersvorsorge“ (Rentenlücke, führt zur Altersvorsorge-Seite).
- Reiter Future einmalig ausgeblendet; lässt sich unter Einstellungen › Funktionen wieder einschalten.

## 8. Design-Prüfung (2026-11-07, umgesetzt in v161)

*Hoch*
1. Dunkelmodus: Haupt-Buttons mit weißer Schrift auf hellem Lila (2,7:1) → kontrastreicher.
2. Kalender: Beträge in Tageszellen abgeschnitten → kompakt ohne Cent.
3. Tab-Leiste: höchstens 5 Reiter, Rest unter „Mehr“; Name einheitlich „Mehr“.
4. Einnahmen-Grün im Hellmodus zu schwach (3,4:1) → dunkler.
5. Touch-Ziele unter 44 px (Rechenzeichen, Segmente, „Alle“, Stift, Monatsziel-Chips) vergrößern.

*Mittel*
6. Auswertung: Segment-Leisten einheitlich im Stil.
7. Schwebende Knöpfe verdecken Inhalt → mehr Abstand unten.
8. Buchungsmaske: Rechentasten-Spalte entzerren.
9. Trends: laufender Monat nicht als „−100 %“ werten.
10. Vermögen: Supabase-Anleitung aus der Auswertung in die Einstellungen.
11. Übersicht-Karte: Titel bricht um → Monat kleiner darunter.

*Niedrig*
12. Einstellungen: schlanker Kopf.
13. Einstellungsliste: Suche.
14. Impulse-Segmente passend ohne Anschnitt.
15. Ungenutztes Glas-Design-CSS entfernen.

## 9. Assistent, Mitteilungen, Automatisierungen (umgesetzt bis v174)

**Befund:** Assistent nur feste Satzmuster ohne Folgefragen-Kontext und ohne Aktionen. Mitteilungen werden nur beim Schließen der App geplant, spätere Ereignisse (Apple Pay) lösen nichts aus. Apple Pay läuft über die Zwischenablage (verlustanfällig), obwohl die Server-Ablage („inbox“) existiert. Kein Badge. Ruhe- und Briefing-Zeiten fest.

*Assistent*
- A1. (umgesetzt v167/v168) Optionale KI (Claude) über eigene Supabase-Function „ai“, Schlüssel als Supabase-Secret. Nur Aggregate senden (Budgets, Kategorie-Summen, Termine), keine Einzelbuchungen. Antwort als Text + Aktionsvorschläge, nie automatisch ausgeführt. Regex-Antworten bleiben als Offline-Weg. Details: Abschnitt 10.
- A2. (umgesetzt v171) Antworten mit Aktionsknöpfen (Umbuchung vorausgefüllt, Rest ins Sparziel, Frist vormerken) inkl. Rückgängig.
- A3. (umgesetzt v171) Folgefragen mit Kontext („und im Oktober?“, „nur Rewe“).
- A4. (umgesetzt v171) Beim Öffnen max. 3 Hinweise nach Dringlichkeit („Nächster Schritt“).
- A5. (umgesetzt v171) „Warum?“ zeigt die Rechnung hinter jedem Hinweis.
- A6. (vorhanden: Mehr › Monatsabschluss, dazu KI-Rückblick v168) Monatsabschluss als Dialog: Rest verteilen und buchen.

*Mitteilungen*
- B1. (umgesetzt v169) Sofort-Mitteilung nach Apple-Pay-Zahlung mit geschätztem Budget-Rest (Server, Händler→Budget-Zuordnung in briefData).
- B2. (umgesetzt v172) Erinnerung bei veralteten Daten (Ablage voll, Stand > 48 h).
- B3. (umgesetzt v170) Badge am App-Icon (offene Siri-Einträge, fällige Wünsche, Fristen ≤ 3 Tage).
- B4. (umgesetzt v170) Ruhezeit, Briefing-Zeiten und Tageslimit einstellbar, mit Priorität.
- B5. (umgesetzt v172) Neue Anlässe: Gehalt da → verteilen, Abo teurer, Budget 80 %, Sparziel erreicht, Monatsletzter.
- B6. (umgesetzt v172) Jede Mitteilung öffnet die passende Aktion im Assistenten.

*Automatisierungen*
- C1. (umgesetzt v169) Apple Pay standardmäßig über Server-Ablage statt Zwischenablage (Anleitung anpassen).
- C2. (umgesetzt v174) Gehalt automatisch verteilen (Vorlage „zuerst sparen“, Vorschau der Umbuchungen).
- C3. (umgesetzt v174) Lernende Kategorie-Regeln je Händler, Liste in den Einstellungen.
- C4. (umgesetzt v172) Abo-Wächter per Mitteilung (Preisänderung ±5 %, neue Abos aus newSubs).
- C5. (umgesetzt v173) Kalender-Abo (.ics) für Abbuchungen, Fristen, Sparpläne.
- C6. (umgesetzt v173) Mehr Siri-Antworten ohne App-Öffnen („Kann ich mir 80 € leisten?“, „Was kommt diese Woche?“).
- C7. (bereits vorhanden: Tipp „Kontostand abgleichen“ alle 14 Tage) Monatlicher Kontoabgleich mit Korrekturbuchung.

**Vorgeschlagene Reihenfolge:** C1+B1 → B3+B4 → A2–A4 → A1 → Rest.
Hinweis: Änderungen an der Function „push“ (PUSH_FN) auf v7, abwärtskompatibel; muss danach neu eingespielt werden.

## 10. A1 im Detail: KI-Anbindung über Supabase (umgesetzt in v167 und v168)

**Aufbau**
- App → neue Edge Function „ai“ (Login per Supabase-JWT wie bei „push“) → Claude API. Schlüssel nur als Supabase-Secret `ANTHROPIC_API_KEY`, nie im Code.
- Die Function ist nur Durchreiche plus Kostenbremse; sie speichert keine Inhalte.
- Werkzeug-Schleife in der App: Claude fordert Werkzeuge an, die App rechnet lokal und schickt nur das Ergebnis zurück (max. 4 Runden je Frage).

**Werkzeuge (lesen)**
- `budget_status` (Rest, Tagesbudget, Tempo je Budget), `spend_summary` (Zeitraum, Kategorie, Konto, Händler), `compare_periods`, `upcoming` (Abbuchungen, Fristen, Sparpläne), `wishes`, `contracts`, `depot_summary` (nur wenn Vermögen eingeblendet).
- `list_bookings` (max. 20, nur Datum/Händler/Betrag/Kategorie) nur bei Datenstufe 2.

**Werkzeuge (vorschlagen, nie selbst ausführen)**
- `propose_transfer`, `propose_booking`, `propose_wish`, `propose_reminder` → erscheinen als Knopf mit Bestätigung und Rückgängig.

**Datenschutz (Einstellungen › Assistent › KI)**
- Aus (Standard) · Stufe 1: nur Summen und Budgets · Stufe 2: zusätzlich Händlernamen und Einzelbuchungen.
- Nie: Notizen, Personen, Journal-Texte, Belegfotos (außer beim ausdrücklichen Beleg-Scan).

**Wann die KI läuft**
- Erst feste Antworten (gratis, offline). KI nur, wenn askAI() nichts erkennt oder über „KI fragen“.
- Modelle: Chat `claude-haiku-5-5`, Belege und Monatsrückblick `claude-sonnet-5-5`; in den Einstellungen umstellbar (auch `claude-opus-5-5`).

**Weitere Einsätze**
- Beleg-Scan: Foto auf 1568 px verkleinern, Ausgabe als festes JSON (Händler, Datum, Artikel mit Menge/Preis, Summe) → Einkaufsverlauf, Preise je Händler, Abgleich mit der Buchung.
- Händler-Erkennung: unbekannter Apple-Pay-Händler → Name + Kategorie, Ergebnis wird gemerkt (jeder Händler nur einmal).
- Monatsrückblick: kurzer Text mit 2–3 Hebeln, einmal im Monat.

**Kostenbremse**
- Monatslimit in der App (Standard 2 $), Zähler aus `usage` der Antworten, Anzeige „KI diesen Monat: 0,31 $“.
- Die Function lehnt über 100 Aufrufe pro Tag ab. Zusätzlich Ausgabenlimit in der Anthropic Console.
- Prompt-Caching für Systemtext und Werkzeuge.

**Erwartete Kosten (Preise Stand Okt. 2026, je 1 Mio. Tokens Eingabe/Ausgabe: Haiku 5.5 0,10/0,50 $, Sonnet 5.5 2/10 $, Opus 5.5 4/20 $)**

| Aufgabe | Haiku 5.5 | Sonnet 5.5 | Opus 5.5 |
|---|---|---|---|
| Frage mit Werkzeugen (~8k ein, ~1,4k aus) | ~0,1 Cent | ~2 Cent | ~4 Cent |
| Beleg-Scan | ~0,1 Cent | ~1,6 Cent | ~3 Cent |
| Händler-Erkennung | ~0,01 Cent | ~0,2 Cent | ~0,4 Cent |
| Monatsrückblick | ~0,3 Cent | ~4 Cent | ~8 Cent |

| Monat | nur Haiku | Mix (empfohlen) | nur Sonnet |
|---|---|---|---|
| Normal: 5 Fragen/Tag, 12 Belege, 40 neue Händler, 1 Rückblick | ~0,20 $ | ~0,40 $ | ~3,80 $ |
| Viel: 15 Fragen/Tag, 30 Belege | ~0,50 $ | ~1 $ | ~10 $ |

Supabase bleibt im kostenlosen Kontingent. Anthropic-Guthaben wird vorab aufgeladen.

**Entscheidungen (2026-11-08)**
- Modell-Mix: Chat, Händler-Erkennung und Briefing-Texte mit `claude-haiku-5-5`; Beleg-Scan und Monatsrückblick mit `claude-sonnet-5-5`. Umstellen in den Einstellungen möglich.
- Kostenbremse: Monatslimit 2 $ in der App (danach nur noch feste Antworten, Hinweis im Assistenten), max. 100 Aufrufe pro Tag in der Function, Zähler „KI diesen Monat“, zusätzlich Ausgabenlimit in der Anthropic Console.
- Erwartet: ca. 0,40 $ im Monat bei normaler, ca. 1 $ bei viel Nutzung.

**Einrichtung durch den Nutzer**
1. Konto in der Anthropic Console, Guthaben aufladen, Ausgabenlimit setzen, API-Schlüssel erzeugen.
2. Supabase › Edge Functions › Secrets: `ANTHROPIC_API_KEY` eintragen.
3. Function „ai“ einspielen (Code und Anleitung in der App, wie bei „push“).
4. In CashFlow: Einstellungen › Assistent › KI einschalten, Datenstufe wählen, „Test“.

## 11. Penny: der Assistent bekommt Gesicht und Charakter (umgesetzt in v175, Avatar C seit v176)

- Name „Penny“, Avatar C (Monokel, Fliege, Börsennadel) als Knopf und im Kopf des Assistenten (v175 kurz mit Avatar A).
- Stimmungen nach Monatssaldo inkl. geplanter Buchungen: Im Plus (deutlich positiv), Ausgeglichen (knapp um null), Grübelt (während Penny antwortet), Im Minus (Saldo negativ oder ein Budget überschritten). Münzfarbe zeigt die Lage.
- KI-Systemprompt nach Entwurf: freundlicher Finanz-Nerd, Du-Form, 2–4 Sätze, Zahl zuerst, 1.234,56 € und TT.MM, nichts erfinden, geplant vs. gebucht trennen, höchstens ein Nerd-Fakt, Ton je nach Lage, keine Anlage-/Steuer-/Rechtsberatung, bei Notlage Hinweis auf Schuldnerberatung.
- Penny liefert am Ende „[mood: …]“; das steuert das Gesicht an der Antwort.
- Entscheidung Nutzer: Variante C mit Monokel.

## 12. Fester Kopf, der beim Scrollen schrumpft, auf allen Seiten (umgesetzt in v181)

**Ausgangslage**
- Übersicht: Kopf sitzt fest und klappt ab 120 px Scrollen zur schmalen Leiste ein (Titel + Betrag), unter 16 px wieder groß (v179).
- Buchungen, Kalender, Auswertung, Impulse und alle anderen Seiten mit Kopfkarte: Kopf sitzt fest, bleibt aber voll hoch (Monat groß, Kennzahlen, Leisten) und nimmt viel Platz.
- Unterseiten unter Mehr (‹ Mehr + große Überschrift, z. B. Penny, Mitteilungen, Siri): Kopf scrollt komplett weg, es gibt keinen Zurück-Knopf mehr im Blick.

**Ziel:** Überall gleich: Kopf sitzt fest, wird beim Scrollen zu einer schmalen Leiste und beim Zurückscrollen wieder groß.

**Schmale Leiste je Seitentyp**
1. Reiter mit Monat (Buchungen, Kalender, Auswertung): eine Zeile ‹ Monat › (kleiner) und die Knöpfe rechts. Untertitel und Kennzahlen weg. Die Umschalter darunter (z. B. Liste/Kalender, Auswertungs-Ansichten) bleiben als schmale Leiste sichtbar.
2. Seiten mit großer Zahl (Impulse, Tresor, Abo-Radar, Depot, Monatsabschluss, Wechselgeld …): Titel links, wichtigste Zahl rechts in einer Zeile, wie „Noch verfügbar 542 €“ auf der Übersicht.
3. Unterseiten mit Zurück-Knopf: Zurück + Titel in einer Zeile.
4. Mehr-Unterseiten: neue feste Leiste im iPhone-Stil. Die große Überschrift scrollt weg, dann erscheint oben „‹ Mehr“ und der Titel klein in der Mitte.

**Verhalten**
- Schwelle: Übersicht 120 px (wie heute), alle anderen Seiten 56 px; zurück zu groß erst unter 16 px (kein Flackern).
- Weicher Übergang 0,2 s; bei „Bewegung reduzieren“ ohne Animation.
- Tippen auf die schmale Leiste scrollt nach oben.
- Seitenwechsel startet immer mit großem Kopf.

**Technik**
- Bestehende Funktion für die Übersicht auf alle festen Köpfe ausweiten, je Seite die passende Schwelle.
- CSS für den eingeklappten Zustand der Kopfkarte: Untertitel, Kennzahlen, Balken ausblenden, Monat 17 px statt 26 px, Innenabstand kleiner.
- Mehr-Unterseiten: Überschrift in einen festen Kopf mit Glas-Hintergrund packen.

**Offene Fragen**
- Umschalter in der schmalen Leiste behalten (Empfehlung: ja)?
- Schwelle 56 px für alle anderen Seiten passend oder lieber wie Übersicht 120 px?

**Entscheidungen (2026-11-08):** Umschalter bleiben in der schmalen Leiste; Schwelle 56 px (Übersicht weiter 120 px).

## Buchungsseite auf iPad quer und Web (umgesetzt in v197)
- Linke Spalte (Monatssummen + Geplant) bleibt unter dem Kopf stehen, als feste Seitenleiste – keine leere Hälfte mehr beim Scrollen.
- Spaltenaufteilung ca. 40 : 60 zugunsten der Buchungsliste, damit Kategorien nicht abgeschnitten werden.
- Auf großen Bildschirmen schrumpft der Kopf erst nach ca. 200 px; die schmale Leiste zeigt zusätzlich den Monatssaldo.

## 13. Siri- und Apple-Pay-Übernahmen im Assistenten anzeigen (umgesetzt in v196, Hinweis verschwindet nach 48 h)

**Ziel:** Nach jeder Übernahme von Siri-Einträgen zeigt der Assistent einmalig eine Karte mit den übernommenen Buchungen, damit sie sich direkt nachbearbeiten lassen.

- Karte: „Von Siri übernommen: 3 Buchungen“ mit Liste (Händler, Betrag, Kategorie).
- Antippen einer Zeile öffnet die Buchung zum Bearbeiten.
- Knopf „Passt so“ blendet die Karte aus; sie erscheint pro Übernahme nur einmal.

## 14. Einzahlung aufs Vermögen (umgesetzt in v203)

**Ziel:** Mit zwei Tipps Geld in Tresor, Sparziel oder Depot einzahlen, auch Geld von außen.

- Einstiege: Tresor-Karte in der Übersicht antippen (lange drücken zeigt weiter den Stand), Auswertung › Vermögen › „Einzahlen“, Mehr › Tresor › „Einmal einzahlen“, Penny/Siri („Zahl 200 Euro in den Vermögensaufbau ein“).
- Woher: Eingangskonto (Standard), jedes nicht-tabu Konto oder „Von außen“ (Einnahme mit Herkunft Bonus, Geschenk, Steuererstattung, Verkauf, Sonstiges; Puffer bleibt unverändert).
- Wohin: Tresor-Konten, Sparziele (Buchung aufs Zielkonto plus Vermerk beim Ziel), Depot-Positionen mit Konto (optional „Gleich als Kauf erfassen“, ohne Doppelbuchung).
- Über die Fixkosten-Grenze hinaus: keine Sperre, rote Warnung und Knopf „Trotzdem einzahlen“.
- Zukunftsdatum = geplante Einzahlung, erscheint in der Prognose. Toast mit Rückgängig, Penny reagiert.

## 15. Vereinfachung nach dem Produkt-Audit (14.11.) – umgesetzt in v363–v372 (16.11.)
Umgesetzt: „Sofort danach“ (v363), Geld → Vermögen + Konten auf Heute (v365), Penny schlichter (v366), Monatsritual (v367), Impulse (v368), Fixkosten + Verträge (v369), Ziele & Wünsche (v371, Sicherung `dodo4_vor_v371`), „Plan ändern“ (v372). „Meine Regeln“ waren schon nur in den Einstellungen. Offen: alte Ansichten Simulator/Jahresplaner/Monats-Ausnahmen entfernen, wenn „Plan ändern“ sich bewährt; Streichliste nach Zählerstand. iPhone-Leiste bleibt wie sie ist (Entscheidung 16.11.). Streichliste: vorerst nicht anfassen. Ziele+Wünsche: Daten umbauen mit Sicherung. „Plan ändern“: neu bauen, alte Ansichten bleiben vorerst.

Grundlage: Audit vom 14.11. und Auswertung unter Einstellungen › Nutzung & Baustopp.
Leitlinie: Das Datenmodell (Eingang · Ausgeben · Sparen · Vermögen) stimmt, die Oberfläche zeigt vieles doppelt.

**Sofort danach (klein)**
- Puffer nur einmal zeigen (heute 4×: Kopfkarte Heute, Sicherheit, Kopf Geld, Eingang & Puffer).
- „Übrig diesen Monat“ nur einmal zeigen (heute Kopfkarte, Tanks, Geld › Ausgeben, Geld › Töpfe übrig).
- Hauptzahl auf Heute festlegen: „Heute noch frei“ aus Flow und Gönn dir. Puffer als eine Statuszeile mit Ziel.
- Ein Knopf zum Buchen (lang drücken = Sprache): Plus in der Leiste, schwebendes Plus, Mikro-Knopf, Mikro auf Heute zusammenlegen.
- Toter Code: ungenutzte Segmentliste im Rückblick (Prognose/Vermögen/Verträge), leerer Filter im Karussell, dreifache `.fab`-Regel, alter Wert `S.puffer`.
- Kalender-Schalter in Funktionen entfernen (Kalender ist Ansicht von Buchungen).

**Mittelfristig**
- Navigation je Gerät: iPhone = Heute · Buchungen · Plus/Penny. iPad/PC zusätzlich Planen · Rückblick · Vermögen.
- Geld-Reiter auflösen: Konten auf Heute, Vermögen (Sparkonten, Depot, Altersvorsorge, Wechselgeld) als ruhige Ansicht ohne Monatskennzahlen.
- Ziele und Wünsche als ein Objekt mit Status (wartet → spart → gekauft/verworfen), alles in Sinking Funds. Puffer bleibt getrennt.
- Impulse: Wartezeit und Kaufcheck vorne; Journal, Verzicht und Muster als ein Monatsblick im Rückblick.
- Ein Monatsritual: Restgeld verteilen → Gehalt verteilen → fertig (heute Monatswechsel, Restgeld-Vorschlag, Gehalt verteilen getrennt).
- „Plan ändern“ als ein Dialog: nur diesen Monat / ab Monat X, Simulation als Vorschau (heute Simulator, Jahresplaner, Planung ab nächstem Monat, Monats-Ausnahmen).
- Fixkosten und Verträge als ein Objekt.
- Meine Regeln nur noch in den Einstellungen.
- Penny nach eigener Vorgabe „nie kindisch“: Accessoires, Reaktionen und Animationen reduzieren.

**Streichen oder einfrieren (nach Zählerstand prüfen)**
- Projekte, Rückzahlungen, Steuer, Wochen-Check-in.
- Finanzbericht oder Dein Jahr (eins davon).
- Archiv MoneyControl nach abgeschlossener Zuordnung.
- Kurzbefehle auf möglichst einen reduzieren.

**Bleibt ausdrücklich:** Wechselgeld, Einkaufszettel, Belege, Penny, Puffer ≠ Sinking Funds, Vermögen mit getrennten Konten.

## 16. Penny schlauer (umgesetzt in v362, Testset in claude/penny-pruefprompt.md)
Bugfix-Teil umgesetzt in v346 (Werkzeug `auffaelligkeiten`, Fixkosten-Erkennung `fixLike`, Prompt-Regeln). Freigegeben am 15.11., umsetzen ab 29.11.:
- Schalter „Fixkosten“ je Kategorie, automatisch vorbelegt (Miete, Versicherungen …), änderbar.
- Chip „Ist normal“ an KI-Auffälligkeiten → gilt für Hinweise und KI.
- „Penny weiß“: selbst gepflegte Kurznotizen unter Einstellungen › Penny-KI, gehen als Kontext mit.
- Testset mit 10 Fragen über penny-pruefprompt.md.

## 17. Planen › Anstehend: Vorgemerktes von Fixkosten trennen (umgesetzt in v361)
Wunsch vom 16.11. Der Tab heißt seit v360 „Anstehend“ (vorher „Fixkosten“), sonst ist alles gleich geblieben.
- Problem: Oben im Tab stehen vorgemerkte Einmalbuchungen (Pizza, Amazon, Wechselgeld), darunter die wiederkehrenden Fixkosten. Das sind zwei verschiedene Dinge.
- Entschieden (16.11.): „Vorgemerkt“ (`samCards()`) kommt in den Tab „Monat“, unter Fixkosten stehen nur wiederkehrende Posten. Dann kann der Tab auch wieder „Fixkosten“ heißen.
- Zu klären: Was passiert mit den Links Ladeübersicht und Sammelabrechnungen (ziehen mit nach „Monat“?).

## 18. Review 16.11.: Umbuchungen, Vorlagen, Fehlertoleranz (umgesetzt in v373–v380)
Aus dem UX-Review. Alle Punkte freigegeben. Eins rein, eins raus: Es sind Absicherungen und Aufräumarbeiten; neue Knöpfe ersetzen bestehende Wege (siehe je Punkt).
1. Vorlage mit Unterdeckung bucht nicht still ins Minus, sondern wird vorgemerkt („nicht gedeckt“). (v374; Hinweis bei Penny mit „Trotzdem buchen“ / „Diesmal aussetzen“, Schalter „Auch ohne Deckung buchen“ in v376)
2. Verpasste Zeiträume nachholen (bis 3 zurück, nicht vor `S.since`). (v374; nur Vorlagen, die beim letzten Lauf schon da waren – nichts Gelöschtes kommt rückwirkend zurück)
3. Ausgabe in Spar-/Budget-Kategorie: Hinweis „Als Umbuchung buchen“. (v375)
4. Vorlage: „Diesen Monat aussetzen“ (nutzt `r.skip`, ersetzt den Umweg Buchung löschen). (v376, je Termin „Aussetzen“ in der Vorschau)
5. Zoom-Sperre im Viewport entfernen, Eingaben mind. 16 px. (v377; nur `user-scalable=no` entfernt, `maximum-scale=1` bleibt gegen das Auto-Zoomen von iOS)
6. Einheitliches Löschmuster (zweimal tippen + Rückgängig), Konto löschen mit Rückgängig. (v377; Archiv-Zuordnungen löschen ebenfalls zweimal tippen + Rückgängig)
7. Rückblick: Ausgaben getrennt von „Gespart/verschoben“. (v378, Zeile „Umgebucht, keine Ausgabe“, auch im Textbericht)
8. Eigene neutrale Farbe für Umbuchungen (`--tr`, ⇄). (v377)
9. Vorlage: Vorschau der nächsten 3 Termine mit Kontostand danach. (v376)
10. Belegfotos aus localStorage nach IndexedDB. – war schon so: Belege liegen in IndexedDB (`cf-docs`), in der Buchung nur ein kleines Vorschaubild. Nichts geändert.
11. Speichern bündeln (250 ms, beim Verlassen sofort); große Module später laden. – Bündeln umgesetzt (v379). Später laden der großen Module bewusst nicht umgesetzt: die Dateien teilen sich einen Namensraum, das Risiko ist größer als der Gewinn (Ladezeit lokal 0,55 s).
12. PIN: PBKDF2 + Wartezeit nach 5 Fehlversuchen. (v380; alte PINs werden beim nächsten Entsperren umgestellt)

## 19. Kontoansicht: geplante Umsätze und erwarteter Kontostand (umgesetzt in v417)

- In der Ansicht eines Kontos auch geplante Umsätze (wiederkehrende/vorgemerkte Buchungen) zeigen, getrennt und erkennbar als „geplant“.
- Dazu einen erwarteten Kontostand angeben (aktueller Stand + geplante Umsätze).
- Erwarteter Kontostand bis Monatsende.
- Vorschlag fürs Rausnehmen: Block „Vorgemerkt“ unter Planen › Monat (Karten der nächsten 60 Tage). Die Links Ladeübersicht und Sammelabrechnungen müssen dann woanders hin (z. B. Fixkosten). Wartet auf Freigabe.

## 20. UX/UI-Audit v437 (18.11.) – umgesetzt in v438 (1, 2, 8, 9, 13) und v439 (Rest)
Geprüft auf iPhone (390 px), dunkel und hell, mit Beispieldaten. Eins rein, eins raus: je Punkt steht, was entfällt.

**Design**
1. Haupt-Knöpfe (Weiter, Monat abschließen, Erste Position anlegen): weiße Schrift auf hellem Grün, Kontrast ca. 2:1 → dunkleres Grün (`--accent-fill`) oder dunkle Schrift. Entfällt: nichts (Korrektur).
2. Mindestschrift 11–12 px: Leistenbeschriftung 9,5–10 px, Achsen in Charts, rund 50 Stellen ≤ 11 px. Entfällt: nichts.
3. Kopfzeile beim Scrollen kürzt auf „Novem…“, „N…“, „Alle Bud…“ → im kleinen Kopf „Nov. 26“ und Budget-Symbol ohne Text. Entfällt: Langform im kleinen Kopf.
4. „Löschen“, „Aufgeben“, „Verwerfen“ sehen aus wie normale grüne Links neben „Zurücklegen“ → zerstörende Aktionen grau/rot und rechts. Entfällt: nichts.
5. Kaufcheck-Knopf rot wie eine Warnung → neutral/Akzent, Rot nur für Probleme. Entfällt: nichts.
6. Buchungsliste: Kategorie steht doppelt (Zwischenzeile über jeder Buchung und in der Unterzeile), Tagessumme rot wie eine Ausgabe → Zwischenzeile streichen, Tagessumme grau. Entfällt: Kategorie-Zwischenzeile.
7. Stift-Symbol klebt am Titel („Kopfhörer✎“) → Bearbeiten durch Antippen der Karte. Entfällt: Stift-Symbole.

**Nutzung**
8. Heute: „Heute ausgeben 33,01 €“ ist zweideutig (schon ausgegeben oder noch erlaubt?) → „Heute noch frei“. Entfällt: alter Begriff.
9. Drei Wege zum Buchen auf Heute (Plus in der Leiste, Kreis „Neu“, Favoriten-Kreise) → Kreis „Neu“ streichen. Entfällt: „Neu“.
10. Kalender zeigt Wochenstreifen und Monatsraster übereinander, je Tag bis zu 3 Zahlen und Kategorie-Punkte mit langer Legende → eine Zahl je Tag (Ausgaben), Punkte und Legende weg. Entfällt: Wochenstreifen, Legende, Punkte.
11. Planen › Fixkosten: drei Hinzufügen-Wege („Wiederkehrende Buchung hinzufügen“, „+ Abo“, „+ Vertrag“ zweimal) → ein „+ Hinzufügen“ mit Auswahl. Entfällt: drei Links.
12. Zwei Reiterebenen in Planen (Ziele › Ziele/Impulse) und Rückblick (Ausgaben › Alle/Einmalig/Wiederkehrend) → Unterebene als Filter-Chip in der Seite. Entfällt: zweite Reiterleiste.
13. Vermögen: Gesamtsumme versteckt („•••• €“), aber Penny-Zeile zeigt „+801 € zum Vormonat“ → Penny-Zeile mit ausblenden. Außerdem „Noch keine Sparkonten“, obwohl Puffer und Sinking darüber stehen → Text nur zeigen, wenn wirklich keine. Entfällt: Hinweistext.
14. Dauerhafte Erklärtexte (Rückblick „Nur deine Monatsbudgets …“, Vermögen „Fasst gleiche Bereiche …“) → einmal zeigen, danach hinter ⓘ. Entfällt: Dauertexte.
15. Verwaiste Linkzeilen am Seitenende (Planen: „Projekte · Kredit eintragen“, Vermögen: „Sparkonten · Wechselgeld · Altersvorsorge“, Monat: „Gehalt verteilen“ doppelt) → in die passende Karte oder streichen. Entfällt: Linkzeilen.
16. Texte: „1 Wünsche“ → „1 Wunsch“; Auslöser „–“ → „ohne Angabe“; Trend „Ø 0 € · 0 %“ → „neu“. Entfällt: nichts.

## 21. Design-Audit Minimalismus, kleine Ansicht und Penny (18.11., v439) – komplett umgesetzt (v440–v442)
Geprüft auf iPhone SE (375×667) mit Beispieldaten. Leitlinie: Pro Seite eine Aussage, ein Haupt-Knopf und höchstens eine Penny-Zeile. Eins rein, eins raus steht je Punkt.

**A. Kleine Ansicht**
1. Buchungen: Bis zur ersten Buchung vergehen rund 340 px (Kopf mit 4 Symbolen, Monat, Täglich/Summe, drei Summen). Vorschlag: Summen als eine Zeile „+3.206 · −2.677 · = 530“, Täglich/Summe als Symbol im Kopf. Entfällt: Summen-Streifen, Umschalter.
2. Zahnrad in jedem Seitenkopf → nur noch auf Heute (und im Penny-Menü). Entfällt: 4 Zahnräder.
3. Rückblick: drei große Zahlen, Chips und Erklärung stehen vor der Kurve → zuerst Satz und Kurve, Kennzahlen darunter als eine Zeile. Entfällt: Kennzahl-Kacheln.
4. Planen: 5 Reiter passen auf 375 px nur knapp („Ziele 3“ am Rand), dazu Untertitel „Monatswechsel“ → Untertitel weg, „Kommt“ in „Monat“ aufnehmen (4 Reiter). Entfällt: Reiter „Kommt“, Untertitel.
5. Vermögen: Untertitel „Langfristig“, Erklärtext und zwei Textlinks vor den Konten → Summe, Konten, fertig. Umbuchen/Konten verwalten als ein „…“-Menü. Entfällt: Untertitel, Linkzeile.
6. Leiste unten: 5 Reiter mit Text plus Plus → Text nur am aktiven Reiter. Entfällt: 4 Beschriftungen.

**B. Penny ganzheitlich – Befund**
Penny hat heute 7 Eingänge mit 4 verschiedenen Darstellungen: ✦ im Seitenkopf, eigener Kreis auf Heute, schwebende Blase (überdeckt in Einstellungen auf SE das „Hilfe“-Symbol), Hinweis-Karten in Seiten (z. B. „Impulse“), „6 Hinweise“ im Chat, „Pennys Fazit“ in Dein Jahr, Penny-Stimmungen (`pMood`). Der Chat füllt den ganzen Bildschirm, wiederholt den Titel („Monat besprechen“ zweimal), wiederholt Zahlen, die schon auf Heute stehen, und zeigt 13 Vorschlags-Chips mit „›“ in einer Scrollzeile, dazu Menü, Griff, Schließen, Plus, Mikro, Senden und „Chat löschen“.

**C. Penny minimal – Vorschlag**
7. Ein Zeichen, ein Ort: Penny ist nur noch ✦ oben rechts auf jeder Seite, gleiche Größe überall. Ein kleiner Punkt am ✦ zeigt neue Hinweise. Entfällt: Kreis auf Heute, schwebende Blase, Zeile „6 Hinweise“, Stimmungs-Varianten.
8. Penny-Zeile statt Karte: höchstens eine Zeile pro Seite, ohne Rahmen, Form „✦ Ein Satz mit Zahl.“, z. B. „✦ Reicht bis Monatsende, 21 €/Tag.“ Antippen öffnet Penny mit genau diesem Thema. Entfällt: Hinweis-Karten (`pnhint`, Impulse-Karte auf Heute).
9. Kleines Blatt statt Vollbild-Chat: öffnet halbhoch, zeigt die Antwort als 1–3 Sätze mit einer Aktion („Umbuchen“, „Ansehen“), darunter 3 Vorschläge, die umbrechen statt scrollen. Größer erst beim Schreiben oder Hochziehen. Entfällt: Antwort-Tabellen, die Heute wiederholen, 10 der 13 Chips.
10. Schlanke Eingabe: ein Feld, rechts ein Knopf, der leer Mikro und mit Text Senden ist. Verlauf, Hinweise und „Chat löschen“ ins Menü. Entfällt: Plus, getrennter Mikro-Knopf, Link „Chat löschen“, Titel im Verlauf.
11. KI erkennbar, aber leise: Antworten der KI tragen ein kleines „✦ KI“ und den Zeitraum („Nov. 1.–18.“), Regel-Hinweise nicht. Kein Sprechblasen-Look, nur Text mit feiner Akzentlinie links. Entfällt: Kartenhintergrund im Chat.
12. Eine Stimme für Mitteilungen: Ein Hinweis erscheint entweder als Punkt am ✦ oder als Mitteilung, nie zusätzlich als Karte oder Toast. Entfällt: doppelte Hinweise.

## 22. Konto-Karten Flow und Gönn dir: heutigen Kontostand zeigen (v449 umgesetzt, in v451 auf Wunsch wieder entfernt)

**Wunsch:** In den Konto-Karten von Flow und Gönn dir (Kopf der Kontoansicht, wischbar) zusätzlich immer den heutigen Kontostand anzeigen. Bisher steht dort nur „übrig von Budget“.

**Vorschlag:** Unter „273,41 € übrig von 407 €“ eine Zeile „Kontostand heute 1.234,56 €“. Gerechnet wie bei Comdirect (Startwert bzw. letzter Abgleich plus alle gebuchten Umsätze bis heute, ohne geplante).

## 23. Audit v1.0 (20.11.2026) – auf Wunsch vor dem Start komplett umgesetzt in v482 (= Version 1.0)

Entscheidung zu 1: Prognose unter Zukunft gestrichen, der Monats-Chart ist die einzige Vorschau. Zu 4: Legende am Rechner größer; der Leerraum rechts hängt an den Daten (Demnächst geplant füllt ihn).

1. **Zwei Prognosen mit verschiedener Logik (hoch).** Planen › Monat (12 Monate, echter Kontostand) und Planen › Zukunft › Prognose (6 Monate, deckelt den Puffer bei 1.000 € und rechnet den Rest gedanklich in den Vermögensaufbau) zeigen für denselben Monat unterschiedliche Stände. Vermutlich der Grund für „Prognose stimmt nicht“. Vorschlag: Prognose unter Zukunft streichen (Eins rein, eins raus) oder auf die Logik des Monats-Charts umstellen.
2. **Sync lädt jede Minute alles (mittel).** `syGet` holt bei jedem Abgleich den kompletten verschlüsselten Datenstand, auch ohne Änderung. Vorschlag: erst nur `rev` abfragen, Daten nur bei neuer Revision laden – spart Datenvolumen und Akku.
3. **Buchungen auf iPad/Desktop: Kachel „Ausgaben nach Kategorie“ (mittel).** Weiße Karte widerspricht Designsprache 3; Umbuchungen („Budgets & Sparen“) stehen dort als Ausgaben. Vorschlag: als ruhige Liste ohne Karte, Umbuchungen getrennt oder weglassen.
4. **Desktop: Heute nutzt die Breite schlecht (niedrig).** Rechts unten großer Leerraum, Legenden und Achsen nur 11 px. Vorschlag: Demnächst geplant/Favoriten in die rechte Spalte nachrücken, Mindestschrift 12 px.
5. **Rückblick: Konto-Auswahl sehr klein (niedrig).** Auswahlfeld nur 18 px hoch. Vorschlag: als Segment oder größere Auswahl.

Ohne Befund: Start ca. 0,3 s, jede Ansicht unter 30 ms, keine JS-Fehler, kein waagrechtes Scrollen, keine NaN/undefined-Anzeigen (iPhone, iPad, Desktop), Plausi 28 Szenarien ohne Fehler.
Nicht geprüft (braucht echte Daten/Geräte): Penny-KI-Antworten (Testset), Face ID, Mitteilungen, Kurzbefehle.

## 24. Benachrichtigungen und besondere Hinweise in Lachs (21.11.2026, offen – frühestens Fenster 04.12.)

**Wunsch:** Der Benachrichtigungspunkt am Penny-Symbol (Kopfzeile `.hc-pn.pdot`, Assistent-Menü `.ah-menu.pdot`) soll lachsfarben statt grün (`--accent`) sein.

**Vorschlag:** `#F4A58A` (gedämpftes Lachs, gut sichtbar auf dunklem Hintergrund), am besten als eigene Variable, damit hell/dunkel stimmig bleiben.

**Erweiterung (21.11.):** Generell alle Benachrichtigungspunkte und besonderen Hinweise (z. B. Zähler/Punkte in der Leiste `.abar`, Hinweis-Badges) im selben Lachston, nicht nur bei Penny. Vorher klären, was als „besonderer Hinweis“ zählt und was Warnung/Fehler bleibt (`--warn`, `--bad`).

## 25. Buchungen: Kopf aufräumen (25.11.2026) – freigegeben und auf Wunsch sofort umgesetzt in v491 (= Version 1.1)

**Wunsch:** Der Kopf der Seite Buchungen ist unübersichtlich: vier Symbole, Penny-Satz, drei gleich große Summen, Block „Geplant“ mit Erklärtext, Rückzahlung, Link „Geplante anzeigen“.

**Konzept (im bestehenden Stil: dunkel, ruhig, Akzentgrün, keine Karten):**
1. **Kopfzeile:** Titel, Suche, Kalender, Penny. Das Chart-Symbol entfällt (Rückblick ist in der Leiste).
2. **Zeitraum:** groß „November“ mit ‹ ›, darunter klein „30.10. – 29.11.“.
3. **Eine Hauptzahl:** „435,26 €“ groß mit „übrig im Zeitraum“, darunter eine schmale Leiste (Rein grün, Raus rosé) mit „Rein 4.065 €“ links und „Raus 3.630 €“ rechts. Ersetzt die Dreierzeile „+ / − / =“.
4. **Penny-Satz:** klein und gedämpft unter der Leiste, nur wenn auffällig (z. B. ab ±25 % zur Vorwoche).
5. **Geplant als eine Zeile:** „Geplant · 5 Buchungen · +63 € · −54 € ›“, ganze Zeile antippbar. Erklärtext „zählen erst am Tag selbst …“ und Link „Geplante anzeigen“ entfallen.
6. **Offene Rückzahlung:** als Chip darunter „Rückzahlung offen · Firma X 40,50 € · Erhalten“.
7. **Tageskopf:** „Heute · Mi 25.11.“ statt „25 Mi 11.2026 · Heute“; leerer Tag nur gedämpfte Zeile.

**Eins rein, eins raus:** neu ist die Rein/Raus-Leiste; dafür entfallen Chart-Symbol, Erklärtext, Link „Geplante anzeigen“ und die Dreierzeile.

## 26. Konzept 25 auf die ganze App übertragen (25.11.2026) – auf Wunsch sofort umgesetzt in v492 (gehört zu Version 1.1)
Eine Hauptzahl mit Rein/Raus-Leiste oder kurzer Zeile statt Kennzahl-Kacheln und Dreierzeilen (`heroH`, `statH` in `03-core-ui.js`):
1. Kalender: Hauptzahl statt „+ / − / =“, Legende unter dem Kalender entfällt.
2. Rückblick › Monat: Hauptzahl mit Leiste, „Gespart · Sparquote“ als eine Zeile statt vier Kacheln.
3. Rückblick › Verlauf: „Ø pro Monat“ groß, Rest als Zeile; Jahressaldo als Zeile statt großem Knopf.
4. Dein Jahr: Bilanz als Hauptzahl mit Leiste statt vier Kacheln, Pfeile und Pfeil-Erklärung entfallen.
5. Wiederkehrende Buchungen: „feste Kosten im Monat“ groß, Erklärzeilen unter den Gruppen entfallen.
6. Planen › Zukunft (Was wäre, wenn): „Plus im Monat“ groß, Puffer, Sparquote, Budgets als Zeile.
7. Impulse „Dein Verzicht wirkt“: Kachelraster als eine Zeile.

## 27. Schuldenfrei ansprechender (25.11.2026) – freigegeben und sofort umgesetzt in v497 (= Version 1.2)
1. Oben Ring „x % getilgt“, daneben groß „schuldenfrei im April 2029“, darunter „noch 29 Raten · 1.740 € offen“.
2. Ratenkette: ein Kreis je Rate, nach Jahren in Zeilen; bezahlt gefüllt (Sage), nächste Rate hervorgehoben, Rest offen.
3. Restschuld-Leiste: getilgt, offen, Zinsanteil (gold).
4. Meilensteine mit Datum: erste Rate, ein Viertel, Halbzeit, drei Viertel, schuldenfrei.
5. Eckdaten in einer Zeile (Gesamt, Zinsen, Rate); Ankersatz gekürzt ans Ende, Bearbeiten/Entfernen darunter.
Entfällt: Tabelle Gesamtbetrag/Zinsen/Raten/Schuldenfrei/Noch (verrutscht am Computer) und der lange Ankersatz oben.

## 28. Depot-Chart übersichtlicher (25.11.2026) – freigegeben und sofort umgesetzt in v498 (= Version 1.3)
Problem: acht Linien übereinander, kleine Positionen kleben an der 0-Linie, Marker-Haufen am Ende, Legende mit 8 Einträgen, Kennzahl-Kacheln.
1. Kopf wie Konzept 25: Depotwert groß, darunter eine Zeile Gewinn (€ und %), Heute, Sparpläne.
2. Chart standardmäßig nur Depotwert (Linie) und Eingezahlt (gestrichelt), die Fläche dazwischen ist der Gewinn, Betrag am rechten Rand. Achse beginnt nicht bei 0, sondern knapp unter dem Minimum.
3. Umschalter unter dem Chart: Gesamt · Einzelne Positionen (bisherige Linien) · Anteile (gestapelt, 100 %).
4. Positionen als Liste: Farbpunkt, Name, Anteil in %, Mini-Kurve (grün/rosé je nach Entwicklung), Wert und Veränderung. Darüber eine Anteilsleiste. Antippen einer Position zeigt nur deren Kurve im Chart.
Entfällt: Kennzahl-Kacheln, Positions-Legende unter dem Chart, Marker-Haufen am Linienende.

## 29. Geplante Ausgaben vorab reservieren (25.11.2026) – auf Wunsch sofort umgesetzt in v501 (= Version 1.4)
Geplante Ausgaben (auch wiederkehrende) aus einem Monatsbudget bis Monatsende werden vom Rest abgezogen, bevor das Tagesbudget berechnet wird (`todayFree`). Heute zeigt „x € bis Monatsende · y € verplant“, Penny „davon y € verplant“. Kontostände und Budget-Rest selbst bleiben unverändert (zählen weiter erst am Tag).

## Umbuchungen auf Vermögen im Monatsrest (umgesetzt in v509, freigegeben 28.11.2026)

**Ziel:** Umbuchungen auf Vermögenskonten/Bestand (z. B. Sparplan → ETF, Sinking Funds) verkleinern den Rest in Buchungen (blau „Gespart“) und werden im Tagesbudget vorab reserviert. Eins raus: Penny-Hinweiszeile im Buchungen-Kopf.

## Kontoauszug (umgesetzt in v511, 28.11.2026)
Freigabe der Nutzerin am 28.11.2026 sofort, außerhalb des Änderungsfensters. Eins rein, eins raus: ersetzt die drei CSV-Exporte (Export & Backup, Monats-CSV im Rückblick, CSV im Finanzbericht).

## Kontoauszug im Bericht (umgesetzt in v512, 28.11.2026)
Freigabe der Nutzerin am 28.11.2026 sofort, außerhalb des Änderungsfensters. Auszug liegt jetzt als Umschalter „Bericht | Auszug“ im Finanzbericht (Rückblick), mit Monat/Quartal/Jahr/Frei. Eins raus: Einstieg Mehr › Daten & Sync › Kontoauszug und eigene Ansicht; Einstieg im Konto bleibt (öffnet den Auszug im Bericht).

## Sinking Funds nur echte Buchungen (umgesetzt in v537, 01.12.2026)
Freigabe der Nutzerin am 01.12.2026 sofort, außerhalb des Änderungsfensters. Die automatische Monatszuweisung („Zufluss pro Monat“) zählt beim Bestand Sinking Funds nicht mehr, nur noch Buchungen (Bestand 800 statt 900 €). Eins rein, eins raus: ersetzt die automatische Zuweisung.

## 30. App-Review 01.12.2026 (Build 539) – auf Wunsch sofort umgesetzt in v542 (= Version 1.12), Freigabe der Nutzerin am 01.12.2026
**Umgesetzt:** tote Funktionen (42) und CSS (~440 Selektoren, 70 Animationen) entfernt, 318 Versionskommentare entfernt; Offline-Cache liefert `?v=`-Dateien direkt aus dem Cache; Import und Ladeübersicht aus den Werkzeugleisten (Import weiter über Backup › Datei wählen, Ladeübersicht über den Laden-Chart); ein gemeinsamer Ablauf beim Verlassen/Zurückkehren (`onShow`/`onHide`, PIN-Sperre zuerst); „Penny-Fazit (KI)“ im Monatswechsel; Plausi Teil 3 und Teil 2 (6 Regeln); `tools/tempo.js` und Bug 50 (Selbsttest bremste); `tools/qa.py` mit Browser-Fallback.
**Bewusst nicht umgesetzt:** Weiterleitungen alter Ansichten in `render()` bleiben, weil Siri-Kurzbefehle und Penny-Links sie nutzen. „Dein Jahr“, Finanzbericht und „Gehalt verteilen“ waren keine Doppelungen (gleiche Ansicht bzw. schon im Monatswechsel), Mehr hat ~22 statt 30 Einträge. Penny zeigt schon nur einen Hinweis je Seite. Offen für ein eigenes Fenster: gemeinsame Rechnung für „Heute noch frei“/„Monatsende“/Budget-Rest und Aufteilen von `viewSet`, `drawSheet`, `bind`, `06-tools.js` (großer Umbau, braucht eigene Testrunde).

Ursprünglicher Eintrag:
Bericht: Claude Doc „App-Review CashFlow 01.12.2026“. Fehler daraus sind in v539 behoben (Bugs 47–49).
**Streichen ohne sichtbare Änderung:** 39 nirgends aufgerufene Funktionen (~37 KB, u. a. forecastHtml/fcAccHtml/fcDetH, viewFix, aboBody, miniCum, dashTop, dashExtras, carousel/kontoSlide, pnHat/pnAcc, tresorSliders, depSetupHtmlFull, nsCard/nsStats); ~100 ungenutzte CSS-Selektoren (alte Penny-Gesichtsanimationen pn-eyes/pn-mouth …, ab-*, spl-*, hb-*, aq-*); acht Weiterleitungen alter Ansichten in `render()` durch einmalige Umstellung ersetzen; ~320 Versionskommentare.
**Eins rein, eins raus – Kandidaten (vorher Einstellungen › Nutzung prüfen):** „Dein Jahr“ mit Rückblick › Jahr zusammenlegen; „Finanzbericht“ in Mehr streichen (liegt im Rückblick); „Gehalt verteilen“ in den Monatswechsel; Jahresplaner prüfen; Import (MoneyControl) streichen, Archiv nur lesend; Ladeübersicht streichen, wenn selten.
**Verbesserungen:** 1 Offline-Cache: versionierte Dateien (`?v=`) direkt aus dem Cache, nur index.html zuerst Netz (schnellerer Start bei schlechtem Netz). 2 Plausi Teil 2 Prognose und Teil 3 Vermögen/Depot/Rücklagen-Verlauf/Schuldenfrei umsetzen. 3 Mehr von 30 auf ~24 Einträge, Einstellungen und Werkzeuge trennen. 4 „Heute noch frei“, „Am Monatsende noch da“ und Budget-Rest aus einer gemeinsamen Rechnung (Bugs 39/44/46). 5 Penny: Hinweis-Regeln (04 + 06) an einem Ort, max. 1–2 je Seite; KI-Monatsfazit im Monatswechsel. 6 Ein gemeinsamer Ablauf beim Zurückkehren in die App statt 9 einzelner. 7 `viewSet`, `drawSheet`, `bind` teilen, 06-tools.js aufteilen. 8 `tools/qa.py` mit Browser-Fallback, Tempo-Test mit 5.000 Buchungen.

## 31. Rücklagen: Monatsrate bei geänderten Beträgen (Wunsch 01.12.2026, umgesetzt in v540)
Freigabe der Nutzerin am 01.12.2026 sofort, außerhalb des Änderungsfensters.
Planen › Monat › Rücklagen: Bei jeder Zahlung lässt sich ein neuer Betrag durchspielen (z. B. Versicherung teurer). Angezeigt wird sofort, wie hoch die monatliche Rücklage dann sein müsste (Regelrate und nötiger Dauerauftrag, Linie im Chart als Vorschau), mit „Übernehmen“. Eins raus (Vorschlag): Aufklapper „Weitere Möglichkeiten“ (3/6/12-Monats-Varianten). 
## Gehalt verteilen entfernt (umgesetzt in v544 = Version 1.13, 01.12.2026)
Wunsch der Nutzerin am 01.12.2026 sofort, außerhalb des Fensters („brauche ich eigentlich gar nicht“). Raus: Verteilplan (Einstellungsseite), Schritt „Gehalt verteilen“ im Monatswechsel (jetzt 2 Schritte), Zahltag-Vorschau in Planen › Monat, Penny-Hinweis „Gehalt ist da: jetzt verteilen“, Suche und Mitteilungs-Sprung. Die Mitteilung „Gehalt sollte heute da sein“ bleibt und führt zum Monatsabschluss. Gespeicherte Daten (`S.salPlan`, `S.salDone`) bleiben unangetastet.

## Zahlungsplan Reisen/Anschaffungen (umgesetzt in v600 = Version 1.27, 07.12.2026)
Restpunkte erledigt in v601 (Version 1.28): Sparrate, Penny-Erinnerung, Budgetfeld bei Reise/Anschaffung entfällt.
Freigabe der Nutzerin am 07.12.2026 sofort, außerhalb des Änderungsfensters. Anlage über die Buchungsmaske (Schalter „Zahlungsplan“): Anzahlung heute, weitere Raten und Schlusszahlung als geplante Buchungen. Eins raus (Vorschlag, offen): Budgetfeld bei Reisen/Anschaffungen, Gesamtpreis ersetzt es. Offen: Penny-Erinnerung am Fälligkeitstag, Sparrate bis zur Schlusszahlung.

## Ladekosten pro Kilometer (umgesetzt in v603 = Version 1.29, 08.12.2026)
Freigabe der Nutzerin am 08.12.2026 sofort, außerhalb des Änderungsfensters (Konzept und Mockup: Projektordner `cashflow/laden/`). Optionaler Kilometerstand (`km`) in der Buchungsmaske bei Laden (unter „Geladen“, mit Hinweis auf letzten Stand, Warnung bei kleinerem Stand) und „Kilometerstand Monatsende“ in der Sammelabrechnung (`sam.km`). Ladeübersicht zeigt Pro 100 km, Verbrauch (kWh/100 km), Gefahren; Diagramm-Umschalter €/kWh | €/100 km | kWh/100 km (`kmIv`/`kmSum` in `js/06-tools.js`). Penny erinnert nach 30 Tagen ohne Stand, wenn danach geladen wurde. Eins raus: das getrennte €/kWh-Diagramm (jetzt Umschalter-Punkt) und die Zeile „dein Ø pro kWh“ in der Buchungsmaske. Nur ein Auto. Ladungen ohne kWh zählen wie bisher nicht in der Ladeübersicht.

## Auto in den Einstellungen (umgesetzt in v604 = Version 1.30, 08.12.2026)
Freigabe der Nutzerin am 08.12.2026 sofort, außerhalb des Änderungsfensters (Konzept und Mockup: Projektordner `cashflow/laden/`). Einstellungen › Buchen & Kategorien › Auto: Name, Kennzeichen, Seit, Startstand, Akkukapazität, aktuellen Kilometerstand nachtragen, Auto wechseln (altes Auto mit Endstand archiviert, neues mit Startstand), Liste früherer Autos. Daten in `S.cars` (`carsL`, `carOf`, `kmReads(cid)`, `kmIv(cid)` in `js/06-tools.js`, Ansicht `carView`). Ladeübersicht rechnet je Auto (Umschalter bei mehreren Autos) und zeigt mit Kapazität Reichweite, Volladung, Zyklen/Jahr; Buchungsmaske zeigt „x % vom Akku“ und warnt, wenn die Ladung größer als der Akku ist. Eins raus: „Alte Rechnungen“ (manuelle Eingabe, KI-Einlesen, Liste) beim Sammelabrechnungs-Anbieter; bereits gespeicherte alte Rechnungen zählen weiter im Rückblick. Hinweis: Der Startstand zählt als erster Stand, Ladungen nach dem Startdatum werden also sofort gerechnet.

## Bug: Auto-Werte zu niedrig (behoben in v605 = Patch 1.30.1, 08.12.2026)
Meldung der Nutzerin am 08.12.2026: Auto mit aktuellem Kilometerstand bei 100 % Ladung hinterlegt, Werte zu niedrig, Berechnung soll sauber ab Oktober starten. Ursachen: Zyklen/Jahr wurden über das ganze 12-Monats-Fenster hochgerechnet statt über den Zeitraum mit Daten; der Startstand zählte ab „Seit“ (auch vor Oktober), obwohl er der aktuelle Stand war, dadurch standen alle Ladungen seit Oktober gegen wenige km (Reichweite zu niedrig, €/100 km zu hoch). Jetzt: eigenes Datum „Startstand vom“ (neu beim Anlegen, bestehende Autos: Tag der Aktualisierung), alle Stände und Ladungen für die Auto-Rechnung frühestens ab Oktober, Zyklen/Jahr nur über den Datenzeitraum (ab 14 Tagen). Regressionstest in `tools/plausi.js`.

## Bug: Auto-Werte weiterhin falsch (behoben in v606 = Patch 1.30.2, 08.12.2026)
Meldung der Nutzerin am 08.12.2026 (Screenshot: Geladen X kWh, Ø 0,004 €/kWh, Reichweite zu hoch). Ursachen: v605 hatte „Startstand vom“ bei bestehenden Autos auf den Tag der Aktualisierung gesetzt, dadurch fehlten die Ladungen seit dem echten Startdatum (Verbrauch zu niedrig, Reichweite zu hoch); Kosten und Gesamtladungen liefen über das ganze 12-Monats-Fenster inklusive alter Daten mit falschen kWh. Jetzt: „Startstand vom“ wird per Migration (`carkd2`) auf „Seit“ zurückgesetzt; Kennzahlen der Ladeübersicht beziehen sich beim gewählten Auto auf Startdatum bis heute (bei früheren Autos bis zum Abgabetag); Ladungen mit unplausiblem Preis (unter 0,05 oder über 3 €/kWh) oder über 300 kWh in einer Buchung zählen ohne kWh und werden rot gemeldet; Reichweite nur bei Verbrauch zwischen 8 und 45 kWh/100 km, sonst Hinweis. Regressionstest in `tools/plausi.js`. Nachtrag am 08.12.2026 auf Hinweis der Nutzerin (Ladungen und Rechnungen 2026 ab Januar vollständig): Die Auto-Rechnung beginnt frühestens am 01.01.2026 statt im Oktober (`CARF`), monatliche Rechnungen zählen mit; Regressionstest ergänzt.

## Bug: Verbrauch fehlt, €/100 km zu niedrig (behoben in v614 = Patch 1.35.2, 08.12.2026)
Meldung der Nutzerin am 08.12.2026: Gefahren X km, Geladen 883 kWh, Kosten 457 €, Verbrauch „–“, Bordcomputer sagt kumuliert 15,2 kWh/100 km. Ursachen: Verbrauch wurde ausgeblendet, sobald in irgendeinem Abschnitt kWh fehlten; Ladungen der Kategorie Laden ohne kWh zählten in der Ladeübersicht gar nicht (Kosten fehlten); Strecken ohne Ladung dazwischen gingen verloren. Jetzt: €/100 km über alle Abschnitte, Verbrauch nur über Abschnitte mit vollständigen kWh, Ladungen ohne kWh zählen mit Kosten, Strecken ohne Ladung werden dem nächsten Abschnitt zugeschlagen. Neu: optionales Feld „Verbrauch laut Bordcomputer“ (Startverbrauch, `bc`) beim Auto als Startwert für Verbrauch und Reichweite, mit roter Gegenprobe („Erfasst sind x von etwa y kWh“) bei fehlenden Ladungen. Verbrauch wird auch bei unplausiblen Werten angezeigt (mit Hinweis), nur die Reichweite bleibt dann aus. Regressionstest in `tools/plausi.js`.

## Erledigt 14.12.2026 (v669, Release 1.49): Sparziel mit Zieldatum
Nutzer hat es sofort freigegeben (Mockup unter cashflow/sparziele/). Umgesetzt: Zieldatum je Sparziel, „nötig X pro Monat“, „reicht bis dahin / Rate zu knapp“, „Rate übernehmen“. Eins rein, eins raus: ersetzt die reine Monats-Schätzung, wenn ein Datum gesetzt ist. Nicht umgesetzt (Rückfrage nötig, berührt Feste Entscheidung #20): eigener Ziele-Topf als eigenes Konto. Der Zufluss „Ziele“ besteht heute schon aus der Summe der Zielraten.

## Erledigt 14.12.2026 (v670, Release 1.50): Konto „Ziele“
Nutzer (14.12.): Ziele-Topf eigenständig führen, für den Überblick und weil darauf keine Zinsen geführt werden. Neues Konto „Ziele“ (Bestand, Rest bleibt, ohne Zinsen, nur echte Buchungen), „Zurücklegen“ bucht dorthin. Sinking Funds unverändert (#20), bisherige Einzahlungen bleiben dort gebunden.

## Erledigt 14.12.2026 (v671, Release 1.51): Sparziel-Karte wie Schuldenfrei
Nutzer (14.12.): Sparziel mit derselben Rahmung wie Schuldenfrei. Karte mit Rand links, Icon im Kreis, großem Betrag „noch X €“ und Fortschritt. Eins rein, eins raus: die dekorative Szene (g-scn) im Sparziel entfällt.

## Erledigt 14.12.2026 (v672, Release 1.52): Jahresplaner in den Zielen
Nutzer (14.12.): Jahresplaner wird durch die Ziele überflüssig. Reiter entfernt. Termin-Posten sind Sparziele mit Zieldatum (einmalig oder „jährlich wiederholen“), Vorschläge und „Neues Sparziel“ in der Ziele-Liste, „Monat aussetzen“ an der Karte, „Ungebundenes auf fällige Ziele verteilen“ an der Karte „Ziele“ (verteilt nur Ungebundenes im Ziele-Konto). Dauerauftrag-Anzeigezeilen entfallen (stehen unter Wiederkehrende). Keine Datenmigration nötig: Posten behalten Monat und „jährlich“, das Datum wird daraus abgeleitet.
