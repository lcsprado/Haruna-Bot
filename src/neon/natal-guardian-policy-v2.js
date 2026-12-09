// Alpha V2: explicit opt-in, independent of weekly Golem and seasonal shop.
export const NATAL_GUARDIAN=Object.freeze({
 id:'natal_guardiao_20261225',name:'Guardião do Natal',
 start:Date.parse('2026-12-25T20:00:00-03:00'),end:Date.parse('2026-12-25T20:45:00-03:00'),
 hp:700_000,minDamage:20_000,cashPool:60_000,xpPool:20_000,fragmentPool:60,epicBoxCap:4
})
export const NATAL_GUARDIAN_PHASES=Object.freeze([
 {phase:1,name:'Despertar de Noel',atk:180},{phase:2,name:'Nevasca',atk:210},
 {phase:3,name:'Fúria Invernal',atk:240},{phase:4,name:'Última Estrela',atk:280}
].map(Object.freeze))
export function natalGuardianWindow(now,{enabled=false}={}){
 return enabled&&Number.isSafeInteger(now)&&now>=NATAL_GUARDIAN.start&&now<NATAL_GUARDIAN.end
}
export function natalGuardianPhase(hp){
 if(!Number.isSafeInteger(hp)||hp<0||hp>NATAL_GUARDIAN.hp)throw RangeError('HP inválido.')
 return NATAL_GUARDIAN_PHASES[hp<=175000?3:hp<=350000?2:hp<=525000?1:0]
}
// Accept only effective damage already recorded by the combat engine.
// Victory requires exactly maxHP damage. No payouts on timeout; no stars or special shop items.
export function natalGuardianRewards(participants,{defeated=false}={}){
 if(!Array.isArray(participants))throw TypeError('Participantes inválidos.')
 const seen=new Set()
 const rows=participants.map(p=>{
  if(typeof p?.jid!=='string'||!p.jid||seen.has(p.jid)||!Number.isSafeInteger(p.damage)||p.damage<0)throw Error('Contribuição inválida ou duplicada.')
  seen.add(p.jid)
  return {jid:p.jid,damage:p.damage}
 }).filter(p=>p.damage>0)
 const total=rows.reduce((sum,p)=>sum+BigInt(p.damage),0n)
 if(total>BigInt(NATAL_GUARDIAN.hp)||defeated&&total!==BigInt(NATAL_GUARDIAN.hp))throw Error('Dano divergente do HP real.')
 if(!defeated)return []
 const share=(pool,damage)=>Number(BigInt(pool)*BigInt(damage)/BigInt(NATAL_GUARDIAN.hp))
 return rows.filter(p=>p.damage>=NATAL_GUARDIAN.minDamage)
  .sort((a,b)=>b.damage-a.damage||a.jid.localeCompare(b.jid))
  .map((p,i)=>{
   const fragments=share(NATAL_GUARDIAN.fragmentPool,p.damage)
   return {...p,cash:share(NATAL_GUARDIAN.cashPool,p.damage),exp:share(NATAL_GUARDIAN.xpPool,p.damage),
    drops:[...(i<NATAL_GUARDIAN.epicBoxCap?[{id:'caixa_epica',quantity:1}]:[]),
     ...(fragments?[{id:'fragmento_universal_raid',quantity:fragments}]:[])]}
  })
}

export const NATAL_GUARDIAN_RESULT_KEY='event_result:'+NATAL_GUARDIAN.id
export function natalGuardianRuntimeEnabled(env=process.env){
 return env.ALPHA_REBOOT_MODE==='classes_only'&&env.ALPHA_NATAL_GUARDIAN_2026==='enabled'
}
export function natalGuardianAvailable(state,now=Date.now(),enabled=natalGuardianRuntimeEnabled()){
 return natalGuardianWindow(now,{enabled})&&state?.eventId===NATAL_GUARDIAN.id&&state.mode==='event'&&state.active===true&&Number(state.hp)>0
}
export function natalGuardianState(now){
 return {mode:'event',eventId:NATAL_GUARDIAN.id,scheduleKey:NATAL_GUARDIAN.id,active:true,origin:'scheduled',name:NATAL_GUARDIAN.name,hp:NATAL_GUARDIAN.hp,maxHp:NATAL_GUARDIAN.hp,atk:NATAL_GUARDIAN_PHASES[0].atk,phase:1,startedAt:now,endsAt:NATAL_GUARDIAN.end,participants:{},rebootV2:true}
}
