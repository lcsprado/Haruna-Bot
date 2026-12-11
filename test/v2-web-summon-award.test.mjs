import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {claimV2WebSummonAward,authorizeV2WebSummonAward} from '../src/neon/v2-web-summon-award.js'
const altar={materialId:'fragmento_caos',pets:[{species:'quimera_rubra',chance:5},{species:'fera_caos',chance:95}]}
const args={enabled:true,source:'web',jid:'a',altar}
test('only the authorized Web account and Chaos altar can consume the receipt',async()=>{
 const db={query(){throw Error('unexpected query')}}
 for(const x of [{...args,enabled:false},{...args,source:'native'},{...args,altar:{...altar,materialId:'outro'}},{...args,altar:{...altar,pets:[]}}])assert.equal(await claimV2WebSummonAward(db,x),null)
 const call=await claimV2WebSummonAward({query:async(sql,params)=>{assert.match(sql,/state'='pending'/);assert.equal(params[0],'v2_web_summon_award:a:fragmento_caos');return {rowCount:1}}},args)
 assert.equal(call,'quimera_rubra')
 assert.equal(altar.pets[0].chance,5)
 const api=readFileSync(new URL('../src/neon/web-api.js',import.meta.url),'utf8')
 assert.match(api,/case 'pet.summon': return summonLegendaryPetWeb\(jid,/)
 const dbsrc=readFileSync(new URL('../src/neon/db.js',import.meta.url),'utf8')
 assert.ok(dbsrc.indexOf('if(missing)await client.query')<dbsrc.indexOf('const webAwardSpecies=await claimV2WebSummonAward'))
 assert.match(dbsrc,/summonLegendaryPetTx\(client,jid,altar,\{source:'web'\}\)/)
})
test('PostgreSQL: transactional one-time receipt, rollback and concurrent Web attempts',{skip:process.env.ALPHA_WEB_SUMMON_PG_TEST!=='1'},async()=>{
 const url=new URL(process.env.DATABASE_URL)
 assert.equal(url.hostname,'127.0.0.1');assert.equal(url.port,'5432');assert.equal(url.pathname,'/alpha_web_summon_ci');assert.equal(url.username,'alpha_ci');assert.equal(url.search,'')
 const {Pool}=await import('pg');const db=new Pool({connectionString:url.toString()})
 try{
  await db.query("CREATE TABLE trevo_settings(key text PRIMARY KEY,value jsonb,updated_at bigint);CREATE TABLE inventory(jid text PRIMARY KEY,qty integer);INSERT INTO inventory VALUES('a',300),('b',300)")
  await db.query('INSERT INTO trevo_settings VALUES($1,$2::jsonb,0)',['v2_web_summon_award:a:fragmento_caos',JSON.stringify({state:'pending',species:'quimera_rubra',source:'web'})])
  const tx=async(a,fail=false)=>{const c=await db.connect();try{await c.query('BEGIN');await c.query('UPDATE inventory SET qty=qty-100 WHERE jid=$1',[a.jid]);const result=await claimV2WebSummonAward(c,a);if(fail)throw Error('rollback');await c.query('COMMIT');return result}catch(e){await c.query('ROLLBACK');throw e}finally{c.release()}}
  assert.equal(await tx({...args,jid:'b'}),null)
  assert.equal(await tx({...args,source:'native'}),null)
  await assert.rejects(tx(args,true),/rollback/)
  const results=await Promise.all([tx(args),tx(args)])
  assert.equal(results.filter(x=>x==='quimera_rubra').length,1)
  const row=(await db.query('SELECT value FROM trevo_settings')).rows[0].value
  assert.equal(row.state,'consumed')
  assert.equal(Number((await db.query("SELECT qty FROM inventory WHERE jid='a'")).rows[0].qty),0)
 }finally{await db.end()}
})

test('owner authorization rejects group, other accounts and non-owner before database access',async()=>{
 const db={connect(){throw Error('database accessed')}}
 const actor='10000000001@s.whatsapp.net'
 const valid={enabled:true,ctx:{actor,isOwner:true,isGroup:false},target:actor}
 for(const x of [{...valid,enabled:false},{...valid,ctx:{...valid.ctx,isGroup:true}},{...valid,ctx:{...valid.ctx,isOwner:false}},{...valid,target:'10000000002@s.whatsapp.net'}])await assert.rejects(authorizeV2WebSummonAward(db,x),/proprietário/)
})
test('PostgreSQL: private owner authorizes once, with no fragment debit, and cannot rearm',{skip:process.env.ALPHA_WEB_SUMMON_PG_TEST!=='1'},async()=>{
 const url=new URL(process.env.DATABASE_URL)
 assert.equal(url.hostname,'127.0.0.1');assert.equal(url.pathname,'/alpha_web_summon_ci');assert.equal(url.username,'alpha_ci')
 const {Pool}=await import('pg');const db=new Pool({connectionString:url.toString(),options:'-c search_path=owner_award_test'})
 const actor='10000000001@s.whatsapp.net'
 try{
  await db.query('CREATE SCHEMA owner_award_test')
  await db.query("CREATE TABLE users(jid text PRIMARY KEY,level integer,banned boolean DEFAULT false);CREATE TABLE stats(jid text PRIMARY KEY,class_applied boolean);CREATE TABLE trevo_settings(key text PRIMARY KEY,value jsonb,updated_at bigint);CREATE TABLE transactions(from_jid text,to_jid text,amount bigint,type text,note text);CREATE TABLE inventories(jid text,item_id text,quantity integer);CREATE TABLE pet_collection(jid text,species text)")
  await db.query('INSERT INTO users VALUES($1,60,false)',[actor])
  await db.query('INSERT INTO stats VALUES($1,true)',[actor])
  await db.query("INSERT INTO transactions VALUES('system',$1,0,'minigame','raid_60')",[actor])
  await db.query("INSERT INTO inventories VALUES($1,'fragmento_caos',100)",[actor])
  const options={enabled:true,ctx:{actor,isOwner:true,isGroup:false},target:actor}
  const r=await Promise.all([authorizeV2WebSummonAward(db,options),authorizeV2WebSummonAward(db,options)])
  assert.equal(r.filter(x=>!x.existing).length,1)
  assert.equal((await db.query('SELECT quantity FROM inventories')).rows[0].quantity,100)
  assert.equal((await db.query('SELECT count(*)::int n FROM pet_collection')).rows[0].n,0)
  assert.equal(await claimV2WebSummonAward(db,{...args,jid:actor}),'quimera_rubra')
  assert.equal((await authorizeV2WebSummonAward(db,options)).state,'consumed')
  assert.equal(await claimV2WebSummonAward(db,{...args,jid:actor}),null)
 }finally{await db.end()}
})
