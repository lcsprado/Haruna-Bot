import test from 'node:test'
import assert from 'node:assert/strict'
import {NATAL_GUARDIAN as G,natalGuardianState,NATAL_GUARDIAN_RESULT_KEY} from '../src/neon/natal-guardian-policy-v2.js'
import {settleNatalGuardian} from '../src/neon/natal-guardian-settlement-v2.js'
test('Guardião PostgreSQL descartável: rollback, concorrência e derrota sem prêmio',{skip:process.env.ALPHA_GUARDIAN_PG_TEST!=='1'},async()=>{
 const url=new URL(process.env.DATABASE_URL)
 assert.equal(url.hostname,'127.0.0.1');assert.equal(url.port,'5432');assert.equal(url.pathname,'/alpha_guardian_ci');assert.equal(url.username,'alpha_ci');assert.equal(url.search,'')
 const {default:pg}=await import('pg');const db=new pg.Pool({connectionString:url.toString()})
 try{
 await db.query("CREATE TABLE users(jid text PRIMARY KEY,cash bigint DEFAULT 0,xp bigint DEFAULT 0); CREATE TABLE items(id text PRIMARY KEY); CREATE TABLE inventories(jid text REFERENCES users(jid),item_id text REFERENCES items(id),quantity integer CHECK(quantity>=0),PRIMARY KEY(jid,item_id)); CREATE TABLE trevo_settings(key text PRIMARY KEY,value jsonb NOT NULL); CREATE TABLE state(id text PRIMARY KEY,value jsonb); INSERT INTO users(jid) VALUES('a'),('b'); INSERT INTO items VALUES('caixa_epica'),('fragmento_universal_raid');")
 const tx=async fn=>{const c=await db.connect();try{await c.query('BEGIN');await c.query("SELECT pg_advisory_xact_lock(hashtextextended('trevo-game:__alpha_global_boss_event__:boss_event',0))");const r=await fn(c);await c.query('COMMIT');return r}catch(e){await c.query('ROLLBACK');throw e}finally{c.release()}}
 const opts={credit:(c,j,n)=>c.query('UPDATE users SET cash=cash+$2 WHERE jid=$1',[j,n]),grantExp:(c,j,n)=>c.query('UPDATE users SET xp=xp+$2 WHERE jid=$1',[j,n]),save:(c,s)=>c.query("INSERT INTO state(id,value) VALUES('guardian',$1::jsonb)",[JSON.stringify(s)]),now:G.end}
 const state={...natalGuardianState(G.start),hp:0,participants:{a:{name:'A',damage:400000},b:{name:'B',damage:300000}}}
 await assert.rejects(tx(c=>settleNatalGuardian(c,state,true,{...opts,save:()=>{throw Error('rollback')}})),/rollback/)
 assert.equal(Number((await db.query('SELECT SUM(cash) AS n FROM users')).rows[0].n),0)
 assert.equal((await db.query('SELECT * FROM inventories')).rowCount,0)
 const results=await Promise.all([tx(c=>settleNatalGuardian(c,state,true,opts)),tx(c=>settleNatalGuardian(c,state,true,opts))])
 assert.deepEqual(results[0],results[1])
 assert.equal(Number((await db.query('SELECT SUM(cash) AS n FROM users')).rows[0].n),59999)
 assert.equal(Number((await db.query('SELECT SUM(xp) AS n FROM users')).rows[0].n),19999)
 assert.equal((await db.query('SELECT * FROM trevo_settings WHERE key=$1',[NATAL_GUARDIAN_RESULT_KEY])).rowCount,1)
 await db.query('DELETE FROM state;DELETE FROM trevo_settings;DELETE FROM inventories;UPDATE users SET cash=0,xp=0')
 const lost=await tx(c=>settleNatalGuardian(c,{...state,hp:670000,participants:{a:{damage:30000}}},false,opts))
 assert.deepEqual(lost.rewards,[])
 assert.equal(Number((await db.query('SELECT SUM(cash+xp) AS n FROM users')).rows[0].n),0)
 assert.equal((await db.query('SELECT * FROM inventories')).rowCount,0)
 }finally{await db.end()}
})
