import test from 'node:test'
import assert from 'node:assert/strict'
import {debitGtFine,creditGtMonthlyPrizes} from '../src/neon/gt-alpha-financial.js'
import {gtMonthlyPenalty} from '../src/neon/gt-alpha-rules.js'

test('GT monthly PostgreSQL: atomic fine, repeat, cash floor, rollback and prizes',{skip:process.env.ALPHA_GT_MONTHLY_PG_TEST!=='1'},async()=>{
 const url=new URL(process.env.DATABASE_URL)
 assert.equal(url.hostname,'127.0.0.1');assert.equal(url.port,'5432');assert.equal(url.pathname,'/alpha_gt_month_ci');assert.equal(url.username,'alpha_ci');assert.equal(url.search,'')
 const {default:pg}=await import('pg');const db=new pg.Pool({connectionString:url.toString()})
 try{
  await db.query("CREATE TABLE wallets(jid text PRIMARY KEY,cash bigint NOT NULL CHECK(cash>=0),updated_at bigint);CREATE TABLE transactions(from_jid text,to_jid text,amount bigint,type text,note text);CREATE TABLE trevo_settings(key text PRIMARY KEY,value jsonb NOT NULL,updated_at bigint);INSERT INTO wallets VALUES('a',50000,0),('b',5000,0),('c',0,0)")
  const tx=async(key,fn)=>{const c=await db.connect();try{await c.query('BEGIN');await c.query('SELECT pg_advisory_xact_lock(hashtext($1))',[key]);const row=(await c.query('SELECT value FROM trevo_settings WHERE key=$1 FOR UPDATE',[key])).rows[0]?.value||{};await fn(c,row);await c.query('INSERT INTO trevo_settings VALUES($1,$2::jsonb,0) ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value',[key,JSON.stringify(row)]);await c.query('COMMIT');return row}catch(e){await c.query('ROLLBACK');throw e}finally{c.release()}}
  const fine=(day,jid,prior=[],fail=false)=>tx('gt_alpha_day:'+day,async(c,s)=>{s.fairness??=[{jid,kind:'penalty',...gtMonthlyPenalty(jid,prior)}];await debitGtFine(c,day,s.fairness[0]);if(fail)throw Error('forced rollback')})
  const cash=async jid=>Number((await db.query('SELECT cash FROM wallets WHERE jid=$1',[jid])).rows[0].cash)
  await assert.rejects(fine('2026-12-05','a',[],true),/forced rollback/)
  assert.equal(await cash('a'),50000)
  const both=await Promise.all([fine('2026-12-05','a'),fine('2026-12-05','a')])
  assert.deepEqual(both[0],both[1]);assert.equal(await cash('a'),40000)
  assert.equal((await db.query("SELECT * FROM transactions WHERE type='gt_alpha_fine'")).rowCount,1)
  const second=await fine('2026-12-10','a',[{day:'2026-12-05',fairness:both[0].fairness}])
  assert.equal(second.fairness[0].points,-10);assert.equal(await cash('a'),20000)
  const low=await fine('2027-01-01','b')
  assert.equal(await cash('b'),0);assert.equal(low.fairness[0].cashDebited,5000);assert.equal(low.fairness[0].uncollected,5000)
  const table=[{jid:'a',name:'A',days:2},{jid:'b',name:'B',days:1},{jid:'c',name:'C',days:0}]
  const award=(fail=false)=>tx('gt_alpha_month:2026-12-01',async(c,s)=>{if(s.phase==='completed')return;s.payouts=await creditGtMonthlyPrizes(c,'2026-12-01',table);s.phase='completed';if(fail)throw Error('award rollback')})
  await assert.rejects(award(true),/award rollback/);assert.equal(await cash('a'),20000)
  await Promise.all([award(),award()])
  assert.equal(await cash('a'),270000);assert.equal(await cash('b'),150000);assert.equal(await cash('c'),0)
  assert.equal((await db.query("SELECT * FROM transactions WHERE type='gt_alpha_monthly'")).rowCount,2)
 }finally{await db.end()}
})
