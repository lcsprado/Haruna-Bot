import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {inventoryWithCurrentGearStats,gearStatsWithEnchants} from '../src/neon/equipment-enchant-view.js'
import {STONES} from '../src/neon/enchantment-stones-catalog.js'
const base={level:10,stars:2,def:437,hp:858,crit:.052,mult:2,starMult:1.04}
const inventory=[{item_id:'armor',category:'armor',equipped:true,quantity:2,upgrade_distribution:[{level:10,stars:2,quantity:1,stats:base},{level:1,quantity:1,stats:{level:1,def:100}}]},{item_id:'other',category:'armor',quantity:1,upgrade_distribution:[{level:10,quantity:1,stats:{def:430,hp:875,crit:.0375}}]},{item_id:'potion',category:'consumable'}]
const applied=[{itemId:'armor',stoneId:'pedra_fortaleza_lendaria_alpha',level:5},{itemId:'armor',stoneId:'pedra_protecao_rara_alpha',level:4}]
test('web: every copy has its own base plus model stones at their actual levels',()=>{
 const out=inventoryWithCurrentGearStats(inventory,applied,STONES)
 const [forged,normal]=out[0].upgrade_distribution
 assert.equal(Math.round(forged.currentStats.def),478)
 assert.equal(forged.currentStats.defPct.toFixed(4),'0.0227')
 assert.equal(forged.currentStats.hp,858)
 assert.equal(forged.currentStats.crit,.052)
 assert.equal(Math.round(normal.currentStats.def),141)
 assert.equal(out[1].upgrade_distribution[0].currentStats.def,430)
 assert.equal(out[1].upgrade_distribution[0].currentStats.defPct,undefined)
 assert.equal(out[2],inventory[2])
 assert.equal(forged.stats,base)
 assert.equal(base.def,437)
 assert.deepEqual(forged.currentStats,gearStatsWithEnchants(base,applied.map(s=>({stone_id:s.stoneId,quantity:1,upgrade_levels:[s.level]})),STONES))
})
test('actual web card renders enchanted stats, keeps copy sorting and percent precision',()=>{
 const src=readFileSync(new URL('../web/app.js',import.meta.url),'utf8')
 const extract=(name,next)=>src.slice(src.indexOf('function '+name+'('),src.indexOf('function '+next+'('))
 const vm={num:n=>String(n),statInt:n=>String(Math.round(n)),item:inventoryWithCurrentGearStats(inventory,applied,STONES)[0]}
 runInNewContext(extract('inventoryEquipmentCopies','inventoryCard')+extract('inventoryLeveledStatsMarkup','inventorySaleLimit')+';cards=inventoryEquipmentCopies(item);markup=inventoryLeveledStatsMarkup(cards.equipped[0],true);reserve=inventoryLeveledStatsMarkup(cards.available[0]);',vm)
 assert.equal(vm.cards.equipped[0].equipment_stars,2)
 assert.match(vm.markup,/478 DEF/)
 assert.match(vm.markup,/2,27%/)
 assert.match(vm.markup,/5,2% CRIT/)
 assert.match(vm.reserve,/141 DEF/)
 assert.doesNotMatch(vm.markup,/437 DEF/)
 const wa=readFileSync(new URL('../src/neon/index.js',import.meta.url),'utf8')
 const api=readFileSync(new URL('../src/neon/web-api.js',import.meta.url),'utf8')
 assert.ok(api.includes('inventory:inventoryWithCurrentGearStats(inventory,appliedStoneUpgrades,STONES)'))
 assert.ok(wa.includes("equipmentStatsAtLevel(p[slot+'_id'],Number(p[slot+'_level']||1),Number(p[slot+'_stars']||1))"))
 assert.ok(wa.includes('DANO adicional'))
})
