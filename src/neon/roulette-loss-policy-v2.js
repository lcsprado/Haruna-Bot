// V2 roulette protection: accumulated losing stakes; winnings never replenish the ceiling.
export const ROULETTE_LOSS_CAPS=Object.freeze([[30,2000],[60,4000],[90,6000],[120,8000],[150,10000],[200,15000],[Infinity,20000]].map(Object.freeze))
export const ROULETTE_COOLDOWN_MS=12*60*60*1000
const fmt=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'})
export const rouletteBrazilDay=now=>fmt.format(new Date(now))
const adjacent=(day,delta)=>new Date(Date.parse(day+'T12:00:00Z')+delta*86400000).toISOString().slice(0,10)
export function rouletteDailyLossCap(level){
 if(!Number.isSafeInteger(level)||level<1)throw Error('Nível inválido para limite da roleta.')
 return ROULETTE_LOSS_CAPS.find(([limit])=>level<limit)[1]
}
const empty=()=>({days:{},pairs:{},blockedUntil:0})
export function reserveRouletteLoss(state,{now,level,amount,id,expiresAt}){
 if(!Number.isSafeInteger(amount)||amount<10||!id||!Number.isFinite(now)||!Number.isFinite(expiresAt)||expiresAt<=now)throw Error('Reserva inválida da roleta.')
 const s=structuredClone(state||empty())
 s.days??={};s.pairs??={}
 const day=rouletteBrazilDay(now)
 if(Number(s.blockedUntil||0)>now)throw Error('Roleta V2: bloqueio de proteção ativo. Restam '+Math.ceil((s.blockedUntil-now)/60000)+' min.')
 for(const [d,b] of Object.entries(s.days)){
  for(const [k,h] of Object.entries(b.holds||{}))if(h.expiresAt<=now)delete b.holds[k]
  if(d<adjacent(day,-7)&&Object.keys(b.holds||{}).length===0)delete s.days[d]
 }
 for(const d of Object.keys(s.pairs))if(d<adjacent(day,-7))delete s.pairs[d]
 const b=s.days[day]??={cap:rouletteDailyLossCap(level),loss:0,holds:{},hit:false}
 const reserved=Object.values(b.holds).reduce((n,h)=>n+h.amount,0)
 const remaining=Math.max(0,b.cap-b.loss-reserved)
 if(b.hit||remaining<10||amount>remaining)throw Error('Roleta V2: limite diário de perdas. Disponível R$ '+remaining.toLocaleString('pt-BR')+'; renovação à meia-noite (Brasília).')
 if(b.holds[id])throw Error('Reserva duplicada da roleta.')
 b.holds[id]={amount,expiresAt}
 return {state:s,ticket:{day,id,amount}}
}
export function settleRouletteLoss(state,ticket,{now,lost}){
 if(!ticket)return state
 const s=structuredClone(state||empty()),b=s.days?.[ticket.day],h=b?.holds?.[ticket.id]
 // An expired reservation may already be pruned; the wallet refund still proceeds.
 if(!h&&!lost)return s
 if(!h||h.amount!==ticket.amount)throw Error('Reserva de proteção inconsistente.')
 delete b.holds[ticket.id]
 if(lost){
  b.loss+=h.amount
  if(b.loss>b.cap)throw Error('Limite diário de perdas inconsistente.')
  if(b.cap-b.loss<10)b.hit=true
  if(b.hit){
   s.pairs??={}
   for(const later of [ticket.day,adjacent(ticket.day,1)]){
    if(s.days[later]?.hit&&s.days[adjacent(later,-1)]?.hit&&!s.pairs[later]){
     s.pairs[later]=true
     s.blockedUntil=Math.max(Number(s.blockedUntil||0),now+ROULETTE_COOLDOWN_MS)
    }
   }
  }
 }
 return s
}
