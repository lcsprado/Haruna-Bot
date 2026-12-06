import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {canUseRaidGrant,parseRaidGrant,previewRaidGrant,applyRaidGrant} from '../src/neon/v2-admin-raid-grant.js'
const itemId='raid_v2_machado_querubim',actor='10000000001@s.whatsapp.net',jid='10000000002@s.whatsapp.net'
const key='admin-raid-grant:'+'a'.repeat(64)
const valid={itemId,name:'Jogador Teste'}
function fixture({matches=[{jid,push_name:valid.name}],quantity=0}={}){
 let receipt=null,audits=0
 const db={async query(sql,args){
  if(sql.includes('pg_advisory_xact_lock'))return {rows:[]}
  if(sql.startsWith('SELECT value FROM trevo_settings'))return {rows:receipt?[{value:receipt}]:[]}
  if(sql.startsWith('SELECT jid,push_name FROM users'))return {rows:matches}
  if(sql.startsWith('SELECT id,name FROM items'))return {rows:[{id:itemId,name:'Arma Teste'}]}
  if(sql.startsWith('SELECT quantity FROM inventories'))return {rows:quantity?[{quantity}]:[]}
  if(sql.startsWith('INSERT INTO inventories')){assert.match(sql,/ON CONFLICT\(jid,item_id\) DO NOTHING/);if(quantity)return {rowCount:0};quantity=1;return {rowCount:1}}
  if(sql.startsWith('INSERT INTO transactions')){audits++;return {rowCount:1}}
  if(sql.startsWith('INSERT INTO trevo_settings')){receipt=JSON.parse(args[1]);return {rowCount:1}}
  throw Error(sql)
 }}
 return {db,counts:()=>({quantity,audits}),setQuantity:q=>{quantity=q}}
}
test('Raid admin grant is private, verified owner and V2 only',()=>{
 assert.equal(canUseRaidGrant({enabled:true,isOwner:true,isGroup:false,chat:actor}),true)
 for(const opts of [{enabled:false,isOwner:true,isGroup:false},{enabled:true,isOwner:false,isGroup:false},{enabled:true,isOwner:true,isGroup:true}])assert.equal(canUseRaidGrant({...opts,chat:actor}),false)
 assert.equal(canUseRaidGrant({enabled:true,isOwner:true,isGroup:false,chat:'status@broadcast'}),false)
 assert.deepEqual(parseRaidGrant(itemId+' | Jogador Teste'),valid)
 assert.throws(()=>parseRaidGrant('pecados_lostvayne | Jogador Teste'))
 assert.throws(()=>parseRaidGrant(itemId+' | A | B'))
 const source=readFileSync(new URL('../src/neon/index.js',import.meta.url),'utf8')
 assert.match(source,/if\(flow.stage==='admin_raid_grant_confirm'\)\{[\s\S]*?canUseRaidGrant\(/)
 assert.match(source,/if\(cmd==='dararmaraid'\)\{[\s\S]*?canUseRaidGrant\(/)
})
test('Exact unique verified destination; no ambiguous or opaque account',async()=>{
 for(const matches of [[],[{jid,push_name:valid.name},{jid:actor,push_name:valid.name}],[{jid:'123@lid',push_name:valid.name}]]){
  await assert.rejects(previewRaidGrant(fixture({matches}).db,valid),/única/)
 }
})
test('Grant one missing weapon with audit; repeated receipt cannot add again even after sale',async()=>{
 const f=fixture()
 const quote=await previewRaidGrant(f.db,valid)
 assert.equal(quote.quantity,0)
 const r=await applyRaidGrant(f.db,quote,key,actor)
 assert.equal(r.applied,true);assert.deepEqual(f.counts(),{quantity:1,audits:1})
 f.setQuantity(0)
 assert.equal((await applyRaidGrant(f.db,quote,key,actor)).replayed,true)
 assert.deepEqual(f.counts(),{quantity:0,audits:1})
})
test('Existing item arriving before confirm is not duplicated',async()=>{
 const f=fixture()
 const quote=await previewRaidGrant(f.db,valid)
 f.setQuantity(1)
 assert.equal((await applyRaidGrant(f.db,quote,key,actor)).applied,false)
 assert.deepEqual(f.counts(),{quantity:1,audits:0})
})
test('Wrong recipient or invalid confirmation cannot mutate inventory',async()=>{
 const f=fixture()
 const quote=await previewRaidGrant(f.db,valid)
 await assert.rejects(applyRaidGrant(f.db,{...quote,jid:actor},key,actor),/Destinatário mudou/)
 await assert.rejects(applyRaidGrant(f.db,quote,'bad',actor),/inválida/)
 assert.deepEqual(f.counts(),{quantity:0,audits:0})
})
