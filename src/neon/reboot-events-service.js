// C4h: execução transacional exclusiva da temporada V2.
// Modo V1 retorna indisponível. Não há cron, criação automática nem migração.
import {randomInt} from 'node:crypto';
import {assertRebootDatabaseTarget,classesOnlyRebootEnabled} from './reboot-classes-policy.js';
import {V2_BINGO,assertBingoV2Release,validateBingoV2Edition,
  bingoV2TicketEligibility,planBingoV2Payouts} from './reboot-bingo-policy.js';
import {V2_AUCTION,firstAuctionV2Catalog,assertV2AuctionReward} from './reboot-auction-policy.js';

import {BINGO_FLASH,flashLaunchId,isFlashBingoId,flashRanks,flashRules} from './reboot-bingo-flash-20261130.js';
const BINGO_KEY='alpha_reboot_v2_bingo_active';
const BINGO_CALENDAR='alpha_reboot_v2_bingo_calendar';
const AUCTION_KEY='alpha_reboot_v2_auction_active';
const AUCTION_CALENDAR='alpha_reboot_v2_auction_calendar';
const GLOBAL_LOCK='alpha_reboot_v2_event_finance';
// Teto conservador por registro JSONB. Nenhuma tabela nova ou arquivo por sorteio.
export const V2_EVENT_MAX_STATE_BYTES=24*1024;
const WEEK=7*86400000;
const LOT_DURATION=5*60000;
const fm=x=>'R$ '+Number(x).toLocaleString('pt-BR');
const keyOk=x=>/^[a-z0-9_]{3,100}$/.test(String(x||''));
const edDate=ms=>new Date(ms).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'});
function check(env,type){
  if(!classesOnlyRebootEnabled(env))throw Error('Eventos V2 indisponíveis na temporada antiga');
  assertRebootDatabaseTarget(env);
  if(type==='bingo'&&!flashRules(env))assertBingoV2Release(env);
  if(type==='auction'&&env.ALPHA_REBOOT_AUCTION_RELEASE!=='approved-isolated-v2')
    throw Error('Leilão V2 não autorizado para o banco isolado');
}
function enabled(env,type){
  if(!classesOnlyRebootEnabled(env))return false;
  check(env,type);
  return true;
}
async function readSetting(q,key,locked=false){
  const sql='SELECT value FROM trevo_settings WHERE key=$1'+(locked?' FOR UPDATE':'');
  return (await q.query(sql,[key])).rows[0]?.value||null;
}
export function rebootEventStatePayload(key,value){
  const data=JSON.stringify(value);
  if(!String(key).startsWith('alpha_reboot_v2_')||typeof data!=='string'||
     Buffer.byteLength(data,'utf8')>V2_EVENT_MAX_STATE_BYTES)
    throw new Error('Evento V2 excedeu limite de armazenamento');
  return data;
}
async function writeSetting(c,key,value){
  const data=rebootEventStatePayload(key,value);
  await c.query(
    'INSERT INTO trevo_settings(key,value,updated_at) VALUES($1,$2::jsonb,EXTRACT(EPOCH FROM NOW())::bigint) ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value,updated_at=EXCLUDED.updated_at',
    [key,data]
  );
}
async function financeTx(pool,env,type,fn){
  check(env,type);
  const c=await pool.connect();
  try{
    await c.query('BEGIN');
    await c.query("SET LOCAL statement_timeout='12000ms'");
    await c.query('SELECT pg_advisory_xact_lock(hashtext($1))',[GLOBAL_LOCK]);
    const out=await fn(c);
    await c.query('COMMIT');
    return out;
  }catch(e){
    await c.query('ROLLBACK').catch(()=>{});
    throw e;
  }finally{c.release();}
}
function validateTime(now){
  if(!Number.isSafeInteger(now)||now<1)throw Error('Horário inválido');
}
function selectCard(rng=randomInt,numberCount=40){
  const pool=Array.from({length:numberCount},(_,i)=>i+1);
  for(let i=pool.length-1;i>0;i--){
    const j=rng(i+1);
    if(!Number.isSafeInteger(j)||j<0||j>i)throw Error('Sorteio inválido');
    [pool[i],pool[j]]=[pool[j],pool[i]];
  }
  return [...pool.slice(0,4),null,...pool.slice(4,8)];
}
function bingoPublic(state,jid){
  if(!state)return {enabled:true,available:false,stage:'not_scheduled'};
  const mine=state.players?.[jid]||null;
  const flash=isFlashBingoId(state.id);
  const rules=flash?BINGO_FLASH:V2_BINGO;
  return {enabled:true,available:true,id:state.id,phase:state.phase,
    startAt:state.startAt,endAt:state.endAt,drawn:[...(state.drawn||[])],
    nextAt:state.nextAt||null,card:mine?[...mine.card]:null,
    prizes:Object.fromEntries(Object.entries(state.prizes||{}).map(([k,v])=>[k,{amount:v.amount,...(flash?{name:v.name,item:v.item,quantity:v.quantity}:{})}])),
    playerCount:Object.keys(state.players||{}).length,price:rules.ticket,numberCount:rules.numberCount,maxEmission:rules.maxEmission,flash,
    remainingBudget:rules.maxEmission-Object.values(state.prizes||{}).reduce((a,p)=>a+p.amount,0)};
}
export async function bingoV2Status(pool,jid,{env=process.env}={}){
  if(!classesOnlyRebootEnabled(env))return {enabled:false,available:false};
  if(env.ALPHA_REBOOT_BINGO_RELEASE!=='approved-isolated-v2'&&!flashRules(env))
    return {enabled:false,available:false,requiresApproval:true};
  check(env,'bingo');
  const s=await readSetting(pool,BINGO_KEY);
  return bingoPublic(isFlashBingoId(s?.id)||env.ALPHA_REBOOT_BINGO_RELEASE==='approved-isolated-v2'?s:null,jid);
}
export async function createBingoV2Edition(pool,{id,startAt,endAt,now=Date.now(),
  env=process.env}={}){
  validateTime(now);
  assertBingoV2Release(env);
  return financeTx(pool,env,'bingo',async c=>{
    const prior=await readSetting(c,BINGO_KEY,true);
    if(prior&&['registration','running'].includes(prior.phase))
      throw Error('Já existe uma edição do Bingo V2 em andamento');
    const calendar=await readSetting(c,BINGO_CALENDAR,true)||{editions:[]};
    if(!Array.isArray(calendar.editions))throw Error('Calendário do Bingo corrompido');
    validateBingoV2Edition({id,startAt,endAt,now,
      otherStarts:calendar.editions.map(e=>e.startAt)});
    if(calendar.editions.some(e=>e.id===id))throw Error('Identificador de edição já utilizado');
    const next={id,startAt,endAt,phase:'registration',players:{},drawn:[],
      queue:[],prizes:{},nextAt:null,createdAt:now};
    calendar.editions=[...calendar.editions,{id,startAt}].slice(-24);
    await writeSetting(c,BINGO_CALENDAR,calendar);
    await writeSetting(c,BINGO_KEY,next);
    return {id,created:true};
  });
}
// One-off edition, same global key/lock/ledger as the regular V2 bingo.
export async function createFlashBingoV2Edition(pool,{now=Date.now(),env=process.env,groups=[]}={}){
  validateTime(now);
  const editionId=flashLaunchId(now,env);
  if(!editionId||!Array.isArray(groups)||!groups.length)return {created:false};
  return financeTx(pool,env,'bingo',async c=>{
    const prior=await readSetting(c,BINGO_KEY,true);
    if(prior?.id===editionId||prior&&['registration','running'].includes(prior.phase))return {created:false};
    const calendar=await readSetting(c,BINGO_CALENDAR,true)||{editions:[]};
    if(!Array.isArray(calendar.editions)||calendar.editions.some(e=>e.id===editionId||Math.abs(e.startAt-(now+300000))<WEEK))return {created:false};
    const next={id:editionId,startAt:now+300000,endAt:now+1800000,phase:'registration',players:{},drawn:[],queue:[],prizes:{},nextAt:null,createdAt:now,groups:[...new Set(groups)],notices:[]};
    addFlashNotice(next,'registration','🎰 *BINGO RELÂMPAGO — ALPHA V2*\n🎟️ R$ 1.000 por cartela • uma por jogador.\n⏳ Inscrições até '+edDate(next.startAt)+' (Brasília).\n!bingo para comprar • !cartela para acompanhar.\nCartela 3×3, centro livre, 75 números, uma bola a cada 15s.\n🥇 R$ 30.000 + 3 caixas épicas\n🥈 R$ 15.000 + 2 caixas raras\n🥉 R$ 10.000 + 1 caixa rara\nCartela cheia por ordem de conclusão; empate na mesma bola por sorteio.\nEm caso de cancelamento, valor da cartela devolvido.');
    calendar.editions=[...calendar.editions,{id:next.id,startAt:next.startAt}].slice(-24);
    await writeSetting(c,BINGO_CALENDAR,calendar);await writeSetting(c,BINGO_KEY,next);
    return {created:true,id:next.id};
  });
}
function addFlashNotice(s,id,text){
  s.notices=s.notices||[];
  if(!s.notices.some(n=>n.id===id))s.notices.push({id,text,delivered:{}});
}
export async function flashBingoPendingNotices(pool,{env=process.env}={}){
  if(!flashRules(env))return [];
  check(env,'bingo');
  const s=await readSetting(pool,BINGO_KEY);
  if(!isFlashBingoId(s?.id))return [];
  const soloFinished=s.phase==='completed'&&(s.notices||[]).some(n=>n.id==='solo-final');
  return (s.notices||[]).filter(n=>!soloFinished||n.id==='solo-final').filter(n=>n.id!=='registration'||s.phase==='registration').filter(n=>n.id!=='start'||s.phase==='running').flatMap(n=>(s.groups||[]).filter(jid=>!n.delivered?.[jid]).map(jid=>({id:n.id,jid,text:n.text})));
}
export async function markFlashBingoNotice(pool,{id,jid,env=process.env}={}){
  if(!flashRules(env))return false;
  return financeTx(pool,env,'bingo',async c=>{
    const s=await readSetting(c,BINGO_KEY,true);
    const n=isFlashBingoId(s?.id)&&(s.groups||[]).includes(jid)&&s.notices?.find(x=>x.id===id);
    if(!n)return false;
    n.delivered[jid]=true;await writeSetting(c,BINGO_KEY,s);return true;
  });
}
export async function buyBingoV2Ticket(pool,jid,{now=Date.now(),env=process.env,rng=randomInt}={}){
  validateTime(now);
  if(typeof jid!=='string'||!jid)throw Error('Jogador inválido');
  return financeTx(pool,env,'bingo',async c=>{
    const state=await readSetting(c,BINGO_KEY,true);
    if(!state||!isFlashBingoId(state.id)&&env.ALPHA_REBOOT_BINGO_RELEASE!=='approved-isolated-v2')throw Error('Nenhum Bingo V2 agendado');
    const flash=isFlashBingoId(state.id);
    const rules=flash?BINGO_FLASH:V2_BINGO;
    if(flash&&!flashRules(env))throw Error('Bingo Relâmpago indisponível');
    if(state.players?.[jid])return {alreadyOwned:true,...bingoPublic(state,jid)};
    bingoV2TicketEligibility({jid,entries:Object.keys(state.players||{}),
      started:state.phase!=='registration'||now>=state.startAt||now>state.endAt});
    const payment=await c.query(
      'UPDATE wallets SET cash=cash-LEAST(cash,$1::bigint),bank=bank-GREATEST(0,$1::bigint-cash),updated_at=EXTRACT(EPOCH FROM NOW())::bigint WHERE jid=$2 AND cash>=0 AND bank>=0 AND cash+bank>=$1 RETURNING jid',
      [rules.ticket,jid]
    );
    if(payment.rowCount!==1)throw Error('Saldo insuficiente para a cartela V2');
    await c.query(
      "INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES($1,'system',$2,'bingo_v2_card',$3)",
      [jid,rules.ticket,state.id+':entry:'+jid]
    );
    state.players=state.players||{};
    state.players[jid]={card:selectCard(rng,rules.numberCount),at:now,price:rules.ticket};
    await writeSetting(c,BINGO_KEY,state);
    return {alreadyOwned:false,...bingoPublic(state,jid)};
  });
}
function marked(card,drawn){
  const done=new Set(drawn);
  return card.map(n=>n==null||done.has(n));
}
function rowsDone(card,drawn){
  const done=marked(card,drawn);
  return [[0,1,2],[3,4,5],[6,7,8]].filter(indices=>indices.every(i=>done[i])).length;
}
export async function stepBingoV2Draw(pool,{now=Date.now(),env=process.env,rng=randomInt}={}){
  validateTime(now);
  return financeTx(pool,env,'bingo',async c=>{
    const state=await readSetting(c,BINGO_KEY,true);
    if(!state)throw Error('Não existe edição V2');
    if(isFlashBingoId(state.id)){if(!flashRules(env))throw Error('Bingo Relâmpago indisponível');return stepFlashBingo(c,state,now,rng);}
    assertBingoV2Release(env);
    if(state.phase==='completed'||state.phase==='cancelled')
      return {phase:state.phase,drawn:state.drawn.length,paid:[]};
    if(now>=state.endAt){state.phase='completed';await writeSetting(c,BINGO_KEY,state);
      return {phase:'completed',reason:'deadline',paid:[]};}
    if(now<state.startAt)return {phase:'registration',paid:[]};
    if(state.phase==='registration'){
      if(!Object.keys(state.players||{}).length){
        state.phase='cancelled';await writeSetting(c,BINGO_KEY,state);
        return {phase:'cancelled',paid:[]};
      }
      state.queue=selectCardSequence(rng);
      state.phase='running';state.nextAt=now;
    }
    if(state.phase!=='running')throw Error('Estado de Bingo inválido');
    if(now<state.nextAt)return {phase:'running',dueAt:state.nextAt,paid:[]};
    if(!state.queue?.length)throw Error('Fila de números indisponível');
    const number=state.queue.shift();
    if(!Number.isInteger(number)||state.drawn.includes(number))throw Error('Fila de sorteio inválida');
    state.drawn.push(number);state.nextAt=now+25000;
    const paid=[];
    for(const [milestone,rule] of Object.entries(V2_BINGO.milestones)){
      if(state.prizes[milestone])continue;
      const qualified=Object.entries(state.players).filter(([,p])=>
        milestone==='full'?marked(p.card,state.drawn).every(Boolean):
          rowsDone(p.card,state.drawn)>=rule.target);
      if(!qualified.length)continue;
      const chosen=qualified[rng(qualified.length)];
      if(!chosen)throw Error('Sorteio do vencedor inválido');
      const [winner]=chosen;
      const planned=planBingoV2Payouts({editionId:state.id,
        winners:[{jid:winner,milestone}],
        settled:Object.fromEntries(Object.entries(state.prizes).map(([k,v])=>[k,v.jid]))});
      const payment=planned.payments[0];
      if(!payment)throw Error('Premiação inconsistente');
      // Identificador no mesmo commit dos créditos + estado; constraint PRIMARY KEY.
      const ledger='alpha_reboot_v2_bingo_paid:'+payment.key;
      const unique=await c.query(
        'INSERT INTO trevo_settings(key,value,updated_at) VALUES($1,$2::jsonb,EXTRACT(EPOCH FROM NOW())::bigint) ON CONFLICT(key) DO NOTHING RETURNING key',
        [ledger,JSON.stringify({jid:winner,amount:payment.amount})]
      );
      if(unique.rowCount!==1)throw Error('Prêmio V2 previamente liquidado com estado inconsistente');
      const credit=await c.query(
        'UPDATE wallets SET cash=cash+$1,updated_at=EXTRACT(EPOCH FROM NOW())::bigint WHERE jid=$2 RETURNING jid',
        [payment.amount,winner]
      );
      if(credit.rowCount!==1)throw Error('Vencedor sem carteira');
      await c.query(
        "INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES('system',$1,$2,'bingo_v2_reward',$3)",
        [winner,payment.amount,payment.key]
      );
      state.prizes[milestone]={jid:winner,amount:payment.amount,at:now};
      paid.push({milestone,amount:payment.amount});
    }
    if(state.prizes.full||!state.queue.length)state.phase='completed';
    if(Object.values(state.prizes).reduce((s,p)=>s+p.amount,0)>V2_BINGO.maxEmission)
      throw Error('Bingo V2 excedeu orçamento');
    await writeSetting(c,BINGO_KEY,state);
    return {phase:state.phase,number,drawn:state.drawn.length,paid};
  });
}
async function flashRefund(c,s){
  for(const [jid,p] of Object.entries(s.players||{})){
    if(p.price!==BINGO_FLASH.ticket)throw Error('Valor da cartela inconsistente');
    const ledger='alpha_reboot_v2_bingo_paid:'+s.id+':refund:'+jid;
    const claim=await c.query('INSERT INTO trevo_settings(key,value,updated_at) VALUES($1,$2::jsonb,EXTRACT(EPOCH FROM NOW())::bigint) ON CONFLICT(key) DO NOTHING RETURNING key',[ledger,JSON.stringify({jid,amount:p.price})]);
    if(claim.rowCount!==1)throw Error('Estorno já liquidado');
    const result=await c.query('UPDATE wallets SET cash=cash+$1,updated_at=EXTRACT(EPOCH FROM NOW())::bigint WHERE jid=$2 RETURNING jid',[p.price,jid]);
    if(result.rowCount!==1)throw Error('Carteira ausente para estorno');
    await c.query("INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES('system',$1,$2,'bingo_v2_refund',$3)",[jid,p.price,s.id+':refund:'+jid]);
  }
}
async function stepFlashBingo(c,s,now,rng){
  if(['completed','cancelled'].includes(s.phase))return {phase:s.phase,drawn:s.drawn.length,paid:[]};
  if(now>=s.endAt){
    if(!Object.keys(s.prizes||{}).length){await flashRefund(c,s);s.phase='cancelled';}
    else s.phase='completed';
    addFlashNotice(s,'final',s.phase==='cancelled'?'🎰 Bingo cancelado. Cartelas devolvidas.':'🏁 Bingo encerrado. Premiações já liquidadas preservadas.');
    await writeSetting(c,BINGO_KEY,s);return {phase:s.phase,drawn:s.drawn.length,paid:[]};
  }
  if(now<s.startAt)return {phase:'registration',paid:[]};
  const participants=Object.keys(s.players||{});
  const solo=participants.length===1&&!Object.keys(s.prizes||{}).length;
  if(s.phase==='registration'){
    if(!participants.length||!Object.values(s.notices?.find(n=>n.id==='registration')?.delivered||{}).some(Boolean)){
      await flashRefund(c,s);s.phase='cancelled';addFlashNotice(s,'final','🎰 Bingo cancelado: sem inscritos ou aviso confirmado. Cartelas devolvidas, quando houver.');
      await writeSetting(c,BINGO_KEY,s);return {phase:s.phase,paid:[]};
    }
    if(!solo){
      s.queue=selectCardSequence(rng,BINGO_FLASH.numberCount);s.phase='running';s.nextAt=now+BINGO_FLASH.intervalMs;
      addFlashNotice(s,'start','🎰 Bingo começou! '+participants.length+' cartela(s). Primeira bola em 15 segundos. !cartela para acompanhar.');
      await writeSetting(c,BINGO_KEY,s);return {phase:s.phase,drawn:0,paid:[]};
    }
  }else if(s.phase!=='running')throw Error('Estado de Bingo inválido');
  let number;
  if(!solo){
    if(now<s.nextAt)return {phase:'running',dueAt:s.nextAt,paid:[]};
    number=s.queue.shift();
    if(!Number.isInteger(number)||number<1||number>BINGO_FLASH.numberCount||s.drawn.includes(number))throw Error('Fila de sorteio inválida');
    s.drawn.push(number);s.nextAt=now+BINGO_FLASH.intervalMs;
  }
  const paid=[];
  const winners=solo?[{jid:participants[0],rank:1,...BINGO_FLASH.prizes[0]}]:flashRanks(s,rng);
  for(const p of winners){
    const key=s.id+':'+p.rank;
    const unique=await c.query('INSERT INTO trevo_settings(key,value,updated_at) VALUES($1,$2::jsonb,EXTRACT(EPOCH FROM NOW())::bigint) ON CONFLICT(key) DO NOTHING RETURNING key',['alpha_reboot_v2_bingo_paid:'+key,JSON.stringify(p)]);
    if(unique.rowCount!==1)throw Error('Prêmio já liquidado');
    const credit=await c.query('UPDATE wallets SET cash=cash+$1,updated_at=EXTRACT(EPOCH FROM NOW())::bigint WHERE jid=$2 RETURNING jid',[p.amount,p.jid]);
    if(credit.rowCount!==1)throw Error('Vencedor sem carteira');
    const item=await c.query('SELECT id FROM items WHERE id=$1',[p.item]);
    if(item.rowCount!==1)throw Error('Caixa de prêmio inexistente');
    await c.query('INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,$3) ON CONFLICT(jid,item_id) DO UPDATE SET quantity=inventories.quantity+EXCLUDED.quantity',[p.jid,p.item,p.quantity]);
    await c.query("INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES('system',$1,$2,'bingo_v2_reward',$3)",[p.jid,p.amount,key]);
    const display=(await c.query('SELECT push_name FROM users WHERE jid=$1',[p.jid])).rows[0]?.push_name;
    const name=String(display||'Jogador').replace(/[\r\n*`]/g,' ').slice(0,50);
    s.prizes[p.rank]={...p,name,at:now};paid.push({rank:p.rank,amount:p.amount,item:p.item,quantity:p.quantity});
  }
  const won=Object.keys(s.prizes).length;
  if(won>=Math.min(3,Object.keys(s.players).length)||!s.queue.length)s.phase='completed';
  if(Object.values(s.prizes).reduce((n,p)=>n+p.amount,0)>BINGO_FLASH.maxEmission)throw Error('Orçamento excedido');
  if(solo){
    s.nextAt=null;s.queue=[];
    const winner=s.prizes[1];
    addFlashNotice(s,'solo-final','🎰 *BINGO RELÂMPAGO — ENCERRADO*\n🥇 '+winner.name+' — único participante.\n🎁 '+fm(winner.amount)+' + '+winner.quantity+' caixas épicas.\nPrêmio registrado automaticamente.');
  }else if(paid.length||s.drawn.length%4===0||s.phase==='completed'){
    const summary=Object.entries(s.prizes).map(([rank,p])=>rank+'º lugar — '+p.name+': '+fm(p.amount)+' + '+p.quantity+' '+(p.item==='caixa_epica'?'caixa(s) épica(s)':'caixa(s) rara(s)')).join('\n');
    addFlashNotice(s,'draw:'+s.drawn.length,'🎰 *BINGO RELÂMPAGO*\n🔢 Últimos números: '+s.drawn.slice(-5).join(' • ')+' ('+s.drawn.length+'/75)'+(summary?'\n'+summary:'')+'\n'+(s.phase==='completed'?'🏁 Encerrado. Prêmios registrados.':'!cartela para acompanhar.'));
  }
  await writeSetting(c,BINGO_KEY,s);
  return {phase:s.phase,number,drawn:s.drawn.length,paid};
}
function selectCardSequence(rng,numberCount=40){
  const queue=Array.from({length:numberCount},(_,i)=>i+1);
  for(let i=queue.length-1;i>0;i--){
    const j=rng(i+1);
    if(!Number.isSafeInteger(j)||j<0||j>i)throw Error('Aleatoriedade inválida');
    [queue[i],queue[j]]=[queue[j],queue[i]];
  }
  return queue;
}
export async function auctionV2Status(pool,{env=process.env}={}){
  if(!classesOnlyRebootEnabled(env))return {enabled:false,available:false};
  if(env.ALPHA_REBOOT_AUCTION_RELEASE!=='approved-isolated-v2')
    return {enabled:false,available:false,requiresApproval:true};
  check(env,'auction');
  const s=await readSetting(pool,AUCTION_KEY);
  if(!s)return {enabled:true,available:false};
  const lot=firstAuctionV2Catalog()[s.lotIndex]||null;
  return {enabled:true,available:true,id:s.id,phase:s.phase,lotIndex:s.lotIndex,
    lot,startsAt:s.startAt,endsAt:s.endsAt||null,serverTime:Date.now(),step:500,
    acceptingBids:['pending','active'].includes(s.phase)&&Date.now()>=s.startAt&&Date.now()<s.endsAt,
    bid:s.high?.amount||null,
    nextMinimum:s.high?s.high.amount+500:lot?.opening||null,
    history:(s.history||[]).map(h=>({lot:h.lot,amount:h.amount||null}))};
}
export async function createAuctionV2Edition(pool,{id,startAt,now=Date.now(),env=process.env}={}){
  validateTime(now);
  if(!/^auction_v2_\d{8}_\d{4}$/.test(String(id||''))||
    !Number.isSafeInteger(startAt)||startAt<=now)throw Error('Edição de leilão inválida');
  return financeTx(pool,env,'auction',async c=>{
    const prev=await readSetting(c,AUCTION_KEY,true);
    if(prev&&prev.phase==='active')throw Error('Leilão V2 já ativo');
    const calendar=await readSetting(c,AUCTION_CALENDAR,true)||{editions:[]};
    if(!Array.isArray(calendar.editions)||calendar.editions.some(e=>e.id===id||
      Math.abs(e.startAt-startAt)<WEEK))throw Error('Limite de um leilão V2 por semana');
    firstAuctionV2Catalog();
    const next={id,startAt,lotIndex:0,endsAt:startAt+LOT_DURATION,high:null,
      phase:'pending',history:[]};
    calendar.editions=[...calendar.editions,{id,startAt}].slice(-24);
    await writeSetting(c,AUCTION_CALENDAR,calendar);
    await writeSetting(c,AUCTION_KEY,next);
    return {id,created:true};
  });
}
export async function bidAuctionV2(pool,jid,amount,{now=Date.now(),env=process.env}={}){
  validateTime(now);
  if(typeof jid!=='string'||!jid||!Number.isSafeInteger(amount))throw Error('Lance inválido');
  return financeTx(pool,env,'auction',async c=>{
    const s=await readSetting(c,AUCTION_KEY,true);
    if(!s)throw Error('Não há leilão V2 agendado');
    if(now<s.startAt||s.phase==='completed'||now>=s.endsAt)
      throw Error('Leilão V2 não aceita lances neste momento');
    const lot=firstAuctionV2Catalog()[s.lotIndex];
    if(!lot)throw Error('Lote do leilão indisponível');
    assertV2AuctionReward(lot);
    const minimum=s.high?s.high.amount+500:lot.opening;
    if(amount<minimum||amount>25_000)throw Error('Lance fora dos limites V2');
    const previous=s.high;
    if(previous){
      const refund=await c.query(
        'UPDATE wallets SET cash=cash+$1,updated_at=EXTRACT(EPOCH FROM NOW())::bigint WHERE jid=$2 RETURNING jid',
        [previous.amount,previous.jid]);
      if(refund.rowCount!==1)throw Error('Não foi possível restituir o lance anterior');
      await c.query(
        "INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES('system',$1,$2,'auction_v2_refund',$3)",
        [previous.jid,previous.amount,s.id+':lot:'+s.lotIndex]);
    }
    const debit=await c.query(
      'UPDATE wallets SET cash=cash-LEAST(cash,$1::bigint),bank=bank-GREATEST(0,$1::bigint-cash),updated_at=EXTRACT(EPOCH FROM NOW())::bigint WHERE jid=$2 AND cash>=0 AND bank>=0 AND cash+bank>=$1 RETURNING jid',
      [amount,jid]);
    if(debit.rowCount!==1)throw Error('Saldo insuficiente para o lance V2');
    await c.query(
      "INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES($1,'system',$2,'auction_v2_bid',$3)",
      [jid,amount,s.id+':lot:'+s.lotIndex]);
    s.high={jid,amount};
    s.phase='active';
    if(s.endsAt-now<=30000)s.endsAt+=30000;
    await writeSetting(c,AUCTION_KEY,s);
    return {accepted:true,amount,lotId:lot.id,endsAt:s.endsAt};
  });
}
export async function closeAuctionV2Lot(pool,{now=Date.now(),env=process.env}={}){
  validateTime(now);
  return financeTx(pool,env,'auction',async c=>{
    const s=await readSetting(c,AUCTION_KEY,true);
    if(!s)throw Error('Leilão V2 não existe');
    if(s.phase==='completed')return {phase:'completed',settled:false};
    if(now<s.endsAt)return {phase:s.phase,settled:false};
    const lot=firstAuctionV2Catalog()[s.lotIndex];
    if(!lot)throw Error('Lote do leilão inválido');
    assertV2AuctionReward(lot);
    const winning=s.high;
    if(winning){
      const exists=(await c.query('SELECT id,category FROM items WHERE id=$1',[lot.itemId])).rows[0];
      if(!exists)throw Error('Item de leilão inexistente');
      await c.query(
        'INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,$3) ON CONFLICT(jid,item_id) DO UPDATE SET quantity=inventories.quantity+EXCLUDED.quantity',
        [winning.jid,lot.itemId,lot.qty]);
      // Item ★1 Lv1, deliberadamente sem equipment_star_forges/upgrades.
      await c.query(
        "INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES($1,'system',$2,'auction_v2_settled',$3)",
        [winning.jid,winning.amount,s.id+':lot:'+s.lotIndex]);
    }
    s.history.push({lot:lot.id,amount:winning?.amount||0});
    s.lotIndex++;
    s.high=null;
    if(s.lotIndex>=V2_AUCTION.lots.length){s.phase='completed';s.endsAt=null;}
    else{s.phase='pending';s.endsAt=now+LOT_DURATION;s.startAt=now;}
    await writeSetting(c,AUCTION_KEY,s);
    return {phase:s.phase,settled:true,lot:lot.id,amount:winning?.amount||0};
  });
}
