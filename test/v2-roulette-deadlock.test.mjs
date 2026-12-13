import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {runInNewContext} from 'node:vm'
import {retryBossDeadlock} from '../src/neon/boss-deadlock-retry.js'

const source=readFileSync(new URL('../src/neon/games.js',import.meta.url),'utf8')
const names=['tx','debit','credit','debitRouletteV2','roulette']
const moneyFixture=names.map(name=>{
  const start=source.indexOf('async function '+name+'(')
  if(start<0)throw Error('Missing function '+name)
  return source.slice(start,source.indexOf('\n}',start)+2)
}).join('\n')

function rouletteWithDatabase(db,quota,{random=()=>0.06}={}){
  return runInNewContext(moneyFixture+'\n;roulette',{
    db,Math:Object.assign(Object.create(Math),{random}),ensureUser:async()=>{},
    assertV2RouletteBet:()=>{},rebootEconomyEnabled:()=>true,
    consumeRouletteAttemptV2:quota,groupGamesEventMultiplier:async()=>1,
    retryBossDeadlock:(fn,options)=>retryBossDeadlock(fn,{...options,sleep:async()=>{},random:()=>0}),
    console:{warn(){}},
  })
}

test('V2 roulette retries a rolled-back deadlock once with the same draw and commits one stake',async()=>{
  const state={balance:500,quota:0,entries:[]}
  const order=[]
  let attempts=0,rolls=0,saved
  const roulette=rouletteWithDatabase({connect:async()=>({
    release(){},
    async query(sql,args=[]){
      if(sql==='BEGIN'){attempts++;saved=structuredClone(state);return{}}
      if(sql==='ROLLBACK'){Object.assign(state,saved);return{}}
      if(sql==='COMMIT')return{}
      if(sql.includes('FOR KEY SHARE')){order.push('user');return{rowCount:1}}
      if(sql.includes('SELECT cash')){order.push('wallet');return{rows:[{cash:state.balance}]}}
      if(sql.includes('SET cash=cash-$1')){state.balance-=args[0];return{}}
      if(sql.includes('SET cash=cash+$1')){
        if(attempts===1)throw Object.assign(Error('deadlock detected'),{code:'40P01'})
        state.balance+=args[0];return{}
      }
      if(sql.includes('INSERT INTO transactions')){state.entries.push(args.at(-2));return{}}
      throw Error('Unexpected query: '+sql)
    }
  })},async()=>{order.push('quota');state.quota++},{random:()=>{rolls++;return 0.06}})
  const result=await roulette('fixture',100,'preto')
  assert.deepEqual(order,['user','quota','wallet','user','quota','wallet'])
  assert.equal(rolls,1)
  assert.equal(result.profit,100)
  assert.equal(state.balance,600)
  assert.equal(state.quota,1)
  assert.deepEqual(state.entries,[100,200])
})

const testUrl=process.env.TEST_ALPHA_ISOLATION_DATABASE_URL
test('PostgreSQL: roulette waits on the player before locking the wallet during a Raid', {skip:!testUrl,timeout:12000},async()=>{
  const url=new URL(testUrl)
  assert.equal(url.hostname,'127.0.0.1','requires a disposable local database')
  assert.equal(url.pathname,'/alpha_prod_v2')
  url.searchParams.set('options','-c default_transaction_read_only=off -c lock_timeout=5000')
  const {default:pg}=await import('pg')
  const raid=new pg.Client({connectionString:url.href})
  const game=new pg.Client({connectionString:url.href})
  await Promise.all([raid.connect(),game.connect()])
  let waitStarted, round
  const requestedUserLock=new Promise(resolve=>{waitStarted=resolve})
  try{
    await raid.query(`
      CREATE SCHEMA roulette_lock_fixture;
      CREATE TABLE roulette_lock_fixture.users(jid text PRIMARY KEY);
      CREATE TABLE roulette_lock_fixture.wallets(jid text REFERENCES roulette_lock_fixture.users, cash integer);
      CREATE TABLE roulette_lock_fixture.transactions(from_jid text,to_jid text,amount integer,type text,note text);
      CREATE TABLE roulette_lock_fixture.quota(count integer);
      INSERT INTO roulette_lock_fixture.users VALUES('fixture');
      INSERT INTO roulette_lock_fixture.wallets VALUES('fixture',500);
      INSERT INTO roulette_lock_fixture.quota VALUES(0);
      SET search_path=roulette_lock_fixture`)
    await game.query('SET search_path=roulette_lock_fixture')
    const db={connect:async()=>({
      release(){},
      query(sql,args){
        const result=game.query(sql,args)
        if(sql.includes('FOR KEY SHARE'))waitStarted()
        return result
      },
    })}
    const roulette=rouletteWithDatabase(db,c=>c.query('UPDATE quota SET count=count+1'))
    await raid.query('BEGIN')
    await raid.query("SELECT jid FROM users WHERE jid='fixture' FOR UPDATE")
    round=roulette('fixture',100,'preto')
    await Promise.race([requestedUserLock,round.then(()=>{throw Error('round skipped the early user lock')})])
    await raid.query("UPDATE wallets SET cash=cash+50 WHERE jid='fixture'")
    await raid.query('COMMIT')
    assert.equal((await round).profit,100)
    const balance=await game.query('SELECT cash FROM wallets')
    const journal=await game.query('SELECT type,amount FROM transactions ORDER BY type')
    const quota=await game.query('SELECT count FROM quota')
    assert.equal(balance.rows[0].cash,650)
    assert.deepEqual(journal.rows,[{type:'minigame',amount:200},{type:'minigame_stake',amount:100}])
    assert.equal(quota.rows[0].count,1)
  } finally{
    await raid.query('ROLLBACK').catch(()=>{})
    await round?.catch(()=>{})
    await Promise.allSettled([game.end(),raid.end()])
  }
})
