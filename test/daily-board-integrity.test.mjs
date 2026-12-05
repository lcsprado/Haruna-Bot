import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {runInNewContext} from 'node:vm'
import * as rotation from '../src/neon/daily-mission-rotation.js'

const day='2026-12-04'
const level=220
const source=readFileSync(new URL('../src/neon/daily-v2.js',import.meta.url),'utf8')
  .replace(/^import .*\n/gm,'').replace(/^export /gm,'')
const legacy=[
  ...rotation.dailyV3MainMissions(day),rotation.dailyV3SpecialMission(day,level)
]
const eventTotals={battle:3,dungeon:4,work:7,raid_damage:45000,boss_damage:35000,shop:2}

function fixture({claimed=[],totals=eventTotals,enabled=true,database='alpha_prod_v2'}={}){
  const jid='fixture'
  const rows=legacy.map(m=>({
    jid,mission_type:m.type,title:m.title,target:m.target,progress:m.target,
    level_snapshot:level,money_factor:3,xp_factor:2,reward_box:0,
    reward_cash:m.cash*(m.type==='legend_raid'?1:3),
    reward_xp:m.xp*(m.type==='legend_raid'?1:2),reward_pet_xp:m.petXp,
    claimed:claimed.includes(m.type),
  }))
  const receipts=new Set(claimed.map(type=>'mission:'+type))
  const credits=[]
  const client={release(){},async query(sql,args=[]){
    const result=(rows=[])=>({rows,rowCount:rows.length})
    sql=sql.replace(/\s+/g,' ').trim()
    if(['BEGIN','COMMIT','ROLLBACK'].includes(sql))return result()
    if(sql.startsWith('SELECT u.level,')){
      return result([{level:235,database_name:database,mission_rows:structuredClone(rows),mission_count:rows.length}])
    }
    if(sql==='SELECT current_database() AS database_name')return result([{database_name:database}])
    if(sql.startsWith('SELECT activity_type,SUM')){
      return result(Object.entries(totals).map(([activity_type,total])=>({activity_type,total})))
    }
    if(sql.startsWith('INSERT INTO daily_missions')&&sql.includes('EXCLUDED.progress')){
      const [, ,type,title,target,reward_cash,reward_xp,reward_pet_xp,level_snapshot,proven]=args
      const old=rows.find(row=>row.mission_type===type)
      if(old&&!old.claimed){
        const progress=old.title===title?Math.min(target,Math.max(old.progress,proven)):proven
        Object.assign(old,{title,target,progress,reward_cash,reward_xp,reward_pet_xp,
          level_snapshot,money_factor:1,xp_factor:1})
      }
      return result()
    }
    if(sql.startsWith('SELECT * FROM daily_missions'))return result(structuredClone(rows))
    if(sql.startsWith('INSERT INTO daily_reward_claims')){
      const key=args[2]??'all_six'
      if(receipts.has(key))return result()
      receipts.add(key)
      return result([{jid}])
    }
    if(sql.startsWith('UPDATE daily_missions SET claimed=TRUE')){
      rows.find(row=>row.mission_type===args[2]).claimed=true
      return result()
    }
    if(sql.startsWith('SELECT COUNT(*)::integer AS total')){
      return result([{total:rows.filter(row=>row.claimed&&args[2].includes(row.mission_type)).length}])
    }
    if(sql.startsWith('SELECT level_snapshot'))return result([{level_snapshot:level}])
    if(sql.startsWith('UPDATE wallets SET cash')){credits.push(args[0]);return result()}
    if(sql.startsWith('SELECT id FROM items'))return result([{id:args[0]}])
    if(sql.startsWith('INSERT INTO inventories')||sql.startsWith('INSERT INTO transactions'))return result()
    if(sql.startsWith('SELECT * FROM pets'))return result()
    throw Error('Unexpected query in fixture: '+sql)
  }}
  class FrozenDate extends Date{
    constructor(...args){super(...(args.length?args:['2026-12-04T23:49:39Z']))}
  }
  const calls=runInNewContext(source+'\n;({claimDailyMissionsV2, claimDailyV2})',{
    ...rotation,db:{connect:async()=>client},ensureUser:async()=>{},
    grantExpInTransaction:async()=>{},rebootEconomyEnabled:()=>enabled,
    awardNatalStars:async()=>0,natalRuntimeEnabled:()=>false,
    Intl,Date:FrozenDate,console:{log(){}},
  })
  return {rows,credits,receipts,claim:()=>calls.claimDailyMissionsV2(jid),daily:()=>calls.claimDailyV2(jid)}
}

test('repairs the complete legacy board before payout and uses evidenced progress',async()=>{
  const f=fixture()
  const r=await f.claim()
  assert.equal(r.cash,44000)
  assert.equal(r.exp,41250)
  assert.equal(r.claimed,5)
  assert.deepEqual(f.credits,[44000])
  assert.equal(f.receipts.has('all_six'),false)
  const shop=f.rows.find(row=>row.mission_type==='shop')
  assert.equal(shop.target,3)
  assert.equal(shop.progress,2)
  assert.equal(shop.claimed,false)
  assert.equal(shop.level_snapshot,220)
  const replay=await f.claim()
  assert.equal(replay.cash,0)
  assert.deepEqual(f.credits,[44000])
})

test('keeps the valid full budget once all corrected goals are evidenced',async()=>{
  const f=fixture({totals:{...eventTotals,shop:3}})
  const r=await f.claim()
  assert.equal(r.cash,55000)
  assert.equal(r.exp,50000)
  assert.equal(r.boxes,4)
  assert.ok(f.receipts.has('all_six'))
  assert.equal((await f.claim()).cash,0)
})

test('keeps paid legacy receipts and blocks an unearned completion bonus',async()=>{
  const f=fixture({claimed:legacy.map(m=>m.type)})
  const r=await f.claim()
  assert.equal(r.cash,0)
  assert.equal(r.claimed,0)
  assert.equal(f.receipts.has('all_six'),false)
  assert.equal(f.rows.find(row=>row.mission_type==='battle').reward_cash,75000)
  assert.deepEqual(f.credits,[])
})

test('rejects legacy mode on the production database before daily settlement',async()=>{
  const f=fixture({enabled:false})
  await assert.rejects(f.claim(),/exige a economia V2/)
  await assert.rejects(f.daily(),/exige a economia V2/)
  assert.deepEqual(f.credits,[])
})
