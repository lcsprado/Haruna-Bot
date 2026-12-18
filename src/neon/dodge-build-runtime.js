// Specialization release uses the same approved ten-class runtime guard.
// QA may opt in only on the disposable PostgreSQL checkout.
import {tenClassHomologationEnabled,tenClassReleaseEnabled} from './ten-class-homologation.js'
import {DODGE_GEAR,stoneDodgeRate,dodgeDistribution} from './dodge-build-qa.js'
export const DODGE_GEAR_PVP_CAP=.08
export const DODGE_GEAR_PVE_CAP=.15
export const DODGE_MIN_PURCHASE_LEVEL=75
export function dodgeRuntimeEnabled(env=process.env){
 const flag=String(env?.ALPHA_V2_DODGE_QA||'')
 if(!flag)return tenClassReleaseEnabled(env)
 if(flag!=='candidate-b'||env.ALPHA_V2_CLASS_ROSTER||env.ALPHA_V2_TEN_CLASS_PROFILE!=='targeted-p'||!tenClassHomologationEnabled(env))
  throw Error('Esquiva experimental permitida apenas em QA local descartável, perfil P.')
 return true
}
const active=dodgeRuntimeEnabled()
export const DODGE_RUNTIME_GEAR=Object.freeze(active?{
 botas_passos_do_vazio_20261217:Object.freeze({...DODGE_GEAR.boots,id:'botas_passos_do_vazio_20261217',dodge:.04,legacyPrice:1000000}),
 manto_veu_evanescente_20261217:Object.freeze({...DODGE_GEAR.armor,id:'manto_veu_evanescente_20261217',dodge:.05,legacyPrice:2000000})
}:{})
export const DODGE_RUNTIME_STONE_VALUES=Object.freeze(active?['common','rare','epic','legendary'].map(r=>stoneDodgeRate(r,1,'B')):[])
export function equippedDodge(boot,armor,stone=0){
 if(!active)return 0
 const fixed=id=>DODGE_RUNTIME_GEAR[id]?.dodge||0
 return Math.min(.15,fixed(boot)+fixed(armor)+Math.max(0,Math.min(.042,Number(stone)||0)))
}
// The pet already rolled independently. Only the residual gear chance is
// capped; the natural Monk dodge stays unchanged. Equipment triggers counter
// only, never Chi/guard. No extra random draws in the real combat loop.
export function dodgeRuntimeDefense({classId,applied,stage,context,petDodge=0,equipmentDodge=0}={}){
 if(!active||!applied||!(equipmentDodge>0))return null
 const cap=context==='pvp'?DODGE_GEAR_PVP_CAP:DODGE_GEAR_PVE_CAP
 const d=dodgeDistribution({classId,applied,stage,context,petDodge,equipmentDodge:Math.min(cap,equipmentDodge),profile:'B'})
 const own=(1-d.petChance)>0?d.classChance/(1-d.petChance):0
 const gear=(1-d.petChance)>0?d.gearChance/(1-d.petChance):0
 return {own,gear,threshold:own+gear,total:d.total}
}
