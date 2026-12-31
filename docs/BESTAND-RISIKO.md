# Bestandsrisiko localStorage (`dodo4`, `cf_sync` / `SY.k`)

Stand: 31.12.2026. Analyse mit Build 834. **Umgesetzt in Build 836 (Release 1.97): Stufe 0 und Stufe 1** (Freigabe Dodo, Backup-Passwort = Sync-Passwort). Stufe 2 (Journal-Migration, Ring) und Stufe 3 bleiben offen. Fixtures synthetisch.

Umsetzung: `js/09b-bestand.js` (Rettungsansicht, Slots `last`/`raw-bad`/`before-restore`, `bakCheck`, `bakApply`, `bakEnc`/`bakDec`), Schreibsperre in `js/02-core-state.js`, Tests in `tools/plausi.js` (Block „Bestand“). Fehlertests Stufe 0/1: `tools/bestand-test.cjs` (8 Fälle, Quota, kaputte/große Datei, Passwort, Metadaten, Sync-Verknüpfung, Offline/Reload, Mehr-Tab). Dabei gefunden und behoben: Ein zweiter offener Tab mit altem Stand überschrieb das Einspielen (jetzt Marker `cf_restore`, der andere Tab schreibt nicht mehr und lädt neu). Stufe-2-Entwurf: `docs/BESTAND-STUFE2-ENTWURF.md`.

Noch nicht umgesetzt: Anzeige des `persist()`-Ergebnisses in den Einstellungen, Negativtests 6–9 und 13 (Stufe 2).

## 1. Ist-Zustand

| Schlüssel | Inhalt | Schreibstellen (Auswahl) |
|---|---|---|
| `dodo4` (`S`) | Gesamter Nutzerzustand als ein JSON-String (Buchungen, Konten, Budgets, PIN-Hash, Einstellungen, Belegfotos) | `saveNow` (02:118), Migrationen (02:38–40), Sync (09:372, 449, 454, 474), Import/Restore (08:63–65, 187), Abmelden mit Löschen (09:481) |
| `cf_sync` (`SY`) | Sync-Zugang: URL, Anon-Key, Access/Refresh-Token, `SY.k` (AES-GCM-Rohschlüssel, base64), `SY.rk` (Recovery-Rohschlüssel), Salt, `rev`, `base` | `sySave` (09:376) |
| IndexedDB `cf-bak` / Store `s` | `pre` (Stand vor letzter Schema-Migration), `base` (Stand bei Erststart ab v255) | `preBakPut`, `baseBakEnsure` (02:33–38) |
| Weitere `cf_*`, `cfChats`, `cfPaySv` … | Nebenzustand (Geräte-ID, Nutzungszähler, Siri/Pay-Warteschlange) | verstreut |

Es gibt genau eine Kopie des Hauptzustands auf dem Gerät. Zusätzlich existieren: manuelle Datei-Sicherung (Klartext-JSON), optionale Cloud-Sicherung (`bakNow`, mit Wiederherstellungscode) und der E2E-Sync.

## 2. Risiken, priorisiert

**R1 – Hoch: Beschädigter Hauptwert wird stillschweigend durch Beispieldaten ersetzt.**
`S=JSON.parse(RAW0)` steht in einem `try` ohne Handler (02:31). Schlägt das Parsen fehl (abgeschnittener Wert, Speicher voll beim Schreiben, Browser-Fehler), bleibt `S` undefiniert, und 02:78 setzt `S=DEF()` mit `sample()`. Der erste `save()` überschreibt dann den kaputten, aber eventuell noch rettbaren Rohwert. `baseBakEnsure` und `preBakPut` laufen nur bei `S&&RAW0`, sichern ihn also nicht.

**R2 – Hoch: Wiederherstellen und Import ersetzen den Stand ohne Vorab-Sicherung und ohne Prüfung.**
Datei-Import und Textfeld (08:187, 189) setzen `S=d` nach der einzigen Prüfung `d.exp&&d.budgets`. Kein Schema-Check, keine Größen-/Typprüfung, keine Sicherung des laufenden Stands, kein Rückgängig. Eine ältere oder fremde Datei überschreibt aktuelle Daten, und der Sync kann den falschen Stand danach auf den Server tragen (`syDirty`).

