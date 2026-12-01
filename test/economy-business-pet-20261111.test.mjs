import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {
 BUSINESS_REBALANCE_EFFECTIVE_AT as firstCut,
 BUSINESS_RECOVERY_EFFECTIVE_AT as secondCut,
 BUSINESS_LEGACY_PROFIT_HOUR as oldRates,
 BUSINESS_REBALANCED_PROFIT_HOUR as lowRates,
 BUSINESS_RECOVERED_PROFIT_HOUR as newRates,
 businessIntervalGross
} from '../src/neon/business-profit.js'
import {PET_POTION_ECONOMY_PRICES,chooseEconomicPetPotion} from '../src/neon/pet-potion-economy.js'
const progression=readFileSync(new URL('../src/neon/progression.js',import.meta.url),'utf8')
const db=readFileSync(new URL('../src/neon/db.js',import.meta.url),'utf8')
const games=readFileSync(new URL('../src/neon/games.js',import.meta.url),'utf8')
const catalog=[
 ['carrinho_lanche',300,8],['barbearia',800,8],['loja_roupas',2000,10],
 ['restaurante',4500,10],['posto',7000,12],['mercado',12000,12],
 ['hotel',24000,16],['shopping',50000,18],['tech',110000,24]
]
function gross(hours,rateIndex){
 const rates=rateIndex==='old'?oldRates:rateIndex==='low'?lowRates:newRates
 return catalog.reduce((acc,[id,currentRate,capacityHours])=>{
  const rate=rates[id]??currentRate
  return acc+rate*2*Math.min(hours,capacityHours+4)
 },0)
}
const potionRows=(ids)=>ids.map(id=>({item_id:id,quantity:99}))
const f='pocao_pet_full',s='pocao_pet_suprema'
test('corte de recuperação posterior, sem lucros duplicados nos limites',()=>{
 assert.ok(secondCut>firstCut)
 for(const [id,profitHour,capacityHours] of catalog){
  const item={id,profitHour,capacityHours}
  const level=5
  const rateLow=lowRates[id]??profitHour
  const rateOld=oldRates[id]??profitHour
  assert.equal(businessIntervalGross(item,{last_collected_at:firstCut-3600,level},firstCut),rateOld*2)
  assert.equal(businessIntervalGross(item,{last_collected_at:secondCut-3600,level},secondCut),rateLow*2)
  assert.equal(businessIntervalGross(item,{last_collected_at:secondCut,level},secondCut+3600),profitHour*2)
  assert.equal(businessIntervalGross(item,{last_collected_at:secondCut-3600,level},secondCut+3600),(rateLow+profitHour)*2)
 }
})
test('passagem pelas duas tabelas preserva faturamento histórico até o limite',()=>{
 const business={id:'tech',profitHour:110000,capacityHours:24}
 const claimed=businessIntervalGross(business,{last_collected_at:firstCut-7200,level:5},secondCut+7200)
 const hoursLow=(secondCut-firstCut)/3600
 assert.equal(claimed,2*(2*330000+hoursLow*55000+2*110000))
 assert.equal(businessIntervalGross(business,{last_collected_at:secondCut,level:5},secondCut+100*3600),28*2*110000)
})
test('rendimento dos nove negócios Lv5 melhora sem atingir padrão inflacionado',()=>{
 assert.equal(gross(24,'old'),25_496_400)
 assert.equal(gross(24,'low'),4_732_400)
 assert.equal(gross(24,'new'),9_256_400)
 const net=val=>val-Math.floor(val*.10)
 assert.equal(net(gross(24,'new')),8_330_760)
 assert.ok(gross(24,'new')>gross(24,'low')*1.8)
 assert.ok(gross(24,'new')<gross(24,'old')*.4)
 for(const [id,rate] of Object.entries(newRates)){
  assert.match(progression,new RegExp("id:'"+id+"'[^\\n]*profitHour:"+rate))
 }
})
test('preço da Suprema e Full é único e a Suprema passa a valer a pena por HP',()=>{
 assert.equal(PET_POTION_ECONOMY_PRICES.pocao_pet_full,20_000)
 assert.equal(PET_POTION_ECONOMY_PRICES.pocao_pet_suprema,6_000)
 assert.ok(3*PET_POTION_ECONOMY_PRICES[s]<PET_POTION_ECONOMY_PRICES[f])
 assert.match(db,/\['pocao_pet_full'[^\n]*'consumable',20000,'legendary'\]/)
 assert.match(db,/\['pocao_pet_suprema'[^\n]*'consumable',6000,'legendary'\]/)
})
test('HP 35% em pet grande prioriza Suprema quando cura é segura',()=>{
 const chosen=chooseEconomicPetPotion(potionRows([f,s,'pocao_pet_epica']),2200,
   {currentHp:1100,maxHp:3300,imminentDamage:350,context:'raid-preventive'})
 assert.equal(chosen.item_id,s)
 assert.equal(chosen.heal,800)
})
test('Full fica para nocaute ou emergência sem cura parcial segura',()=>{
  const stock=potionRows([s,f])
  assert.equal(chooseEconomicPetPotion(stock,3300,{currentHp:0,maxHp:3300,imminentDamage:300}).item_id,f)
  assert.equal(chooseEconomicPetPotion(stock,3100,{currentHp:200,maxHp:3300,imminentDamage:300}).item_id,s)
  assert.equal(chooseEconomicPetPotion(stock,2920,{currentHp:380,maxHp:3300,imminentDamage:300}).item_id,s)
  assert.equal(chooseEconomicPetPotion(stock,3220,{currentHp:80,maxHp:3300,imminentDamage:500}).item_id,f)
  assert.equal(chooseEconomicPetPotion(potionRows([s]),3300,{currentHp:0,maxHp:3300}).item_id,s)
})
test('dano leve escolhe poção pequena; dano maior evita gastos repetidos',()=>{
  const rows=potionRows(['pocao_pet_rara','pocao_pet_epica',s,f])
  const pick=damage=>chooseEconomicPetPotion(rows,2200,{currentHp:1100,maxHp:3300,imminentDamage:damage}).item_id
  assert.equal(pick(50),'pocao_pet_rara')
  assert.equal(pick(90),'pocao_pet_epica')
  assert.equal(pick(350),s)
})
test('cinco rodadas de dano leve não desperdiçam Suprema nem Full',()=>{
  const rows=potionRows(['pocao_pet_rara',s,f])
  let hp=1150,cost=0
  const used=[]
  for(let round=0;round<5;round++){
    hp=Math.max(0,hp-50)
    if(hp>0&&hp/3300<.35){
      const potion=chooseEconomicPetPotion(rows,3300-hp,{currentHp:hp,maxHp:3300,imminentDamage:50})
      assert.ok(potion)
      hp=Math.min(3300,hp+potion.heal)
      cost+=potion.price
      used.push(potion.item_id)
    }
  }
  assert.deepEqual(used,['pocao_pet_rara','pocao_pet_rara'])
  assert.equal(cost,3000)
  assert.ok(hp>0)
})
test('sem Full usa melhor cura, nunca debita quando falta estoque',()=>{
 assert.equal(chooseEconomicPetPotion([],2000,{currentHp:1000,maxHp:3300}),null)
 const fallback=chooseEconomicPetPotion(potionRows(['pocao_pet_rara',s]),2600,{currentHp:700,maxHp:3300})
 assert.equal(fallback.item_id,s)
 const noFull=chooseEconomicPetPotion(potionRows([s,'pocao_pet_epica']),2200,{currentHp:1100,maxHp:3300})
 // Sem dano iminente, a Épica já supera o limiar de 35% por menor custo.
 assert.equal(noFull.item_id,'pocao_pet_epica')
})
test('Raid preventiva, revival e Boss usam a mesma regra com HP real',()=>{
 assert.match(games,/import \{chooseEconomicPetPotion\} from '\.\/pet-potion-economy\.js'/)
 assert.match(games,/return chooseEconomicPetPotion\(rows,missingHp,context\)/)
 assert.match(games,/context:'raid-preventive'/)
 assert.match(games,/context:'raid-fainted'/)
 assert.match(games,/context:'raid-revive'/)
 assert.match(games,/imminentDamage:petCollarEstimate\(Math\.ceil\(Number\(bossAtk\|\|0\)\*\.52\),classesOnlyRebootEnabled\(\)\?pet\.collar_id:null\)/)
 assert.equal(games.split('petCollarEstimate(estimatedRaidPetHit(cfg.level,cfg.atk,{mode:s.mode}),p.pet?.collarId)').length-1,3)
})


