#!/usr/bin/env node
// Auditoria reprodutível e somente leitura. Não importa db.js nem conecta ao PostgreSQL.
// Executar em dois processos separados: perfil P (controle) e P + ALPHA_V2_PVP_BALANCE_QA=candidate-q.
import {readFileSync} from 'node:fs'
import {compileClassDuel} from './reboot-four-class-combat.mjs'
import {TEN_CLASS_IDS,tenClassHomologationEnabled,tenClassRuntimeProfile} from '../src/neon/ten-class-homologation.js'
import {pvpRebalanceQaEnabled} from '../src/neon/pvp-rebalance-qa.js'
import {V2_PVP_COUNTERS} from '../src/neon/pvp-equipment-counter-policy.js'
import {PLAYER_CLASSES,petPvpSpecialty} from '../src/neon/game-catalog.js'
import {classCombatGrowth} from '../src/neon/class-combat-balance.js'
import {classPvpCritBonus} from '../src/neon/pvp-class-powers.js'
import {applyVitalCombatHp} from '../src/neon/vital-pets.js'
import {antiCritShieldStats} from '../src/neon/anti-crit-shields.js'
if(!tenClassHomologationEnabled()||tenClassRuntimeProfile()!=='targeted-p')throw Error('Somente perfil P em ambiente descartável.')
const variant=pvpRebalanceQaEnabled()?process.env.ALPHA_V2_PVP_BALANCE_QA:'targeted-p'
const n=Number(process.env.PVP_AUDIT_N||200)
if(!Number.isSafeInteger(n)||n<40||n>1000||n%2)throw Error('Amostra deve ser par, entre 40 e 1000.')
const seed=Number(process.env.PVP_AUDIT_SEED||5973917)
if(!Number.isSafeInteger(seed)||seed<1)throw Error('Seed inválida.')
const duel=compileClassDuel(readFileSync(new URL('../src/neon/db.js',import.meta.url),'utf8'))
function randomFor(seed){let x=seed>>>0;return()=>{x=(x+0x6d2b79f5)>>>0;let y=Math.imul(x^(x>>>15),1|x);y^=y+Math.imul(y^(y>>>7),61|y);return((y^(y>>>14))>>>0)/4294967296}}
function fighter(id,level,stage,scenario,scale=1,style='balanced'){
 const c=PLAYER_CLASSES[id],g=classCombatGrowth(id,level)
 const hp=100+(level-1)*8+c.hp+g.hp+[0,0,30,75,135,215][stage],stat=[0,0,6,15,27,43][stage]
 const m=scenario==='none'?{hp:0,atk:0,def:0,spd:0,crit:0}:{hp:Math.round(level*3*scale*(style==='tank'?1.3:style==='burst'?.7:1)),atk:Math.round(level*1.2*scale*(style==='burst'?1.3:style==='tank'?.7:1)),def:Math.round(level*.8*scale*(style==='tank'?1.3:style==='burst'?.7:1)),spd:Math.round(10*scale),crit:.06*scale}
 const pet=scenario==='petShield'?petPvpSpecialty(level>=60?'quimera_rubra':'cachorro',Math.min(level,100)):null
 const max=applyVitalCombatHp(hp+m.hp,hp+m.hp,pet?.hp||0,0,{pvp:true}).maxHp
 const shield=scenario==='petShield'?antiCritShieldStats('escudo_runico',Math.min(10,Math.ceil(level/10)),1):null
 return {jid:id,name:id,classId:id,classApplied:true,awakeningStage:stage,awakeningState:{},generalLevel:level,heroId:null,hp:max,maxHp:max,
 atk:10+(level-1)*2+c.atk+g.atk+stat+m.atk,def:5+level-1+c.def+g.def+stat+m.def,spd:10+level-1+c.spd+g.spd+m.spd,
 crit:.10+m.crit+classPvpCritBonus(id,true,stage),attackIndex:0,lastProcAttack:0,petBonus:pet,petHealUses:0,shieldCritGuard:shield?.critGuard||0,shieldCritResist:shield?.critResist||0}
}
const profiles=[[21,0],[25,1],[25,2],[50,3],[75,4],[100,5],[200,5],[310,5],[500,5]]
const rows=[];let total=0
for(const [level,stage] of profiles){
 const scenarios=['none','gear','petShield'].map(s=>[s,'balanced'])
 if(level>=310)scenarios.push(['petShield','tank'],['petShield','burst'])
 for(const [scenario,style] of scenarios){
  const wins=Object.fromEntries(TEN_CLASS_IDS.map(id=>[id,0])),pairs=[]
  let better=0,betterN=0,rounds=0,short=0
  for(let i=0;i<TEN_CLASS_IDS.length;i++)for(let j=i+1;j<TEN_CLASS_IDS.length;j++){
   const a=TEN_CLASS_IDS[i],b=TEN_CLASS_IDS[j];let w=0,gb=0
   for(let k=0;k<n;k++){
    const x=k%2?b:a,y=k%2?a:b
    const sd=seed+level*100000+stage*10000000+i*10000+j*1000+k+(style==='tank'?681:style==='burst'?1423:0)
    const run=(gx=1,gy=1)=>duel(fighter(x,level,stage,scenario,gx,style),fighter(y,level,stage,scenario,gy,style),randomFor(sd))
    const r=run();rounds+=r.rounds;short+=Number(r.rounds<6);wins[r.winner]++;w+=Number(r.winner===a);total++
    if(scenario==='gear'){gb+=Number(run(1.25,1).winner===x);betterN++;total++}
   }
   better+=gb;pairs.push({a,b,n,winA:w/n,gearAdvantage:scenario==='gear'?gb/n:null})
  }
  const rates=Object.fromEntries(TEN_CLASS_IDS.map(id=>[id,wins[id]/(9*n)]))
  const counters=Object.entries(V2_PVP_COUNTERS).map(([a,b])=>{
   const p=pairs.find(p=>p.a===a&&p.b===b||p.a===b&&p.b===a)
   return {counter:a,opponent:b,win:p.a===a?p.winA:1-p.winA}
  })
  rows.push({level,stage,scenario,style,pairs,rates,counters,meanRounds:rounds/(45*n),shortRate:short/(45*n),gearAdvantage:betterN?better/betterN:null,
   flagged:pairs.filter(p=>p.winA<.30||p.winA>.70),outsideLegacy:pairs.filter(p=>p.winA<.25||p.winA>.75),
   outsideClassTarget:Object.entries(rates).filter(([,v])=>v<.45||v>.55),outsideClassLegacy:Object.entries(rates).filter(([,v])=>v<.35||v>.65)})
 }
}
// Complemento: assimetria de build/despertar e encantamento sintético.
// São diagnósticos de sensibilidade, não exigência de 50/50 para builds diferentes.
const sensitivity=[]
for(const level of [100,310,500])for(const [label,styleA,styleB,stageA,stageB,enchantA] of [
 ['tank_vs_burst','tank','burst',5,5,0],
 ['despertar_IV_vs_V','balanced','balanced',4,5,0],
 ['enchant_damage_5pct','balanced','balanced',5,5,.05]
]){
 let winsA=0,battles=0
 for(let i=0;i<TEN_CLASS_IDS.length;i++)for(let j=0;j<TEN_CLASS_IDS.length;j++){
  const a=TEN_CLASS_IDS[i],b=TEN_CLASS_IDS[j]
  for(let k=0;k<n/2;k++){
   const A=fighter(a,level,stageA,'petShield',1,styleA),B=fighter(b,level,stageB,'petShield',1,styleB)
   A.enchantDamage=enchantA;A.jid='A';B.jid='B'
   // Classes iguais: compileClassDuel retorna classId, portanto excluímos espelhos aqui.
   if(a===b)continue
   const sd=seed+level*100000+i*10000+j*1000+k+91234
   const r=k%2?duel(B,A,randomFor(sd)):duel(A,B,randomFor(sd))
   winsA+=Number(r.winner===a);battles++;total++
  }
 }
 sensitivity.push({level,label,battles,winA:winsA/battles})
}
const serious=rows.reduce((a,r)=>a+r.outsideLegacy.length,0)
const severeClasses=rows.reduce((a,r)=>a+r.outsideClassLegacy.length,0)
const gearRates=rows.filter(r=>r.gearAdvantage!==null).map(r=>r.gearAdvantage)
const passed=serious===0&&severeClasses===0&&Math.min(...gearRates)>=.75
const report={variant,seed,n,total,scenarios:rows.length,thresholds:{classTarget:[.45,.55],investigatePairAbove:.70,pairLegacy:[.25,.75],classLegacy:[.35,.65],gearAdvantageMin:.75},
 passed,summary:{flagged:rows.reduce((a,r)=>a+r.flagged.length,0),serious,severeClasses,gearMin:Math.min(...gearRates),gearMax:Math.max(...gearRates)},rows,sensitivity,
 caveat:'Builds sintéticas; não é validação de inventários reais, PvE ou integração WA/Web. Aprovação do gate legado não substitui aprovação dos counters e metas de design.'}
console.log(JSON.stringify(report,null,2))
if(process.argv.includes('--gate')&&!passed)process.exitCode=1
