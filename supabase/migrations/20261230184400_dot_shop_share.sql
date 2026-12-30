-- Optional, separate shopping-list mirror with its own revocable access token for an external assistant. No migration of existing encrypted data.
-- Apply only after review/approval; no rows are created by this migration.
begin;
create function public.dot_shop_valid_items(p_items jsonb) returns boolean language plpgsql immutable security invoker set search_path = '' as $$
declare x jsonb; seen text[] := '{}';
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > 500 then return false; end if;
  for x in select value from jsonb_array_elements(p_items) loop
    if jsonb_typeof(x) <> 'object' or not (x ?& array['id','name','quantity','done']) or (x - array['id','name','quantity','done']) <> '{}'::jsonb then return false; end if;
    if jsonb_typeof(x->'id') <> 'string' or length(x->>'id') not between 1 and 100 or (x->>'id') = any(seen)
      or jsonb_typeof(x->'name') <> 'string' or length(btrim(x->>'name')) not between 1 and 200
      or jsonb_typeof(x->'quantity') <> 'number' or jsonb_typeof(x->'done') <> 'boolean' then return false; end if;
    if (x->>'quantity')::numeric not between 1 and 9999 or trunc((x->>'quantity')::numeric) <> (x->>'quantity')::numeric then return false; end if;
    seen := array_append(seen,x->>'id');
  end loop;
  return true;
exception when others then return false;
end $$;
revoke all on function public.dot_shop_valid_items(jsonb) from public, anon;
grant execute on function public.dot_shop_valid_items(jsonb) to authenticated, service_role;
create table public.dot_shop_share (
  user_id uuid primary key references auth.users(id) on delete cascade,
  grant_id uuid not null default gen_random_uuid(),
  items jsonb not null default '[]'::jsonb check (public.dot_shop_valid_items(items)),
  source_rev bigint not null check (source_rev >= 0),
  updated_at timestamptz not null default now(),
  unique(user_id,grant_id)
);
create table public.dot_shop_commands (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  grant_id uuid not null,
  item_id text not null check (length(item_id) between 1 and 100),
  op text not null check(op in ('set_done','set_quantity','remove')),
  done boolean,
  quantity integer,
  queue_no bigint generated always as identity,
  created_at timestamptz not null default now(),
  status text not null default 'pending' check(status in ('pending','applied','missing')),
  completed_at timestamptz,
  foreign key(user_id,grant_id) references public.dot_shop_share(user_id,grant_id) on delete cascade,
  check((op='set_done' and done is not null and quantity is null) or
        (op='set_quantity' and done is null and quantity between 1 and 9999 and quantity is not null) or
        (op='remove' and done is null and quantity is null))
);
create table public.dot_shop_token (
  user_id uuid not null,
  grant_id uuid not null,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  primary key(user_id,grant_id),
  foreign key(user_id,grant_id) references public.dot_shop_share(user_id,grant_id) on delete cascade
);
create index dot_shop_commands_pending on public.dot_shop_commands(user_id,grant_id,queue_no) where status='pending';
alter table public.dot_shop_share enable row level security;
alter table public.dot_shop_commands enable row level security;
alter table public.dot_shop_token enable row level security;
revoke all on public.dot_shop_share, public.dot_shop_commands, public.dot_shop_token from public, anon, authenticated;
grant select, insert, delete on public.dot_shop_share to authenticated;
grant update(items,source_rev,updated_at) on public.dot_shop_share to authenticated;
grant select on public.dot_shop_commands to authenticated;
grant select, insert, delete on public.dot_shop_token to authenticated;
grant update(status,completed_at) on public.dot_shop_commands to authenticated;
create policy dot_shop_token_own_select on public.dot_shop_token for select to authenticated using ((select auth.uid())=user_id);
create policy dot_shop_token_own_insert on public.dot_shop_token for insert to authenticated with check ((select auth.uid())=user_id);
create policy dot_shop_token_own_delete on public.dot_shop_token for delete to authenticated using ((select auth.uid())=user_id);
-- Nur die Edge Function shop-assistant (service_role) darf: Token prüfen, Liste lesen, Befehle anlegen. Der Assistent selbst bekommt nie diesen Schlüssel.
grant select on public.dot_shop_share to service_role;
revoke insert on public.dot_shop_commands from service_role;
grant select on public.dot_shop_commands to service_role;
grant select on public.dot_shop_token to service_role;
grant update(last_used_at) on public.dot_shop_token to service_role;
create policy dot_shop_share_own_select on public.dot_shop_share for select to authenticated using ((select auth.uid())=user_id);
create policy dot_shop_share_own_insert on public.dot_shop_share for insert to authenticated with check ((select auth.uid())=user_id);
create policy dot_shop_share_own_update on public.dot_shop_share for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy dot_shop_share_own_delete on public.dot_shop_share for delete to authenticated using ((select auth.uid())=user_id);
create policy dot_shop_commands_own_select on public.dot_shop_commands for select to authenticated using ((select auth.uid())=user_id);
create policy dot_shop_commands_own_update on public.dot_shop_commands for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
-- Neuer Zugangsschlüssel (der alte wird ungültig). Nur der Hash liegt auf dem Server.
create function public.dot_shop_rotate_token(p_grant uuid, p_token_hash text) returns boolean
language plpgsql security invoker set search_path = '' as $$
declare u uuid := auth.uid(); n integer;
begin
  if u is null or p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$' then raise exception 'invalid token'; end if;
  if not exists(select 1 from public.dot_shop_share where user_id=u and grant_id=p_grant) then return false; end if;
  delete from public.dot_shop_token where user_id=u and grant_id=p_grant;
  insert into public.dot_shop_token(user_id,grant_id,token_hash) values(u,p_grant,p_token_hash);
  return true;
