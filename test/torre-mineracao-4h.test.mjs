import test from 'node:test'
import assert from 'node:assert/strict'
import {STONES,MINING_RARITY_WEIGHTS,planStoneApplication,miningStoneVariant} from '../src/neon/enchantment-stones-catalog.js'
import {MINING_DURATION_SECONDS,MINING_GUARANTEED_REWARD,MINING_PICKAXES,MINING_PICKAXE_SOURCES,MINING_STONE_TABLE,miningPickaxesBySource,miningQuote,miningPurchaseQuote,miningRepairQuote,miningStartQuote,miningActivityGuard,settleMiningExpedition} from '../src/neon/torre-mineracao-4h.js'

test('4 horas fixas; porcentagem depende exclusivamente da picareta',()=>{
  assert.equal(MINING_DURATION_SECONDS,14400)
  assert.deepEqual(Object.fromEntries(Object.entries(MINING_PICKAXES).map(([id,row])=>[id,row.stoneChancePercent])),{
    madeira:3,ferro:6,aco:10,ouro:12,diamante:15,obsidiana:13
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
  assert.equal(Object.keys(MINING_PICKAXES).length,6)
  assert.deepEqual(Object.keys(MINING_PICKAXE_SOURCES),['loja','evento_inaugural','cerco','eclipse_noturno'])
  assert.equal(miningPickaxesBySource('loja').length,3)
  assert.deepEqual(miningPickaxesBySource('evento_inaugural').map(p=>p.id),['diamante'])
  assert.deepEqual(miningPickaxesBySource('cerco').map(p=>p.id),['ouro'])
  const names=Object.values(MINING_PICKAXES).map(p=>p.name)
  assert.equal(new Set(names).size,6)
  assert.deepEqual(names,['Picareta de Madeira','Picareta de Ferro','Picareta de Aço','Picareta de Ouro','Picareta de Diamante','Picareta de Obsidiana'])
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
 for(const id of ['ouro','diamante','obsidiana']){
   assert.equal(miningQuote(id).purchaseCash,null)
   assert.throws(()=>miningPurchaseQuote(id),/nao esta a venda/)
 }
})

test('20 pedras: raridade condicional, bônus e compatibilidade preservados',()=>{
 assert.equal(Object.keys(STONES).length,20)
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
   assert.ok(q.cash>miningRepairQuote(id,q.usesAfter).costCash)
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


import {handleMiningCommand,handleMiningDurationFlow} from '../src/neon/torre-mineracao-whatsapp.js'
function mockMiningMenu({owned=[{...miningQuote('aco'),usesRemaining:5},{...miningQuote('obsidiana'),usesRemaining:15}],running=null}={}){
 let flow=null,starts=[],messages=[]
 const deps={own:async()=>owned,status:async()=>running,start:async(_db,params)=>{starts.push(params);return {usesAfter:5}}}
 const base={db:null,sender:'test-player',chat:'test-chat',messageId:'test-message',reply:async text=>messages.push(text),setFlow:(stage,data)=>{flow={stage,data}},clearFlow:()=>{flow=null},deps}
 return {get flow(){return flow},starts,messages,open:args=>handleMiningCommand({...base,cmd:'minerar',args}),choose:input=>handleMiningDurationFlow({...base,...flow,input})}
}
test('menu inicial mostra somente picaretas do jogador; escolhe Obsidiana e 10h sem confirmação extra',async()=>{
 const m=mockMiningMenu()
 await m.open([])
 assert.equal(m.flow.stage,'mining_pickaxe')
 assert.deepEqual(m.flow.data.pickaxes,['aco','obsidiana'])
 assert.match(m.messages.at(-1),/Aço/)
 assert.match(m.messages.at(-1),/Obsidiana/)
 assert.doesNotMatch(m.messages.at(-1),/Madeira/)
 const key=m.flow.data.requestKey
 await m.choose('2')
 assert.equal(m.flow.stage,'mining_duration')
 assert.equal(m.flow.data.durations.length,13)
 assert.equal(m.flow.data.requestKey,key)
 assert.match(m.messages.at(-1),/87\.125/)
 assert.match(m.messages.at(-1),/99 — Voltar/)
 await m.choose('11')
 assert.equal(m.flow,null)
 assert.deepEqual(m.starts,[{jid:'test-player',pickaxeId:'obsidiana',durationSeconds:36000,key}])
 assert.match(m.messages.at(-1),/120 sorteios/)
 assert.match(m.messages.at(-1),/5\/15/)
})
test('menu de duração respeita resistência; opção inválida e voltar não iniciam sessão',async()=>{
 const m=mockMiningMenu()
 await m.open([])
 await m.choose('1')
 assert.equal(m.flow.data.durations.length,6)
 await m.choose('13')
 assert.equal(m.flow.stage,'mining_duration')
 assert.equal(m.starts.length,0)
 await m.choose('99')
 assert.equal(m.flow.stage,'mining_pickaxe')
 await m.choose('0')
 assert.equal(m.flow,null)
 assert.equal(m.starts.length,0)
})
test('sem picareta ou expedição em andamento não abre menu de compra/início',async()=>{
 const empty=mockMiningMenu({owned:[]})
 await empty.open([])
 assert.equal(empty.flow,null)
 assert.match(empty.messages.at(-1),/não possui picaretas/)
 const busy=mockMiningMenu({running:{pickaxe_id:'aco',remainingSeconds:3600,ready:false}})
 await busy.open([])
 assert.equal(busy.flow,null)
 assert.match(busy.messages.at(-1),/EM ANDAMENTO/)
 assert.equal(busy.starts.length,0)
})
test('comando direto continua aceitando duração; picareta sem resistência não inicia',async()=>{
 const m=mockMiningMenu()
 await m.open(['iniciar','obsidiana','10h'])
 assert.equal(m.starts[0].durationSeconds,36000)
 const exhausted=mockMiningMenu({owned:[{...miningQuote('aco'),usesRemaining:0}]})
 await exhausted.open([])
 await exhausted.choose('1')
 assert.match(exhausted.messages.at(-1),/Sem resistência/)
 assert.equal(exhausted.starts.length,0)
})
