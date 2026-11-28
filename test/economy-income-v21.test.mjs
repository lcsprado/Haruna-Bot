import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {levelIncomeBonusPercent,levelIncomeGross} from '../src/neon/economy-income-v21.js'
import {applyV2OwnerEvent} from '../src/neon/reboot-pet-xp-event.js'
import {miningSessionCash,miningSessionQuote,miningSessionOutcome} from '../src/neon/mining-session-v2.js'
import {dailyV2ScaledBudget} from '../src/neon/daily-mission-rotation.js'

test('income bands and rounding preserve starter and scale through 200+',()=>{
 for(const [lv,bonus] of [[1,0],[29,0],[30,10],[59,10],[60,20],[89,20],[90,35],[119,35],[120,50],[149,50],[150,65],[199,65],[200,80],[500,80]]){
   assert.equal(levelIncomeBonusPercent(lv),bonus)
   assert.equal(levelIncomeGross(3000,lv),3000+30*bonus)
 }
 assert.equal(levelIncomeGross(3000,142),4500)
 assert.equal(levelIncomeGross(3000,155),4950)
 for(const n of [-1,1.5,NaN,Infinity])assert.throws(()=>levelIncomeGross(n,155))
 assert.throws(()=>levelIncomeBonusPercent(0))
})
function fakeEvent(rows=[]){
 const calls=[]
 return {calls,c:{query:async(sql,args)=>{calls.push({sql,args});return {rows:sql.includes('SELECT b.key')?rows:[]}}}}
}
test('level bonus and owner event use the larger value, consuming only incremental event allowance',async()=>{
 let f=fakeEvent()
 assert.equal(await applyV2OwnerEvent(f.c,'u',['dinheiro'],3000,{enabled:true,incomeFloor:4950}),4950)
 assert.equal(f.calls.length,1)
 f=fakeEvent([{key:'event',multiplier:1.5,remaining:10000}])
 assert.equal(await applyV2OwnerEvent(f.c,'u',['dinheiro'],3000,{enabled:true,incomeFloor:4950}),4950)
 assert.equal(f.calls.length,1)
 f=fakeEvent([{key:'event',multiplier:2,remaining:10000}])
 assert.equal(await applyV2OwnerEvent(f.c,'u',['dinheiro'],3000,{enabled:true,incomeFloor:4950}),6000)
 assert.equal(f.calls[1].args[1],8950)
 f=fakeEvent([{key:'event',multiplier:2,remaining:2000}])
 assert.equal(await applyV2OwnerEvent(f.c,'u',['dinheiro'],3000,{enabled:true,incomeFloor:4950}),5000)
 assert.equal(f.calls[1].args[1],1950)
})
test('legacy calls, chance rolls and ordinary event budget retain original behavior',async()=>{
 let f=fakeEvent([{key:'event',multiplier:2,remaining:10000}])
 assert.equal(await applyV2OwnerEvent(f.c,'u',['dinheiro'],3000,{enabled:true}),6000)
 assert.equal(f.calls[1].args[1],7000)
 f=fakeEvent([{key:'event',multiplier:2,remaining:20}])
 assert.equal(await applyV2OwnerEvent(f.c,'u',['sorte'],1,{enabled:true,roll:true}),2)
 assert.equal(f.calls[1].args[1],19)
 f=fakeEvent()
 assert.equal(await applyV2OwnerEvent(f.c,'u',['dinheiro'],3000,{enabled:false,incomeFloor:4950}),3000)
 assert.equal(f.calls.length,0)
})
test('only V2 manual work and transport apply one income floor before settlement',()=>{
 const read=p=>readFileSync(new URL('../src/neon/'+p,import.meta.url),'utf8')
 const db=read('db.js'),progress=read('progression.js')
 assert.equal((db.match(/levelIncomeGross\(baseGross,level\)/g)||[]).length,1)
 assert.equal((progress.match(/levelIncomeGross\(baseGross,level\)/g)||[]).length,2)
 assert.equal((progress.match(/incomeFloor:incomeGross/g)||[]).length,2)
 assert.match(db,/incomeFloor:incomeGross/)
 assert.match(progress,/v2TravelSettlement\(gross,/)
})
test('daily income already exceeds proposal at active levels and remains unchanged',()=>{
 for(const [lv,cash] of [[131,35000],[142,35000],[155,45000],[158,45000]])assert.equal(dailyV2ScaledBudget(lv).cash,cash)
})
test('new mining cash curve, same quote and payout, previous contracts unchanged',()=>{
 for(const [seconds,cash] of [[1800,2000],[3600,4500],[7200,10000],[14400,22000],[28800,48000],[43200,75000]]){
  assert.equal(miningSessionCash('aco',seconds),cash)
  for(const pickaxe_id of ['madeira','ferro','aco','ouro','diamante']){
   const quote=miningSessionQuote(pickaxe_id,16,seconds)
   const row={pickaxe_id,started_at:100,ends_at:100+seconds,policy_version:3,roll_seed:'ab'.repeat(32)}
   assert.equal(miningSessionOutcome(row,row.ends_at).cash,quote.cash)
   assert.equal(miningSessionOutcome({...row,policy_version:2},row.ends_at).xp,quote.xp)
   assert.deepEqual(miningSessionOutcome({...row,policy_version:2},row.ends_at).stones,miningSessionOutcome(row,row.ends_at).stones)
  }
 }
 const long={pickaxe_id:'aco',started_at:100,ends_at:43300,policy_version:3,roll_seed:'ab'.repeat(32)}
 assert.equal(miningSessionOutcome(long,1900).cash,2000)
 assert.equal(miningSessionOutcome(long,399).cash,0)
 assert.equal(miningSessionOutcome({...long,policy_version:2},43300).cash,36000)
})
