import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {raidDruidSupport} from '../src/neon/raid-cooperative-roles.js'
import {restoreVitalPersistentHp} from '../src/neon/vital-pets.js'
const source=readFileSync(new URL('../src/neon/games.js',import.meta.url),'utf8')
const start=source.indexOf('    // Druida III/V: cura cooperativa')
const end=source.indexOf('\n    for(const p of alive){',start)
assert.ok(start>=0&&end>start)
const supportRound=new Function('rebootEconomyEnabled','raidDruidSupport','restoreVitalPersistentHp','alive','s','classFinalRoundHealing','events',source.slice(start,end))
const member=(jid,hp=500,stage=5,classId='druid',extra={})=>({jid,name:jid,hp,maxHp:1000,heroPersistentMaxHp:800,alive:true,classApplied:true,classId,awakeningStage:stage,...extra})
test('Druida III/V cura aliado vivo em cadência, nunca a si mesmo ou herói legado',()=>{
 const d=member('d',1000,3),a=member('a',500,5,'paladin'),dead=member('dead',0),hero=member('hero',100,5,'warrior',{heroId:'pecado_ban'})
 assert.deepEqual(raidDruidSupport([d,a,dead,hero],7),[])
 assert.deepEqual(raidDruidSupport([d,a,dead,hero],8),[{source:'d',target:'a',healed:25}])
 assert.equal(a.hp,525);assert.equal(d.alliedHealing,25);assert.equal(dead.hp,0);assert.equal(hero.hp,100)
 assert.deepEqual(raidDruidSupport([member('solo',300)],8),[])
 assert.deepEqual(raidDruidSupport([member('low',1000,2),a],8),[])
})
test('não acumula cura de vários druidas no mesmo alvo/rodada e não ultrapassa HP',()=>{
 const a=member('a',400,5,'warrior'),d1=member('d1',1000),d2=member('d2',1000)
 assert.equal(raidDruidSupport([d2,d1,a],8).length,1)
 assert.equal(a.hp,440);assert.equal(d1.alliedHealing,40);assert.equal(d2.alliedHealing,undefined)
})
test('integração com rodada real preserva cura do golpe final e não altera V1',()=>{
 const a=member('a',500,5,'paladin'),d=member('d',1000),heals=new Map(),events=[]
 supportRound(()=>false,raidDruidSupport,restoreVitalPersistentHp,[a,d],{round:8},heals,events)
 assert.equal(a.hp,500);assert.equal(heals.size,0)
 supportRound(()=>true,raidDruidSupport,restoreVitalPersistentHp,[a,d],{round:8},heals,events)
 assert.equal(a.hp,540);assert.deepEqual(heals.get('a'),{max:800,delta:32})
 assert.equal(events[0].type,'class_ally_heal');assert.equal(events[0].target,'a')
 // A cura própria do aliado no mesmo round deve somar, nunca sobrescrever a cooperativa.
 const i=source.indexOf('if(rebootEconomyEnabled()&&!p.heroId&&healed>0){')
 const j=source.indexOf('\n        if(healed>0) p.classHealingActivations',i)
 assert.ok(i>=0&&j>i)
 const selfHeal=new Function('rebootEconomyEnabled','restoreVitalPersistentHp','p','hpBefore','healed','classFinalRoundHealing',source.slice(i,j))
 const before=a.hp;a.hp+=20
 selfHeal(()=>true,restoreVitalPersistentHp,a,before,20,heals)
 assert.deepEqual(heals.get('a'),{max:800,delta:48})
})
