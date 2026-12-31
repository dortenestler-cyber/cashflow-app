-- Isolated PGlite schema only. No Supabase migration.
create role bank_worker nologin nobypassrls;
create table bank_consent (
 owner_id uuid primary key,
 sid uuid not null,
 generation uuid not null default gen_random_uuid(),
 reserved uuid, authorization_id uuid, psu_hash text, bank_name text, requested_until bigint,
 state uuid unique,
 expires bigint not null,
 account_id uuid,
 provider_session uuid,
 blocked boolean not null default false,
 check ((state is not null and account_id is null and provider_session is null)
     or (state is null and account_id is not null and provider_session is not null))
);
alter table bank_consent enable row level security;
alter table bank_consent force row level security;
revoke all on bank_consent from public;
grant select,insert,update,delete on bank_consent to bank_worker;
create policy scoped on bank_consent for all to bank_worker
 using (owner_id=nullif(current_setting('bank.owner',true),'')::uuid)
 with check (owner_id=nullif(current_setting('bank.owner',true),'')::uuid);

create table cleanup(owner_id uuid not null, handle uuid primary key);
-- Keyed by owner and bank, not by provider account id: the id may change with every new session.
create table quota(owner_id uuid not null, bank text not null,
 hits bigint[] not null default '{}', retry bigint not null default 0,
 primary key(owner_id,bank));
do $$declare t text;begin
 foreach t in array array['cleanup','quota'] loop
 execute format('alter table %I enable row level security',t);
 execute format('alter table %I force row level security',t);
 execute format('grant select,insert,update,delete on %I to bank_worker',t);
 execute format('create policy scoped on %I to bank_worker using(owner_id=current_setting(''bank.owner'')::uuid) with check(owner_id=current_setting(''bank.owner'')::uuid)',t);
 end loop;
end$$;
