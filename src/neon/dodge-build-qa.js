// Experimental only: no catalog seed, inventory writes, production import or activation.
// Values are hypotheses to homologate with equal item budgets across all ten classes.
export const DODGE_STONES=Object.freeze([
 {rarity:'common',name:'Pedra da Esquiva',rate:.005},
 {rarity:'rare',name:'Pedra da Esquiva Rara',rate:.01},
 {rarity:'epic',name:'Pedra da Esquiva Épica',rate:.015},
 {rarity:'legendary',name:'Pedra da Esquiva Lendária',rate:.02}
].map(x=>Object.freeze({...x,slots:Object.freeze(['boots']),percentage:true})))
// Alternative equipment, not bonuses granted on top of existing items.
// Reference budgets: Bota Celestial SPD 10; Manto do Abismo Eterno DEF117 HP185 CRIT2%.
export const DODGE_GEAR=Object.freeze({
 boots:Object.freeze({id:'qa_botas_passos_do_vazio',name:'Botas dos Passos do Vazio',category:'boots',spd:7,atk:0,def:0,hp:0,crit:0,dodge:.02}),
 armor:Object.freeze({id:'qa_manto_veu_evanescente',name:'Manto do Véu Evanescente',category:'armor',atk:0,def:100,hp:155,crit:.01,spd:0,dodge:.03})
})
export const DODGE_LIMITS=Object.freeze({pvp:Object.freeze({equipment:.06,total:.15}),pve:Object.freeze({equipment:.08,total:.25})})
// B/C preserve the initial candidate A for controlled comparisons.
const PROFILES=Object.freeze({
 A:{stoneScale:1,boots:.02,armor:.03,limits:DODGE_LIMITS},
 B:{stoneScale:1.5,boots:.04,armor:.05,limits:{pvp:{equipment:.12,total:.20},pve:{equipment:.15,total:.30}}},
 C:{stoneScale:2,boots:.05,armor:.06,limits:{pvp:{equipment:.15,total:.25},pve:{equipment:.20,total:.35}}}
})
function getProfile(profile){if(!Object.hasOwn(PROFILES,profile))throw RangeError('Perfil de QA inválido');return PROFILES[profile]}
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,Number.isFinite(v)?v:0))
export function stoneDodgeRate(rarity,level=1,profile='A'){
 const stone=DODGE_STONES.find(s=>s.rarity===rarity)
 if(!stone||!Number.isInteger(level)||level<1||level>10)throw RangeError('Pedra inválida')
 const scale=getProfile(profile).stoneScale
 return Math.min(.03*scale,stone.rate*scale*(1+(level-1)*(profile==='B'?.4/9:1/18)))
}
// The stone consumes one boot slot and the existing percentage budget; one per family.
// Defensive equipment pays its own opportunity cost, not the stone's.
export function equipmentDodgeRate({boots=false,armor=false,stone=null,context='pvp',profile='A'}={}){
 if(!['pvp','pve'].includes(context))throw RangeError('Contexto inválido')
 const p=getProfile(profile)
 const raw=(boots?p.boots:0)+(armor?p.armor:0)+(stone?stoneDodgeRate(stone.rarity,stone.level,profile):0)
 return Math.min(p.limits[context].equipment,raw)
}
export function dodgeDistribution({classId,stage=0,applied=true,petDodge=0,equipmentDodge=0,context='pvp',profile='A'}={}){
 if(!['pvp','pve'].includes(context))throw RangeError('Contexto inválido')
 const limits=getProfile(profile).limits[context]
 const own=classId==='monk'&&applied?(stage>=1?(context==='pvp'?.04:.05):.03):0
 const pet=clamp(petDodge,0,context==='pvp'?.05:.20)
 // Class and pet retain independent base chances. Only new equipment is capped
 // to the remaining budget; the existing pet/class combo is never weakened.
 const baseline=pet+(1-pet)*own
 const room=Math.max(0,(limits.total-baseline)/Math.max(Number.EPSILON,1-baseline))
 const gear=Math.min(clamp(equipmentDodge,0,limits.equipment),room)
 const classChance=(1-pet)*own,gearChance=(1-pet)*(1-own)*gear
 return {petChance:pet,classChance,gearChance,total:pet+classChance+gearChance,skillChance:classId==='monk'&&applied&&stage>=2?classChance+gearChance:0}
}
// One roll, mutually exclusive source; no free procs on zero damage or pet dodges.
export function resolveDodge({roll,incoming,...options}){
 if(!Number.isFinite(roll)||roll<0||roll>=1)throw RangeError('Sorteio inválido')
 const d=dodgeDistribution(options)
 if(!(incoming>0))return {dodged:false,source:null,monkTrigger:false}
 const source=roll<d.petChance?'pet':roll<d.petChance+d.classChance?'class':roll<d.total?'equipment':null
 return {dodged:source!==null,source,monkTrigger:options.classId==='monk'&&options.applied!==false&&Number(options.stage)>=2&&(source==='class'||source==='equipment')}
}