**R3 – Hoch: Nur ein „pre“-Slot, kein Rollback bei Fehlmigration.**
`preBakPut` überschreibt bei jeder Schema-Anhebung den vorigen Slot. Schlägt Migration N fehl und läuft N+1 darüber, ist der brauchbare Stand weg. Die Migrationen 02:38–40 laufen direkt auf `S` und schreiben sofort; `S.schema=SCHEMA` wird vor der eigentlichen Prüfung des Ergebnisses gesetzt. Die Sicherung selbst ist asynchron und wird nicht abgewartet, bevor überschrieben wird.

**R4 – Mittel: `dodo4` und `cf_sync` werden getrennt und nicht atomar geschrieben.**
Beim Wiederherstellen aus der Cloud (09:372–373) und beim Anmelden (09:472) werden zuerst `S`, dann `SY` gespeichert. Ein Abbruch dazwischen lässt neuen Stand mit altem `rev`/`base`/`k` zurück. Folge: falscher Konfliktabgleich oder `SY.lost` mit Sync-Passwort-Abfrage. Der Konfliktschutz (`rev`) mindert, verhindert aber nicht, dass ein Gerät mit veraltetem Stand Felder per `syMerge` mischt.

**R5 – Mittel: Verlust des Geräte-Speichers ohne aktuelle Außenkopie.**
iOS kann Website-Daten räumen (Speicherdruck, App neu hinzufügen, Websitedaten löschen). `navigator.storage.persist()` wird nirgends angefordert. Ohne Sync oder frische Datei-Sicherung ist alles weg; IndexedDB-Sicherung liegt im selben Speicherbereich und geht mit. Warnung „Speicher voll“ gibt es nur beim Schreiben (02:118), Belegfotos liegen im selben Wert und treiben ihn Richtung Quota.

**R6 – Mittel: `SY.k`/`SY.rk` liegen als Rohschlüssel im Klartext in localStorage.**
Gewollt (Komfort, keine Passwort-Eingabe bei jedem Start), aber jeder Skriptzugriff auf die Origin liest Daten und Schlüssel zusammen. Schutz hängt an der CSP (v783) und am Verzicht auf Fremdskripte. Eine konkret ausnutzbare Lücke wurde bei dieser Durchsicht nicht gefunden. Datei-Sicherungen enthalten alles unverschlüsselt (inkl. PIN-Hash und Sync-fremde Einstellungen, ohne `SY`).

**R7 – Niedrig: Teilfehler beim Schreiben.**
`setItem`-Fehler werden in mehreren Pfaden still verschluckt (`catch(e){}`, z. B. 02:38, 09:372, 09:454). Der Speicher-voll-Hinweis existiert nur in `saveNow`. Ein Sync-Schritt kann so „erfolgreich“ weiterlaufen, obwohl lokal nichts persistiert wurde.

## 3. Konzept (nicht umgesetzt)

Reihenfolge nach Nutzen und Risiko; jede Stufe einzeln, mit Testset, hinter Änderungsfenster und Freigabe.

**Stufe 0 – Nur lesende Absicherung (kein Datenumbau)**
1. Rohwert vor allem anderen sichern: Beim Start `RAW0` unabhängig vom Parse-Ergebnis in IndexedDB-Slot `raw-last` ablegen, falls abweichend vom letzten Slot. Bei Parse-Fehler **nicht** `DEF()` speichern: Schreibsperre (`SVOFF=true`), Hinweisseite „Daten nicht lesbar“ mit Optionen *Aus Sicherung/Cloud holen*, *Rohdaten als Datei teilen*, *Neu beginnen* (erst nach Bestätigung). (R1)
2. `navigator.storage.persist()` anfragen und Ergebnis in Einstellungen › Daten anzeigen; Hinweis, wenn Datei-Sicherung älter als 30 Tage (`S.lastBak` existiert). (R5)

