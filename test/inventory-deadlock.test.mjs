import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInventoryTransaction} from '../src/neon/inventory-transaction.js'
const deadlock=()=>Object.assign(new Error('deadlock detected'),{code:'40P01'})
function fakePool({rollbackFails=false}={}){
 const log=[]
 let committed=0
 return {log,get committed(){return committed},async connect(){
   let pending=0
   return {async query(sql,args){
     log.push(sql)
     if(sql.startsWith('SELECT jid')){assert.deepEqual(args,['player']);return {rowCount:1}}
     if(sql==='credit')pending++
     if(sql==='COMMIT'){committed+=pending;pending=0}
     if(sql==='ROLLBACK'){pending=0;if(rollbackFails)throw deadlock()}
     return {rowCount:1}
   },release(error){log.push(error?'discard':'release')}}
 }}
}
const opts={sleep:async()=>{},random:()=>0,onRetry:()=>{}}
test('player lock precedes mutations; one commit after confirmed deadlock rollback',async()=>{
 const pool=fakePool();let runs=0
 const result=await runInventoryTransaction(pool,'player',async c=>{
   await c.query('credit')
   if(++runs===1)throw deadlock()
   return 'ok'
 },opts)
 assert.equal(result,'ok');assert.equal(pool.committed,1)
 assert.deepEqual(pool.log,['BEGIN','SELECT jid FROM users WHERE jid=$1 FOR UPDATE','credit','ROLLBACK','release','BEGIN','SELECT jid FROM users WHERE jid=$1 FOR UPDATE','credit','COMMIT','release'])
})
test('ordinary errors are not retried; failed rollback is not replayed',async()=>{
 for(const bad of [false,true]){
   const pool=fakePool({rollbackFails:bad});let runs=0
   await assert.rejects(runInventoryTransaction(pool,'player',async c=>{
     runs++;await c.query('credit');throw bad?deadlock():new Error('insufficient')
   },opts))
   assert.equal(runs,1);assert.equal(pool.committed,0)
   assert.equal(pool.log.at(-1),bad?'discard':'release')
 }
})
test('persistent deadlock is bounded and never commits',async()=>{
 const pool=fakePool();let runs=0
 await assert.rejects(runInventoryTransaction(pool,'player',async()=>{runs++;throw deadlock()},{...opts,maxRetries:2}),{code:'40P01'})
 assert.equal(runs,3);assert.equal(pool.committed,0)
})
test('shared WA/Web box and sale services use the same transaction boundary',()=>{
 const src=readFileSync(new URL('../src/neon/db.js',import.meta.url),'utf8')
 for(const name of ['openLootBoxes','sellItem','sellItemsBatch']){
  const start=src.indexOf('export async function '+name+'(')
  const end=src.indexOf('\nexport async function ',start+1)
  assert.ok(start>=0,name)
  assert.match(src.slice(start,end),/return runInventoryTransaction\(db,jid,async client=>\{/)
 }
})

test('WhatsApp e Web enviam confirmação total explícita e chave de operação',()=>{
 const wa=readFileSync(new URL('../src/neon/index.js',import.meta.url),'utf8')
 const api=readFileSync(new URL('../src/neon/web-api.js',import.meta.url),'utf8')
 const web=readFileSync(new URL('../web/app.js',import.meta.url),'utf8')
 assert.match(wa,/inventory_box_all_confirm[^\n]+requestKey:crypto\.randomUUID\(\)/)
 assert.match(wa,/openLootBoxes\(sender,flow\.data\.boxId[^\n]+\{allRequestKey\}\)/)
 assert.match(api,/if\(body\.all===true\)/)
 assert.match(api,/\{allRequestKey:body\.requestKey\}/)
 assert.match(web,/all:true,requestKey:crypto\.randomUUID\(\)/)
 assert.match(web,/openLootBoxUI\(x\.dataset\.boxOpenAll,Number\(x\.dataset\.boxQty\|\|1\),true\)/)
})