end $$;
-- Require the encrypted Sync revision to match. Do not query or expose ciphertext.
create function public.dot_shop_enable(p_items jsonb, p_source_rev bigint, p_token_hash text) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare u uuid := auth.uid(); g uuid; actual bigint;
begin
  if u is null or not public.dot_shop_valid_items(p_items) then raise exception 'invalid shopping list'; end if;
  select rev into actual from public.cashflow where user_id=u for share;
  if actual is null or actual <> p_source_rev then raise exception 'stale sync revision'; end if;
  if p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$' then raise exception 'invalid token'; end if;
  insert into public.dot_shop_share(user_id,items,source_rev) values(u,p_items,p_source_rev) on conflict(user_id) do nothing;
  select grant_id into g from public.dot_shop_share where user_id=u;
  insert into public.dot_shop_token(user_id,grant_id,token_hash) values(u,g,p_token_hash) on conflict(user_id,grant_id) do nothing;
  return g;
end $$;
create function public.dot_shop_publish(p_grant uuid,p_items jsonb,p_source_rev bigint,p_receipts jsonb default '[]'::jsonb) returns boolean
language plpgsql security invoker set search_path = '' as $$
declare u uuid := auth.uid(); actual bigint; affected integer; r jsonb;
begin
  if u is null or not public.dot_shop_valid_items(p_items) or jsonb_typeof(p_receipts) <> 'array' or jsonb_array_length(p_receipts)>500 then raise exception 'invalid shopping list'; end if;
  select rev into actual from public.cashflow where user_id=u for share;
  if actual is null or actual <> p_source_rev then return false; end if;
  update public.dot_shop_share set items=p_items,source_rev=p_source_rev,updated_at=now()
    where user_id=u and grant_id=p_grant and source_rev<=p_source_rev;
  get diagnostics affected = row_count;
  if affected<>1 then return false; end if;
  for r in select value from jsonb_array_elements(p_receipts) loop
    if (r->>'status') not in ('applied','missing') then raise exception 'invalid receipt'; end if;
    update public.dot_shop_commands set status=r->>'status',completed_at=now()
      where user_id=u and grant_id=p_grant and id=(r->>'id')::uuid and status='pending';
  end loop;
  return true;
end $$;
revoke all on function public.dot_shop_enable(jsonb,bigint,text), public.dot_shop_publish(uuid,jsonb,bigint,jsonb), public.dot_shop_rotate_token(uuid,text) from public, anon;
grant execute on function public.dot_shop_enable(jsonb,bigint,text), public.dot_shop_publish(uuid,jsonb,bigint,jsonb), public.dot_shop_rotate_token(uuid,text) to authenticated;
-- Only the Edge Function can enqueue. Serialize writers on the same grant.
create function public.dot_shop_enqueue(p_hash text, p_grant uuid, p_command jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  u uuid;
  item text := p_command->>'item_id';
  action_name text := p_command->>'op';
  checked_value boolean := (p_command->>'done')::boolean;
  amount integer := (p_command->>'quantity')::integer;
  previous public.dot_shop_commands%rowtype;
  new_id uuid;
begin
  select user_id into u from public.dot_shop_token
    where grant_id=p_grant and token_hash=p_hash for update;
  if not found then return '{"error":"inactive"}'::jsonb; end if;

  -- Only the latest pending value of this field can be a duplicate.
  select * into previous from public.dot_shop_commands
    where user_id=u and grant_id=p_grant and status='pending'
      and item_id=item and op=action_name
    order by queue_no desc limit 1;
  if found and previous.done is not distinct from checked_value
      and previous.quantity is not distinct from amount then
    return jsonb_build_object('id',previous.id,'doppelt',true);
  end if;
  if (select count(*) from public.dot_shop_commands
      where user_id=u and grant_id=p_grant and status='pending') >= 50 then
    return '{"error":"full"}'::jsonb;
  end if;
  insert into public.dot_shop_commands(user_id,grant_id,item_id,op,done,quantity)
    values(u,p_grant,item,action_name,checked_value,amount) returning id into new_id;
  return jsonb_build_object('id',new_id);
end $$;
revoke all on function public.dot_shop_enqueue(text,uuid,jsonb) from public, anon, authenticated;
grant execute on function public.dot_shop_enqueue(text,uuid,jsonb) to service_role;
commit;
