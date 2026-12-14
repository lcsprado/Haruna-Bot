import test from 'node:test'
import assert from 'node:assert/strict'
import {STONES,MINING_RARITY_WEIGHTS,planStoneApplication,miningStoneVariant} from '../src/neon/enchantment-stones-catalog.js'
import {MINING_DURATION_SECONDS,MINING_GUARANTEED_REWARD,MINING_PICKAXES,MINING_PICKAXE_SOURCES,MINING_STONE_TABLE,miningPickaxesBySource,miningQuote,miningPurchaseQuote,miningRepairQuote,miningStartQuote,miningActivityGuard,settleMiningExpedition} from '../src/neon/torre-mineracao-4h.js'

test('4 horas fixas; porcentagem depende exclusivamente da picareta',()=>{
  assert.equal(MINING_DURATION_SECONDS,14400)
  assert.deepEqual(Object.fromEntries(Object.entries(MINING_PICKAXES).map(([id,row])=>[id,row.stoneChancePercent])),{
    madeira:3,ferro:6,aco:10,ouro:12,diamante:15,obsidiana:13,noxaris:12.5
  })
  assert.equal(miningQuote('madeira').durationSeconds,14400)
  assert.throws(()=>miningQuote('sem_picareta'),/inválida/)
})
test('antes de 4h, não entrega minério nem sorteia pedra',()=>{
  assert.deepEqual(settleMiningExpedition({pickaxeId:'diamante',startedAt:100,now:100+14399}),{
    status:'running',remainingSeconds:1,stoneId:null,ore:0,cash:0,xp:0
  })
})
test('aos 4h, chance por picareta; 1 pedra máxima, não soma porcentagens por hora',()=>{
  const start=100
  for(const [id,row] of Object.entries(MINING_PICKAXES)){
    const below=row.stoneChancePercent/100-0.00001
    const above=row.stoneChancePercent/100+0.00001
    assert.ok(settleMiningExpedition({pickaxeId:id,startedAt:start,now:start+14400,stoneRoll:below,kindRoll:0}).stoneId)
    assert.equal(settleMiningExpedition({pickaxeId:id,startedAt:start,now:start+14400,stoneRoll:above,kindRoll:0}).stoneId,null)
  }
})
test('cinco famílias de pedras, tabela soma 100%, no máximo uma pedra',()=>{
  assert.equal(MINING_STONE_TABLE.reduce((n,x)=>n+x.weight,0),100)
  assert.deepEqual(MINING_STONE_TABLE.map(x=>x.id),[
    'pedra_forca_alpha','pedra_fortaleza_alpha','pedra_agilidade_alpha','pedra_precisao_alpha','pedra_furia_alpha'
  ])
  for(const kindRoll of [0,.299,.300,.549,.55,.749,.75,.899,.9,.999]){
    const result=settleMiningExpedition({pickaxeId:'madeira',startedAt:100,now:14500,stoneRoll:0,kindRoll})
    assert.ok(MINING_STONE_TABLE.some(x=>x.id===result.stoneId))
  }
})
test('bloqueia mineração se Raidlote, Carpinar, Dormir ou mineração atual estão ativos',()=>{
  assert.equal(miningActivityGuard({}).canStartMining,true)
  for(const activity of ['raidlote','carpinar','dormir','mining']){
    const check=miningActivityGuard({[activity]:true})
    assert.equal(check.canStartMining,false)
    assert.equal(check.active.length,1)
  }
  assert.deepEqual(miningActivityGuard({raidlote:true,dormir:true}).active,['raidlote','dormir'])
})
test('entrada inválida e resultado incompleto não podem fornecer prêmio',()=>{
  assert.throws(()=>settleMiningExpedition({pickaxeId:'aco',startedAt:100,now:14500,stoneRoll:1,kindRoll:0}),/Sorteios/)
  assert.throws(()=>settleMiningExpedition({pickaxeId:'aco',startedAt:100,now:14500,stoneRoll:0,kindRoll:NaN}),/Sorteios/)
  assert.throws(()=>settleMiningExpedition({pickaxeId:'aco',startedAt:100,now:99,stoneRoll:0,kindRoll:0}),/Horário/)
})

