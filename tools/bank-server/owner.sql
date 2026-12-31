-- Isolated PGlite schema only. No Supabase migration.
create role bank_worker nologin nobypassrls;
create table bank_consent (
 owner_id uuid primary key,
 sid uuid not null,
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
 using (owner_id=nullif(current_setting('bank.owner',true),'')::uuid
    and sid=nullif(current_setting('bank.sid',true),'')::uuid)
 with check (owner_id=nullif(current_setting('bank.owner',true),'')::uuid
    and sid=nullif(current_setting('bank.sid',true),'')::uuid);