// Testes explícitos da V2; os cenários históricos acima mantêm a V1.
const epic='pocao_pet_epica',rare='pocao_pet_rara'
test('V2 escolhe Suprema em vez de Épica quando aproveita a cura e ambas são seguras',()=>{
 const rows=potionRows([epic,s,f])
 const ctx={currentHp:950,maxHp:2775,imminentDamage:40,enabled:true}
 const chosen=chooseEconomicPetPotion(rows,1825,ctx)
 assert.equal(chosen.item_id,s)
 assert.equal(chosen.price,2400)
 assert.equal(chosen.heal,800)
})
test('V2 evita desperdício de HP em pet pequeno, usa menor custo por cura efetiva',()=>{
 const rows=potionRows([rare,epic,s,f])
 const chosen=chooseEconomicPetPotion(rows,350,{currentHp:150,maxHp:500,imminentDamage:50,enabled:true})
 assert.equal(chosen.item_id,epic)
 assert.equal(chosen.price,1100)
 assert.equal(chooseEconomicPetPotion(rows,0,{currentHp:500,maxHp:500,enabled:true}),null)
})
test('V2 mantém Full para nocaute/emergência, respeita estoque e horizonte de segurança',()=>{
 const rows=potionRows([epic,s,f])
 const select=(hp,hit,stock=rows)=>chooseEconomicPetPotion(stock,2775-hp,{currentHp:hp,maxHp:2775,imminentDamage:hit,enabled:true})
 assert.equal(select(0,80).item_id,f)
 assert.equal(select(20,500).item_id,f)
 assert.equal(select(950,40,rows.filter(x=>x.item_id!==s)).item_id,epic)
 assert.equal(select(950,40,[]),null)
 assert.equal(select(950,40,[{item_id:s,quantity:0},{item_id:epic,quantity:1}]).item_id,epic)
 assert.equal(select(10,500,[{item_id:s,quantity:1}]).item_id,s)
})
test('V2 A/B isolado: mesmo dano, HP inicial, estoque e preços; menor custo e menos poções no farm longo',()=>{
 // Comparador anterior: menor preço unitário entre opções sustentáveis.
 // Todas as rodadas deste cenário são não letais e ambas as poções
 // cruzam o limiar de 35% + dois golpes.
 const maxHp=2775,threshold=Math.ceil(maxHp*.35)
 const simulate=modern=>{
  let hp=maxHp,cost=0,uses=0,healed=0
  const rows=potionRows([epic,s]).map(x=>({...x,quantity:1000}))
  for(let i=0;i<1000;i++){
   const hit=[30,35,40,45,50][i%5]
   hp-=hit
   assert.ok(hp>0)
   if(hp/maxHp>=.35)continue
   const chosen=modern
    ? chooseEconomicPetPotion(rows,maxHp-hp,{currentHp:hp,maxHp,imminentDamage:50,enabled:true})
    : [{item_id:epic,price:1100,heal:320},{item_id:s,price:2400,heal:800}].find(x=>Math.min(maxHp,hp+x.heal)>=threshold+100)
   assert.ok(chosen)
   const before=hp
   hp=Math.min(maxHp,hp+chosen.heal)
   healed+=hp-before
   cost+=chosen.price
   uses++
   rows.find(x=>x.item_id===chosen.item_id).quantity--
  }
  return {hp,cost,uses,healed}
 }
 const old=simulate(false),next=simulate(true)
 assert.ok(next.cost<old.cost)
 assert.ok(next.uses<old.uses)
 assert.ok(next.hp>=threshold&&old.hp>=threshold)
 assert.ok(next.cost/next.healed<old.cost/old.healed)
 console.log('A/B V2 autocura',JSON.stringify({old,next}))
})