test('tres picaretas com nomes exclusivos na loja, uma no primeiro evento e uma no Cerco',()=>{
  assert.equal(Object.keys(MINING_PICKAXES).length,7)
  assert.deepEqual(Object.keys(MINING_PICKAXE_SOURCES),['loja','evento_inaugural','cerco','eclipse_noturno','vharzun'])
  assert.equal(miningPickaxesBySource('loja').length,3)
  assert.deepEqual(miningPickaxesBySource('evento_inaugural').map(p=>p.id),['diamante'])
  assert.deepEqual(miningPickaxesBySource('cerco').map(p=>p.id),['ouro'])
  const names=Object.values(MINING_PICKAXES).map(p=>p.name)
  assert.equal(new Set(names).size,7)
  assert.deepEqual(names,['Picareta de Madeira','Picareta de Ferro','Picareta de Aço','Picareta de Ouro','Picareta de Diamante','Picareta de Obsidiana','Noxaris — A Ruína Mineral'])
  assert.deepEqual(miningPickaxesBySource('eclipse_noturno').map(p=>p.id),['obsidiana'])
  assert.equal(miningQuote('diamante').source,'evento_inaugural')
  assert.throws(()=>miningPickaxesBySource('outro'),/inválida/)
})

test('4 horas sempre rendem R$ 800 e 250 XP, com ou sem pedra',()=>{
  assert.deepEqual(MINING_GUARANTEED_REWARD,{cash:800,xp:250})
  for(const id of Object.keys(MINING_PICKAXES)){
    const noStone=settleMiningExpedition({pickaxeId:id,startedAt:100,now:14500,stoneRoll:.99,kindRoll:.1})
    const withStone=settleMiningExpedition({pickaxeId:id,startedAt:100,now:14500,stoneRoll:0,kindRoll:.1})
    assert.deepEqual({cash:noStone.cash,xp:noStone.xp},{cash:800,xp:250})
    assert.deepEqual({cash:withStone.cash,xp:withStone.xp},{cash:800,xp:250})
    assert.equal(noStone.stoneId,null)
    assert.ok(withStone.stoneId)
  }
})

test('cada picareta tem durabilidade 12-16 e consome um uso ao iniciar a mineração',()=>{
  const expected={madeira:12,ferro:13,aco:14,ouro:15,diamante:16}
  for(const [id,maxUses] of Object.entries(expected)){
    assert.equal(MINING_PICKAXES[id].maxUses,maxUses)
    const full=miningStartQuote(id,maxUses)
    assert.equal(full.maxUses,maxUses)
    assert.equal(full.usesBefore,maxUses)
    assert.equal(full.usesAfter,maxUses-1)
    assert.equal(miningStartQuote(id,1).usesAfter,0)
    assert.throws(()=>miningStartQuote(id,0),/Repare/)
    assert.throws(()=>miningStartQuote(id,maxUses+1),/Durabilidade/)
  }
})

test('reparo custa dinheiro proporcional aos usos especificos de cada picareta, sem item adicional',()=>{
  const expected={madeira:{maxUses:12,fullRepairCash:3600},
    ferro:{maxUses:13,fullRepairCash:7800},aco:{maxUses:14,fullRepairCash:14000},
    ouro:{maxUses:15,fullRepairCash:21429},diamante:{maxUses:16,fullRepairCash:30000}}
  for(const [id,{maxUses,fullRepairCash}] of Object.entries(expected)){
    const empty=miningRepairQuote(id,0)
    assert.equal(empty.costCash,fullRepairCash)
    assert.equal(empty.usesAfterRepair,maxUses)
    assert.equal(empty.missingUses,maxUses)
    assert.equal(miningRepairQuote(id,maxUses).costCash,0)
    assert.equal(miningRepairQuote(id,maxUses-1).costCash,Math.ceil(fullRepairCash/maxUses))
    for(let remaining=0;remaining<=maxUses;remaining++){
      const quote=miningRepairQuote(id,remaining)
      assert.equal(quote.costCash,Math.ceil((maxUses-remaining)*fullRepairCash/maxUses))
      assert.equal(quote.missingUses,maxUses-remaining)
    }
  }
  assert.equal(miningRepairQuote('ouro',3).costCash,Math.ceil(12*21429/15))
  assert.equal(miningRepairQuote('diamante',4).costCash,22500)
  assert.throws(()=>miningRepairQuote('madeira',-1),/Durabilidade/)
})

