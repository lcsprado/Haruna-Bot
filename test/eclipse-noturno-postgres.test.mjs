import test from 'node:test'
import assert from 'node:assert/strict'
import {ECLIPSE} from '../src/neon/eclipse-noturno-rules.js'
import {seedEclipseItems,settleEclipseRewards,openEclipseBox,ECLIPSE_RESULT_KEY} from '../src/neon/eclipse-noturno.js'
import {seedPetCollars} from '../src/neon/pet-collars.js'
test('Eclipse: real PostgreSQL rollback, two settlements, concurrent box requests',{skip:process.env.ALPHA_ECLIPSE_PG_TEST!=='1'},async()=>{
 const url=new URL(process.env.DATABASE_URL)
 assert.equal(url.hostname,'127.0.0.1')
 assert.equal(url.port,'5432')
 assert.equal(url.pathname,'/alpha_eclipse_ci')
 assert.equal(url.username,'alpha_ci')
 assert.equal(url.search,'')
 const {default:pg}=await import('pg')
 const {Pool}=pg
 const db=new Pool({connectionString:url.toString()})
 try{
 await db.query("CREATE TABLE users(jid text PRIMARY KEY,cash bigint DEFAULT 0,xp bigint DEFAULT 0); CREATE TABLE items(id text PRIMARY KEY,name text,description text,category text,price bigint,rarity text,sellable boolean,stackable boolean); CREATE TABLE inventories(jid text REFERENCES users(jid),item_id text REFERENCES items(id),quantity integer CHECK(quantity>=0),PRIMARY KEY(jid,item_id)); CREATE TABLE mining_pickaxes(jid text REFERENCES users(jid),pickaxe_id text,uses_remaining smallint CHECK(uses_remaining BETWEEN 0 AND 16),acquired_at bigint,PRIMARY KEY(jid,pickaxe_id)); CREATE TABLE trevo_settings(key text PRIMARY KEY,value jsonb NOT NULL); CREATE TABLE state(id text PRIMARY KEY,value jsonb); INSERT INTO users(jid) VALUES('a'),('b'),('c'); INSERT INTO items(id) VALUES('caixa_epica'),('fragmento_universal_raid')")
 await seedPetCollars(db);await seedEclipseItems(db);await seedEclipseItems(db)
 const tx=async(fn)=>{const client=await db.connect();try{await client.query('BEGIN');await client.query("SELECT pg_advisory_xact_lock(hashtextextended('eclipse-qa',0))");const result=await fn(client);await client.query('COMMIT');return result}catch(e){await client.query('ROLLBACK');throw e}finally{client.release()}}
 const options={credit:(c,j,n)=>c.query('UPDATE users SET cash=cash+$2 WHERE jid=$1',[j,n]),grantExp:(c,j,n)=>c.query('UPDATE users SET xp=xp+$2 WHERE jid=$1',[j,n]),save:(c,s)=>c.query("INSERT INTO state(id,value) VALUES('eclipse',$1::jsonb)",[JSON.stringify(s)])}
 const state={name:ECLIPSE.name,maxHp:ECLIPSE.hp,participants:{a:{damage:350000},b:{damage:210000},c:{damage:140000}}}
 await assert.rejects(tx(c=>settleEclipseRewards(c,state,true,{...options,save:()=>{throw Error('rollback')}})),/rollback/)
 assert.equal(Number((await db.query('SELECT SUM(cash) AS n FROM users')).rows[0].n),0)
 assert.equal((await db.query('SELECT * FROM inventories')).rowCount,0)
 const [r1,r2]=await Promise.all([tx(c=>settleEclipseRewards(c,state,true,options)),tx(c=>settleEclipseRewards(c,state,true,options))])
 assert.deepEqual(r1,r2);assert.equal(Number((await db.query('SELECT SUM(cash) AS n FROM users')).rows[0].n),40000)
 assert.equal(Number((await db.query('SELECT SUM(xp) AS n FROM users')).rows[0].n),15000)
 assert.equal((await db.query('SELECT * FROM trevo_settings WHERE key=$1',[ECLIPSE_RESULT_KEY])).rowCount,1)
 const redeemed=await Promise.all([openEclipseBox(db,'a','same',{roll:()=>1}),openEclipseBox(db,'a','same',{roll:()=>1})])
 assert.deepEqual(redeemed,[{prize:'pickaxe',name:'Picareta de Obsidiana'},{prize:'pickaxe',name:'Picareta de Obsidiana'}])
 assert.equal((await db.query('SELECT uses_remaining FROM mining_pickaxes WHERE jid=$1',['a'])).rows[0].uses_remaining,15)
 const other=await Promise.allSettled([openEclipseBox(db,'b','one',{roll:()=>0}),openEclipseBox(db,'b','two',{roll:()=>0})])
 assert.equal(other.filter(x=>x.status==='fulfilled').length,1)
 assert.equal(other.filter(x=>x.status==='rejected').length,1)
 assert.equal(Number((await db.query('SELECT quantity FROM inventories WHERE jid=$1 AND item_id=$2',['b',ECLIPSE.collar])).rows[0].quantity),1)
 await db.query('DELETE FROM state;DELETE FROM trevo_settings;DELETE FROM inventories;UPDATE users SET cash=0,xp=0')
 const lost=await tx(c=>settleEclipseRewards(c,{...state,participants:{a:{damage:140000},b:{damage:70000}}},false,options))
 assert.equal(lost.defeated,false)
 assert.equal(Number((await db.query('SELECT SUM(quantity) AS n FROM inventories WHERE item_id=$1',['caixa_epica'])).rows[0].n),3)
 assert.equal((await db.query('SELECT * FROM inventories WHERE item_id=$1',[ECLIPSE.box])).rowCount,0)
 assert.equal(Number((await db.query('SELECT SUM(cash) AS n FROM users')).rows[0].n),6000)
 assert.equal((await db.query('SELECT * FROM inventories WHERE item_id=ANY($1::text[])',[[ECLIPSE.insignia,ECLIPSE.sovereign,'fragmento_universal_raid']])).rowCount,0)
 console.log('ECLIPSE_PG_OK: rollback, idempotent settlement, concurrent redemption, victory and timeout')
 }finally{await db.end()}
})