**Stufe 1 – Verschlüsseltes Backup und Recovery**
- Format `cashflow-2`: `{format, schema, app, created, kdf:{alg:'PBKDF2-SHA256', iter:250000, salt}, iv, ct}`; Inhalt = AES-GCM(`S` ohne `SY`, Kopfdaten als AAD). Passwort-abgeleitet wie der bestehende Sync (gleiche Hilfsfunktionen `syDerive`), **kein** Schlüssel aus `SY.k` im Backup. `SY` wird nie exportiert; nach Restore muss der Sync neu verbunden werden.
- Restore-Pfad in drei Schritten: entschlüsseln → in Zwischenvariable validieren (Schema, Pflichtfelder, Typen, Größe, alle `exp[].id` eindeutig) → Vorschau (Zahl Buchungen, Datumsbereich, Schema) → Bestätigung. Vor dem Ersetzen automatisch Slot `before-restore` anlegen, Rückgängig 7 Tage. (R2)
- Altes Klartext-Format weiter lesbar, beim Import mit Warnhinweis und denselben Prüfungen.

**Stufe 2 – Atomare, rückrollbare Migration**
- Neuer Speicher-Rahmen `cf_state` als Journal: `{gen, schema, data}` mit zwei Slots (`dodo4` = aktiv, `dodo4_next` = Kandidat) plus Zeiger `cf_ptr` (`gen`). Schreiben: Kandidat vollständig schreiben → zurücklesen und `JSON.parse` + Prüfsumme (SHA-256 über Rohstring) vergleichen → erst dann Zeiger umschalten (ein einzelnes `setItem`, atomar je Schlüssel). Beim Start gilt der Slot, auf den der Zeiger zeigt und dessen Prüfsumme stimmt, sonst der andere. (R3, R7)
- Migration läuft auf `structuredClone(S)`, Ergebnis wird mit `invChecks`/`plausi`-Invarianten geprüft (Summen Bestand/Buchungen unverändert, keine verlorenen IDs). Nur bei Erfolg Kandidat committen. Bei Fehler: Altstand bleibt aktiv, Meldung, Fehler in `ERRLOG`.
- `pre`-Sicherung als Ring von mindestens 3 Slots (je Schema-Sprung einer), vor dem Schreiben **abgewartet** (`await`).
- `S` und `SY` in einem gemeinsamen Commit schreiben (ein JSON `cf_state2 = {S, SY.meta}`), `SY.k`/`SY.rk` optional in IndexedDB statt localStorage. Übergangsweise: Reihenfolge SY zuerst, dann S, und `rev` erst nach erfolgreichem S erhöhen. (R4)
- Rollback-Knopf: „Letzte Version wiederherstellen“ schaltet den Zeiger zurück.

**Stufe 3 – Schlüsselablage härten (optional, später)**
- Schlüssel als nicht exportierbare `CryptoKey` in IndexedDB statt Rohbytes in localStorage; Nachteil: `SY.k` wird heute exportiert/neu importiert, Umbau berührt Sync und Wiederherstellungscode, daher erst nach Stufe 1–2. (R6)

## 4. Negativtests (nur synthetische Fixtures)

Fixtures liegen unter `tools/fixtures/` (noch anzulegen, Namen „Muster-Konto“, Beträge ausgedacht). Jeder Test läuft in `tools/plausi.js`-Stil (Block „Bestand“) oder per Playwright mit vorbefülltem localStorage.

1. `dodo4` = abgeschnittener JSON-String → App startet **nicht** mit Beispieldaten, Rohwert bleibt unverändert im Speicher und in `raw-last`. (R1)
2. `dodo4` = `"null"`, `"[]"`, `"{}"`, 6 MB Leerzeichen → gleiche Erwartung, kein Überschreiben.
3. Import mit `{exp:[],budgets:{}}` auf gefülltem Stand → Vorschau zeigt „0 Buchungen“, Restore nur nach Bestätigung, `before-restore` vorhanden, Rückgängig stellt Stand her. (R2)
4. Import einer Datei mit höherem Schema als die App → Ablehnung mit Hinweis, kein Schreiben.
5. Import mit doppelten `exp[].id` und negativen/NaN-Beträgen → abgelehnt oder bereinigt mit Protokoll.
6. Migration wirft Ausnahme in der Mitte (Fault-Injection nach 50 %) → Altstand aktiv, `schema` unverändert, Sicherung vorhanden. (R3)
7. Zwei Migrationen hintereinander, die zweite scheitert → Ring enthält den Stand vor der ersten. (R3)
8. `localStorage.setItem` wirft `QuotaExceededError` beim Kandidaten → Zeiger bleibt, sichtbarer Hinweis, kein stilles Weitermachen. (R7)
9. Abbruch zwischen Schreiben von `S` und `SY` (Reload an Fault-Punkt) → beim Start konsistenter Paarstand oder klare „Sync neu verbinden“-Meldung, nie falscher `rev`. (R4)
10. Falsches Backup-Passwort / manipulierter `ct` / geänderter Header (AAD) → Entschlüsselung schlägt fehl, Stand unberührt.
11. Backup-Datei enthält weder `SY.k`, `SY.rk`, Access- noch Refresh-Token (Textsuche im Klartext und im entschlüsselten Inhalt). (R6)
12. Backup → Wiederherstellen → Summen, Konten, Rücklagen, Vermögen identisch zum Ausgangsstand (Round-trip über `invChecks`).
13. Persist verweigert → Hinweis erscheint, App läuft normal.

