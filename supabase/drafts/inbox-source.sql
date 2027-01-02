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

-- Atomare, serverseitig kontrollierte Umwandlung einer eigenen offenen Zeile (Smart-Zeile -> Buchungszeile).
-- Die Herkunft wird genau einmal weitergegeben (eindeutige Referenz converted_from), die Ursprungszeile im selben Schritt verbraucht.
-- Alles in einer Transaktion: Fehler oder Abbruch lässt die Ursprungszeile offen. Idempotent: ein Retry liefert die bereits erzeugte Zeile.
alter table public.inbox add column if not exists converted_from bigint references public.inbox(id) on delete set null;
create unique index if not exists inbox_converted_from_uniq on public.inbox (converted_from) where converted_from is not null;

-- Beträge aus einem Text als normalisierte Zahlen (1.234,50 -> 1234.50).
create or replace function public.inbox_amounts(t text) returns numeric[] language sql immutable as $$
  -- Betragskandidaten: Dezimalbeträge mit 2 Stellen; Datum (01.01.2027), Uhrzeit und Einzelpreise (ct/kWh, €/Min.) zählen nicht.
  select coalesce(array_agg(distinct (case when m[1] like '%,%' then replace(replace(m[1],'.',''),',','.') else m[1] end)::numeric), '{}')
  from regexp_matches(coalesce(t,''), '(?<![\d.,:])(\d{1,3}(?:\.\d{3})+,\d{2}|\d+[.,]\d{2})(?![\d])(?![.:]\d)(?!\s*(?:ct\b|cent\b|/|(?:€|eur)\s*/|kwh))', 'g') as m
$$;

-- Strikte Bindung: Der neue Text muss eine kanonische Buchungszeile sein ("Buchung: [Gutschrift ]Händler Betrag[ · Datum]"),
-- ihr Betrag muss im Originaltext vorkommen und jedes Wort des Händlers muss im Originaltext stehen (oder ein fester Platzhalter sein).
-- Alles andere ist "unklar": keine automatische Herkunft, keine neue Buchung.
create or replace function public.inbox_bound(o_txt text, n_txt text) returns boolean language plpgsql immutable as $$
declare m text[]; w text; amt numeric; cand numeric[]; inc boolean; beleg boolean; flat text;
begin
  if n_txt is null or length(n_txt) > 200 then return false; end if;
  m := regexp_match(n_txt, '^Buchung: (Gutschrift )?(.*?) ?(\d{1,3}(?:\.\d{3})*,\d{2}|\d+,\d{2})( · \d{1,2}\.\d{1,2}\.\d{2,4}(?:, ?\d{1,2}:\d{2}(?::\d{2})?)?)?$');
  if m is null then return false; end if;
  amt := replace(replace(m[3], '.', ''), ',', '.')::numeric;
  cand := public.inbox_amounts(o_txt);
  if not (amt = any (cand)) then return false; end if;
  flat := regexp_replace(lower(coalesce(o_txt,'')), '\s+', ' ', 'g');
  beleg := flat ~ '^\s*beleg';
  -- mehrdeutig (mehrere Betragskandidaten) nur zulässig, wenn der Betrag direkt hinter einem Summenwort steht
  if array_length(cand, 1) > 1 and not (flat ~ ('(summe|gesamt|total|zu zahlen|zahlbetrag|betrag)[^0-9]{0,25}' || replace(replace(to_char(amt, 'FM999999990.00'), '.', ','), ',', '[.,]'))) then return false; end if;
  -- Richtung: Gutschrift nur bei eindeutigem Eingangswort (wie in der App), sonst nie
  inc := (not beleg) and flat ~ 'gutschrift|geld erhalten|zahlung erhalten|hat dir .{0,40}gesendet|eingang|überweisung von|erstattung|rückzahlung';
  if (m[1] is not null) <> inc then return false; end if;
  foreach w in array regexp_split_to_array(lower(trim(m[2])), '\s+') loop
    if w = '' or w in ('beleg', 'zahlung') then continue; end if;
    if position(w in lower(o_txt)) = 0 then return false; end if;
  end loop;
  return true;
end $$;

