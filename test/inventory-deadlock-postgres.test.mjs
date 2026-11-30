import test from 'node:test'
import assert from 'node:assert/strict'
import {runInventoryTransaction} from '../src/neon/inventory-transaction.js'
const isolated=process.env.ALPHA_INVENTORY_TEST_DB
test('PostgreSQL isolado: abrir caixas com EXP concorrendo com bloqueios da Raid, sem duplicação',{skip:!isolated},async()=>{
 const url=new URL(isolated)
 assert.ok(['127.0.0.1','localhost'].includes(url.hostname))
 assert.equal(url.pathname,'/alpha_reboot_inventory_test')
 process.env.DATABASE_URL=isolated
 process.env.ALPHA_REBOOT_MODE='classes_only'
 process.env.ALPHA_REBOOT_DB_CONFIRMED='isolated-v2'
 const {db,ensureUser,openLootBoxes}=await import('../src/neon/db.js')
 const jid='inventory-test-owner'
 const originalRandom=Math.random
 try{
  await db.query(`
   CREATE TABLE users(jid text PRIMARY KEY,push_name text DEFAULT '',level int DEFAULT 190,exp int DEFAULT 0,updated_at bigint DEFAULT 0);
   CREATE TABLE wallets(jid text PRIMARY KEY REFERENCES users(jid),cash bigint DEFAULT 0,updated_at bigint DEFAULT 0);
   CREATE TABLE stats(jid text PRIMARY KEY REFERENCES users(jid),class_id text,class_applied boolean DEFAULT false);
   CREATE TABLE items(id text PRIMARY KEY,name text,rarity text,price bigint,sellable boolean);
   CREATE TABLE inventories(jid text REFERENCES users(jid),item_id text REFERENCES items(id),quantity int CHECK(quantity>=0),PRIMARY KEY(jid,item_id));
   CREATE TABLE transactions(from_jid text,to_jid text,amount bigint,type text,note text);
   CREATE TABLE alpha_xp_boosts(jid text PRIMARY KEY,bonus_percent int,bonus_remaining int,expires_at bigint);
   CREATE TABLE trevo_settings(key text PRIMARY KEY,value jsonb,updated_at bigint);
   CREATE TABLE player_class_levels(jid text,class_id text,level int,xp int);
   CREATE TABLE player_hero_mode(jid text,hero_species text);
   CREATE TABLE pet_collection(jid text,species text);
  `)
  await ensureUser(jid)
  await db.query("INSERT INTO items VALUES('caixa_epica','Caixa Épica','epic',0,false)")
  await db.query("INSERT INTO inventories VALUES($1,'caixa_epica',2)",[jid])
  Math.random=()=>.15 // EXP, not item or cash; no level-up at Lv190
  const rival=await db.connect()
  try{
   await rival.query('BEGIN')
   await rival.query('SELECT jid FROM users WHERE jid=$1 FOR UPDATE',[jid])
   // Warm ensureUser above; the opening must wait on users, not take inventory first.
   const opening=openLootBoxes(jid,'caixa_epica',2)
   await new Promise(r=>setTimeout(r,100))
   await rival.query("SELECT quantity FROM inventories WHERE jid=$1 AND item_id='caixa_epica' FOR UPDATE NOWAIT",[jid])
   await rival.query('COMMIT')
   const result=await opening
   assert.equal(result.opened,2);assert.equal(result.remaining,0)
   assert.ok(result.level.awardedGain>0)
   assert.equal(Number((await db.query('SELECT exp FROM users WHERE jid=$1',[jid])).rows[0].exp),result.level.awardedGain)
   await assert.rejects(openLootBoxes(jid,'caixa_epica',1),/Você possui apenas/)
  }finally{await rival.query('ROLLBACK');rival.release()}
  // Real PostgreSQL rollback after write and SQLSTATE 40P01: only the second credit commits.
  let attempts=0
  await runInventoryTransaction(db,jid,async c=>{
    await c.query('UPDATE wallets SET cash=cash+100 WHERE jid=$1',[jid])
    if(++attempts===1)await c.query("DO $$ BEGIN RAISE EXCEPTION USING ERRCODE='40P01', MESSAGE='isolated retry test'; END $$")
  },{sleep:async()=>{},random:()=>0,onRetry:()=>{}})
  assert.equal(attempts,2)
  assert.equal(Number((await db.query('SELECT cash FROM wallets WHERE jid=$1',[jid])).rows[0].cash),100)
 }finally{Math.random=originalRandom;await db.end()}
})
