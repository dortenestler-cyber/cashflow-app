// Run with @electric-sql/pglite installed. Uses isolated in-memory PostgreSQL only.
import { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const db=new PGlite();let n=0;const ck=(x,msg)=>{assert.ok(x,msg);n++};
const A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222';
await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;grant usage on schema auth to authenticated,anon,service_role;grant execute on function auth.uid() to authenticated,anon,service_role;insert into auth.users values('${A}'),('${B}');create table public.cashflow(user_id uuid primary key,rev bigint);insert into public.cashflow values('${A}',7),('${B}',9);alter table public.cashflow enable row level security;grant select,update on public.cashflow to authenticated;create policy own on public.cashflow to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());`);
await db.exec(await readFile(new URL('../supabase/migrations/20261230184400_dot_shop_share.sql',import.meta.url),'utf8'));
const q=async(s,p=[])=> (await db.query(s,p)).rows;
async function role(r,u=''){await db.exec(`reset role;set role ${r};select set_config('request.jwt.claim.sub','${u}',false);`)}
const items=[{id:'milk',name:'Hafermilch',quantity:1,done:false}];
ck((await q('select count(*)::int as n from public.dot_shop_share'))[0].n===0,'migration creates no share');
await role('authenticated',A);let g=(await q('select public.dot_shop_enable($1::jsonb,7,$2) as g',[JSON.stringify(items),'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa']))[0].g;
ck(!!g,'opt-in creates grant');ck((await q('select items from public.dot_shop_share'))[0].items[0].name==='Hafermilch','only test list exposed');
await assert.rejects(()=>q('select public.dot_shop_enable($1::jsonb,7,$2)',[JSON.stringify([{...items[0],price:99}]),'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc']));n++;
await role('authenticated',B);ck((await q('select count(*)::int as n from public.dot_shop_share'))[0].n===0,'different user cannot read');
ck((await q('delete from public.dot_shop_share where grant_id=$1 returning grant_id',[g])).length===0,'different user cannot revoke');
await role('anon');await assert.rejects(()=>q('select * from public.dot_shop_share'));n++;await assert.rejects(()=>q('select public.dot_shop_enable($1::jsonb,7,$2)',[JSON.stringify(items),'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc']));n++;
await role('service_role');const cmd=(await q('insert into public.dot_shop_commands(user_id,grant_id,item_id,op,done) values($1,$2,$3,\'set_done\',true) returning id',[A,g,'milk']))[0].id;
await role('authenticated',B);ck((await q('select count(*)::int n from public.dot_shop_commands'))[0].n===0,'different user cannot read commands');await role('authenticated',A);
const updated=[{...items[0],done:true}],rec=[{id:cmd,status:'applied'}];
ck((await q('select public.dot_shop_publish($1,$2::jsonb,6,$3::jsonb) as ok',[g,JSON.stringify(updated),JSON.stringify(rec)]))[0].ok===false,'stale revision rejected');
ck((await q('select status from public.dot_shop_commands'))[0].status==='pending','stale update does not ack');
ck((await q('select public.dot_shop_publish($1,$2::jsonb,7,$3::jsonb) as ok',[g,JSON.stringify(updated),JSON.stringify(rec)]))[0].ok===true,'current revision publishes');
ck((await q('select status from public.dot_shop_commands'))[0].status==='applied','receipt acknowledged');ck((await q('select items from public.dot_shop_share'))[0].items[0].done===true,'checked state published');
await q('delete from public.dot_shop_share where grant_id=$1',[g]);ck((await q('select count(*)::int n from public.dot_shop_commands'))[0].n===0,'revoke cascades');
let g2=(await q('select public.dot_shop_enable($1::jsonb,7,$2) as g',[JSON.stringify(items),'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa']))[0].g;ck(g2!==g,'new consent uses fresh grant');ck((await q('select public.dot_shop_publish($1,$2::jsonb,7,$3::jsonb) as ok',[g,JSON.stringify(updated),'[]']))[0].ok===false,'revoked grant cannot publish');

// Zugangsschlüssel: nur Hash, Rotation, Service-Rolle begrenzt
await role('authenticated',A);
await assert.rejects(()=>q("select public.dot_shop_enable($1::jsonb,7,'nicht-hex')",[JSON.stringify(items)]));n++;
const g3=(await q('select grant_id g from public.dot_shop_share'))[0].g;
ck((await q('select public.dot_shop_rotate_token($1,$2) as ok',[g3,'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb']))[0].ok===true,'rotate ok');
ck((await q('select count(*)::int n from public.dot_shop_token'))[0].n===1,'old token replaced');
await role('authenticated',B);ck((await q('select public.dot_shop_rotate_token($1,$2) as ok',[g3,'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc']))[0].ok===false,'other user cannot rotate');
await role('service_role');
ck((await q('select token_hash from public.dot_shop_token'))[0].token_hash==='bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb','service role reads hash');
await assert.rejects(()=>q('delete from public.dot_shop_share'));n++;
await assert.rejects(()=>q('update public.dot_shop_share set items=$1::jsonb',['[]']));n++;
await assert.rejects(()=>q('select * from public.cashflow'));n++;
await role('anon');await assert.rejects(()=>q('select * from public.dot_shop_token'));n++;
await role('authenticated',A);await q('delete from public.dot_shop_share');ck((await q('select count(*)::int n from public.dot_shop_token'))[0].n===0,'revoke removes token');
await db.close();console.log(`dot-shop SQL: ${n} checks passed`);
