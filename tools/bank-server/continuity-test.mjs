import {test} from 'node:test'
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {continuity} from './continuity.mjs'
import bank from '../../js/09b-bank-test.js'
import {profiles} from './adapters.mjs'

const key=randomBytes(32)
const a=bank.fixture('demo-reference','Demo-Markt','4.50')
const paid={id:'apple',source:'applepay',n:'Demo-Markt',a:4.50,t:Date.parse('2026-12-30T23:01Z'),type:'out'}
const review=(rows,ledger=[])=>bank.compareJournal(rows,ledger,'2026-12-30','2027-01-28')
test('restart, competing workers, rotating uid, stable account, owner and bank separation',t=>{
 const dir=mkdtempSync(join(tmpdir(),'ais-test-')),file=join(dir,'scope.db')
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const first=continuity(file,key),scope=first.scope('demo-owner','demo-bank')
 const account=first.account(scope,'demo-account')
 const [row]=first.project(account,[a])
 first.reserve(scope,10)
 first.wait(scope,130)
 first.close()
 assert.throws(()=>continuity(file,randomBytes(32)))
 const second=continuity(file,key),peer=continuity(file,key)
 t.after(()=>{second.close();peer.close()})
 assert.throws(()=>peer.reserve(scope,129))
 for(const db of [peer,second,peer])db.reserve(scope,130)
 assert.throws(()=>second.reserve(scope,86409))
 peer.reserve(scope,86410)
 assert.equal(second.account(scope,'demo-account'),account)
 assert.deepEqual(second.project(account,[a]),[row])
 for(const alt of [second.account(scope,'different'),second.account(second.scope('other','demo-bank'),'demo-account'),second.account(second.scope('demo-owner','other'),'demo-account')]){
   assert.notEqual(second.project(alt,[a])[0].entry_reference,row.entry_reference)
 }
 assert.throws(()=>second.account(scope,''))
 const bytes=readFileSync(file)
 for(const token of ['demo-reference','Demo-Markt','demo-owner','demo-account','demo-bank','4.50'])assert.ok(!bytes.includes(token))
})
test('retry and overlap replace a snapshot, Apple Pay visible once, no journal writes',()=>{
 const db=continuity(':memory:',key)
 try{
   const ledger=Object.freeze([Object.freeze(paid)])
   const rows=db.project('demo',[a,a,{...a,status:'PDNG'}])
   assert.deepEqual(review(rows,ledger).map(r=>r.result),['Passende Buchung'])
   assert.deepEqual(review(rows,ledger),review(rows.reverse(),ledger))
   const twins=db.project('demo',[a,{...a,entry_reference:'other'}])
   assert.deepEqual(review(twins,ledger).map(x=>x.result),['Zuordnung prüfen','Zuordnung prüfen'])
   assert.equal(review(db.project('demo',[{...a,creditor:{name:'changed'}}]))[0].result,'Geändert · prüfen')
   assert.equal(review(db.project('demo',[a]))[0].result,'Geändert · prüfen')
   assert.equal(review(db.project('demo',[{...a,status:'CNCL'}]))[0].result,'Storniert oder abgelehnt')
   assert.equal(review([{...a,entry_reference:undefined}])[0].result,'Prüfen')
   assert.equal(ledger.length,1)
 }finally{db.close()}
})
test('sparse profile never claims an identity',()=>{
 const sparse={transaction_amount:a.transaction_amount,booking_date:a.transaction_date}
 const entries=profiles.sparse.project([sparse,sparse],'2026-12-30','2027-01-28')
 assert.deepEqual(entries.map(e=>e.result),['Manuell prüfen','Manuell prüfen'])
})
