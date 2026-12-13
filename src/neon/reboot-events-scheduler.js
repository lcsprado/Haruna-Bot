// C4i — agendador único de eventos V2 usando o MESMO pool PostgreSQL do bot.
// Nenhum cron/sessão/serviço adicional. DESLIGADO por padrão.
// Transações e lock cruzado são responsabilidade do serviço financeiro compartilhado.
import {assertRebootDatabaseTarget,assertRebootWhatsappPermission,classesOnlyRebootEnabled}
 from './reboot-classes-policy.js';
import {flashLaunchId,flashRules,flashLaunchAllowed} from './reboot-bingo-flash-20261130.js';
import {createFlashBingoV2Edition,flashBingoPendingNotices,markFlashBingoNotice,bingoV2Status,auctionV2Status,stepBingoV2Draw,closeAuctionV2Lot}
 from './reboot-events-service.js';

const ACTIVE=new WeakMap();
const IDLE_MS=5*60*1000,ACTIVE_MS=25*1000,MIN_MS=1000;
const cleanError=e=>String(e?.message||e).slice(0,160);

export function rebootEventsSchedulerAuthorized(env=process.env){
 if(!classesOnlyRebootEnabled(env)||
    env.ALPHA_REBOOT_EVENTS_SCHEDULER!=='approved-isolated-v2')return false;
 assertRebootDatabaseTarget(env);
 assertRebootWhatsappPermission(env);
 if(env.ALPHA_REBOOT_BINGO_RELEASE!=='approved-isolated-v2'||
    env.ALPHA_REBOOT_AUCTION_RELEASE!=='approved-isolated-v2')
   throw Error('Agendador V2 exige aprovação dos dois eventos');
 return true;
}
function delayUntil(now,time){
 return Number.isSafeInteger(time)&&time>now?
   Math.max(MIN_MS,Math.min(IDLE_MS,time-now)):ACTIVE_MS;
}
export async function tickRebootEventsV2(pool,{env=process.env,now=Date.now()}={}){
 if(!rebootEventsSchedulerAuthorized(env))
   return {enabled:false,queries:0,nextInMs:IDLE_MS,events:[]};
 if(!Number.isSafeInteger(now)||now<=0)throw Error('Horário inválido para agendador');
 const [bingo,auction]=await Promise.all([
  bingoV2Status(pool,null,{env}),auctionV2Status(pool,{env})
 ]);
 const events=[];
 let nextInMs=IDLE_MS;
 if(bingo.available&&['registration','running'].includes(bingo.phase)){
  const due=bingo.phase==='registration'?bingo.startAt:(bingo.nextAt||now);
  if(now>=due){
   const outcome=await stepBingoV2Draw(pool,{env,now});
   events.push({type:'bingo',phase:outcome.phase,
     drawn:outcome.drawn||0,paid:outcome.paid||[]});
   if(outcome.phase==='running')nextInMs=Math.min(nextInMs,ACTIVE_MS);
  }else nextInMs=Math.min(nextInMs,delayUntil(now,due));
 }
 if(auction.available&&auction.phase!=='completed'&&auction.endsAt){
  if(now>=auction.endsAt){
   const outcome=await closeAuctionV2Lot(pool,{env,now});
   events.push({type:'auction',phase:outcome.phase,
     settled:Boolean(outcome.settled),lot:outcome.lot||null});
   if(outcome.phase!=='completed')nextInMs=Math.min(nextInMs,ACTIVE_MS);
  }else nextInMs=Math.min(nextInMs,delayUntil(now,auction.endsAt));
 }
 return {enabled:true,queries:2,nextInMs,events};
}
// O modo pontual usa o mesmo timer/pool e não habilita o leilão.
export async function tickFlashBingo(pool,{env=process.env,now=Date.now(),transport,log=console}={}){
 if(!flashRules(env)||!transport?.isConnected?.())return {nextInMs:1000};
 let state=await bingoV2Status(pool,null,{env});
 const launchId=flashLaunchId(now,env);
 if(launchId&&state.id!==launchId&&(!state.available||['completed','cancelled'].includes(state.phase))){
   const groups=await transport.groups();
   if(groups.length)await createFlashBingoV2Edition(pool,{now,env,groups});
   state=await bingoV2Status(pool,null,{env});
 }
 if(!state.flash||(launchId&&state.id!==launchId&&['completed','cancelled'].includes(state.phase)))return {nextInMs:flashLaunchAllowed(now,env)?5000:IDLE_MS,done:!flashLaunchAllowed(now,env)};
 let next=IDLE_MS;
 if(['registration','running'].includes(state.phase)){
   const due=state.phase==='registration'?state.startAt:(state.nextAt||now);
   if(now>=due||now>=state.endAt){
     const outcome=await stepBingoV2Draw(pool,{env,now});
     log.info?.('[BINGO RELÂMPAGO] transição',JSON.stringify(outcome));
   }
   next=1000;
 }
 const pending=await flashBingoPendingNotices(pool,{env});
 for(const n of pending.slice(0,4)){
   let timer;
   try{
     const message=await Promise.race([transport.send(n.jid,n.text),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('timeout no aviso')),8000);timer.unref?.();})]);
     if(!message?.key?.id)throw Error('WhatsApp não retornou ID');
     await markFlashBingoNotice(pool,{env,id:n.id,jid:n.jid});
     log.info?.('[BINGO RELÂMPAGO] aviso aceito',n.id);
   }catch(error){log.warn?.('[BINGO RELÂMPAGO] aviso pendente',cleanError(error));}
   finally{if(timer)clearTimeout(timer);}
 }
 return {nextInMs:pending.length?1000:next,done:!pending.length&&['completed','cancelled'].includes(state.phase)};
}
export function startRebootEventsScheduler(pool,{env=process.env,now=Date.now,
  schedule=setTimeout,cancel=clearTimeout,log=console,transport=null}={}){
 const regular=rebootEventsSchedulerAuthorized(env);
 const flash=flashRules(env)&&Boolean(transport);
 if(!regular&&!flash)return {enabled:false,stop(){}};
 const existing=ACTIVE.get(pool);
 if(existing){if(transport)existing.setTransport?.(transport);return existing;}
 let flashDone=false;
 let stopped=false,busy=false,timer=null;
 const again=(ms)=>{
  if(stopped)return;
  timer=schedule(()=>void run(),Math.min(IDLE_MS,Math.max(MIN_MS,Number(ms)||IDLE_MS)));
  timer?.unref?.();
 };
 const run=async()=>{
  if(stopped||busy)return;
  busy=true;
  let next=IDLE_MS;
  try{
   if(regular){
     const out=await tickRebootEventsV2(pool,{env,now:now()});
     next=out.nextInMs;
     if(out.events.length)log.info?.('[REBOOT V2] transições de eventos',JSON.stringify(out.events));
   }
   if(flash&&!flashDone){
     const out=await tickFlashBingo(pool,{env,now:now(),transport,log});
     next=Math.min(next,out.nextInMs);flashDone=Boolean(out.done);
   }
  }catch(error){
   // Falhar fechado: não assumir fechamento ou pagamento. Reavaliar posteriormente.
   next=60000;
   log.warn?.('[REBOOT V2] tick não processado',cleanError(error));
  }finally{
   busy=false;
   if(!stopped&&(!flashDone||regular))again(next);
  }
 };
 const handle={enabled:true,setTransport(value){transport=value;},stop(){
  stopped=true;
  if(timer!==null)cancel(timer);
  ACTIVE.delete(pool);
 }};
 ACTIVE.set(pool,handle);
 again(MIN_MS);
 return handle;
}
