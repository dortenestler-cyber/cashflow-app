-- Synthetischer Teststack: Rollen und Tabellen wie in Supabase (vereinfacht). Keine echten Daten.
create role authenticator login noinherit;
create role anon nologin noinherit; create role authenticated nologin noinherit; create role service_role nologin noinherit bypassrls;
grant anon, authenticated, service_role to authenticator;
create schema if not exists auth;
create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claims',true)::json->>'sub','')::uuid $$;
grant usage on schema public, auth to anon, authenticated, service_role;
-- Zustand VOR der Migration (Altbestand): Inbox ohne Herkunftsfeld
create table public.inbox(id bigserial primary key,user_id uuid not null,txt text not null,status text not null default 'offen',created_at timestamptz not null default now(),done_at timestamptz);
alter table public.inbox enable row level security;
create policy own_select on public.inbox for select to authenticated using (user_id=auth.uid());
create policy own_insert on public.inbox for insert to authenticated with check (user_id=auth.uid());
create policy own_update on public.inbox for update to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid());
grant select,insert,update on public.inbox to authenticated; grant all on public.inbox to service_role; grant usage on sequence public.inbox_id_seq to authenticated, service_role;
