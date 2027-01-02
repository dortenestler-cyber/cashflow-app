// Synthetic single-host store. No provider credentials, raw identifiers or journal rows.
import {DatabaseSync} from 'node:sqlite'
import {createHmac} from 'node:crypto'

export function continuity(file,key){
 if(!Buffer.isBuffer(key)||key.length!==32)throw Error('configuration')
 const mac=(...parts)=>createHmac('sha256',key).update(JSON.stringify(parts)).digest('hex')
 const db=new DatabaseSync(file)
 db.exec(`pragma busy_timeout=1000;
 create table if not exists metadata(k primary key);
 create table if not exists limits(scope primary key,retry integer default 0);
 create table if not exists hits(scope,at integer);
 create table if not exists refs(ref primary key,stamp,changed integer default 0);`)
 function atomic(fn){
   db.exec('begin immediate')
   try{const value=fn();db.exec('commit');return value}
   catch{db.exec('rollback');throw Error('unavailable')}
 }
 try{atomic(()=>{
   const k=mac('version-1')
   if(!db.prepare('select k from metadata').get())db.prepare('insert into metadata values(?)').run(k)
   if(!db.prepare('select k from metadata where k=?').get(k))throw Error()
 })}catch{db.close();throw Error('configuration')}
 return {
   close:()=>db.close(),
   scope:(owner,bank)=>mac('quota',owner,bank),
   account:(scope,hash)=>{
     if(typeof hash!=='string'||!hash.trim()||hash.length>256)throw Error('identity')
     return mac('account',scope,hash)
   },
   reserve:(scope,now)=>atomic(()=>{
     db.prepare('delete from hits where scope=? and at<=?').run(scope,now-86400)
     if(db.prepare('select count(*) n from hits where scope=?').get(scope).n>=4||
        db.prepare('select retry from limits where scope=?').get(scope)?.retry>now)throw Error()
     db.prepare('insert into hits values(?,?)').run(scope,now)
   }),
   wait:(scope,until)=>db.prepare('insert into limits values(?,?) on conflict(scope) do update set retry=max(retry,excluded.retry)').run(scope,until),
   project:(account,items)=>atomic(()=>{
     const result=items.map(item=>{
       const id=item.entry_reference
       if(!id?.trim())return item
       const ref=mac('ref',account,id)
       if(['BOOK','CNCL','RJCT'].includes(item.status)){
         const stamp=mac('version',ref,{...item,entry_reference:undefined})
         db.prepare('insert into refs(ref,stamp) values(?,?) on conflict(ref) do update set changed=1 where stamp<>excluded.stamp').run(ref,stamp)
       }
       return {...item,entry_reference:ref}
     })
     return result.map(item=>item.entry_reference&&db.prepare('select changed from refs where ref=?').get(item.entry_reference)?.changed?
       {...item,reviewChange:true}:item)
   })
 }
}
