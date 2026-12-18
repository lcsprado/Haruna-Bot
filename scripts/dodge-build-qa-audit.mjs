// Real F8 combat loop, no substitutions. Synthetic equal-level equipment
// budget with explicit alternative-item opportunity cost; independent seeds.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {compileClassDuel,buildClassFighter} from './reboot-four-class-combat.mjs'
import {classDefense,classAttack,petPvpSpecialty} from '../src/neon/game-catalog.js'
import {TEN_CLASS_IDS,tenClassHomologationEnabled} from '../src/neon/ten-class-homologation.js'
import {dodgeRuntimeEnabled,DODGE_RUNTIME_GEAR} from '../src/neon/dodge-build-runtime.js'
assert.ok(tenClassHomologationEnabled()&&dodgeRuntimeEnabled())
const duel=compileClassDuel(readFileSync(new URL('../src/neon/db.js',import.meta.url),'utf8'))
const n=Number(process.env.DODGE_AUDIT_N||800),seed=Number(process.env.DODGE_AUDIT_SEED||17659319)
assert.ok(Number.isInteger(n)&&n>=100&&n%2===0)
function rng(seed){let x=seed>>>0;return()=>{x=(x+0x6d2b79f5)>>>0;let y=Math.imul(x^(x>>>15),1|x);y^=y+Math.imul(y^(y>>>7),61|y);return((y^(y>>>14))>>>0)/4294967296}}
const builds=['standard','boots','stone','armor','full']
const boot=Object.values(DODGE_RUNTIME_GEAR).find(x=>x.category==='boots'),armor=Object.values(DODGE_RUNTIME_GEAR).find(x=>x.category==='armor')
function fighter(id,lv,stage,build,pet,scale=1){
 const f=buildClassFighter(id,lv,stage,pet?'petShield':'gear',scale)
 const b=build==='boots'||build==='full',a=build==='armor'||build==='full',s=build==='stone'||build==='full'
 // Alternative item stats compared with Bota Celestial and Manto Abismo.
 // Conservative fixed 2.5x upgrade multiplier; stone gives up +21 SPD (Lv10).
 if(b)f.spd-=Math.round((10-boot.spd)*2.5)
 if(a){f.def=Math.max(1,f.def-Math.round((117-armor.def)*2.5));const hp=Math.round((185-armor.hp)*2.5);f.maxHp-=hp;f.hp-=hp;f.crit=Math.max(0,f.crit-(.02-armor.crit)*2.5)}
 if(s)f.spd-=21
 f.equipmentDodge=(b?boot.dodge:0)+(a?armor.dodge:0)+(s?.042:0)
 f.petBonus=pet?petPvpSpecialty('fenix_celestial',100):null
 return f
}
let total=0,failures=[],rows=[],baseline=new Map()
for(const [lv,stage] of [[75,4],[100,5],[310,5],[999,5]])for(const pet of [false,true])for(const build of builds){
 const wins=Object.fromEntries(TEN_CLASS_IDS.map(x=>[x,0])),pairs=[]
 for(let i=0;i<TEN_CLASS_IDS.length;i++)for(let j=i+1;j<TEN_CLASS_IDS.length;j++){
  const a=TEN_CLASS_IDS[i],b=TEN_CLASS_IDS[j];let w=0
  for(let k=0;k<n;k++){
   const flip=k%2===1,f=fighter(flip?b:a,lv,stage,build,pet),g=fighter(flip?a:b,lv,stage,build,pet)
   const r=duel(f,g,rng(seed+lv*100000+i*10000+j*1000+k))
   w+=Number(r.winner===a);wins[r.winner]++;total++
  }
  const rate=w/n,key=lv+':'+pet+':'+a+':'+b
  if(build==='standard')baseline.set(key,rate)
  const ref=baseline.get(key)
  // A pre-existing F8 matchup is diagnostic, not a new equipment regression.
  // New imbalance: lower than 25% or above 75%, plus >5 pp worsening
  // against the paired F8 baseline (identical seeds).
  if(build!=='standard'&&((rate<.25&&rate<ref-.05)||(rate>.75&&rate>ref+.05)))pairs.push({a,b,rate,baseline:ref})
  if(build==='standard'&&(rate<.25||rate>.75))console.log('DODGE_F8_BASELINE_EXCEPTION '+JSON.stringify({lv,stage,pet,a,b,rate}))
 }
 const rates=Object.fromEntries(Object.entries(wins).map(([k,v])=>[k,v/(9*n)]))
 const outside=Object.entries(rates).filter(([,v])=>v<.35||v>.65)
 const row={lv,stage,pet,build,rates,pairs,outside}
 if(pairs.length||outside.length)failures.push(row);rows.push(row)
 console.log('DODGE_SYMMETRIC '+JSON.stringify(row))
}
for(const lv of [100,310,999])for(const pet of [false,true])for(const build of builds.slice(1))for(const scale of [1,1.25]){
 let wins=Object.fromEntries(TEN_CLASS_IDS.map(x=>[x,0]))
 for(let i=0;i<TEN_CLASS_IDS.length;i++)for(let j=0;j<TEN_CLASS_IDS.length;j++){
  if(i===j)continue
  const a=TEN_CLASS_IDS[i],b=TEN_CLASS_IDS[j]
  for(let k=0;k<n/2;k++){
   const f=fighter(a,lv,5,build,pet),g=fighter(b,lv,5,'standard',pet,scale)
   const r=k%2?duel(g,f,rng(seed+91991+lv*100000+i*10000+j*1000+k)):duel(f,g,rng(seed+91991+lv*100000+i*10000+j*1000+k))
   wins[a]+=Number(r.winner===a);total++
  }
 }
 const rates=Object.fromEntries(Object.entries(wins).map(([k,v])=>[k,v/(9*n/2)]))
 const row={lv,pet,build,scale,rates}
 // Specialization should not create an oppressive unilateral build or
 // overcome a +25% conventional gear budget routinely.
 if(Object.values(rates).some(v=>v>(scale===1?.70:.55)))failures.push(row)
 console.log('DODGE_MIXED '+JSON.stringify(row))
}
for(const id of TEN_CLASS_IDS)for(const build of ['standard','full']){
 const r=rng(seed+123),gear=build==='full'?.132:0;let state={},received=0,dealt=0,heal=0,own=0,item=0,pet=0,lastProc=0
 for(let i=1;i<=20000;i++){
  const petMiss=r()<.10
  const d=classDefense({classId:id,damage:petMiss?0:1000,roll:r(),hp:3000,maxHp:5000,context:'raid',awakeningStage:5,awakeningState:state,equipmentDodge:gear,petDodge:.10})
  if(petMiss)pet++;if(d.dodgeSource==='class')own++;if(d.dodgeSource==='equipment')item++;received+=d.damage
  const a=classAttack({classId:id,damage:1000,hp:3000,maxHp:5000,context:'raid',awakeningStage:5,awakeningState:d.awakeningState,attackIndex:i,lastProcAttack:lastProc,roll:r()})
  state=a.awakeningState;lastProc=a.lastProcAttack;dealt+=a.damage;heal+=a.heal
 }
 console.log('DODGE_PVE '+JSON.stringify({id,build,received:received/20000,dealt:dealt/20000,heal:heal/20000,own,item,pet}))
}
console.log('DODGE_SUMMARY '+JSON.stringify({seed,duels:total,symmetric:rows.length,failures}))
if(failures.length)process.exitCode=1
