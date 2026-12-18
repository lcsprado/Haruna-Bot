// Skill-only Raid70 benchmark, not a full raid outcome or economy test.
// Common base damage and HP, real class functions, paired independent seeds.
import {TEN_CLASS_IDS} from '../src/neon/ten-class-homologation.js'
import {classAttack,classDefense,classCritBonus} from '../src/neon/game-catalog.js'
import {effectivePveCritChance,raidBossCritResistance} from '../src/neon/boss-crit-resistance.js'
import {raidAttackSkillEvents} from '../src/neon/raid-skill-summary.js'
function rng(seed){let x=seed>>>0;return()=>{x=(x+0x6d2b79f5)>>>0;let y=Math.imul(x^(x>>>15),1|x);y^=y+Math.imul(y^(y>>>7),61|y);return((y^(y>>>14))>>>0)/4294967296}}
const rounds=375,encounters=400,rows=[]
for(const gearCrit of [.188,.388])for(const id of TEN_CLASS_IDS)for(const stage of [0,3,5]){
 const innate=classCritBonus(id,true,stage,'raid'),raw=gearCrit+innate,resist=raidBossCritResistance(70)
 const values=[]
 for(const floor of [0,innate]){
  let sum=0,critCount=0,healed=0,prevented=0,skills={}
  const chance=effectivePveCritChance(raw,resist,floor)
  for(let k=0;k<encounters;k++){
   const random=rng(37107319+k*7919+stage*8191)
   let state={},hp=4500,lastProcAttack=0
   for(let index=1;index<=rounds;index++){
    const critical=random()<chance,variance=.82+random()*.38,roll=random(),defRoll=random()
    const previousState=state
    const result=classAttack({classId:id,applied:true,awakeningStage:stage,damage:Math.floor(3300*variance*(critical?1.5:1)),critical,hp,maxHp:4500,attackIndex:index,context:'raid',lastProcAttack,roll,awakeningState:state})
    state=result.awakeningState;lastProcAttack=result.lastProcAttack;sum+=result.damage;critCount+=Number(critical)
    for(const key of raidAttackSkillEvents({classId:id,classApplied:true,awakeningStage:stage,attackIndex:index,critical,hp,maxHp:4500,previousState,result}))skills[key]=(skills[key]||0)+1
    const heal=Math.min(4500-hp,result.heal||0);hp+=heal;healed+=heal
    const defense=classDefense({classId:id,applied:true,awakeningStage:stage,damage:15,roll:defRoll,hp,maxHp:4500,context:'raid',awakeningState:state})
    state=defense.awakeningState;prevented+=15-defense.damage
    hp=Math.max(1,Math.min(4500,hp-defense.damage+(defense.healAfter||0)))
   }
  }
  values.push({chance,damage:sum/(encounters*rounds),critCount:critCount/encounters,healed:healed/encounters,prevented:prevented/encounters,skills:Object.fromEntries(Object.entries(skills).map(([k,v])=>[k,v/encounters]))})
 }
 const gain=values[1].damage/values[0].damage-1
 if(innate===0&&Math.abs(gain)>1e-12)throw Error('Class without innate crit changed: '+id)
 if(raw-resist>=innate&&Math.abs(gain)>1e-12)throw Error('High crit build changed: '+id)
 if(gain>.08)throw Error('Skill-only gain exceeds 8% guardrail: '+id)
 rows.push({id,stage,gearCrit,old:values[0],candidate:values[1],gain})
}
console.log('PVE_CRIT_HOLDOUT '+JSON.stringify(rows.filter(x=>['assassin','samurai'].includes(x.id))))
console.log('PVE_CRIT_SUMMARY '+JSON.stringify({rows:rows.length,encounters:rows.length*2*encounters,rounds:rows.length*2*encounters*rounds,maxGain:Math.max(...rows.map(x=>x.gain))}))
