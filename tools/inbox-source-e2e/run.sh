#!/bin/sh
# Lokaler End-to-End-Test der Inbox-Herkunft: echtes Postgres 16 (Rollen, Trigger, Migration, Rollback),
# PostgREST 12 und supabase-js über HTTP mit JWTs der Rollen. Nur synthetische Daten, kein Supabase-Zugang.
# Voraussetzung: PGBIN (Postgres-Binärdateien), POSTGREST (Binärdatei), DENO (Binärdatei). Siehe README im Ordner.
set -e
D=$(cd "$(dirname "$0")" && pwd); W=${E2E_WORK:-/tmp/e2e-run}; PORT=${PGPORT:-54330}; API=${APIPORT:-3098}
PGBIN=${PGBIN:-/usr/lib/postgresql/16/bin}; POSTGREST=${POSTGREST:-postgrest}; DENO=${DENO:-deno}
SECRET=test-secret-only-for-local-e2e-0123456789abcdef
rm -rf "$W"; mkdir -p "$W"; [ "$(id -u)" = 0 ] && chown postgres "$W"
RUN() { if [ "$(id -u)" = 0 ]; then su postgres -c "$*"; else sh -c "$*"; fi; }
RUN "$PGBIN/initdb -D $W/pg -A trust >/dev/null && $PGBIN/pg_ctl -D $W/pg -o '-p $PORT -k $W' -l $W/pg.log -w start >/dev/null"
trap 'RUN "$PGBIN/pg_ctl -D $W/pg -m fast stop >/dev/null" || true; kill $PR 2>/dev/null || true' EXIT
P="psql -X -q -v ON_ERROR_STOP=1 -h $W -p $PORT -U postgres"
$P -f "$D/setup.sql"
[ "$E2E_POLICIES" = 1 ] && $P -f "$D/setup-policies.sql"
cat > $W/pgrst.conf <<CONF
db-uri = "postgres://authenticator@/postgres?host=$W&port=$PORT"
db-schemas = "public"
db-anon-role = "anon"
jwt-secret = "$SECRET"
server-port = $API
CONF
$POSTGREST $W/pgrst.conf >$W/pgrst.log 2>&1 & PR=$!
for i in 1 2 3 4 5 6 7 8 9 10; do sleep 1; curl -s -o /dev/null http://127.0.0.1:$API/ && break; done
E2E_POLICIES=${E2E_POLICIES:-0} E2E_SECRET=$SECRET E2E_API=http://127.0.0.1:$API E2E_PSQL="$P" E2E_SQL_DIR="${E2E_SQL_DIR:-$D/../../supabase/drafts}" "$DENO" run --no-config --node-modules-dir=none -A "$D/test.ts"
