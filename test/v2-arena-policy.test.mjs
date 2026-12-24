import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {ARENA_GUARDIANS,arenaLoadout,arenaBaseStats,arenaQuota,arenaReward,arenaVirtualJid,isArenaBotMention,ALPHA_ARENA_TAUNTS,alphaArenaTaunt} from '../src/neon/v2-arena-policy.js'

test('endgame opponents have independent fixed ceilings and actual equipment upgrade rules',()=>{
 for(const level of [273,296,300,450,999]){
  const [e,m,h]=Object.keys(ARENA_GUARDIANS).map(d=>arenaLoadout(level,d))
  assert.equal(e.level,270);assert.equal(m.level,295);assert.equal(h.level,450)
  assert.equal(e.armor,'armadura_titan');assert.deepEqual(e.slots.armor,{level:1,stars:1})
  assert.equal(m.armor,'couraca_eclipse_real_20261030');assert.deepEqual(m.slots.weapon,{level:10,stars:2})
  assert.equal(h.weapon,'poco_lamina_abismo_20261116');assert.equal(h.armor,'poco_armadura_eclipse_20261116')
  assert.deepEqual(h.slots.armor,{level:10,stars:5})
 }
 for(const level of [21,25,30,40,50,60,65,70,100,199]){
  const e=arenaLoadout(level,'easy')
  assert.equal(e.level,level);assert.ok(e.tier<=level)
  assert.deepEqual(e.slots.armor,{level:1,stars:1})
  assert.equal(arenaLoadout(level,'hard').level,450)
 }
 assert.equal(arenaLoadout(69,'easy').armor,'manto_abismo_eterno')
 assert.equal(arenaLoadout(70,'easy').armor,'armadura_deus_eclipse')
 assert.throws(()=>arenaLoadout(70,'constructor'),/inválida/)
 assert.deepEqual(arenaBaseStats(450,{hp:65,atk:22,def:6,spd:9}),{max_hp:3757,atk:930,def:460,spd:468})
})
test('quota and win rewards are shared across levels of difficulty',()=>{
 assert.deepEqual(arenaQuota({day:'2026-12-14',used:4},'2026-12-14'),{day:'2026-12-14',used:4,remaining:2})
 assert.equal(arenaQuota({day:'2026-12-14',used:5},'2026-12-14').remaining,1)
 assert.equal(arenaQuota({day:'2026-12-14',used:6},'2026-12-14').remaining,0)
 assert.equal(arenaQuota({day:'2026-12-14',used:6},'2026-12-15').remaining,6)
 assert.deepEqual(arenaReward('easy',true),{cash:5000,xp:500,petXp:50,fragments:2})
 assert.deepEqual(arenaReward('medium',true),{cash:15000,xp:1500,petXp:150,fragments:5})
 assert.deepEqual(arenaReward('hard',true),{cash:50000,xp:5000,petXp:500,fragments:15})
 for(const d of Object.keys(ARENA_GUARDIANS))assert.deepEqual(arenaReward(d,false),{cash:0,xp:0,petXp:0,fragments:0})
})
test('mention matching does not equate phone and LID namespaces or names',()=>{
 assert.equal(isArenaBotMention('12345678901@s.whatsapp.net',['12345678901:2@s.whatsapp.net']),true)
 assert.equal(isArenaBotMention('12345678901@lid',['12345678901@s.whatsapp.net']),false)
 assert.equal(isArenaBotMention('Alpha Bot',['12345678901@s.whatsapp.net']),false)
 assert.equal(arenaVirtualJid('easy'),'arena-npc:easy')
})

test('Alpha taunts rotate through 15 distinct lines and stay inside the single Arena menu',()=>{
 assert.equal(ALPHA_ARENA_TAUNTS.length,15)
 assert.equal(new Set(ALPHA_ARENA_TAUNTS).size,15)
 assert.ok(ALPHA_ARENA_TAUNTS.every(t=>t.length<140&&!t.includes('\n')))
 for(let i=0;i<15;i++)assert.equal(alphaArenaTaunt(()=>(i+0.5)/15),ALPHA_ARENA_TAUNTS[i])
 const wa=readFileSync(new URL('../src/neon/index.js',import.meta.url),'utf8')
 const menu=wa.split('async function showAlphaArenaMenu(')[1].split('async function resolvePlayerJid(')[0]
 assert.equal((menu.match(/alphaArenaTaunt\(\)/g)||[]).length,1)
 assert.equal((menu.match(/await reply\(/g)||[]).length,1)
 assert.match(menu,/state\.remaining/)
 assert.match(menu,/arena_select/)
})