## 5. Offene Fragen an Dodo

- Soll das Backup-Passwort mit dem Sync-Passwort identisch sein dürfen oder immer getrennt?
- Darf Stufe 0 (Rohwert-Sicherung, Schreibsperre bei Parse-Fehler) als Bugfix gelten und sofort kommen, weil sie nur Datenverlust verhindert? Alles ab Stufe 1 wäre eine echte Änderung (Änderungsfenster, „eins rein, eins raus“).

Feste Entscheidungen geprüft: keine berührt (kein Eingriff in Daten, Einstellungen oder Berechnungen).

## 6. Belege (Fotos und PDFs) in der Sicherung – Befund 31.12.2026

- **Wo liegen Belege?** Die Datei liegt in IndexedDB `cf-docs` (Store `f`, Schlüssel = Beleg-ID) und, mit Online-Sync, verschlüsselt im Bucket „belege“. In der Buchung stehen nur `doc={id,typ,name,kb}` und ein kleines Vorschaubild `img` (ca. 200 px).
- **Live-App und #297:** Sicherungsdatei (Klartext wie verschlüsselt) enthält Metadaten und Vorschaubild, **nicht die Beleg-Dateien**. Test: `tools/bestand-test.cjs`, Fälle „Belege …“.
- **Update auf #297 und Einspielen auf demselben Gerät:** `cf-docs` wird nie angefasst, die Dateien bleiben und passen wieder zu den Buchungen (getestet). Rettungsansicht und „Neu beginnen“ lassen `cf-docs` ebenfalls unberührt.
- **Neues Gerät oder gelöschte Website-Daten ohne Sync:** Buchungen kommen mit Vorschaubild zurück, die Beleg-Dateien fehlen (getestet). Mit Online-Sync lädt die App sie bei Bedarf aus dem Bucket nach.
- **Risiko Aufräumen (`docGC`, `09-sync.js`):** Bei aktivem Sync löscht es täglich lokale Beleg-Dateien ohne passende Buchung und online ungenutzte Dateien älter als 30 Tage. Nach dem Einspielen einer älteren Sicherung (weniger Buchungen) oder nach „Neu beginnen“ gelten Belege der fehlenden Buchungen als ungenutzt. Rückgängig innerhalb von 7 Tagen stellt die Buchungen wieder her, aber die lokale Datei kann dann schon fehlen. Nicht geändert, nur gemeldet.
- **Hinweis in der App (neu in #297):** Unter den Sicherungs-Knöpfen steht bei vorhandenen Belegen: „N Belege: Jede Sicherung enthält nur ihre Vorschaubilder, nicht die Beleg-Dateien …“.
- **Für eine vollständige Sicherung nötig (nicht umgesetzt):** (1) Beleg-Dateien mit in die verschlüsselte Sicherung packen (Archiv aus Zustand plus Dateien, Größe prüfen, iPhone-Speicher), oder Belege nur über den Online-Sync sichern und das so benennen. (2) `docGC` nach Einspielen und nach „Neu beginnen“ aussetzen – **in v841 umgesetzt: 8 Tage Pause** (`cf-gcpause`), getestet inkl. Rückgängig und Kontrolle ohne Pause. Entwurf Vollsicherung: `BESTAND-VOLLSICHERUNG-ENTWURF.md`. (3) Beim Sichern zählen, wie viele Belege lokal wirklich vorliegen, und fehlende melden.

## 7. Instabile Neuladen-Tests: Befund 31.12.2026

Anlass: Browser-Tests mit Neuladen scheiterten gelegentlich, weil nach dem Neuladen der Speicher leer war.

**Ursache: file://-Origin in Headless-Chromium, nicht die App.** Messungen (je Zeile eigener Browserkontext, Schreiben, sofort Neuladen oder Seite schließen, neu öffnen, lesen):

| Szenario | file:// | http://localhost |
|---|---|---|
| Reine Seite ohne App-Code, Wert beim Seitenstart lesen (150 Läufe) | 27 und 33 Verluste (18–22 %) | 0 |
| Reine Seite, Wert nach dem Laden lesen (240 Läufe) | 0 | – |
| App Build 838 (main), Schreiben + Neuladen (100 bis 120 Läufe) | 3 und 7 Verluste | 100 von 100 in Ordnung |
| App Branch #297, dasselbe | 4 und 5 Verluste | 100 von 100 in Ordnung |
| App main, Seite schließen und neu öffnen (80 Läufe) | – | 80 von 80 in Ordnung |
| App Branch #297, dasselbe | 5 Verluste (6 %) | 80 von 80 in Ordnung |

- Unterschied main gegen Branch unter file:// ist nicht belastbar (3–7 gegen 4–5 %), unter http gibt es auf beiden keinen Verlust. Der Mehr-Tab-Schutz verursacht es nicht.
- Art des Verlusts: Der Schlüssel fehlt beim Start des neuen Dokuments ganz (weder alter noch neuer Wert, `localStorage` zeigt ihn nicht). Es war nie ein halber oder beschädigter Wert. In der App würde der Start dann Beispieldaten anlegen und beim nächsten Speichern den leeren Stand festschreiben. Genau davor schützt die Rettungsansicht nur, wenn ein Wert da, aber nicht lesbar ist. Ein **fehlender** Wert ist von „erster Start“ nicht zu unterscheiden. Das ist aus dem Code nicht zu lösen, nur durch die IndexedDB-Kopie `last` (Stufe 0), die ein fehlender Hauptwert bei vorhandener Kopie melden könnte. **Umgesetzt in v844 (Stufe 0 erweitert):** Fehlt der Hauptwert ganz (`RAWMISS`), sperrt die App Schreiben auf `dodo4` und den Sync und prüft die IndexedDB-Kopien (`last`, `pre`, `before-restore`, `base`) und die Sync-Verknüpfung (`cf_sync`). Gibt es eine Kopie mit Buchungen oder eine Verknüpfung, erscheint die Rettungsansicht („Sicherung wiederherstellen“, „Aus Online-Sync holen“, „Sicherung aus Datei“, „Neu beginnen“ mit Rückfrage). Ohne beides **und nachweislich leeren** Slots (echter Erststart) fällt die Sperre sofort. Ist die Browser-Datenbank nicht lesbar oder zu langsam (Fehler oder 3 s), gilt das **nicht** als leer: Die App bleibt geschützt und bietet „Erneut prüfen“, Sicherung aus Datei und bewusstes Neu beginnen an (v845). Ohne IndexedDB-Schnittstelle überhaupt gilt es als Erststart. Auch ein Stand mit 0 Buchungen, aber mit Konten, zählt als vorhandene Kopie. Gewolltes Löschen (Abmelden mit Datenlöschung) setzt `cf_wipe`, dann gibt es keine Rückfrage. „Aus Online-Sync holen“ übernimmt den Server-Stand wie die Anmeldung auf einem frischen Gerät, setzt vorher den Mehr-Tab-Marker `cf_restore` und lädt nichts hoch. Grenze: Ist neben `dodo4` auch die Browser-Datenbank und `cf_sync` weg, gibt es nichts zu finden, dann bleibt nur die Sicherungsdatei.
- Hintergrund/Schließen: kein Unterschied zu Neuladen, siehe Tabelle.
- WebKit: nicht prüfbar, in dieser Umgebung ist nur Chromium installiert. Echte iPhone-Prüfung vor der Freigabe nötig.
- Folge für die Tests: `tools/bestand-test.cjs` läuft jetzt über einen lokalen http-Server, ohne Wiederholung (8 Läufe hintereinander, 11 Fälle, alle grün).
