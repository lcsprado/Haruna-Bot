import test from 'node:test'
import assert from 'node:assert/strict'
import {DODGE_STONES,DODGE_GEAR,stoneDodgeRate,equipmentDodgeRate,dodgeDistribution,resolveDodge} from '../src/neon/dodge-build-qa.js'
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10)
test('raridade, progressão, categorias e orçamento de equipamento',()=>{
 assert.deepEqual(DODGE_STONES.map(x=>x.rate),[.005,.01,.015,.02])
 assert.ok(DODGE_STONES.every(x=>x.percentage&&x.slots.length===1&&x.slots[0]==='boots'))
 near(stoneDodgeRate('legendary',10),.03)
 assert.throws(()=>stoneDodgeRate('legendary',11))
 assert.throws(()=>stoneDodgeRate('other',1))
 assert.ok(DODGE_GEAR.boots.spd<10&&DODGE_GEAR.armor.def<117&&DODGE_GEAR.armor.hp<185&&DODGE_GEAR.armor.crit<.02)
 const full={boots:true,armor:true,stone:{rarity:'legendary',level:10}}
 near(equipmentDodgeRate(full),.06)
 near(equipmentDodgeRate({...full,context:'pve'}),.08)
})
test('limites, combinações e preservação das chances existentes',()=>{
 for(const context of ['pvp','pve'])for(const classId of ['monk','paladin','archer','warrior','mage','assassin','necromancer','druid','samurai','berserker'])
 for(let stage=0;stage<=5;stage++)for(const petDodge of [0,.03,.05,.10,.20])for(const equipmentDodge of [0,.02,.03,.05,.06,.08,.50]){
  const opts={context,classId,stage,petDodge,equipmentDodge},d=dodgeDistribution(opts)
  assert.ok(d.total<=(context==='pvp'?.15:.25)+1e-10)
  near(d.total,d.petChance+d.classChance+d.gearChance)
  assert.ok(d.skillChance<=d.total)
  near(d.petChance,dodgeDistribution({...opts,equipmentDodge:0}).petChance)
  near(d.classChance,dodgeDistribution({...opts,equipmentDodge:0}).classChance)
  if(classId!=='monk'||stage<2)near(d.skillChance,0)
  for(const roll of [0,.029,.039,.06,.09,.13,.24,.99]){
   const r=resolveDodge({...opts,roll,incoming:100})
   assert.equal(r.monkTrigger,classId==='monk'&&stage>=2&&['class','equipment'].includes(r.source))
   assert.equal(r.dodged,r.source!==null)
  }
 }
})
test('gatilhos independentes; sem dano, pet, outras classes e não despertado',()=>{
 const o={classId:'monk',stage:5,petDodge:.03,equipmentDodge:.06,context:'pvp',incoming:100}
 near(dodgeDistribution(o).total,.124672)
 near(dodgeDistribution(o).skillChance,.094672)
 assert.deepEqual(resolveDodge({...o,roll:.01}),{dodged:true,source:'pet',monkTrigger:false})
 assert.deepEqual(resolveDodge({...o,roll:.04}),{dodged:true,source:'class',monkTrigger:true})
 assert.deepEqual(resolveDodge({...o,roll:.10}),{dodged:true,source:'equipment',monkTrigger:true})
 assert.deepEqual(resolveDodge({...o,roll:.2}),{dodged:false,source:null,monkTrigger:false})
 assert.deepEqual(resolveDodge({...o,roll:0,incoming:0}),{dodged:false,source:null,monkTrigger:false})
 assert.equal(resolveDodge({...o,roll:.07,stage:1}).monkTrigger,false)
 assert.equal(resolveDodge({...o,roll:.04,classId:'paladin'}).monkTrigger,false)
 assert.equal(resolveDodge({...o,roll:.04,applied:false}).monkTrigger,false)
})

test('B/C ampliam esquiva sem mudar o custo de atributos; preservam A',()=>{
 const full={boots:true,armor:true,stone:{rarity:'legendary',level:10}}
 near(equipmentDodgeRate({...full,profile:'A'}),.06)
 near(equipmentDodgeRate({...full,profile:'B'}),.12)
 near(equipmentDodgeRate({...full,profile:'C'}),.15)
 near(stoneDodgeRate('legendary',10,'C'),.06)
 for(const profile of ['B','C'])for(const context of ['pvp','pve'])for(const classId of ['monk','paladin','archer','warrior','mage','assassin','necromancer','druid','samurai','berserker'])for(let stage=0;stage<=5;stage++)for(const petDodge of [0,.03,.05,.10,.20])for(const equipmentDodge of [0,.02,.05,.08,.12,.15,.20,.50]){
  const opts={classId,stage,petDodge,equipmentDodge,context,profile},d=dodgeDistribution(opts)
  assert.ok(d.total<=(profile==='B'?(context==='pvp'?.20:.30):(context==='pvp'?.25:.35))+1e-10)
  for(const roll of [0,.029,.039,.06,.09,.13,.24,.99]){const q=resolveDodge({...opts,incoming:100,roll});assert.equal(q.monkTrigger,classId==='monk'&&stage>=2&&['class','equipment'].includes(q.source))}
 }
 assert.throws(()=>equipmentDodgeRate({profile:'invalid'}))
})
