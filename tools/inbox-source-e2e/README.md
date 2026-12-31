# Inbox-Herkunft: lokaler End-to-End-Test

Nur synthetische Daten, keine Live-Datenbank, keine Schlüssel. Siehe `supabase/drafts/inbox-source.md`.

```sh
PGBIN=/usr/lib/postgresql/16/bin POSTGREST=/pfad/postgrest DENO=/pfad/deno tools/inbox-source-e2e/run.sh
```

Ablauf: frisches Postgres-Cluster (läuft als `postgres`, wenn als root gestartet) → `setup.sql` (Rollen, Tabelle mit Altbestand) → Migration/Rollback aus `supabase/drafts/inbox-source.sql` → PostgREST → `test.ts` (Deno, supabase-js). Ausgabe: `Inbox-Herkunft E2E: N Prüfungen · keine Fehler`. Beim Beenden wird alles gestoppt.
