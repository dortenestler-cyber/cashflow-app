# Entwurf: verschlüsselte Vollsicherung mit Belegen

Stand: 31.12.2026. Nur Konzept, nichts umgesetzt. Ausgangslage: Die Sicherung aus #297 enthält Buchungen und Vorschaubilder, nicht die Beleg-Dateien (siehe `BESTAND-RISIKO.md`, Abschnitt 6).

## Ziel
Eine Datei, die Zustand und alle lokal vorhandenen Beleg-Dateien enthält, mit dem Sync-Passwort verschlüsselt, auf einem neuen Gerät vollständig einspielbar.

## Format `cashflow-3`
- Container: Kopf (JSON, wie `cashflow-2`) plus Abschnitte `state` und `docs[]`. Jeder Beleg ist ein eigener AES-GCM-Block (eigener IV, Kopf und Beleg-ID als zusätzlich geprüfte Daten), damit eine beschädigte Datei nur einen Beleg kostet und nichts im Ganzen entschlüsselt werden muss.
- Schlüssel: derselbe PBKDF2-Schlüssel wie `cashflow-2` (250.000 Runden, Salz im Kopf), einmal abgeleitet.
- Index im Kopf: Liste `{id, typ, kb, sha256}` je Beleg. Beim Einspielen wird jeder Beleg gegen die Summe geprüft.

## Größen- und Speichergrenzen (festzulegen, bevor gebaut wird)
- Beleg-Dateien sind laut `docMigrate` auf 1600 px und etwa 0,85 JPEG-Qualität verkleinert (grob 150–400 KB je Foto), PDFs bis 5 MB. Bei einigen hundert Belegen sind 50–200 MB realistisch.
- Aufbau im Arbeitsspeicher ist auf dem iPhone die Engstelle. Darum nicht alles zu einem JSON-String bauen, sondern Stück für Stück in einen `Blob` (Teile) oder per `CompressionStream`/Streams schreiben.
- Vorschlag: Hartgrenze 150 MB pro Datei. Darüber: Sicherung in Teile (`-1`, `-2`) aufteilen, Teil 1 enthält den Zustand. Vorher Größe anzeigen („N Belege, ca. X MB“) und Bestätigung.
- Teilen-Menü (iOS) und Dateien-App verkraften große Dateien, aber nicht jede iCloud-Verbindung. Fehlschlag muss klar gemeldet werden, nie „Sicherung erstellt“ ohne vollständigen Schreibvorgang.

## Einspielen
- Wie heute: Prüfen, Vorschau (zusätzlich „N Belege, X MB“), Vorab-Sicherung des Zustands. Beleg-Dateien werden **zusätzlich** in `cf-docs` gelegt, nie vorhandene überschrieben oder gelöscht (gleiche ID, gleiche Summe: überspringen).
- Aufräumen (`docGC`) bleibt nach dem Einspielen 8 Tage ausgesetzt (in #297 umgesetzt).
- Fehlt bei einem Beleg die Summe oder schlägt die Prüfung fehl: Beleg überspringen, am Ende melden („3 von 120 Belegen nicht lesbar“), Zustand trotzdem einspielen.

## Alternative ohne neues Format
Belege ausdrücklich nur über den Online-Sync sichern (Bucket „belege“, schon verschlüsselt) und in der Oberfläche so benennen. Vorteil: nichts zu bauen. Nachteil: Ohne Sync kein Schutz, und die Sicherungsdatei bleibt unvollständig.

## Tests vor einer Umsetzung (synthetisch)
Datei mit 0, 1, 200 Belegen · Abbruch beim Schreiben (Quota, Teilen-Menü abgebrochen) · ein Beleg manipuliert · falsches Passwort · Neues Gerät (leeres `cf-docs`) · gleiche Beleg-ID mit anderem Inhalt · Aufräumen nach Einspielen · Rückgängig mit Belegen.

## Offene Entscheidungen
1. Teile oder Hartgrenze? 2. Nur Fotos und PDFs, die lokal vorliegen, oder auch fehlende aus dem Bucket nachladen? 3. Komprimieren (ändert Belege nicht, spart Platz) ja/nein?
