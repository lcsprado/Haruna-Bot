import {NATAL_GUARDIAN as G,natalGuardianRuntimeEnabled,natalGuardianAvailable,natalGuardianWindow} from './natal-guardian-policy-v2.js'
export async function readNatalGuardianWeb(db,now=Date.now(),enabled=natalGuardianRuntimeEnabled()){
 if(!natalGuardianWindow(now,{enabled}))return null
 const r=await db.query("SELECT state,updated_at FROM trevo_games WHERE chat_jid='__alpha_global_boss_event__' AND game_type='boss_event' AND state->>'eventId'=$1",[G.id])
 const s=r.rows[0]?.state
 if(!natalGuardianAvailable(s,now,enabled))return null
 return {name:G.name,eventId:G.id,mode:'event',active:true,hp:Number(s.hp),maxHp:G.hp,phase:Number(s.phase||1),atk:Number(s.atk||180),endsAt:G.end,updatedAt:Number(r.rows[0].updated_at||0),participants:Object.values(s.participants||{}).map(p=>({name:String(p.name||'Jogador').slice(0,60),damage:Number(p.damage||0),attacks:Number(p.attacks||0),petHealing:Number(p.petHealing||0)}))}
}
export function guardianWebAttackOptions(body,reboot){
 if(!reboot)return {}
 const target=String(body?.target||'auto')
 if(!['auto','event','weekly','common'].includes(target))throw Error('Alvo de Boss inválido.')
 return {target}
}
