import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const url=process.env.ALPHA_CLAN_TEST_DATABASE_URL
test('real disposable PostgreSQL: charge, rollback, concurrency, siege and member exit',{skip:!url},async()=>{
 assert.match(url,/^postgresql:\/\/alpha_ci:[^@]+@127\.0\.0\.1:5432\/alpha_clan_ci$/)
 const {default:pg}=await import('pg')
 const {Pool}=pg
 const pool=new Pool({connectionString:url})
 const source=readFileSync(new URL('../src/neon/progression.js',import.meta.url),'utf8')
 const body=source.slice(source.indexOf('export const CLAN_DISSOLUTION_FEE='),source.indexOf('export async function donateClan')).replaceAll('export ','')
 const tx=async fn=>{
  const c=await pool.connect()
  try{await c.query('BEGIN');const out=await fn(c);await c.query('COMMIT');return out}
  catch(e){await c.query('ROLLBACK');throw e}finally{c.release()}
 }
 const leave=new Function('tx',body+'\nreturn leaveClan')(tx)
 const q=(sql,params)=>pool.query(sql,params)
 const balance=async jid=>Number((await q('SELECT cash FROM wallets WHERE jid=$1',[jid])).rows[0].cash)
 try{
  await q(`CREATE TABLE clans(id bigint PRIMARY KEY,name text NOT NULL,owner_jid text NOT NULL);
   CREATE TABLE clan_members(jid text PRIMARY KEY,clan_id bigint REFERENCES clans(id) ON DELETE CASCADE,role text NOT NULL);
   CREATE TABLE wallets(jid text PRIMARY KEY,cash bigint NOT NULL CHECK(cash>=0));
   CREATE TABLE alpha_siege_matches(id bigint PRIMARY KEY,blue_clan_id bigint REFERENCES clans(id) ON DELETE CASCADE,red_clan_id bigint REFERENCES clans(id) ON DELETE CASCADE,status text NOT NULL);
   CREATE TABLE clan_invites(id bigint PRIMARY KEY,clan_id bigint REFERENCES clans(id) ON DELETE CASCADE);
   CREATE TABLE delete_guard(clan_id bigint REFERENCES clans(id) ON DELETE RESTRICT);`)
  await q(`INSERT INTO clans VALUES(1,'one','a'),(2,'two','b'),(3,'three','c'),(4,'four','d'),(5,'five','e');
   INSERT INTO clan_members VALUES('a',1,'leader'),('b',2,'leader'),('c',3,'leader'),('d',4,'leader'),('e',5,'leader'),('member',5,'member');
   INSERT INTO wallets VALUES('a',20000000),('b',9999999),('c',10000000),('d',10000000),('e',10000000),('member',0);
   INSERT INTO clan_invites VALUES(1,1);
   INSERT INTO alpha_siege_matches VALUES(1,3,4,'active');
   INSERT INTO delete_guard VALUES(4);`)
  await assert.rejects(leave('a'),/Confirme/)
  assert.equal(await balance('a'),20000000)
  const race=await Promise.allSettled([leave('a',{confirmedClanId:'1'}),leave('a',{confirmedClanId:'1'})])
  assert.equal(race.filter(x=>x.status==='fulfilled').length,1)
  assert.equal(await balance('a'),10000000)
  assert.equal((await q('SELECT 1 FROM clans WHERE id=1')).rowCount,0)
  assert.equal((await q('SELECT 1 FROM clan_members WHERE clan_id=1')).rowCount,0)
  assert.equal((await q('SELECT 1 FROM clan_invites WHERE clan_id=1')).rowCount,0)
  await assert.rejects(leave('b',{confirmedClanId:'2'}),/Saldo insuficiente/)
  assert.equal(await balance('b'),9999999)
  await assert.rejects(leave('c',{confirmedClanId:'3'}),/Cerco/)
  assert.equal(await balance('c'),10000000)
  await q("UPDATE alpha_siege_matches SET status='completed'")
  await assert.rejects(leave('d',{confirmedClanId:'4'}),e=>['23503','23001'].includes(e.code)&&/delete_guard_clan_id_fkey/.test(e.message))
  assert.equal(await balance('d'),10000000)
  assert.equal((await q('SELECT 1 FROM clans WHERE id=4')).rowCount,1)
  await assert.rejects(leave('e',{confirmedClanId:'5'}),/outros membros/)
  assert.equal(await balance('e'),10000000)
  assert.equal((await leave('member')).dissolved,false)
  assert.equal(await balance('member'),0)
  assert.equal((await leave('e',{confirmedClanId:'5'})).fee,10000000)
  assert.equal(await balance('e'),0)
 }finally{await pool.end()}
})
