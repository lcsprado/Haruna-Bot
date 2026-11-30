// One-off V2 gathering event, requested 30 Nov. A pending record must be
// explicitly created by the owner; boot never creates an event on its own.
// Seconds are used to match both activity stores.
import {classesOnlyRebootEnabled} from './reboot-classes-policy.js'
export const GATHERING_KEY='gathering_double_20261130'
const earliest=Date.parse('2026-11-30T22:40:00Z')/1000
const deadline=Date.parse('2026-11-30T22:58:00Z')/1000
export const GATHERING_DURATION=1800
export function gatheringOverlap(start,end,event){
 const a=Number(event?.startsAt),b=Number(event?.endsAt)
 if(!Number.isSafeInteger(a)||!Number.isSafeInteger(b)||b-a!==GATHERING_DURATION||a<earliest||a>=deadline)return null
 const from=Math.max(start,a),to=Math.min(end,b)
 return to>from?{from:from-start,to:to-start,seconds:to-from}:null
}
export function gatheringBonus(base,duration,overlap){
 if(!overlap||!Number.isSafeInteger(base)||base<0||!Number.isSafeInteger(duration)||duration<=0)return 0
 return Math.floor(base*Math.min(duration,overlap.seconds)/duration)
}
export async function readGatheringOverlap(c,start,end,enabled=classesOnlyRebootEnabled()){
 start=Number(start);end=Number(end)
 if(!enabled||!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||end<=earliest||start>=deadline+GATHERING_DURATION||end<=start)return null
 const row=(await c.query('SELECT value FROM trevo_settings WHERE key=$1',[GATHERING_KEY])).rows[0]
 return gatheringOverlap(start,end,row?.value)
}
export async function refreshGatheringEvent(db,send,now=Math.floor(Date.now()/1000),enabled=classesOnlyRebootEnabled()){
 if(!enabled||now<earliest||now>deadline+GATHERING_DURATION+600)return []
 // Activate on connected WhatsApp only, and only in the authorized time window.
 if(now<deadline)await db.query(`UPDATE trevo_settings
 SET value=value||jsonb_build_object('pending',false,'startsAt',$2::bigint,'endsAt',$2::bigint+1800),updated_at=EXTRACT(EPOCH FROM NOW())::bigint
 WHERE key=$1 AND value->>'pending'='true' AND NOT (value ? 'startsAt')`,[GATHERING_KEY,now])
 const event=(await db.query('SELECT value FROM trevo_settings WHERE key=$1',[GATHERING_KEY])).rows[0]?.value
 if(!gatheringOverlap(earliest,deadline+GATHERING_DURATION,event))return []
 const active=event.startsAt<=now&&now<event.endsAt
 const phase=active&&!event.announcedStart?'announcedStart':event.announcedStart&&!event.announcedEnd&&now>=event.endsAt&&now<=event.endsAt+600?'announcedEnd':null
 if(phase){
  const claim=await db.query(`UPDATE trevo_settings SET value=jsonb_set(value,ARRAY[$2::text],'true'::jsonb),updated_at=EXTRACT(EPOCH FROM NOW())::bigint
  WHERE key=$1 AND COALESCE(value->>$2,'false')='false' RETURNING key`,[GATHERING_KEY,phase])
  if(claim.rowCount){
   const end=new Date(event.endsAt*1000).toLocaleTimeString('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit'})
   await send(phase==='announcedStart'?'🌾⛏️ *EVENTO DE COLETA — 2×!*\n\n💰 Dinheiro e ✨ EXP em dobro no Carpinar e na Mineração durante os próximos 30 minutos.\n⏰ Até *'+end+'* (Brasília).\nBônus proporcional ao tempo dentro do evento, entregue no resgate. Drops, custos e demais regras normais.':'🏁 *EVENTO DE COLETA ENCERRADO!*\nCarpinar e Mineração retornaram aos ganhos normais. Bônus já acumulados serão pagos no resgate.')
   console.info('[Coleta V2] aviso',phase)
  }
 }
 return active?[event.endsAt*1000+500]:[]
}
