import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {claimV2WebSummonAward} from '../src/neon/v2-web-summon-award.js'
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
