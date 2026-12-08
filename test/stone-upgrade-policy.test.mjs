import test from 'node:test'
import assert from 'node:assert/strict'
import {STONE_UPGRADE_RATES,stoneLevels,stoneLevelValue,stoneRowValue,stoneUpgradeQuote,stoneUpgradeOutcome,stoneUpgradeGroupNotice} from '../src/neon/stone-upgrade-policy.js'
import {STONES} from '../src/neon/enchantment-stones-catalog.js'
import {gearStatsWithEnchants} from '../src/neon/equipment-enchant-view.js'
test('todas as faixas têm exatamente as chances aprovadas e custo crescente',()=>{
 const stone=STONES.pedra_forca_lendaria_alpha
 for(let lv=1;lv<10;lv++){
  const q=stoneUpgradeQuote(stone,lv),counts={success:0,failure:0,breakage:0}
  for(let roll=0;roll<100;roll++)counts[stoneUpgradeOutcome(q,roll)]++
  assert.deepEqual(Object.values(counts),STONE_UPGRADE_RATES[lv-1])
  assert.equal(q.cost,1800*lv)
  assert.ok(q.after>q.before)
 }
 assert.throws(()=>stoneUpgradeQuote(stone,10),/Lv.10/)
})
test('pedras antigas mantêm valores; duas pedras iguais evoluem independentemente',()=>{
 assert.deepEqual(stoneLevels({quantity:3}),[1,1,1])
 assert.deepEqual(stoneLevels({quantity:3,upgrade_levels:[10,4]}),[10,4,1])
 assert.equal(stoneRowValue(35,{quantity:2,upgrade_levels:[10,1]}),84)
 assert.ok(Math.abs(stoneLevelValue(.1,10)-.14)<1e-10)
 const r=gearStatsWithEnchants({atk:100},[{stone_id:'pedra_forca_lendaria_alpha',quantity:2,upgrade_levels:[10,1]}],STONES)
 assert.equal(r.atk,184)
})

test('aviso Web→WA usa recibo confirmado, mostra três resultados e não expõe saldo',()=>{
 const stone=STONES.pedra_forca_lendaria_alpha
 const base={level:4,cost:7200,cash:987654321}
 const make=(outcome,next)=>stoneUpgradeGroupNotice({...base,outcome,next},stone,'Armadura Seráfica','Jogador Teste')
 const success=make('success',5),failure=make('failure',4),broken=make('breakage',null)
 for(const msg of [success,failure,broken]){
  assert.ok(msg.includes(stone.name))
  assert.ok(msg.includes('Armadura Seráfica'))
  assert.ok(msg.includes('Jogador Teste'))
  assert.ok(msg.includes('R$ 7.200'))
  assert.doesNotMatch(msg,/987|Saldo|ATIVIDADE ALPHA/)
 }
 assert.match(success,/SUCESSO/)
 assert.match(success,/Lv\.4 → \*Lv\.5/)
 assert.match(failure,/FALHOU/)
 assert.match(failure,/Permaneceu no \*Lv\.4/)
 assert.match(broken,/PEDRA QUEBRADA/)
 assert.match(broken,/Equipamento intacto/)
 assert.doesNotMatch(broken,/Lv\.0/)
 assert.equal(make('unknown',5),null)
 assert.equal(make('success',7),null)
})
