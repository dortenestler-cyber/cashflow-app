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
-- Tabellen der push-Funktion (vereinfacht, synthetisch)
create table public.push_cfg(id int primary key, vapid_public text, vapid_private text, secret text, last_cron timestamptz);
insert into public.push_cfg values (1, null, null, 'cron-secret-test', null);
create table public.push_subs(endpoint text primary key, user_id uuid not null, sub jsonb not null);
create table public.push_queue(id bigserial primary key, user_id uuid not null, at timestamptz not null, title text, body text, tag text, sent boolean not null default false);
create table public.push_brief(user_id uuid primary key, data jsonb, updated_at timestamptz default now(), sent_m text, sent_e text);
create table public.siri_keys(user_id uuid primary key, key_hash text not null);
grant all on public.push_cfg, public.push_subs, public.push_queue, public.push_brief, public.siri_keys to service_role;
grant usage on all sequences in schema public to service_role;
