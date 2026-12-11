import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {createV2AdminGeneral} from '../src/neon/admin-v2-general.js'
import {createAdminV2Menu} from '../src/neon/admin-v2-menu.js'
const actor='10000000001@s.whatsapp.net',target='10000000002@s.whatsapp.net',ctx={actor,isOwner:true,isGroup:false}
test('general operations reject unauthorized callers before DB access',async()=>{
 const db={query(){throw Error('database accessed')},connect(){throw Error('database accessed')}}
 const ops=createV2AdminGeneral({db,enabled:()=>true})
 for(const c of [{...ctx,isOwner:false},{...ctx,isGroup:true}]){
  await assert.rejects(ops.missions(c,target),/proprietário/)
  await assert.rejects(ops.inventory(c,target),/proprietário/)
  await assert.rejects(ops.audit(c,target),/proprietário/)
  await assert.rejects(ops.completeMission(c,target,{},randomUUID()),/proprietário/)
 }
})
test('menu previews and confirms specific mission, no automatic write',async()=>{
 let flow,applied=0;const messages=[]
 const row={mission_type:'work',title:'Expediente',progress:5,target:6,claimed:false}
 const ops={missions:async()=>({today:'2026-12-10',rows:[row]}),completeMission:async(c,t,e,k)=>{assert.equal(t,target);assert.equal(e.progress,5);assert.equal(e.target,6);assert.ok(k);applied++;return {before:5,after:6}}}
 const menu=createAdminV2Menu({ops,ctx,setFlow:(stage,data)=>flow={stage,data},clearFlow:()=>flow=null,reply:async m=>messages.push(m)})
 await menu.missions(target);await menu.handle(flow,'1');assert.equal(applied,0)
 await menu.handle(flow,'2');assert.equal(applied,0)
 await menu.handle(flow,'1');await menu.handle(flow,'1');assert.equal(applied,1)
 assert.match(messages.at(-1),/5 → 6/)
})
test('PostgreSQL: specific mission, concurrent receipt, no claim or other player change',{skip:process.env.ALPHA_WEB_SUMMON_PG_TEST!=='1'},async()=>{
 const url=new URL(process.env.DATABASE_URL);assert.equal(url.hostname,'127.0.0.1');assert.equal(url.pathname,'/alpha_web_summon_ci');assert.equal(url.username,'alpha_ci')
 const {Pool}=await import('pg');const db=new Pool({connectionString:url.toString(),options:'-c search_path=admin_general_test'})
 try{
  await db.query('CREATE SCHEMA admin_general_test')
  await db.query("CREATE TABLE users(jid text PRIMARY KEY,banned boolean DEFAULT false);CREATE TABLE stats(jid text PRIMARY KEY,class_applied boolean);CREATE TABLE daily_missions(jid text,day_key text,mission_type text,title text,progress int,target int,claimed boolean,PRIMARY KEY(jid,day_key,mission_type));CREATE TABLE daily_reward_claims(jid text,day_key text,reward_type text);CREATE TABLE trevo_settings(key text PRIMARY KEY,value jsonb,updated_at bigint);CREATE TABLE transactions(from_jid text,to_jid text,amount bigint,type text,note text);")
  const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())
  await db.query('INSERT INTO users VALUES($1,false),($2,false)',[actor,target]);await db.query('INSERT INTO stats VALUES($1,true),($2,true)',[actor,target])
  await db.query("INSERT INTO daily_missions VALUES($1,$3,'work','Expediente',5,6,false),($2,$3,'work','Expediente',5,6,false),($2,$3,'shop','Loja',1,3,false)",[actor,target,today])
  const ops=createV2AdminGeneral({db,enabled:()=>true})
  const e={...(await ops.missions(ctx,target)).rows.find(x=>x.mission_type==='work'),today},key=randomUUID()
  const results=await Promise.all([ops.completeMission(ctx,target,e,key),ops.completeMission(ctx,target,e,key)])
  assert.deepEqual(results[0],results[1])
  assert.equal((await db.query("SELECT progress FROM daily_missions WHERE jid=$1 AND mission_type='work'",[target])).rows[0].progress,6)
  assert.equal((await db.query("SELECT progress FROM daily_missions WHERE jid=$1 AND mission_type='work'",[actor])).rows[0].progress,5)
  assert.equal((await db.query("SELECT progress FROM daily_missions WHERE jid=$1 AND mission_type='shop'",[target])).rows[0].progress,1)
  assert.equal((await db.query('SELECT count(*)::int n FROM transactions')).rows[0].n,1)
  assert.equal((await db.query('SELECT count(*)::int n FROM daily_reward_claims')).rows[0].n,0)
  await assert.rejects(ops.completeMission(ctx,target,e,randomUUID()),/mudou/)
 }finally{await db.end()}
})
