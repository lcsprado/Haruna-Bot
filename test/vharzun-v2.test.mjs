import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {VHARZUN as G,vharzunSchedule,vharzunState,vharzunAvailable,vharzunPhase,vharzunRewards,vharzunBulletinDue,vharzunPrivateNotice,readVharzunWeb} from '../src/neon/vharzun-v2.js'
import {miningQuote,miningRepairQuote,miningPurchaseQuote} from '../src/neon/torre-mineracao-4h.js'
import {miningSessionQuote,miningSessionCash,MINING_HOURLY,miningDurationOptions} from '../src/neon/mining-session-v2.js'
const env={ALPHA_REBOOT_MODE:'classes_only',ALPHA_MINING_MODE:'homologation',ALPHA_MINING_DB_CONFIRMED:'test-only',DATABASE_URL:'postgresql://x:x@localhost/alpha_test_vharzun',ALPHA_VHARZUN_2026:'enabled',ALPHA_VHARZUN_START:'2026-12-19T20:00:00-03:00'}
test('fail closed: no schedule without explicit V2 activation and a valid date',()=>{
 assert.equal(vharzunSchedule({}),null)
 assert.equal(vharzunSchedule({...env,ALPHA_VHARZUN_START:'2026-12-32T20:00:00-03:00'}),null)
 assert.equal(vharzunSchedule({...env,ALPHA_VHARZUN_START:'2026-12-19T20:12:00-03:00'}),null)
 const schedule=vharzunSchedule(env)
 assert.equal(schedule.end-schedule.start,86400000)
 const state=vharzunState(schedule)
 assert.equal(vharzunAvailable(state,schedule.start-1,schedule),false)
 assert.equal(vharzunAvailable(state,schedule.start,schedule),true)
 assert.equal(vharzunAvailable(state,schedule.end,schedule),false)
 assert.equal(vharzunAvailable({...state,eventId:'other'},schedule.start,schedule),false)
 assert.deepEqual([8000000,6000000,4000000,2000000,0].map(h=>vharzunPhase(h).atk),[200,250,300,350,350])
})
test('Noxaris approved attributes and existing duration limit',()=>{
 const q=miningQuote('noxaris')
 assert.equal(q.stoneChancePercent,12.5);assert.equal(q.maxUses,10);assert.equal(q.fullRepairCash,24000)
 assert.deepEqual(q.rarityWeights,[42,36,18,4]);assert.equal(MINING_HOURLY.noxaris.xp,300)
 assert.equal(miningSessionCash('noxaris',43200),90000)
 const full=miningSessionQuote('noxaris',10,36000)
 assert.equal(full.cash,73800);assert.equal(full.xp,3000);assert.equal(full.usesAfter,0)
 assert.throws(()=>miningSessionQuote('noxaris',10,39600),/Resistência/)
 assert.equal(miningRepairQuote('noxaris',0).costCash,24000)
 assert.equal(miningDurationOptions(10).at(-1),36000)
 assert.throws(()=>miningPurchaseQuote('noxaris'),/nao esta a venda/)
})
test('all qualifying winners receive a pickaxe; rank rewards capped; no timeout payouts',()=>{
 const p={a:{damage:4000000},b:{damage:2500000},c:{damage:1200000},d:{damage:299999},e:{damage:1}}
 const result=vharzunRewards(p,0,true)
 assert.deepEqual(result.map(x=>x.eligible),[true,true,true,false,false])
 assert.equal(result.reduce((n,p)=>n+p.cash,0),650000)
 const boundary=vharzunRewards({a:{damage:6000001},b:{damage:1000000},c:{damage:999999}},0,true)
 assert.deepEqual(boundary.map(p=>p.eligible),[true,true,false])
 assert.deepEqual(boundary.map(p=>p.rewardEligible),[true,true,true])
 assert.equal(boundary[2].cash,150000)
 assert.equal(boundary[2].exp,45000)
 assert.equal(result.reduce((n,p)=>n+p.exp,0),185000)
 assert.deepEqual(vharzunRewards({a:{damage:300000}},7700000,false),[])
 assert.throws(()=>vharzunRewards({a:{damage:8000001}},0,true),/Dano divergente/)
})
test('bulletin slots: no duplicate opening slot, no post-deadline progress; routine notices muted',()=>{
 const s=vharzunSchedule(env),state=vharzunState(s)
 assert.equal(vharzunBulletinDue(state,s.start,s.start),false)
 assert.equal(vharzunBulletinDue(state,s.start+1800000,s.start+1800001),true)
 assert.equal(vharzunBulletinDue(state,s.start+1800000,s.start+2100000),false)
 assert.equal(vharzunBulletinDue(state,s.end,s.end),false)
 for(const m of ['AUTOCURA','TROCA AUTOMÁTICA DE PET','FASE 2','BOLETIM FINAL DOS PETS','BOSS ENCERRADO'])assert.equal(vharzunPrivateNotice(m),false)
 assert.equal(vharzunPrivateNotice('VOCÊ CAIU NO BOSS'),true)
 const router=readFileSync(new URL('../src/neon/index.js',import.meta.url),'utf8')
 assert.match(router,/if\(quietVharzun\)/);assert.match(router,/bossAutoReply\(jid,message\)/);assert.match(router,/if\(resultDone\)stopVharzun\(\)/);assert.match(router,/vharzunBulletinDue\(current,windowStart,now\)/)
 assert.match(router,/boss_progress_30m:/);assert.match(router,/ON CONFLICT\(key\) DO NOTHING RETURNING key/)
})
test('Web snapshot excludes account IDs and only exposes the active event',async()=>{
 const s=vharzunSchedule(env),state=vharzunState(s)
 state.participants={'private-fixture':{name:'Player',damage:5}}
 let reads=0
 const db={query:async()=>{reads++;return {rows:[{state,updated_at:1}]}}}
 assert.equal(await readVharzunWeb(db,s.start-1,s),null);assert.equal(reads,0)
 const r=await readVharzunWeb(db,s.start,s)
 assert.equal(r.hp,G.hp);assert.ok(!JSON.stringify(r).includes('private-fixture'))
})
