import test from 'node:test'
import assert from 'node:assert/strict'
import {VHARZUN as G,VHARZUN_RESULT_KEY,vharzunState,settleVharzun} from '../src/neon/vharzun-v2.js'
test('Vharzûn PostgreSQL descartável: atômico, concorrência, prêmio único, sem recarga, derrota sem prêmios',{skip:process.env.ALPHA_VHARZUN_PG_TEST!=='1'},async()=>{
 const url=new URL(process.env.DATABASE_URL)
 assert.equal(url.hostname,'127.0.0.1');assert.equal(url.port,'5432');assert.equal(url.pathname,'/alpha_vharzun_ci');assert.equal(url.username,'alpha_ci');assert.equal(url.search,'')
 const {default:pg}=await import('pg');const db=new pg.Pool({connectionString:url.toString()})
 try{
 await db.query("CREATE TABLE users(jid text PRIMARY KEY,cash bigint DEFAULT 0,xp bigint DEFAULT 0);CREATE TABLE items(id text PRIMARY KEY);CREATE TABLE inventories(jid text REFERENCES users(jid),item_id text REFERENCES items(id),quantity integer CHECK(quantity>=0),PRIMARY KEY(jid,item_id));CREATE TABLE trevo_settings(key text PRIMARY KEY,value jsonb NOT NULL);CREATE TABLE state(id text PRIMARY KEY,value jsonb);CREATE TABLE mining_pickaxes(jid text REFERENCES users(jid),pickaxe_id text,uses_remaining smallint,acquired_at bigint,PRIMARY KEY(jid,pickaxe_id));INSERT INTO users(jid) VALUES('a'),('b'),('c');INSERT INTO items VALUES('caixa_epica'),('caixa_lendaria');INSERT INTO mining_pickaxes VALUES('b','noxaris',2,1);")
 const tx=async fn=>{const c=await db.connect();try{await c.query('BEGIN');await c.query("SELECT pg_advisory_xact_lock(hashtextextended('trevo-game:__alpha_global_boss_event__:boss_event',0))");const r=await fn(c);await c.query('COMMIT');return r}catch(e){await c.query('ROLLBACK');throw e}finally{c.release()}}
 const start=Date.parse('2026-12-19T20:00:00-03:00'),end=start+G.durationMs
 const opts={credit:(c,j,n)=>c.query('UPDATE users SET cash=cash+$2 WHERE jid=$1',[j,n]),grantExp:(c,j,n)=>c.query('UPDATE users SET xp=xp+$2 WHERE jid=$1',[j,n]),save:(c,s)=>c.query("INSERT INTO state(id,value) VALUES('vharzun',$1::jsonb)",[JSON.stringify(s)]),now:end}
 const state={...vharzunState({start,end}),hp:0,participants:{a:{name:'A',damage:6000001},b:{name:'B',damage:1000000},c:{name:'C',damage:999999}}}
 await assert.rejects(tx(c=>settleVharzun(c,state,true,{...opts,save:()=>{throw Error('rollback')}})),/rollback/)
 assert.equal(Number((await db.query('SELECT SUM(cash) AS n FROM users')).rows[0].n),0)
 assert.equal((await db.query('SELECT * FROM inventories')).rowCount,0)
 assert.equal((await db.query('SELECT * FROM mining_pickaxes')).rowCount,1)
 const results=await Promise.all([tx(c=>settleVharzun(c,state,true,opts)),tx(c=>settleVharzun(c,state,true,opts))])
 assert.deepEqual(results[0],results[1])
 assert.equal(Number((await db.query('SELECT SUM(cash) AS n FROM users')).rows[0].n),650000)
 assert.equal(Number((await db.query('SELECT SUM(xp) AS n FROM users')).rows[0].n),185000)
 assert.equal((await db.query('SELECT * FROM trevo_settings WHERE key=$1',[VHARZUN_RESULT_KEY])).rowCount,1)
 assert.deepEqual((await db.query('SELECT jid,uses_remaining FROM mining_pickaxes ORDER BY jid')).rows,[{jid:'a',uses_remaining:10},{jid:'b',uses_remaining:2}])
 assert.equal(results[0].rewards[0].pickaxeGranted,true)
 assert.equal(results[0].rewards[1].pickaxeGranted,false)
 assert.equal(results[0].rewards[2].pickaxeGranted,false)
 assert.equal(results[0].rewards[2].cash,150000)
 await db.query('DELETE FROM state;DELETE FROM trevo_settings;DELETE FROM inventories;DELETE FROM mining_pickaxes;UPDATE users SET cash=0,xp=0')
 const lost=await tx(c=>settleVharzun(c,{...state,hp:7700000,participants:{a:{damage:300000}}},false,opts))
 assert.deepEqual(lost.rewards,[])
 assert.equal(Number((await db.query('SELECT SUM(cash+xp) AS n FROM users')).rows[0].n),0)
 assert.equal((await db.query('SELECT * FROM mining_pickaxes')).rowCount,0)
 }finally{await db.end()}
})
