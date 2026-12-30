// Functional queue fixture only. No real users, authentication or network.
import assert from 'node:assert/strict';
import { fileURLToPath } from "node:url";
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
const migration = await readFile(new URL('../supabase/migrations/20261230184400_dot_shop_share.sql',import.meta.url),'utf8');
export async function checkQueue(db) {
  const grant = '00000000-0000-4000-8000-000000000001';
  await db.exec(`
    create table dot_shop_token(user_id uuid,grant_id uuid,token_hash text);
    insert into dot_shop_token values(gen_random_uuid(),'${grant}','placeholder');
    create table dot_shop_share(user_id uuid,grant_id uuid,unique(user_id,grant_id));
    insert into dot_shop_share select user_id,grant_id from dot_shop_token;
    ${migration.slice(migration.indexOf('create table public.dot_shop_commands'),migration.indexOf('create table public.dot_shop_token'))}
    ${migration.slice(migration.indexOf('create function public.dot_shop_enqueue'),migration.indexOf('revoke all on function public.dot_shop_enqueue'))}
  `);
  const send = async value => (await db.query(
    "select dot_shop_enqueue('placeholder',$1,$2::jsonb) as result",
    [grant,JSON.stringify({item_id:'pear',...(typeof value==='boolean'?
      {op:'set_done',done:value}:{op:'set_quantity',quantity:value})})])).rows[0].result;
  const first=await send(true);
  await send(false);
  const last=await send(true);
  assert.notEqual(last.id,first.id);
  assert.equal((await send(true)).id,last.id);
  assert.deepEqual((await db.query('select done from dot_shop_commands order by queue_no')).rows.map(r=>r.done),[true,false,true]);
  await send(2);await send(1);await send(2);
  const repeats=await Promise.all(Array.from({length:8},()=>send(2)));
  assert.ok(repeats.every(r=>r.doppelt));
  for(let i=3;i<=45;i++)await send(i);
  const results=await Promise.all([send(46),send(47),send(48)]);
  assert.equal(results.filter(r=>r.error==='full').length,2);
  assert.equal((await db.query('select count(*)::int as n from dot_shop_commands')).rows[0].n,50);
  console.log('Queue OK: order, retries, quantity, capacity');
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const db=new PGlite();
  try{await checkQueue(db)}finally{await db.close()}
}
