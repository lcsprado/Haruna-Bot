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
   CREATE TABLE loot_box_all_receipts(jid text REFERENCES users(jid),request_key text,box_id text,quantity int CHECK(quantity>0),PRIMARY KEY(jid,request_key));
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
  // All must accept the confirmed stock beyond 25, while ordinary requests remain capped.
  const setStock=qty=>db.query("UPDATE inventories SET quantity=$2 WHERE jid=$1 AND item_id='caixa_epica'",[jid,qty])
  const stock=async()=>Number((await db.query("SELECT quantity FROM inventories WHERE jid=$1 AND item_id='caixa_epica'",[jid])).rows[0].quantity)
  const balance=async()=>Number((await db.query('SELECT cash FROM wallets WHERE jid=$1',[jid])).rows[0].cash)
  const key=n=>n.toString(16).padStart(32,'0')
  Math.random=()=>0 // deterministic cash, R$800 per epic box in V2
  await setStock(31)
  await assert.rejects(openLootBoxes(jid,'caixa_epica',31),/Quantidade inválida/)
  await assert.rejects(openLootBoxes(jid,'caixa_epica',30,{allRequestKey:key(1)}),/estoque de caixas mudou/)
  await assert.rejects(openLootBoxes(jid,'caixa_epica',32,{allRequestKey:key(1)}),/estoque de caixas mudou/)
  assert.equal(await stock(),31)
  const all31=await openLootBoxes(jid,'caixa_epica',31,{allRequestKey:key(1)})
  assert.equal(all31.opened,31);assert.equal(all31.remaining,0);assert.equal(all31.cash,31*800)
  assert.equal(await balance(),100+31*800)
  assert.equal(await stock(),0)
  // Even if inventory has since been replenished, a replay cannot consume again.
  await setStock(31)
  await assert.rejects(openLootBoxes(jid,'caixa_epica',31,{allRequestKey:key(1)}),/já concluída/)
  assert.equal(await stock(),31)
  await setStock(76)
  const before=await balance()
  const concurrent=await Promise.allSettled([
    openLootBoxes(jid,'caixa_epica',76,{allRequestKey:key(2)}),
    openLootBoxes(jid,'caixa_epica',76,{allRequestKey:key(2)}),
    openLootBoxes(jid,'caixa_epica',76,{allRequestKey:key(3)})
  ])
  assert.equal(concurrent.filter(r=>r.status==='fulfilled').length,1)
  assert.equal(concurrent.find(r=>r.status==='fulfilled').value.opened,76)
  assert.equal(await stock(),0);assert.equal(await balance(),before+76*800)
  // Inject a failure after inventory and wallet mutations; everything rolls back.
  await setStock(26)
  const beforeFail=await balance()
  await db.query('ALTER TABLE loot_box_all_receipts ADD CONSTRAINT test_reject_26 CHECK (quantity<>26)')
  await assert.rejects(openLootBoxes(jid,'caixa_epica',26,{allRequestKey:key(4)}),{code:'23514'})
  assert.equal(await stock(),26);assert.equal(await balance(),beforeFail)
  assert.equal((await db.query('SELECT 1 FROM loot_box_all_receipts WHERE jid=$1 AND request_key=$2',[jid,key(4)])).rowCount,0)
  await db.query('ALTER TABLE loot_box_all_receipts DROP CONSTRAINT test_reject_26')
  const recovered=await openLootBoxes(jid,'caixa_epica',26,{allRequestKey:key(4)})
  assert.equal(recovered.opened,26);assert.equal(await stock(),0);assert.equal(await balance(),beforeFail+26*800)

 }finally{Math.random=originalRandom;await db.end()}
})