test('analise de saldo do ciclo: picaretas melhores podem custar mais do que a renda garantida',()=>{
 const expected={madeira:6000,ferro:2600,aco:-2800,ouro:-9429,diamante:-17200}
 for(const [id,net] of Object.entries(expected)){
   const p=miningQuote(id)
   assert.equal(p.maxUses*p.guaranteedCash-p.fullRepairCash,net)
 }
})
test('precificacao segue faixas da economia real; somente 3 picaretas de loja sao vendidas',()=>{
 const expected={madeira:2000,ferro:7500,aco:20000}
 assert.deepEqual(Object.fromEntries(miningPickaxesBySource('loja').map(({id,purchaseCash})=>[id,purchaseCash])),expected)
 for(const [id,price] of Object.entries(expected)){
   const quote=miningPurchaseQuote(id)
   assert.equal(quote.priceCash,price)
   assert.equal(quote.durationSeconds,14400)
   assert.equal(quote.stoneChancePercent,MINING_PICKAXES[id].stoneChancePercent)
 }
 for(const id of ['ouro','diamante','obsidiana','noxaris']){
   assert.equal(miningQuote(id).purchaseCash,null)
   assert.throws(()=>miningPurchaseQuote(id),/nao esta a venda/)
 }
})

test('32 pedras: raridade condicional, bônus e compatibilidade preservados',()=>{
 assert.equal(Object.keys(STONES).length,32)
 assert.equal(STONES.pedra_forca_alpha.value,5)
 assert.equal(STONES.pedra_forca_lendaria_alpha.value,35)
 assert.equal(STONES.pedra_furia_lendaria_alpha.value,.10)
 assert.equal(STONES.pedra_precisao_lendaria_alpha.value,.05)
 for(const [id,weights] of Object.entries(MINING_RARITY_WEIGHTS)){
  assert.equal(weights.reduce((a,b)=>a+b,0),100)
  let start=0
  for(let rank=0;rank<4;rank++){
   if(weights[rank]>0){
    const roll=(start+weights[rank]/2)/100
    assert.equal(STONES[miningStoneVariant('pedra_forca_alpha',id,roll)].rank,rank)
    const outcome=settleMiningExpedition({pickaxeId:id,startedAt:100,now:14500,stoneRoll:roll*MINING_PICKAXES[id].stoneChancePercent/100,kindRoll:0})
    assert.equal(STONES[outcome.stoneId].rank,rank)
   }
   start+=weights[rank]
  }
 }
})
test('substituição superior preserva três espaços, dois percentuais e impede downgrade',()=>{
 const rows=[{stone_id:'pedra_forca_alpha',quantity:2},{stone_id:'pedra_furia_alpha',quantity:1}]
 assert.deepEqual(planStoneApplication(rows,'pedra_forca_lendaria_alpha'),{replaceId:'pedra_forca_alpha',totalAfter:3})
 assert.equal(planStoneApplication(rows,'pedra_forca_alpha'),null)
 assert.equal(planStoneApplication(rows,'pedra_precisao_lendaria_alpha'),null)
 const pct=[{stone_id:'pedra_furia_alpha',quantity:2}]
 assert.deepEqual(planStoneApplication(pct,'pedra_furia_rara_alpha'),{replaceId:'pedra_furia_alpha',totalAfter:2})
 assert.deepEqual(planStoneApplication([],'pedra_furia_rara_alpha'),{replaceId:null,totalAfter:1})
})

