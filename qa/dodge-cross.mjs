// Cross-PR experiment only: actual #559 duel loop, policy reference pinned
// to #557. No gear definitions imported into production or inventory writes.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {compileClassDuel,buildClassFighter} from '../scripts/reboot-four-class-combat.mjs'
import {classPvpDefense} from '../src/neon/pvp-class-powers.js'
import {petPvpSpecialty} from '../src/neon/game-catalog.js'
import {TEN_CLASS_IDS,tenClassHomologationEnabled} from '../src/neon/ten-class-homologation.js'
import {equipmentDodgeRate,dodgeDistribution} from './dodge-build-reference.mjs'
assert.ok(tenClassHomologationEnabled())
let policy='none'
globalThis.qaDodgeDefense=(args,to)=>{
 if(!args.damage||!to.qaGearDodge)return classPvpDefense(args)
 const pet=Number(to.petBonus?.dodge||0)
 const d=dodgeDistribution({classId:args.classId,stage:args.awakeningStage,applied:args.applied,petDodge:pet,equipmentDodge:to.qaGearDodge,profile:'B'})
 const own=d.classChance/(1-d.petChance),gear=d.gearChance/(1-d.petChance)
 if(args.roll<own)return classPvpDefense({...args,roll:0})
 if(args.roll<own+gear){
  if(args.classId==='monk'&&args.awakeningStage>=2&&policy==='all')return classPvpDefense({...args,roll:0})
  const base=classPvpDefense({...args,damage:0})
  if(args.classId==='monk'&&args.awakeningStage>=2&&policy==='counter')base.awakeningState.counter=true
  return {...base,dodged:true,blocked:args.damage,technique:'Esquiva de equipamento'}
 }
 return classPvpDefense({...args,roll:Math.max(args.roll,own)})
}
const source=readFileSync(new URL('../src/neon/db.js',import.meta.url),'utf8')
const needle=':classPvpDefense(defenseArgs);'
assert.equal(source.split(needle).length,2)
const duel=compileClassDuel(source.replace(needle,':globalThis.qaDodgeDefense(defenseArgs,to);'))
function rng(seed){let x=seed>>>0;return()=>{x=(x+0x6d2b79f5)>>>0;let y=Math.imul(x^(x>>>15),1|x);y^=y+Math.imul(y^(y>>>7),61|y);return((y^(y>>>14))>>>0)/4294967296}}
const rows=[],count=240
for(const [lv,stage] of [[25,2],[100,5],[310,5],[999,5]])for(const phoenix of [false,true])for(const mode of ['baseline','gear-only','counter','all','cap8-counter','cap6-counter']){
 policy=mode.startsWith('cap')?'counter':mode;let wins=0,duels=0,byOpponent={}
 for(const [i,id] of TEN_CLASS_IDS.filter(x=>x!=='monk').entries()){
  let w=0
  for(let k=0;k<count;k++)for(const flip of [false,true]){
   const m=buildClassFighter('monk',lv,stage,'gear'),o=buildClassFighter(id,lv,stage,'gear')
   if(phoenix){m.petBonus=petPvpSpecialty('fenix_celestial',Math.min(lv,100));o.petBonus=petPvpSpecialty('fenix_celestial',Math.min(lv,100))}
   // Reference gear costs relative to Bota Celestial and Manto Abismo:
   // -3 SPD, -17 DEF, -30 HP, -1 pp crit; stone's alternative crit slot -2 pp.
   // Full build at Lv25 is deliberately hypothetical (not acquisition).
   if(mode!=='baseline'){
    m.spd-=3;m.def-=17;m.maxHp-=30;m.hp-=30;m.crit=Math.max(0,m.crit-.03)
    m.qaGearDodge=Math.min(mode==='cap8-counter'?.08:mode==='cap6-counter'?.06:1,equipmentDodgeRate({boots:true,armor:true,stone:{rarity:'legendary',level:10},profile:'B'}))
   }
   const r=duel(flip?o:m,flip?m:o,rng(81673117+lv*10000+i*1000+k*2+Number(flip)))
   w+=Number(r.winner==='monk');duels++
  }
  wins+=w;byOpponent[id]=w/(count*2)
 }
 const row={lv,stage,phoenix,mode,winRate:wins/duels,duels,byOpponent};rows.push(row);console.log('DODGE_CROSS '+JSON.stringify(row))
}
console.log('DODGE_CROSS_SUMMARY '+JSON.stringify({duels:rows.reduce((s,r)=>s+r.duels,0),rows:rows.map(({lv,phoenix,mode,winRate})=>({lv,phoenix,mode,winRate})),caveat:'Synthetic comparative PvP only, no actual gear distribution or #557 merge.'}))
