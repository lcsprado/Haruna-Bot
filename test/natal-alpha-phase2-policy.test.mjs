import test from 'node:test'
import assert from 'node:assert/strict'
import {NATAL_END,NATAL_PRODUCTS,natalPhase,natalMissionStatus} from '../src/neon/natal-alpha.js'
import {NATAL_PHASE2_START,NATAL_PHASE2_END,NATAL_PHASE2_PRODUCTS,natalPhase2Open,natalPhase2Catalog,natalPhase2PurchasePlan} from '../src/neon/natal-alpha-phase2-policy.js'

test('Natal fase 2: janela BRT exata e primeira fase preservada',()=>{
 assert.equal(NATAL_PHASE2_START,NATAL_END)
 assert.equal(natalPhase2Open(Date.parse('2026-12-25T02:59:59Z')),false)
 assert.equal(natalPhase2Open(Date.parse('2026-12-25T03:00:00Z')),true)
 assert.equal(natalPhase2Open(Date.parse('2027-01-01T02:59:59Z')),true)
 assert.equal(natalPhase2Open(Date.parse('2027-01-01T03:00:00Z')),false)
 assert.equal(natalPhase(NATAL_END),'reserved')
 assert.equal(natalPhase2Catalog({now:NATAL_END}).length,0)
 assert.equal(natalPhase2Catalog({now:NATAL_END-1,enabled:true}).length,0)
 assert.equal(natalPhase2Catalog({now:NATAL_PHASE2_END,enabled:true}).length,0)
 assert.equal(natalPhase2Catalog({now:NATAL_END,enabled:true}).length,7)
 assert.ok(Object.keys(NATAL_PHASE2_PRODUCTS).every(id=>!Object.hasOwn(NATAL_PRODUCTS,id)))
})
test('Natal fase 2: preços aprovados e os dois exclusivos com a forja máxima custam 440',()=>{
 assert.deepEqual(Object.values(NATAL_PHASE2_PRODUCTS).map(p=>p.price),[10,75,50,80,100,150,250,10])
 const opt={enabled:true,now:NATAL_END,balance:440,purchases:{silver_xp:1}}
 const blade=natalPhase2PurchasePlan('phase2_noel_blade',opt)
 assert.equal(blade.balanceAfter,290)
 let plan=blade
 for(let n=0;n<4;n++)plan=natalPhase2PurchasePlan('phase2_noel_forge',{...opt,balance:plan.balanceAfter,purchases:plan.purchasesAfter})
 assert.equal(plan.balanceAfter,250)
 assert.equal(plan.purchasesAfter.phase2_noel_forge,4)
 assert.equal(NATAL_PHASE2_PRODUCTS.phase2_noel_blade.price+4*NATAL_PHASE2_PRODUCTS.phase2_noel_forge.price,190)
 assert.throws(()=>natalPhase2PurchasePlan('phase2_noel_forge',{...opt,balance:plan.balanceAfter,purchases:plan.purchasesAfter}),/Limite/)
 const deer=natalPhase2PurchasePlan('phase2_noel_reindeer',{...opt,balance:plan.balanceAfter,purchases:plan.purchasesAfter})
 assert.equal(deer.balanceAfter,0)
 assert.equal(deer.synergy,'wildcard')
 assert.equal(deer.purchasesAfter.silver_xp,1)
 assert.deepEqual(opt.purchases,{silver_xp:1})
})
test('Natal fase 2: bloqueia duplicidade, saldo insuficiente, estado inválido e acesso fora da janela',()=>{
 const opt={enabled:true,now:NATAL_END,balance:500}
 assert.throws(()=>natalPhase2PurchasePlan('phase2_noel_blade',{...opt,purchases:{phase2_noel_blade:1}}),/Limite/)
 assert.throws(()=>natalPhase2PurchasePlan('phase2_noel_reindeer',{...opt,purchases:{phase2_noel_reindeer:1}}),/Limite/)
 assert.throws(()=>natalPhase2PurchasePlan('phase2_noel_reindeer',{...opt,balance:249}),/insuficientes/)
 assert.throws(()=>natalPhase2PurchasePlan('phase2_noel_forge',opt),/Compre a Lâmina/)
 assert.throws(()=>natalPhase2PurchasePlan('phase2_noel_forge',{...opt,balance:9,purchases:{phase2_noel_blade:1}}),/insuficientes/)
 assert.throws(()=>natalPhase2PurchasePlan('phase2_noel_blade',{...opt,balance:-1}),/inválido/)
 assert.throws(()=>natalPhase2PurchasePlan('phase2_box',{...opt,purchases:{phase2_box:-1}}),/inválido/)
 assert.throws(()=>natalPhase2PurchasePlan('phase2_noel_blade',{...opt,enabled:false}),/indisponível/)
 assert.throws(()=>natalPhase2PurchasePlan('phase2_noel_blade',{...opt,now:NATAL_END-1}),/indisponível/)
 assert.throws(()=>natalPhase2PurchasePlan('phase2_noel_blade',{...opt,now:NATAL_PHASE2_END}),/indisponível/)
 assert.throws(()=>natalPhase2PurchasePlan('silver_xp',opt),/indisponível/)
 assert.throws(()=>natalPhase2PurchasePlan('__proto__',opt),/indisponível/)
})

