// Estado dos avisos, independente da liquidação de combate.
export function bossNoticeName(value,fallback='Jogador'){
 return String(value||fallback).replace(/[\r\n*_~`]/g,' ').replace(/\s+/g,' ').trim().slice(0,100)||fallback
}
export function planBossPetNotice(previous,r,now=Date.now()){
 const ctx=r?.petNoticeContext
 if(!ctx?.bossKey||!ctx?.petKey||!ctx?.petName)return null
 const sameBoss=previous?.bossKey===ctx.bossKey
 const samePet=sameBoss&&previous?.petKey===ctx.petKey
 const reason=(r.petUnavailableReason==='hp'||r.petFainted)&&!r.autoPetHeal&&!r.petSwitch?'hp':r.petUnavailableReason==='energy'&&!r.autoPetEnergy&&!r.petSwitch?'energy':null
 const warn=Boolean(reason&&(!samePet||previous.reason!==reason))
 const lastHealAt=sameBoss?Number(previous.lastHealAt||0):0
 const heal=Boolean(r.autoPetHeal&&now-lastHealAt>=45000)
 const state={bossKey:ctx.bossKey,petKey:ctx.petKey,reason,lastHealAt:heal?now:lastHealAt}
 const changed=warn||heal||(sameBoss&&Boolean(previous.reason)&&(!samePet||previous.reason!==reason))
 return {state,changed,warn:warn?reason:null,heal}
}
export function bossPetExitMessage(player,pet,reason){
 const owner=bossNoticeName(player),animal=bossNoticeName(pet,'Pet')
 return reason==='hp'
  ?'💔 *'+owner+' — '+animal+'*\n\nO pet ficou sem HP e saiu do combate.\n⚔️ '+owner+' continuará atacando sozinho.\nUse *!descansar* para recuperar a vida do pet.'
  :'⚡ *'+owner+' — '+animal+'*\n\nO pet ficou sem energia e saiu do combate.\n⚔️ '+owner+' continuará atacando sem o bônus dele.'
}