import {miningSessionQuote,miningSessionOutcome,parseMiningDuration,MINING_HOURLY,miningDurationOptions} from '../src/neon/mining-session-v2.js'
test('nova mineração escolhe tempo e consome usos, com lucro após reparo',()=>{
 assert.equal(parseMiningDuration('30m'),1800)
 assert.equal(parseMiningDuration('8h'),28800)
 assert.equal(parseMiningDuration('12h'),43200)
 assert.throws(()=>parseMiningDuration('13h'),/Escolha/)
 for(const [id,p] of Object.entries(MINING_PICKAXES)){
  for(const duration of [1800,3600,7200]){
   const q=miningSessionQuote(id,p.maxUses,duration)
   assert.equal(q.usesCost,Math.ceil(duration/3600))
   assert.equal(q.usesAfter,p.maxUses-q.usesCost)
   assert.ok(id==='noxaris'&&duration===1800?q.cash===miningRepairQuote(id,q.usesAfter).costCash:q.cash>miningRepairQuote(id,q.usesAfter).costCash)
  }
 }
 assert.throws(()=>miningSessionQuote('madeira',1,7200),/Resistência/)
})
test('sorteios por cinco minutos são cumulativos, reproduzíveis e não excedem tempo contratado',()=>{
 const row={pickaxe_id:'diamante',started_at:100,ends_at:29800-900,roll_seed:'ab'.repeat(32)}
 row.ends_at=row.started_at+28800
 const a=miningSessionOutcome(row,1900)
 assert.equal(a.ticks,6)
 assert.equal(a.cash,2500)
 assert.equal(a.xp,250)
 assert.deepEqual(a,miningSessionOutcome(row,1900))
 const b=miningSessionOutcome(row,row.ends_at)
 assert.deepEqual(b,miningSessionOutcome(row,row.ends_at+99999))
 assert.equal(b.ticks,96)
 assert.equal(b.cash,40000)
 for(const [id,n] of Object.entries(a.stones))assert.ok(b.stones[id]>=n)
 assert.ok(Object.values(b.stones).reduce((n,x)=>n+x,0)>1)
 assert.equal(miningSessionOutcome(row,399).cash,0)
})

test('12h disponíveis com resistência e opções limitadas ao saldo',()=>{
 assert.equal(miningDurationOptions(14).length,13)
 assert.deepEqual(miningDurationOptions(2),[1800,3600,7200])
 assert.deepEqual(miningDurationOptions(0),[])
 const q=miningSessionQuote('aco',14,43200)
 assert.equal(q.usesAfter,2)
 assert.equal(q.cash,75000)
 const r=miningSessionOutcome({pickaxe_id:'aco',started_at:100,ends_at:43300,roll_seed:'ab'.repeat(32)},43300)
 assert.equal(r.ticks,144)
 assert.equal(r.cash,36000)
 const modern=miningSessionOutcome({pickaxe_id:'aco',policy_version:3,started_at:100,ends_at:43300,roll_seed:'ab'.repeat(32)},43300)
 assert.equal(modern.cash,75000)
 assert.equal(modern.xp,r.xp)
 assert.deepEqual(modern.stones,r.stones)
})