test('Natal fase 2: caixa lendária custa 75 sem alterar compras anteriores',()=>{
 const now=NATAL_END
 assert.throws(()=>natalPhase2PurchasePlan('phase2_box',{enabled:true,now,balance:74}),/insuficientes/)
 const p=natalPhase2PurchasePlan('phase2_box',{enabled:true,now,balance:150,purchases:{silver_xp:1}})
 assert.equal(p.price,75)
 assert.equal(p.balanceAfter,75)
 assert.equal(p.purchasesAfter.silver_xp,1)
 assert.equal(p.purchasesAfter.phase2_box,1)
})

test('Natal fase 2: Lâmina de Noel começa com uma estrela, nível 1, forja opcional',()=>{
 const p=natalPhase2PurchasePlan('phase2_noel_blade',{enabled:true,now:NATAL_END,balance:150})
 assert.equal(p.initialStars,1)
 assert.equal(p.initialLevel,1)
 assert.equal(p.itemId,'natal_lamina_noel_20261225')
 assert.equal(p.balanceAfter,0)
})

import {NATAL_NOEL_REINDEER} from '../src/neon/natal-noel-reindeer-v2.js'
import {resolveAstralLynxWildcard,PET_TEAM_WILDCARD_SPECIES} from '../src/neon/pet-astral-wildcard.js'
import {formatNatalMenu,natalProductFromCode} from '../src/neon/natal-alpha-menu.js'

test('Rena de Noel é Coringa, não uma sinergia universal',()=>{
 const r=NATAL_NOEL_REINDEER.species
 assert.ok(PET_TEAM_WILDCARD_SPECIES.includes(r))
 assert.equal(resolveAstralLynxWildcard(['a','b',r],['voador','voador',null]).originalCount,2)
 assert.equal(resolveAstralLynxWildcard(['a',r,'lince_astral'],['voador',null,null]).originalCount,1)
 assert.equal(resolveAstralLynxWildcard(['a','b',r],['voador','mistico',null]),null)
 assert.equal(resolveAstralLynxWildcard([r,'lince_astral','raposa_astral'],[null,null,null]),null)
 assert.equal(resolveAstralLynxWildcard(['a',r,r],['voador',null,null]),null)
})
test('Loja 2: códigos estáveis, catálogo não vaza antes da abertura',()=>{
 const base={stars:500,earnedToday:0,dailyLimit:20,missions:[],products:[],purchases:{},limits:{},holdings:{},activations:[]}
 const products=natalPhase2Catalog({now:NATAL_END,enabled:true})
 const first=formatNatalMenu({...base,phase:'first'})
 assert.doesNotMatch(first,/Lâmina de Noel|Rena de Noel/)
 const spoiler=first.split('EM BREVE — 25/12')[1].split('!ampulhetas')[0]
 assert.match(spoiler,/Arma especial/);assert.match(spoiler,/Pet especial/);assert.doesNotMatch(spoiler,/⭐|180|250|ATK|CRIT/)
 const rendered=formatNatalMenu({...base,phase:'second',earningOpen:true,phase2Products:products,missions:natalMissionStatus({}),weeklyBoss:{completed:false}})
 assert.match(rendered,/MISSÕES DE NATAL — HOJE/)
 assert.doesNotMatch(rendered,/Missões de Natal encerradas/)
 assert.match(rendered,/Lâmina de Noel/)
 assert.match(rendered,/Rena de Noel/)
 assert.equal(natalProductFromCode('24').id,'phase2_noel_blade')
 assert.equal(natalProductFromCode('25').id,'phase2_noel_reindeer')
 assert.equal(natalProductFromCode('26').id,'phase2_noel_forge')
 assert.ok(!products.some(p=>p.id==='phase2_noel_forge'))
 const owned=natalPhase2Catalog({now:NATAL_END,enabled:true,purchases:{phase2_noel_blade:1,phase2_noel_forge:2}})
 assert.match(owned.find(p=>p.id==='phase2_noel_forge').detail,/★3 → ★4/)
 assert.match(formatNatalMenu({...base,phase:'second',phase2Products:owned}),/Forja da Lâmina de Noel/)
})