-- Atomare, serverseitig kontrollierte Umwandlung. Liefert genau einen Status, schreibt nie außerhalb dieser Transaktion:
--   converted: neue Zeile mit Herkunft des Originals, Original erledigt (eine Transaktion)
--   retry:     identischer Wiederholungsaufruf, dieselbe Zeile wie zuvor (auch bei gleichzeitigem Aufruf: nach dem Lock erneut gesucht)
--   review:    Umwandlung nicht bindbar -> nichts eingefügt, Original unverändert, Aufrufer prüft manuell
--   conflict:  Original schon mit anderem Text umgewandelt -> nichts eingefügt
--   gone:      Original gehört nicht dem Konto oder existiert nicht -> nichts eingefügt
create or replace function public.inbox_convert(p_user uuid, p_from bigint, p_txt text) returns jsonb
language plpgsql as $$
declare o public.inbox; n public.inbox; t text := left(btrim(coalesce(p_txt, '')), 4000);
begin
  select * into o from public.inbox where id = p_from and user_id = p_user for update;
  if not found then return jsonb_build_object('state', 'gone'); end if;
  select * into n from public.inbox where user_id = p_user and converted_from = p_from;   -- nach dem Lock: gleichzeitiger Retry sieht das Ergebnis
  if found then
    if n.txt = t then return jsonb_build_object('state', 'retry', 'row', to_jsonb(n)); end if;
    return jsonb_build_object('state', 'conflict');
  end if;
  if o.status <> 'offen' then return jsonb_build_object('state', 'gone'); end if;
  if not public.inbox_bound(o.txt, t) then return jsonb_build_object('state', 'review'); end if;
  insert into public.inbox (user_id, txt, source, converted_from) values (p_user, t, o.source, o.id) returning * into n;
  update public.inbox set status = 'erledigt', done_at = now() where id = o.id;
  return jsonb_build_object('state', 'converted', 'row', to_jsonb(n));
end $$;
revoke all on function public.inbox_bound(text, text) from public, anon, authenticated;
grant execute on function public.inbox_bound(text, text) to service_role;
revoke all on function public.inbox_convert(uuid, bigint, text) from public, anon, authenticated;
grant execute on function public.inbox_convert(uuid, bigint, text) to service_role;

-- Widerruf eines Schlüssels je Konto und Eingangsart (p_scope NULL = Bestandsschlüssel). Andere Eingangsarten bleiben gültig.
create or replace function public.siri_key_revoke(p_user uuid, p_scope text) returns integer language plpgsql as $$
declare n integer;
begin
  if p_scope is not null and p_scope not in ('siri','wallet') then raise exception 'bad scope'; end if;
  delete from public.siri_keys where user_id = p_user and coalesce(scope, '') = coalesce(p_scope, '');
  get diagnostics n = row_count; return n;
end $$;
revoke all on function public.siri_key_revoke(uuid, text) from public, anon, authenticated;
grant execute on function public.siri_key_revoke(uuid, text) to service_role;

-- Atomare Rotation eines Kurzbefehl-Schlüssels je Konto und Eingangsart. Andere Eingangsarten und Altschlüssel (scope NULL) bleiben gültig.
create or replace function public.siri_key_set(p_user uuid, p_hash text, p_scope text) returns void language plpgsql as $$
begin
  if p_scope is not null and p_scope not in ('siri','wallet') then raise exception 'bad scope'; end if;
  insert into public.siri_keys (user_id, key_hash, scope) values (p_user, p_hash, p_scope)
  on conflict (user_id, (coalesce(scope, ''))) do update set key_hash = excluded.key_hash;
end $$;
revoke all on function public.siri_key_set(uuid, text, text) from public, anon, authenticated;
grant execute on function public.siri_key_set(uuid, text, text) to service_role;

-- Rollback (Reihenfolge egal, Daten außer den Herkunftsmarken gehen nicht verloren):
--   drop function if exists public.inbox_convert(uuid, bigint, text);
--   drop function if exists public.inbox_bound(text, text);
--   drop function if exists public.siri_key_set(uuid, text, text);
--   drop function if exists public.siri_key_revoke(uuid, text);
--   drop function if exists public.inbox_amounts(text);
--   drop index if exists public.inbox_converted_from_uniq;
--   alter table public.inbox drop column if exists converted_from;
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
