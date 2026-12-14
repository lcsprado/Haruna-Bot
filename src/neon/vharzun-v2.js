// Candidate event: no activation by default. Reuse shared global room lock.
import {miningRuntimeEnabled} from './torre-mineracao-activity.js'
import {miningQuote} from './torre-mineracao-4h.js'
export const VHARZUN=Object.freeze({id:'vharzun_202612',name:'Vharzûn — O Devorador das Profundezas',hp:8_000_000,durationMs:86400000,minDamage:1_000_000,minRewardDamage:300_000,pickaxe:'noxaris',bulletinMs:1800000})
export const VHARZUN_RESULT_KEY='event_result:'+VHARZUN.id
export const VHARZUN_PHASES=Object.freeze([
 {phase:1,name:'Despertar',atk:200},{phase:2,name:'Corruptor',atk:250},
 {phase:3,name:'Devorador',atk:300},{phase:4,name:'Extinção',atk:350}
].map(Object.freeze))
export function vharzunSchedule(env=process.env){
 if(env.ALPHA_REBOOT_MODE!=='classes_only'||env.ALPHA_VHARZUN_2026!=='enabled'||!miningRuntimeEnabled(env))return null
 const raw=String(env.ALPHA_VHARZUN_START||'')
 if(!/^2026-12-\d{2}T\d{2}:(00|30):00-03:00$/.test(raw))return null
 const start=Date.parse(raw)
 if(!Number.isSafeInteger(start)||start%VHARZUN.bulletinMs!==0||new Date(start-10800000).toISOString().slice(0,19)!==raw.slice(0,19))return null
 return {start,end:start+VHARZUN.durationMs}
}
export function vharzunPhase(hp){
 if(!Number.isSafeInteger(hp)||hp<0||hp>VHARZUN.hp)throw Error('HP inválido de Vharzûn.')
 return VHARZUN_PHASES[hp<=2000000?3:hp<=4000000?2:hp<=6000000?1:0]
}
export function vharzunAvailable(s,now=Date.now(),schedule=vharzunSchedule()){
 return Boolean(schedule&&now>=schedule.start&&now<schedule.end&&s?.eventId===VHARZUN.id&&s.mode==='event'&&s.active===true&&Number(s.hp)>0&&Number(s.maxHp)===VHARZUN.hp&&Number(s.endsAt)===schedule.end)
}
export function vharzunState(schedule){
 return {mode:'event',eventId:VHARZUN.id,scheduleKey:VHARZUN.id,active:true,origin:'scheduled',rebootV2:true,name:VHARZUN.name,hp:VHARZUN.hp,maxHp:VHARZUN.hp,atk:200,phase:1,startedAt:schedule.start,endsAt:schedule.end,participants:{}}
}
const tiers=[[300000,80000,5,2],[200000,60000,4,1],[150000,45000,3,1],[100000,30000,2,0]]
export function vharzunRewards(participants,hp,defeated){
 if(!Number.isSafeInteger(hp)||hp<0||hp>VHARZUN.hp||defeated!==(hp===0))throw Error('Resultado inválido.')
 const rows=Object.entries(participants||{}).map(([jid,p])=>{
  if(!jid||!Number.isSafeInteger(p.damage)||p.damage<0)throw Error('Dano inválido.')
  return {jid,name:String(p.name||'Jogador').slice(0,60),damage:p.damage}
 }).filter(p=>p.damage>0).sort((a,b)=>b.damage-a.damage||a.jid.localeCompare(b.jid))
 if(rows.reduce((a,p)=>a+p.damage,0)!==VHARZUN.hp-hp)throw Error('Dano divergente do HP real.')
 if(!defeated)return []
 return rows.map((p,i)=>{
  const eligible=p.damage>=VHARZUN.minDamage
  const rewardEligible=p.damage>=VHARZUN.minRewardDamage
  const [cash,exp,epic,legendary]=rewardEligible?(tiers[i]||[0,0,0,0]):[0,0,0,0]
  return {...p,eligible,rewardEligible,position:i+1,share:p.damage/VHARZUN.hp,cash,exp,drops:[
   ...(epic?[{id:'caixa_epica',name:epic+' × Caixa Épica',rarity:'Épico',quantity:epic}]:[]),
   ...(legendary?[{id:'caixa_lendaria',name:legendary+' × Caixa Lendária',rarity:'Lendário',quantity:legendary}]:[])
  ]}
 })
}
// Caller holds shared global event transaction lock. All rewards and result commit together.
export async function settleVharzun(c,s,defeated,{credit,grantExp,save,now=Date.now()}){
 if(s?.eventId!==VHARZUN.id||s.mode!=='event'||Number(s.maxHp)!==VHARZUN.hp)throw Error('Vharzûn inválido.')
 const prior=(await c.query('SELECT value FROM trevo_settings WHERE key=$1',[VHARZUN_RESULT_KEY])).rows[0]?.value
 if(prior)return prior
 if(!defeated&&now<Number(s.endsAt))throw Error('Evento ainda ativo.')
 const rewards=vharzunRewards(s.participants,Number(s.hp),defeated)
 for(const p of [...rewards].sort((a,b)=>a.jid.localeCompare(b.jid))){
  if(!p.rewardEligible)continue
  if(p.cash)await credit(c,p.jid,p.cash,'boss_vharzun_202612')
  if(p.exp)await grantExp(c,p.jid,p.exp,{ignoreXpBoost:true,ignoreGroupProgressionEvent:true,skipNightRate:true})
  for(const d of p.drops)await c.query('INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,$3) ON CONFLICT(jid,item_id) DO UPDATE SET quantity=inventories.quantity+EXCLUDED.quantity',[p.jid,d.id,d.quantity])
  p.pickaxeGranted=false
  if(!p.eligible)continue
  const pickaxe=miningQuote(VHARZUN.pickaxe)
  const award=await c.query('INSERT INTO mining_pickaxes(jid,pickaxe_id,uses_remaining,acquired_at) VALUES($1,$2,$3,$4) ON CONFLICT(jid,pickaxe_id) DO NOTHING RETURNING pickaxe_id',[p.jid,VHARZUN.pickaxe,pickaxe.maxUses,Math.floor(now/1000)])
  p.pickaxeGranted=Boolean(award.rowCount)
  if(p.pickaxeGranted)p.drops.push({id:VHARZUN.pickaxe,name:pickaxe.name,rarity:'Evento exclusivo',quantity:1})
 }
 const result={bossName:VHARZUN.name,maxHp:VHARZUN.hp,remainingHp:Number(s.hp),defeated,rewards}
 await save(c,{...s,mode:defeated?'event_completed':'event_stopped',active:false,participants:{},completedAt:now,result})
 await c.query('INSERT INTO trevo_settings(key,value) VALUES($1,$2::jsonb)',[VHARZUN_RESULT_KEY,JSON.stringify(result)])
 return result
}
export async function readVharzunWeb(db,now=Date.now(),schedule=vharzunSchedule()){
 if(!schedule||now<schedule.start||now>=schedule.end)return null
 const r=await db.query("SELECT state,updated_at FROM trevo_games WHERE chat_jid='__alpha_global_boss_event__' AND game_type='boss_event' AND state->>'eventId'=$1",[VHARZUN.id])
 const s=r.rows[0]?.state
 if(!vharzunAvailable(s,now,schedule))return null
 return {name:VHARZUN.name,eventId:VHARZUN.id,mode:'event',active:true,hp:Number(s.hp),maxHp:VHARZUN.hp,phase:Number(s.phase),atk:Number(s.atk),endsAt:schedule.end,updatedAt:Number(r.rows[0].updated_at||0),participants:Object.values(s.participants||{}).map(p=>({name:String(p.name||'Jogador').slice(0,60),damage:Number(p.damage||0),attacks:Number(p.attacks||0),petHealing:Number(p.petHealing||0)}))}
}
// No attack/phase/heal messages in the group. Only actionable interruption can be sent privately.
export function vharzunPrivateNotice(message){return /VOCÊ CAIU NO BOSS|sessão de Boss foi interrompida/i.test(String(message))}
export function vharzunBulletinDue(s,slot,now){
 return s?.eventId===VHARZUN.id&&slot>=Number(s.startedAt)+VHARZUN.bulletinMs&&slot<Number(s.endsAt)&&now>=slot&&now-slot<=240000
}
