import test from 'node:test';
import assert from 'node:assert/strict';
import {BINGO_FLASH,flashRanks,flashLaunchAllowed} from '../src/neon/reboot-bingo-flash-20261130.js';
import {V2_BINGO} from '../src/neon/reboot-bingo-policy.js';
import {createFlashBingoV2Edition,buyBingoV2Ticket,bingoV2Status,stepBingoV2Draw,markFlashBingoNotice,flashBingoPendingNotices,createBingoV2Edition} from '../src/neon/reboot-events-service.js';
const now=Date.parse('2026-11-30T13:00:00-03:00');
const env={ALPHA_REBOOT_MODE:'classes_only',ALPHA_REBOOT_DB_CONFIRMED:'existing-aiven-cutover',DATABASE_URL:'postgresql://ci:ci@synthetic.aivencloud.com/alpha_prod_v2',ALPHA_REBOOT_V1_STOPPED:'confirmed',ALPHA_REBOOT_BACKUP_VERIFIED:'restore-verified',ALPHA_REBOOT_BACKUP_SHA256:'a'.repeat(64),ALPHA_REBOOT_RESET_VERIFIED:'manual-confirmed',ALPHA_REBOOT_CUTOVER_APPROVED:'yes-2.0',ALPHA_REBOOT_ALLOW_WHATSAPP:'cutover-approved'};
const card=[1,2,3,4,null,5,6,7,8];
test('approved configuration and non-repeating full-card ranks; regular rules unchanged',()=>{
 assert.equal(BINGO_FLASH.ticket,1000);assert.equal(BINGO_FLASH.numberCount,75);assert.equal(BINGO_FLASH.intervalMs,15000);
 assert.equal(V2_BINGO.ticket,500);assert.equal(V2_BINGO.numberCount,40);
 const players={a:{card},b:{card},c:{card},d:{card}};
 const first=flashRanks({players,drawn:[1,2,3,4,5,6,7],prizes:{}},()=>0);assert.deepEqual(first,[]);
 const ranked=flashRanks({players,drawn:[1,2,3,4,5,6,7,8],prizes:{}},()=>0);
 assert.deepEqual(ranked.map(p=>[p.jid,p.rank,p.amount,p.item,p.quantity]),[['a',1,30000,'caixa_epica',3],['b',2,15000,'caixa_rara',2],['c',3,10000,'caixa_rara',1]]);
 assert.deepEqual(flashRanks({players,drawn:[1,2,3,4,5,6,7,8],prizes:{1:ranked[0],2:ranked[1],3:ranked[2]}},()=>0),[]);
 assert.equal(flashLaunchAllowed(now,env),true);
 assert.equal(flashLaunchAllowed(now+86400000,env),false);
 assert.equal(flashLaunchAllowed(now,{...env,ALPHA_REBOOT_MODE:''}),false);
 assert.throws(()=>flashLaunchAllowed(now,{...env,DATABASE_URL:'postgresql://ci:ci@synthetic.aivencloud.com/alpha_old'}));
});
test('PostgreSQL disposable: charge, duplicate, cancellation refund, concurrent draw, cash + inventory', {skip:process.env.ALPHA_BINGO_PG_TEST!=='1'},async()=>{
 const {default:{Pool}}=await import('pg');
 const url=new URL(process.env.DATABASE_URL);
 assert.equal(url.hostname,'127.0.0.1');assert.equal(url.pathname,'/alpha_bingo_ci');
 const pool=new Pool({connectionString:url.href});
 const key='alpha_reboot_v2_bingo_active', group='test@g.us';
 try{
  await pool.query("CREATE TABLE trevo_settings(key text PRIMARY KEY,value jsonb NOT NULL,updated_at bigint); CREATE TABLE users(jid text PRIMARY KEY,push_name text); CREATE TABLE wallets(jid text PRIMARY KEY,cash bigint,bank bigint,updated_at bigint); CREATE TABLE items(id text PRIMARY KEY); CREATE TABLE inventories(jid text,item_id text,quantity bigint,PRIMARY KEY(jid,item_id)); CREATE TABLE transactions(from_jid text,to_jid text,amount bigint,type text,note text); INSERT INTO items VALUES ('caixa_epica'),('caixa_rara');");
  for(const id of ['a','b','c','d']){await pool.query('INSERT INTO users VALUES($1,$1)',[id]);await pool.query('INSERT INTO wallets VALUES($1,800,200,0)',[id]);}
  assert.equal((await createFlashBingoV2Edition(pool,{now,env,groups:[group]})).created,true);
  assert.equal((await createFlashBingoV2Edition(pool,{now,env,groups:[group]})).created,false);
  await assert.rejects(createBingoV2Edition(pool,{now,env,id:'bingo_v2_20261130_1600',startAt:now+1000,endAt:now+10000}));
  const purchase=await Promise.all([buyBingoV2Ticket(pool,'a',{now,env,rng:()=>0}),buyBingoV2Ticket(pool,'a',{now,env,rng:()=>0})]);
  assert.equal(purchase.filter(x=>x.alreadyOwned).length,1);
  assert.equal(purchase[0].price,1000);
  assert.equal(purchase[0].card.length,9);assert.equal(new Set(purchase[0].card.filter(Boolean)).size,8);
  assert.equal(Number((await pool.query("SELECT cash+bank AS total FROM wallets WHERE jid='a'")).rows[0].total),0);
  const cancelled=await stepBingoV2Draw(pool,{now:now+300000,env});assert.equal(cancelled.phase,'cancelled');
  await stepBingoV2Draw(pool,{now:now+300000,env});assert.equal(Number((await pool.query("SELECT cash+bank AS total FROM wallets WHERE jid='a'")).rows[0].total),1000);
  assert.equal(Number((await pool.query("SELECT count(*) FROM transactions WHERE type='bingo_v2_refund'")).rows[0].count),1);
  // Reset exclusively the disposable fixture between independent scenarios.
  await pool.query('TRUNCATE trevo_settings,transactions, inventories');
  await pool.query('UPDATE wallets SET cash=800,bank=200');
  await createFlashBingoV2Edition(pool,{now,env,groups:[group]});
  assert.equal((await flashBingoPendingNotices(pool,{env})).length,1);
  assert.equal(await markFlashBingoNotice(pool,{env,id:'registration',jid:group}),true);
  for(const id of ['a','b','c','d'])await buyBingoV2Ticket(pool,id,{now,env,rng:()=>0});
  await assert.rejects(buyBingoV2Ticket(pool,'missing',{now,env,rng:()=>0}));
  const start=await stepBingoV2Draw(pool,{now:now+300000,env,rng:()=>0});assert.equal(start.phase,'running');
  const row=(await pool.query('SELECT value FROM trevo_settings WHERE key=$1',[key])).rows[0].value;
  for(const p of Object.values(row.players))p.card=card;
  row.queue=Array.from({length:75},(_,i)=>i+1);
  await pool.query('UPDATE trevo_settings SET value=$2::jsonb WHERE key=$1',[key,JSON.stringify(row)]);
  for(let i=1;i<=8;i++)await Promise.all([stepBingoV2Draw(pool,{now:now+300000+i*15000,env,rng:()=>0}),stepBingoV2Draw(pool,{now:now+300000+i*15000,env,rng:()=>0})]);
  const status=await bingoV2Status(pool,'a',{env});assert.equal(status.phase,'completed');assert.equal(status.drawn.length,8);assert.equal(status.remainingBudget,0);
  assert.equal(Number((await pool.query("SELECT sum(cash+bank) AS total FROM wallets")).rows[0].total),55000);
  assert.deepEqual((await pool.query('SELECT jid,item_id,quantity::int AS quantity FROM inventories ORDER BY jid')).rows,[{jid:'a',item_id:'caixa_epica',quantity:3},{jid:'b',item_id:'caixa_rara',quantity:2},{jid:'c',item_id:'caixa_rara',quantity:1}]);
  assert.equal(Number((await pool.query("SELECT count(*) FROM transactions WHERE type='bingo_v2_reward'")).rows[0].count),3);
  await stepBingoV2Draw(pool,{now:now+600000,env});assert.equal(Number((await pool.query("SELECT count(*) FROM transactions WHERE type='bingo_v2_reward'")).rows[0].count),3);
 }finally{await pool.end();}
});
