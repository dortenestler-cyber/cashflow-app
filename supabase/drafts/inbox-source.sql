-- TESTENTWURF, NICHT ANGEWENDET. Nur nach ausdrücklicher Freigabe von Dodo einspielen.
-- Additiv und rückrollbar. Alte Clients und die bisherige push-Funktion laufen unverändert weiter.

alter table public.inbox
  add column if not exists source text
  check (source is null or source in ('siri','applepay','dot'));

-- Herkunft nur aus dem Geltungsbereich des authentifizierten Kurzbefehl-Schlüssels. Bisherige Schlüssel haben scope NULL (= unbekannt, kein Chip).
-- ACHTUNG: Primärschlüssel von siri_keys vor dem Einspielen am echten Schema prüfen (hier angenommen: siri_keys_pkey auf user_id).
alter table public.siri_keys add column if not exists scope text check (scope is null or scope in ('siri','wallet'));
alter table public.siri_keys drop constraint if exists siri_keys_pkey;
create unique index if not exists siri_keys_user_scope on public.siri_keys (user_id, coalesce(scope, ''));

-- Nur serverseitige Schreibwege dürfen `source` setzen. Aufrufe über die Client-Rollen
-- (anon, authenticated) werden stillschweigend auf NULL bzw. den alten Wert zurückgesetzt.
-- Bewusst kein SECURITY DEFINER: current_user ist die aufrufende Rolle.
create or replace function public.inbox_source_guard() returns trigger
language plpgsql as $$
begin
  if current_user in ('anon','authenticated') then
    if tg_op = 'INSERT' then new.source := null;
    else new.source := old.source;
    end if;
  end if;
  return new;
end $$;

drop trigger if exists inbox_source_guard on public.inbox;
create trigger inbox_source_guard before insert or update on public.inbox
  for each row execute function public.inbox_source_guard();

-- Rollback (Reihenfolge egal, Daten außer den Herkunftsmarken gehen nicht verloren):
--   drop trigger if exists inbox_source_guard on public.inbox;
--   drop function if exists public.inbox_source_guard();
--   alter table public.inbox drop column if exists source;
--   delete from public.siri_keys where scope is not null;   -- nur Schlüssel mit scope entfernen (sie müssen danach neu erzeugt werden)
--   drop index if exists public.siri_keys_user_scope;
--   alter table public.siri_keys add primary key (user_id);
--   alter table public.siri_keys drop column if exists scope;
--
-- Negativtests (synthetisch, als Client-Rolle gegen eine Test-Instanz):
--   insert into inbox(user_id,txt,source) values (<test>,'Buchung: 1 Euro test','dot')   -> source IS NULL
--   update inbox set source='dot' where id=<id>                                            -> source unverändert
--   insert ... source='admin'                                                              -> Check-Fehler
