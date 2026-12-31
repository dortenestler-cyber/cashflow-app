# Stufe 2 – Entwurf: atomares Schreiben, rückrollbare Migration, Sicherungsring

Stand: 31.12.2026. **Nur Entwurf und Prototyp.** Der Prototyp `tools/bestand-journal-proto.cjs` wird von der App nicht geladen, hat nur eine Speicher-Attrappe und berührt keine echten Daten. Aufruf: `node tools/bestand-journal-proto.cjs` (16 Fälle, läuft auch in `npm test`).

## Modell
- Zwei Slots (`cf_a`, `cf_b`), je `{gen, sum, data}`, plus Zeiger `cf_ptr = {gen, slot}`.
- **Schreiben:** Kandidat in den inaktiven Slot, sofort zurücklesen und Prüfsumme vergleichen, erst dann den Zeiger umlegen (ein einzelnes `setItem`).
- **Start:** Zeiger-Slot, wenn gültig. Sonst gültiger Slot mit höchster Generation. Sonst `null`: die App zeigt die Rettungsansicht (Stufe 0), nie Beispieldaten.
- **Migration:** auf einer Kopie rechnen, Invarianten prüfen (z. B. Zahl der Buchungen, Summen), Altstand in den Ring legen, erst dann committen. Fehler an jeder Stelle: Altstand bleibt aktiv.
- **Ring:** die letzten 3 Stände vor je einer Migration. „Zurück“ legt einen Ring-Eintrag per normalem Commit wieder an.

## Was der Prototyp prüft (Fehlerinjektion, auch mit halb geschriebenem Wert)
Abbruch an jeder Schreibstelle · Zeiger kaputt oder fehlend · aktiver Slot beschädigt · beide Slots beschädigt · Migration wirft, verletzt Invariante oder liefert nichts · Quota beim Commit und beim Ring · Ring behält genau 3 Stände · Rückgängig. Dabei fand der Prototyp einen Fehler (Ring-Schreiben ohne Fehlerbehandlung), im Entwurf behoben.

## Vor einer Umsetzung noch zu klären
1. Prüfsumme: SHA-256 per WebCrypto ist asynchron, der Start der App ist synchron. Entweder synchrones Hash (z. B. FNV plus Länge) für die Slot-Prüfung oder Start asynchron machen.
2. Speicher: zwei Kopien verdoppeln den Platz in localStorage (Quota rund 5 MB). Belegfotos liegen bereits in IndexedDB. Alternative: Slots in IndexedDB, Zeiger in localStorage.
3. Zusammenspiel mit Sync: `SY` und Zustand gemeinsam committen oder `rev` erst nach erfolgreichem Commit erhöhen.
4. Migration der Bestandsgeräte: erster Start schreibt aus `dodo4` in Slot A, `dodo4` bleibt als Altkopie, bis ein Update-Zyklus fehlerfrei lief. Kein Löschen.
5. Alle ~60 Schreibstellen auf `dodo4` müssen über eine Funktion laufen (heute direkte `localStorage.setItem`).

Umsetzung nur im Änderungsfenster oder nach ausdrücklicher Freigabe, mit Test auf einer Kopie der Daten.