import {enchantedAttack,enchantedDefense,enchantedMaxHp,limitStoneAttributePercent} from '../src/neon/enchantment-stones-catalog.js'
import {stoneLevelLabel,stoneLevelValue} from '../src/neon/stone-upgrade-policy.js'
import {MINING_POLICY_VERSION,PERCENT_STONE_TABLE,VITALITY_STONE_TABLE,REBALANCED_STONE_TABLE,modernMiningPolicy,miningSessionCash} from '../src/neon/mining-session-v2.js'
test('Potência e Proteção: valores, compatibilidade, níveis e limite percentual compartilhado',()=>{
 for(const [family,stat,categories] of [['potencia','atkPct',['weapon']],['protecao','defPct',['armor','helmet']]]){
  const stones=['','_rara','_epica','_lendaria'].map(s=>STONES['pedra_'+family+s+'_alpha'])
  assert.deepEqual(stones.map(s=>s.value),[.01,.02,.04,.05])
  assert.ok(stones.every(s=>s.stat===stat))
  assert.deepEqual(stones[0].categories,categories)
  assert.equal(Number(stoneLevelValue(stones[3].value,10).toFixed(6)),.07)
  assert.match(stoneLevelLabel(stones[3],10),/7.*%/)
 }
 const rows=[{stone_id:'pedra_precisao_alpha',quantity:1},{stone_id:'pedra_furia_alpha',quantity:1}]
 assert.equal(planStoneApplication(rows,'pedra_potencia_alpha'),null)
 assert.deepEqual(planStoneApplication([{stone_id:'pedra_potencia_alpha',quantity:2}],'pedra_potencia_rara_alpha'),{replaceId:'pedra_potencia_alpha',totalAfter:2})
 assert.equal(enchantedAttack(1000,.05,.05),1100)
 assert.equal(enchantedAttack(1000,.28,.05),1190)
 assert.equal(enchantedDefense(1000,.28),1140)
 assert.equal(enchantedDefense(1000.5,0),1000.5)
 assert.equal(limitStoneAttributePercent(.28),.14)
})
test('mineração v4: novas famílias sem alterar renda, frequência ou sementes de versões antigas',()=>{
 assert.equal(MINING_POLICY_VERSION,6)
 assert.ok([2,3,4,5,6].every(modernMiningPolicy))
 assert.equal(PERCENT_STONE_TABLE.reduce((sum,s)=>sum+s.weight,0),100)
 const row={pickaxe_id:'obsidiana',started_at:100,ends_at:43300,roll_seed:'ab'.repeat(32)}
 const old=miningSessionOutcome({...row,policy_version:3},43300)
 const next=miningSessionOutcome({...row,policy_version:4},43300)
 const total=r=>Object.values(r.stones).reduce((a,b)=>a+b,0)
 assert.equal(total(old),total(next))
 assert.equal(old.cash,next.cash)
 assert.equal(old.xp,next.xp)
 assert.equal(miningSessionCash('aco',43200,4),75000)
 assert.ok(Object.keys(old.stones).every(id=>!id.includes('potencia')&&!id.includes('protecao')))
 assert.deepEqual(next,miningSessionOutcome({...row,policy_version:4},99999))
 let found=false
 for(let i=0;i<20;i++){
  const r=miningSessionOutcome({...row,policy_version:4,roll_seed:i.toString(16).padStart(64,'0')},43300)
  if(Object.keys(r.stones).some(id=>id.includes('potencia')||id.includes('protecao')))found=true
 }
 assert.ok(found)
})


