import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {ECLIPSE,eclipseAvailable,eclipseRewards,eclipseStats,eclipseScheduled,eclipsePhase} from '../src/neon/eclipse-noturno-rules.js'
import {openEclipseBox,settleEclipseRewards,seedEclipseItems,ECLIPSE_RESULT_KEY} from '../src/neon/eclipse-noturno.js'
import {miningSessionQuote,miningSessionOutcome} from '../src/neon/mining-session-v2.js'
import {miningPurchaseQuote,miningRepairQuote} from '../src/neon/torre-mineracao-4h.js'
import {petCollarDamage} from '../src/neon/pet-collars.js'
const room={eventId:ECLIPSE.id,mode:'event',active:true,hp:1}
test('Eclipse is one dated event; boundaries and legacy isolation',()=>{
 assert.equal(eclipseScheduled(),true)
 assert.equal(eclipseScheduled({start:null,end:null}),false)
 assert.equal(ECLIPSE.start,Date.parse('2026-11-30T23:00:00Z'))
 assert.equal(ECLIPSE.end,Date.parse('2026-11-30T23:45:00Z'))
 const {start,end}=ECLIPSE,schedule={start,end}
 assert.equal(eclipseScheduled(schedule),true)
 assert.equal(eclipseAvailable(room,start-1,schedule),false)
 assert.equal(eclipseAvailable(room,start,schedule),true)
 assert.equal(eclipseAvailable(room,end,schedule),false)
 assert.equal(eclipseAvailable({...room,eventId:'eclipse'},start,schedule),false)
 assert.equal(eclipseAvailable({...room,hp:0},start,schedule),false)
})
test('four phases at exact HP boundaries',()=>{
 assert.equal(ECLIPSE.hp,700000)
 assert.deepEqual([700000,525001,525000,350001,350000,175001,175000,1].map(h=>eclipsePhase(h).atk),[220,220,250,250,280,280,320,320])
})
const participants={a:{name:'A',damage:350000},b:{name:'B',damage:210000},c:{name:'C',damage:105000},d:{name:'D',damage:35000}}
test('victory: fixed damage pool and exact prizes',()=>{
 const r=eclipseRewards(participants,true)
 assert.deepEqual(r.map(x=>x.cash),[20000,12000,6000,2000])
 assert.deepEqual(r.map(x=>x.exp),[7500,4500,2250,750])
 assert.deepEqual(r.map(x=>x.drops.find(d=>d.id===ECLIPSE.sovereign||d.id===ECLIPSE.insignia).id),[ECLIPSE.sovereign,ECLIPSE.insignia,ECLIPSE.insignia,ECLIPSE.insignia])
 assert.deepEqual(r.map(x=>x.drops.find(d=>d.id==='caixa_epica').quantity),[5,3,3,2])
 assert.equal(r.filter(x=>x.drops.some(d=>d.id===ECLIPSE.box)).length,2)
 assert.equal(r.flatMap(x=>x.drops).filter(x=>x.id==='fragmento_universal_raid').reduce((s,x)=>s+x.quantity,0),60)
})
test('timeout: no exclusive items; reduced proportional pool and minimum damage',()=>{
 const r=eclipseRewards({a:{damage:140000},b:{damage:70000},c:{damage:35000},d:{damage:30000},e:{damage:29999}},false)
 assert.deepEqual(r.map(x=>x.drops.map(d=>[d.id,d.quantity])),[[['caixa_epica',2]],[['caixa_epica',1]],[['caixa_epica',1]],[['caixa_epica',1]],[]])
 assert.deepEqual(r.map(x=>x.cash),[4000,2000,1000,857,0])
 assert.equal(r[4].exp,0)
 assert.equal(eclipseRewards({},false).length,0)
 assert.deepEqual(eclipseRewards({a:{damage:1}},false)[0].drops,[])
})
test('bounded payout even if overkill and tie is deterministic',()=>{
 for(let i=1;i<200;i++){
 const p=Object.fromEntries(Array.from({length:i%12+1},(_,n)=>['p'+n,{damage:(i*9371+n*77119)%1400000}]))
 for(const defeated of [true,false]){
 const r=eclipseRewards(p,defeated)
 assert.ok(r.reduce((s,x)=>s+x.cash,0)<=(defeated?ECLIPSE.cash:ECLIPSE.lossCash))
 assert.ok(r.reduce((s,x)=>s+x.exp,0)<=(defeated?ECLIPSE.xp:ECLIPSE.lossXp))
 assert.ok(r.reduce((s,x)=>s+x.damage,0)<=ECLIPSE.hp)
 }
 }
 assert.equal(eclipseRewards({z:{damage:20000},a:{damage:20000}},false)[0].jid,'a')
})
test('exclusive equipment actual effects and no store purchase',()=>{
 assert.deepEqual(eclipseStats({atk:1000,def:400,maxHp:2000,hp:1000},{eclipseStatRate:.01}),{atk:1010,def:404,maxHp:2020,hp:1010})
 assert.equal(petCollarDamage(1000,ECLIPSE.collar),860)
 const q=miningSessionQuote(ECLIPSE.pickaxe,15,3600)
 assert.equal(q.stoneChancePercent,13);assert.equal(q.usesAfter,14);assert.equal(q.maxUses,15)
 assert.equal(miningRepairQuote(ECLIPSE.pickaxe,0).costCash,25000)
 assert.throws(()=>miningPurchaseQuote(ECLIPSE.pickaxe))
 assert.equal(miningSessionOutcome({pickaxe_id:'obsidiana',policy_version:3,started_at:0,ends_at:3600,roll_seed:'ab'.repeat(32)},3600).ticks,12)
})
test('settlement persists receipt and does not recredit on replay',async()=>{
 const receipts=new Map(),items=[],cash=[],xp=[]
 const c={query:async(sql,p)=>{
 if(sql.startsWith('SELECT value'))return {rows:receipts.has(p[0])?[{value:receipts.get(p[0])}]:[]}
 if(sql.startsWith('INSERT INTO inventories')){items.push(p);return {rows:[]}}
 if(sql.startsWith('INSERT INTO trevo_settings')){receipts.set(p[0],JSON.parse(p[1]));return {rows:[]}}
 throw Error(sql)
 }}
 let saves=0
 const options={credit:async(_c,j,n)=>cash.push([j,n]),grantExp:async(_c,j,n)=>xp.push([j,n]),save:async(_c,s)=>{saves++;assert.equal(s.active,false)}}
 const s={name:ECLIPSE.name,maxHp:ECLIPSE.hp,participants}
 const first=await settleEclipseRewards(c,s,true,options)
 assert.deepEqual(await settleEclipseRewards(c,s,true,options),first)
 assert.equal(saves,1);assert.equal(cash.reduce((sum,x)=>sum+x[1],0),40000);assert.equal(xp.reduce((sum,x)=>sum+x[1],0),15000)
 assert.equal(items.filter(x=>x[1]===ECLIPSE.box).length,2)
 assert.ok(receipts.has(ECLIPSE_RESULT_KEY))
})
test('box consumes once per message; duplicate pickaxe falls back to collar',async()=>{
 let boxes=3,pickaxe=false,collars=0;const receipts=new Map()
 const client={release(){},query:async(sql,p)=>{
 if(['BEGIN','COMMIT','ROLLBACK'].includes(sql)||sql.startsWith('SELECT jid'))return {rows:[]}
 if(sql.startsWith('SELECT value'))return {rows:receipts.has(p[0])?[{value:receipts.get(p[0])}]:[]}
 if(sql.startsWith('SELECT quantity'))return {rows:[{quantity:boxes}]}
 if(sql.startsWith('INSERT INTO mining_pickaxes')){if(pickaxe)return {rowCount:0};pickaxe=true;return {rowCount:1}}
 if(sql.startsWith('INSERT INTO inventories')){collars++;return {rowCount:1}}
 if(sql.startsWith('UPDATE inventories')){boxes--;return {rowCount:1}}
 if(sql.startsWith('INSERT INTO trevo_settings')){receipts.set(p[0],JSON.parse(p[1]));return {rowCount:1}}
 throw Error(sql)
 }}
 const db={connect:async()=>client}
 assert.equal((await openEclipseBox(db,'a','one',{roll:()=>1})).prize,'pickaxe')
 assert.equal((await openEclipseBox(db,'a','one',{roll:()=>0})).prize,'pickaxe');assert.equal(boxes,2)
 assert.equal((await openEclipseBox(db,'a','two',{roll:()=>1})).prize,'collar')
 assert.equal((await openEclipseBox(db,'a','three',{roll:()=>0})).prize,'collar')
 assert.equal(boxes,0);assert.equal(collars,2)
 await assert.rejects(openEclipseBox(db,'a','four'),/não possui/)
})
test('startup and real boss selection are connected; ordinary legacy events remain disabled',()=>{
 const index=readFileSync(new URL('../src/neon/index.js',import.meta.url),'utf8')
 const games=readFileSync(new URL('../src/neon/games.js',import.meta.url),'utf8')
 assert.match(index,/await seedEclipseItems\(db\)/)
 assert.match(index,/scheduleUntil\(eclipseTick,ECLIPSE.end/)
 assert.match(index,/openEclipseBox\(db,sender/)
 assert.match(games,/await loadGame\(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event'\)/)
 assert.match(games,/if\(s.hp<=0&&s.eventId===ECLIPSE.id\)/)
 assert.match(games,/settleEclipse\(c,s,Number\(s.hp\)<=0,now\)/)
 assert.match(games,/if\(rebootEconomyEnabled\(\)\)return \{due:false,disabled:true,reason:'eclipse_v2_disabled'\}/)
})
