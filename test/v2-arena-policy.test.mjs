import test from 'node:test'
import assert from 'node:assert/strict'
import {ARENA_GUARDIANS,arenaLoadout,arenaQuota,arenaReward,arenaVirtualJid,isArenaBotMention} from '../src/neon/v2-arena-policy.js'

test('same real equipment tier, no artificial armor reduction on easy',()=>{
 for(const level of [21,25,30,40,50,60,65,70,273,299]){
  const [e,m,h]=Object.keys(ARENA_GUARDIANS).map(d=>arenaLoadout(level,d))
  assert.equal(e.armor,m.armor);assert.equal(m.armor,h.armor)
  assert.equal(e.weapon,h.weapon)
  assert.equal(e.level,level);assert.equal(e.gearLevel,1);assert.equal(e.stars,1)
  assert.equal(m.gearLevel,5);assert.equal(m.stars,3)
  assert.equal(h.gearLevel,10);assert.equal(h.stars,5)
  assert.ok(e.tier<=level)
 }
 assert.equal(arenaLoadout(69,'easy').armor,'manto_abismo_eterno')
 assert.equal(arenaLoadout(70,'easy').armor,'armadura_deus_eclipse')
 assert.throws(()=>arenaLoadout(70,'constructor'),/inválida/)
})
test('quota and win rewards are shared across levels of difficulty',()=>{
 assert.deepEqual(arenaQuota({day:'2026-12-14',used:4},'2026-12-14'),{day:'2026-12-14',used:4,remaining:1})
 assert.equal(arenaQuota({day:'2026-12-14',used:5},'2026-12-14').remaining,0)
 assert.equal(arenaQuota({day:'2026-12-14',used:5},'2026-12-15').remaining,5)
 assert.deepEqual(arenaReward('easy',true),{cash:0,xp:0})
 assert.deepEqual(arenaReward('medium',true),{cash:2500,xp:150})
 assert.deepEqual(arenaReward('hard',true),{cash:7500,xp:450})
 for(const d of Object.keys(ARENA_GUARDIANS))assert.deepEqual(arenaReward(d,false),{cash:0,xp:0})
})
test('mention matching does not equate phone and LID namespaces or names',()=>{
 assert.equal(isArenaBotMention('12345678901@s.whatsapp.net',['12345678901:2@s.whatsapp.net']),true)
 assert.equal(isArenaBotMention('12345678901@lid',['12345678901@s.whatsapp.net']),false)
 assert.equal(isArenaBotMention('Alpha Bot',['12345678901@s.whatsapp.net']),false)
 assert.equal(arenaVirtualJid('easy'),'arena-npc:easy')
})
