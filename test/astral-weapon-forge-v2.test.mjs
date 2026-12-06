import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {equipmentGrowthMultiplier} from '../src/neon/equipment-growth-v2.js'
import {planInventoryAutoForge} from '../src/neon/auto-forge-inventory-plan.js'
import {LEGENDARY_BOX_GEAR} from '../src/neon/legendary-box-gear.js'

const id='machado_trovao_astral_20261030'
const source=readFileSync(new URL('../src/neon/db.js',import.meta.url),'utf8')
test('Astral forge is V2-only and manual material matches shared origin',()=>{
 assert.match(source,/classesOnlyRebootEnabled\(\)\?\{machado_trovao_astral_20261030:\{raidLevel:70,materialId:'essencia_eclipse',materialName:'Essência do Eclipse'\}\}:\{\}/)
 assert.match(source,/WHEN 'machado_trovao_astral_20261030' THEN 'essencia_eclipse'/)
 assert.match(source,/RAID_GEAR_FORGE_ORIGINS=Object\.freeze\(\{\.\.\.RAID_WEAPON_FORGE_ORIGINS/)
 assert.match(source,/const origin=RAID_GEAR_FORGE_ORIGINS\[itemId\]/)
 assert.equal(LEGENDARY_BOX_GEAR.find(x=>x.id===id).atk,152)
})
test('Astral uses standard V2 legendary progression, no power reset',()=>{
 assert.equal(equipmentGrowthMultiplier(10,1,true,id),2.5)
 assert.equal(equipmentGrowthMultiplier(1,2,true,id),2.51)
 assert.equal(equipmentGrowthMultiplier(10,5,true,id),2.9)
})
const input={itemId:id,name:'Machado do Trovão Astral',category:'weapon',rarity:'legendary',quantity:2,tiers:[{level:10,quantity:2}],bound:0,equipped:true,materialId:'essencia_eclipse',materialName:'Essência do Eclipse',materials:30,materialCosts:[0,30,50,80,120],upgradeBase:1000,cash:10000000,bank:0}
test('Two Lv10 copies and 30 essences enable exactly one star, not free upgrades',()=>{
 const p=planInventoryAutoForge(input)
 assert.equal(p.canExecute,true)
 assert.equal(p.starsAfter,2)
 assert.equal(p.quantityAfter,1)
 assert.equal(p.fragments,30)
 assert.deepEqual(p.consumedTiers,[{level:10,qty:2}])
 assert.ok(p.total>0)
 assert.equal(planInventoryAutoForge({...input,materials:29}),null)
 assert.equal(planInventoryAutoForge({...input,bound:2}),null)
})
test('Astral autoforge reaches five stars only with four donor copies and 280 essences',()=>{
 const p=planInventoryAutoForge({...input,quantity:5,tiers:[{level:10,quantity:5}],materials:280})
 assert.equal(p.starsAfter,5)
 assert.equal(p.quantityAfter,1)
 assert.equal(p.fragments,280)
})