test('Vitalidade: HP percentual, raridades, limite e espaços compartilhados',()=>{
 const stones=['','_rara','_epica','_lendaria'].map(s=>STONES['pedra_vitalidade'+s+'_alpha'])
 assert.deepEqual(stones.map(s=>s.value),[.01,.02,.04,.05])
 assert.ok(stones.every(s=>s.stat==='hpPct'&&s.categories.join(',')==='armor,helmet'))
 assert.equal(Number(stoneLevelValue(stones[3].value,10).toFixed(6)),.07)
 assert.match(stoneLevelLabel(stones[3],10),/7.*% HP/)
 assert.equal(enchantedMaxHp(1000,.14),1140)
 assert.equal(enchantedMaxHp(1000,.28),1140)
 assert.equal(enchantedMaxHp(1000,0),1000)
 assert.equal(planStoneApplication([{stone_id:'pedra_protecao_alpha',quantity:2}],'pedra_vitalidade_alpha'),null)
 assert.deepEqual(planStoneApplication([{stone_id:'pedra_vitalidade_alpha',quantity:2}],'pedra_vitalidade_rara_alpha'),{replaceId:'pedra_vitalidade_alpha',totalAfter:2})
})
test('mineração v5: chance total e renda iguais; v4 mantém sorteios sem Vitalidade',()=>{
 assert.equal(VITALITY_STONE_TABLE.reduce((n,s)=>n+s.weight,0),100)
 for(const id of ['potencia','protecao','vitalidade']) assert.equal(VITALITY_STONE_TABLE.find(s=>s.id==='pedra_'+id+'_alpha').weight,6)
 let found=false
 for(let i=0;i<30;i++){
  const row={pickaxe_id:'obsidiana',started_at:100,ends_at:43300,roll_seed:i.toString(16).padStart(64,'0')}
  const a=miningSessionOutcome({...row,policy_version:4},43300),b=miningSessionOutcome({...row,policy_version:5},43300)
  assert.equal(a.cash,b.cash);assert.equal(a.xp,b.xp)
  assert.equal(Object.values(a.stones).reduce((x,y)=>x+y,0),Object.values(b.stones).reduce((x,y)=>x+y,0))
  assert.ok(Object.keys(a.stones).every(id=>!id.includes('vitalidade')))
  assert.deepEqual(a,miningSessionOutcome({...row,policy_version:4},99999))
  if(Object.keys(b.stones).some(id=>id.includes('vitalidade')))found=true
 }
 assert.ok(found);assert.equal(miningSessionCash('aco',43200,5),75000)
})

test('mineração v6: 9%, sorteios v5 preservados e mesma emissão',()=>{
 const weights=Object.fromEntries(REBALANCED_STONE_TABLE.map(s=>[s.id,s.weight]))
 assert.deepEqual(weights,{pedra_forca_alpha:19,pedra_fortaleza_alpha:14,pedra_agilidade_alpha:18,pedra_precisao_alpha:13,pedra_furia_alpha:9,pedra_potencia_alpha:9,pedra_protecao_alpha:9,pedra_vitalidade_alpha:9})
 assert.equal(Object.values(weights).reduce((a,b)=>a+b,0),100)
 const row={pickaxe_id:'obsidiana',started_at:100,ends_at:43300,roll_seed:'ab'.repeat(32)}
 assert.deepEqual(miningSessionOutcome({...row,policy_version:5},43300).stones,{pedra_furia_alpha:3,pedra_precisao_alpha:1,pedra_forca_alpha:1,pedra_agilidade_alpha:4,pedra_precisao_epica_alpha:1,pedra_fortaleza_rara_alpha:3,pedra_forca_rara_alpha:1,pedra_protecao_rara_alpha:1,pedra_furia_epica_alpha:1,pedra_potencia_rara_alpha:2,pedra_fortaleza_alpha:1,pedra_fortaleza_epica_alpha:1})
 const totals=r=>Object.values(r.stones).reduce((a,b)=>a+b,0)
 const families=new Set()
 for(let i=0;i<32;i++){
  const seeded={...row,roll_seed:i.toString(16).padStart(64,'0')}
  for(const at of [100,1900,28900,43300]){
   const prev=miningSessionOutcome({...seeded,policy_version:5},at),next=miningSessionOutcome({...seeded,policy_version:6},at)
   assert.equal(prev.cash,next.cash);assert.equal(prev.xp,next.xp);assert.equal(totals(prev),totals(next));assert.equal(prev.ticks,next.ticks)
   assert.deepEqual(next,miningSessionOutcome({...seeded,policy_version:6},at))
   for(const id of Object.keys(next.stones))families.add(STONES[id].family)
  }
 }
 for(const family of ['potencia','protecao','vitalidade'])assert.ok(families.has(family))
 assert.equal(miningSessionCash('aco',43200,6),75000)
})
