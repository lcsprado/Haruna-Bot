// GT Alpha Bot: somente o carro equipado às 20h30 entra nas três provas automáticas.
import {db,grantExpInTransaction} from './db.js'
import {rebootEconomyEnabled} from './reboot-economy-policy.js'
import {awardNatalStars,natalRuntimeEnabled} from './natal-alpha.js'
import {racingDriverLevel,racingTuning,racingModel,RACING_MIN_CONDITION} from './racing-rules.js'
import {
 GT_GROUP,GT_MIN_DRIVERS,GT_DAILY_WEAR,GT_WEEKLY_PRIZES,
 gtBrazilDay,gtWeekStart,gtWeekEnd,gtDayStartMs,gtDayIsSunday,GT_FIRST_SEASON_END,gtEffectiveWeeklyPrizes,
 gtRunHeats,gtReplayWithEntrant,gtRetractPlayerXp,gtCleanName,gtFormatCash,gtLeaderboard,gtTrackProgram,GT_WEATHER_LABELS,gtPartialStandings,gtRaceReward,GT_MONTHLY_START,GT_MONTHLY_PRIZES,gtMonthStart,gtMonthEnd,gtMonthlyPenalty
} from './gt-alpha-rules.js'
import {initGtSponsors,gtSponsorProgressInTx,gtSponsorChoose,gtSponsorText,gtSponsorConfirmedText} from './gt-alpha-sponsors.js'

const FIRST_DAY='2026-11-15',DAY_PREFIX='gt_alpha_day:',WEEK_PREFIX='gt_alpha_week:'
let socket=null,connected=()=>true,timer=null,busy=false,lastIdleSweep=0,starting=false
const dayKey=day=>DAY_PREFIX+day
const weekKey=week=>WEEK_PREFIX+week
const monthKey=month=>'gt_alpha_month:'+month
const monthlyOn=day=>rebootEconomyEnabled()&&day>=GT_MONTHLY_START
const monthlyPrizesText=()=>GT_MONTHLY_PRIZES.map((amount,i)=>(i+1)+'º '+money(amount)).join(', ')
const nowSec=()=>Math.floor(Date.now()/1000)
const money=gtFormatCash
function addNotice(s,id,text,{mentions=[],expiresAt=0}={}){
 s.noticeQueue=s.noticeQueue||[]
 if(!s.noticeQueue.some(n=>n.id===id))s.noticeQueue.push({id,text,createdAt:Date.now(),deliveredAt:0,...(mentions.length?{mentions}:{}),...(expiresAt?{expiresAt}:{})})
}
async function mutate(key,fn){
 const c=await db.connect()
 try{
  await c.query('BEGIN')
  await c.query("SET LOCAL statement_timeout='12000ms'")
  await c.query('SELECT pg_advisory_xact_lock(hashtext($1))',[key])
  const found=(await c.query('SELECT value FROM trevo_settings WHERE key=$1 FOR UPDATE',[key])).rows[0]?.value
  const s=found||{}
  const result=await fn(s,c)
  await c.query("INSERT INTO trevo_settings(key,value,updated_at) VALUES($1,$2::jsonb,EXTRACT(EPOCH FROM NOW())::bigint) ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value,updated_at=EXCLUDED.updated_at",[key,JSON.stringify(s)])
  await c.query('COMMIT')
  return result
 }catch(e){await c.query('ROLLBACK').catch(()=>{});throw e}finally{c.release()}
}
async function read(key){return (await db.query('SELECT value FROM trevo_settings WHERE key=$1',[key])).rows[0]?.value||null}
async function eligible(c){
 await c.query("UPDATE racing_cars_alpha SET upgrades=jsonb_set(upgrades,ARRAY[pending_part],to_jsonb(pending_level),TRUE), pending_part=NULL,pending_level=NULL,pending_until=0 WHERE equipped=TRUE AND pending_part IS NOT NULL AND pending_until>0 AND pending_until<=$1",[nowSec()])
 const rows=(await c.query("SELECT c.id AS car_id,c.jid,c.model_id,c.condition,c.upgrades,c.pending_part,p.xp,u.push_name,u.level AS player_level FROM racing_cars_alpha c JOIN racing_profiles_alpha p ON p.jid=c.jid JOIN users u ON u.jid=c.jid WHERE c.equipped=TRUE ORDER BY c.jid FOR UPDATE OF c")).rows
 // O carro deve estar equipado, com manutenção encerrada e condição mínima.
 const participants=rows.filter(r=>!r.pending_part&&Number(r.condition)>=RACING_MIN_CONDITION)
  .map(r=>({jid:r.jid,carId:Number(r.car_id),modelId:r.model_id,name:gtCleanName(r.push_name),condition:Number(r.condition),upgrades:r.upgrades||{},driverLevel:racingDriverLevel(r.xp),playerLevel:Number(r.player_level)}))
 const ineligible=rows.filter(r=>r.pending_part||Number(r.condition)<RACING_MIN_CONDITION).map(r=>({jid:r.jid,name:gtCleanName(r.push_name),condition:Number(r.condition),workshop:Boolean(r.pending_part)}))
 return {participants,ineligible}
}
// Read-only check using the same condition and workshop rules as the start.
function gtReadiness(rows,atMs){
 const now=Math.floor(atMs/1000)
 const list=rows.map(r=>{
  const worn=Number(r.condition)<RACING_MIN_CONDITION
  const workshop=Boolean(r.pending_part)&&!(Number(r.pending_until)>0&&Number(r.pending_until)<=now)
  const reasons=[...(worn?['reparo necessário — !repararcarro']:[]),...(workshop?['na oficina — equipe outro carro pronto (!equiparcorrida ID)']:[])]
  const apt=!worn&&!workshop
  const jid=String(r.jid||'')
  const mention=!apt&&/^\d+@(?:s\.whatsapp\.net|lid)$/.test(jid)
  const name=gtCleanName(r.push_name)
  const label=mention?'@'+jid.split('@')[0]+' ('+name+')':name
  return {apt,mention:mention?jid:null,line:(apt?'✅ ':'❌ ')+label+' — '+(racingModel(r.model_id)?.name||r.model_id)+' ('+Number(r.condition)+'%) — '+(apt?'APTO':'INAPTO: '+reasons.join('; '))}
 })
 const count=list.filter(r=>r.apt).length
 return {count,total:list.length,mentions:[...new Set(list.map(r=>r.mention).filter(Boolean))],
  text:(list.length?list.map(r=>r.line).join('\n'):'Nenhum carro equipado.')+'\n🚘 Aptos: '+count+'/'+GT_MIN_DRIVERS+' necessários.'+(count<GT_MIN_DRIVERS?'\n⚠️ Risco de cancelamento: menos de dois pilotos aptos.':'')}
}
async function readGtReadiness(c){
 const rows=(await c.query("SELECT c.jid,c.model_id,c.condition,c.pending_part,c.pending_until,u.push_name FROM racing_cars_alpha c JOIN racing_profiles_alpha p ON p.jid=c.jid JOIN users u ON u.jid=c.jid WHERE c.equipped=TRUE ORDER BY c.jid")).rows
 return gtReadiness(rows,Date.now())
}
function gtPrizeSummary(){return gtEffectiveWeeklyPrizes().map((amount,i)=>(i+1)+'º '+money(amount)).join(', ')}
function gtXpSummary(){return gtRaceReward(1,1).percent+'% a '+gtRaceReward(5,1).percent+'%'}
function rankText(rows,title){
 return title+'\n\n'+(rows.length?rows.map((r,i)=>(i===0?'🥇':i===1?'🥈':i===2?'🥉':(i+1)+'.')+' *'+gtCleanName(r.name)+'* — *'+r.points+' pts* • '+r.wins+' vitória(s)').join('\n'):'Nenhum resultado registrado.')
}

function heatText(heat,n,s){
 return '🏁 *GT ALPHA BOT — '+n+'ª PROVA*\n'+heat.name+
  '\n🌦️ Condições: '+(GT_WEATHER_LABELS[heat.weather]||'☀️ Pista seca')+'\n\n'+
  heat.positions.map(p=>(p.place===1?'🥇':p.place===2?'🥈':p.place===3?'🥉':p.place+'.')+
   ' '+gtCleanName(p.name)+' — '+p.score.toFixed(2)+' desempenho • +'+p.points+' pts'+
   (p.reward?'\n💰 +'+money(p.reward.cash)+' • ✨ +'+p.reward.playerXp.toLocaleString('pt-BR')+
    ' XP personagem • 👨‍✈️ +'+p.reward.pilotXp+' XP piloto'+
    (p.reward.levelUps?' • ⬆️ +'+p.reward.levelUps+' nível(is)':''):'')).join('\n')+
  '\n\n'+rankText(gtPartialStandings(s),'📊 *CLASSIFICAÇÃO PARCIAL*')
}
async function prepNotice(day){
 const key=dayKey(day)
 const s=await read(key)
 if(s?.preparationNotice)return
 await mutate(key,async(state,c)=>{
  if(state.preparationNotice||state.phase||Date.now()>=gtDayStartMs(day))return
  const readiness=await readGtReadiness(c)
  state.preparationNotice=Date.now()
  addNotice(state,'preparation',
   '🏎️ *GT ALPHA BOT — HOJE ÀS 20H30!*\n\n'+
   '🏁 Três corridas automáticas, com pistas e condições do dia:\n'+
   gtTrackProgram(day).map((track,i)=>'• '+(i+1)+'ª '+track.name+' — '+GT_WEATHER_LABELS[track.weather]).join('\n')+'\n'+
   '🚘 *SOMENTE O CARRO EQUIPADO E FORA DA OFICINA* às 20h30 participa. Se estiver melhorando, equipe outro carro pronto.\n'+
   '🔧 Prepare agora: *!garagemcorrida* • *!oficina* • *!equiparcorrida ID* • *!repararcarro*.\n'+
   '⚙️ Quanto mais preparado o carro, maior a vantagem.\n'+
   '📊 Pontuação: 1º 10 | 2º 7 | 3º 5 | 4º 3 | demais 1.\n'+
   '🎁 Cada prova: dinheiro, XP do piloto e XP do personagem ('+gtXpSummary()+' do necessário ao próximo nível, conforme posição).\n'+
   '🏆 Prêmios semanais: '+gtPrizeSummary()+'.\n'+
   '✅ Não precisa se inscrever. Tudo é automático.\n'+
   (monthlyOn(day)?'🏆 Prêmios mensais: '+monthlyPrizesText()+'.\n⚖️ Carro inapto: multa e perda progressiva de pontos, desde a primeira ocorrência do mês.\n':'')+
    '📋 Use *!gttabela*, *!gttabela semana*'+(monthlyOn(day)?' e *!gttabela mes*':'')+'.\n\n*VERIFICAÇÃO DOS CARROS*\n'+readiness.text,{mentions:readiness.mentions,expiresAt:gtDayStartMs(day)})
 })
}
async function finalReadinessNotice(day){
 const key=dayKey(day),start=gtDayStartMs(day)
 const s=await read(key)
 if(s?.finalReadinessChecked||s?.phase||Date.now()>=start)return
 await mutate(key,async(state,c)=>{
  if(state.finalReadinessChecked||state.phase||Date.now()>=start)return
  const readiness=await readGtReadiness(c)
  state.finalReadinessChecked=Date.now()
  if(!readiness.total||(!readiness.mentions.length&&readiness.count>=GT_MIN_DRIVERS&&readiness.count===readiness.total))return
  addNotice(state,'final-readiness','🏁 *GT ALPHA — ÚLTIMA CHAMADA*\n\n'+readiness.text+'\n\n⏳ Largada às 20h30. Regularize o carro antes da largada.',{mentions:readiness.mentions,expiresAt:start})
 })
}
// Effective only after approval; no retroactive discipline or points.
const GT_FAIRNESS_START='2026-11-28'
function gtFairnessAdjustments({participants,ineligible,priorDays,notified,cancelled,monthly=false}){
 const prior=new Set(priorDays.flatMap(d=>(d.fairness||[]).filter(x=>x.kind==='warning'||x.kind==='penalty').map(x=>x.jid)))
 const notices=new Set(notified)
 const out=[]
 for(const p of ineligible){
  if(!notices.has(p.jid))continue
  const repeat=prior.has(p.jid)
  out.push({jid:p.jid,name:p.name,kind:monthly?'penalty':repeat?'penalty':'warning',points:repeat?-5:0,...(monthly?gtMonthlyPenalty(p.jid,priorDays):{}),reason:p.condition<RACING_MIN_CONDITION?'condição abaixo de 35%':'carro na oficina'})
 }
 if(cancelled&&ineligible.length>0)for(const p of participants)
  out.push({jid:p.jid,name:p.name,kind:'compensation',points:5,reason:'cancelamento por carro inapto'})
 return out
}
function gtFairnessText(rows){
 return rows.length?'\n\n⚖️ *AJUSTES DO GT*\n'+rows.map(p=>
  (p.kind==='warning'?'⚠️ '+p.name+' — advertência':p.kind==='penalty'?'🔻 '+p.name+' — '+p.points+' pts'+(p.fine?' • multa '+money(p.cashDebited??0)+(p.cashDebited<p.fine?' de '+money(p.fine):'')+' • '+p.occurrence+'ª ocorrência do mês':' (reincidência)'):'✅ '+p.name+' — +5 pts de compensação')+' • '+p.reason).join('\n'):''
}
async function debitGtFine(c,day,a){
 // The day receipt and wallet debit commit or roll back together.
 if(a.kind!=='penalty'||!a.fine||a.policy==='monthly-v1')return
 const wallet=(await c.query('SELECT cash FROM wallets WHERE jid=$1 FOR UPDATE',[a.jid])).rows[0]
 if(!wallet)throw Error('Carteira ausente na multa GT')
 const cash=Number(wallet.cash)
 if(!Number.isSafeInteger(cash))throw Error('Saldo inválido na multa GT')
 const debit=Math.max(0,Math.min(cash,a.fine))
 if(debit>0){
  const r=await c.query('UPDATE wallets SET cash=cash-$1,updated_at=$2 WHERE jid=$3 AND cash >= $1',[debit,nowSec(),a.jid])
  if(r.rowCount!==1)throw Error('Falha no débito GT')
  await c.query("INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES($1,'system',$2,'gt_alpha_fine',$3)",[a.jid,debit,dayKey(day)+':monthly-fine'])
 }
 a.cashDebited=debit;a.uncollected=a.fine-debit;a.policy='monthly-v1'
}
let decemberReconciled=false
async function reconcileDecemberDiscipline(){
 if(decemberReconciled||!monthlyOn(gtBrazilDay()))return
 const days=(await db.query("SELECT key FROM trevo_settings WHERE key BETWEEN $1 AND $2 AND value->>'phase' IN ('completed','cancelled') ORDER BY key",[dayKey(GT_MONTHLY_START),dayKey('2026-12-10')])).rows
 for(const row of days){
  const day=row.key.slice(DAY_PREFIX.length)
  const found=await read(row.key)
  if(!(found?.fairness||[]).some(a=>['warning','penalty'].includes(a.kind)&&a.policy!=='monthly-v1'))continue
  await mutate(row.key,async(s,c)=>{
   const prior=(await c.query('SELECT value FROM trevo_settings WHERE key >= $1 AND key < $2 ORDER BY key',[dayKey(gtMonthStart(day)),dayKey(day)])).rows.map(r=>r.value)
   for(const a of s.fairness||[]){
    if(!['warning','penalty'].includes(a.kind)||a.policy==='monthly-v1')continue
    a.legacyKind=a.kind;a.legacyPoints=a.points
    Object.assign(a,gtMonthlyPenalty(a.jid,prior),{kind:'penalty'})
    await debitGtFine(c,day,a)
   }
  })
 }
 decemberReconciled=true
}
async function runDay(day){
 const start=gtDayStartMs(day)
 // A oficina pode terminar segundos após 20h30; capturar o carro às 20:30:10.
 if(Date.now()<start+10000)return
 await mutate(dayKey(day),async(s,c)=>{
  // Pode recuperar até três provas na mesma transação; XP exige mais consultas.
  await c.query("SET LOCAL statement_timeout='90000ms'")
  if(['completed','cancelled'].includes(s.phase))return
  if(!s.phase){
   if(Date.now()>start+(day==='2026-11-15'?15:10)*60000){
    s.phase='cancelled';s.day=day
    addNotice(s,'missed','🏁 *GT ALPHA BOT — ETAPA NÃO DISPUTADA*\nO bot não estava pronto no horário das 20h30. Nenhum resultado foi simulado retroativamente.')
    return
   }
   const {participants,ineligible}=await eligible(c)
   s.day=day;s.startedAt=Date.now()
   s.participants=participants.map(p=>({jid:p.jid,name:p.name,carId:p.carId,modelId:p.modelId,playerLevel:p.playerLevel}))
   if(day>=GT_FAIRNESS_START){
    const prior=(await c.query("SELECT value FROM trevo_settings WHERE key >= $1 AND key < $2 ORDER BY key",[dayKey(monthlyOn(day)?gtMonthStart(day):gtWeekStart(day)),dayKey(day)])).rows.map(r=>r.value)
    const notified=(s.noticeQueue||[]).filter(n=>['preparation','final-readiness'].includes(n.id)&&Number(n.deliveredAt)>0&&Number(n.deliveredAt)<start).flatMap(n=>n.mentions||[])
    s.fairness=gtFairnessAdjustments({participants,ineligible,priorDays:prior,notified,cancelled:participants.length<GT_MIN_DRIVERS,monthly:monthlyOn(day)})
    if(monthlyOn(day))for(const a of s.fairness)await debitGtFine(c,day,a)
   }
   if(participants.length<GT_MIN_DRIVERS){
    s.phase='cancelled'
    addNotice(s,'cancel','🏁 *GT ALPHA BOT — ETAPA NÃO DISPUTADA*\n\nMenos de dois carros equipados e aptos às 20h30. Nenhum ponto de corrida distribuído.'+gtFairnessText(s.fairness||[]))
    return
   }
   s.results=gtRunHeats(participants,Math.random,day)
   s.stage=0;s.phase='running';s.nextAt=Math.max(start+30000,Date.now()+30000)
   addNotice(s,'start','🏎️ *GT ALPHA BOT — LARGADA!*\n\n👨‍✈️ '+participants.length+
    ' pilotos inscritos automaticamente com seus carros principais às *20h30*.\n'+
    '🛣️ '+s.results.heats.map(h=>h.name+' ('+GT_WEATHER_LABELS[h.weather]+')').join(' → ')+'.\n'+
    '⚙️ Melhorias e condições registradas na largada.\n'+
    '🤖 Corridas automáticas, com dinheiro e XP a cada prova. Consulte *!gttabela*.'+gtFairnessText(s.fairness||[]))
  }
  if(s.phase!=='running')return
  while(s.stage<3&&Date.now()>=Number(s.nextAt)){
   const heat=s.results.heats[s.stage]
   // Pagar a prova inteira e avançar s.stage no mesmo commit do estado GT.
   // Uma falha em qualquer jogador desfaz carteira, perfil, XP e etapa.
   for(const position of heat.positions){
    const participant=s.participants.find(p=>p.jid===position.jid)
    if(!participant||!Number.isSafeInteger(participant.playerLevel)||participant.playerLevel<1)
     throw Error('GT sem nivel do jogador registrado na largada')
    const reward=gtRaceReward(position.place,participant.playerLevel)
    const pilot=await c.query('UPDATE racing_profiles_alpha SET xp=xp+$1 WHERE jid=$2 RETURNING xp',[reward.pilotXp,position.jid])
    if(pilot.rowCount!==1)throw Error('Piloto ausente na premiação da prova do GT')
    const wallet=await c.query('UPDATE wallets SET cash=cash+$1,updated_at=$2 WHERE jid=$3',[reward.cash,nowSec(),position.jid])
    if(wallet.rowCount!==1)throw Error('Carteira ausente na premiação da prova do GT')
    const exp=await grantExpInTransaction(c,position.jid,reward.playerXp,{
     ignoreXpBoost:true,ignoreGroupProgressionEvent:true
    })
    await c.query("INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES('system',$1,$2,'gt_alpha_heat',$3)",
     [position.jid,reward.cash,dayKey(day)+':heat:'+(s.stage+1)+':place:'+position.place])
    await awardNatalStars(c,position.jid,'gt-natal:'+day,'gtBonus',{completed:true},{enabled:natalRuntimeEnabled()})
    position.reward={...reward,levelUps:exp.levels||0}
   }
   s.stage++;s.nextAt+=3*60000
   addNotice(s,'heat:'+s.stage,heatText(heat,s.stage,s))
  }
  if(s.stage===3){
   // Desgaste da sessão aplicado uma única vez na transação do encerramento.
   for(const p of s.participants){
    const won=s.results.heats.filter(h=>h.positions[0]?.jid===p.jid).length
    const r=await c.query('UPDATE racing_cars_alpha SET condition=GREATEST(0,condition-$1),races=races+3,wins=wins+$2 WHERE id=$3 AND jid=$4',[GT_DAILY_WEAR*3,won,p.carId,p.jid])
    if(r.rowCount!==1)throw Error('Carro não encontrado na finalização do GT')
   }
   const sponsors=await gtSponsorProgressInTx(c,{day,heats:s.results.heats,participants:s.participants,startedAt:s.startedAt})
   s.phase='completed';s.completedAt=Date.now()
   addNotice(s,'final',rankText(s.results.standings,'🏆 *GT ALPHA BOT — CLASSIFICAÇÃO DO DIA*')+
    '\n\n📌 Pontuação somada ao ranking semanal'+(monthlyOn(day)?' e mensal':'')+'.\n🔧 Desgaste nos carros: -'+(GT_DAILY_WEAR*3)+' de condição.'+
    (sponsors.length?'\n\n🤝 *Patrocínios concluídos:*\n'+sponsors.map(p=>'• '+p.name+' — '+p.text).join('\n'):''))
  }
 })
}

/**
 * Reparação excepcional, autorizada pelo proprietário, da corrida de 16/11.
 * Preserva o desempenho dos três pilotos originais e insere o carro que
 * estava equipado e não correu por causa de pending_part. É transacional,
 * preserva o registro da etapa anterior e credita apenas diferenças.
 */
async function rematchGtAlpha20261116(){
 const day='2026-11-16',key=dayKey(day),mark='pending-upgrade-car-1-rematch-v1'
 await mutate(key,async(s,c)=>{
  await c.query("SET LOCAL statement_timeout='90000ms'")
  if(s.correction?.id===mark)return
  if(s.phase!=='completed'||s.stage!==3||s.results?.heats?.length!==3)
   throw Error('GT 16/11: estado original não corresponde às 3 provas completas')
  const carIds=s.participants.map(p=>Number(p.carId)).sort((a,b)=>a-b)
  if(JSON.stringify(carIds)!=='[3,6,8]')
   throw Error('GT 16/11: participantes originais divergentes; correção não aplicada')
  const oldResults=JSON.parse(JSON.stringify(s.results))
  const ledger=(await c.query(
   "SELECT to_jid,amount,note FROM transactions WHERE type='gt_alpha_heat' AND note LIKE $1 FOR UPDATE",
   [key+':heat:%']
  )).rows
  if(ledger.length!==9)throw Error('GT 16/11: devem existir exatamente nove pagamentos originais')
  for(const [i,heat] of oldResults.heats.entries())for(const pos of heat.positions){
   const note=key+':heat:'+(i+1)+':place:'+pos.place
   if(!ledger.some(t=>t.to_jid===pos.jid&&t.note===note&&Number(t.amount)===pos.reward?.cash))
    throw Error('GT 16/11: pagamento original divergente: '+note)
  }
  const row=(await c.query(
   "SELECT car.id,car.jid,car.model_id,car.condition,car.upgrades,car.pending_part,car.pending_level,car.pending_until,p.xp,u.push_name,u.level AS player_level FROM racing_cars_alpha car JOIN racing_profiles_alpha p ON p.jid=car.jid JOIN users u ON u.jid=car.jid WHERE car.id=1 AND car.equipped=TRUE FOR UPDATE OF car"
  )).rows[0]
  if(!row||Number(row.condition)<RACING_MIN_CONDITION||
     Number(row.pending_until)*1000<=gtDayStartMs(day)||
     row.pending_part!=='freios'||Number(row.upgrades?.freios)!==2)
   throw Error('GT 16/11: carro omitido não corresponde ao estado auditado na largada')
  const entrant={
   jid:row.jid,carId:Number(row.id),modelId:row.model_id,
   name:gtCleanName(row.push_name),condition:Number(row.condition),
   upgrades:row.upgrades,driverLevel:racingDriverLevel(row.xp),
   playerLevel:Number(row.player_level)
  }
  if(s.participants.some(p=>p.jid===entrant.jid))
   throw Error('GT 16/11: carro já incluído nos resultados')
  if(!Number.isSafeInteger(entrant.playerLevel)||entrant.playerLevel<1)
   throw Error('GT 16/11: nível inicial do novo piloto inválido')
  const revised=gtReplayWithEntrant(oldResults,entrant,day)
  const participants=[...s.participants,{
   jid:entrant.jid,name:entrant.name,carId:entrant.carId,
   modelId:entrant.modelId,playerLevel:entrant.playerLevel
  }]
  const byJid=new Map(participants.map(p=>[p.jid,p]))
  const deltas=new Map(participants.map(p=>[p.jid,{jid:p.jid,cash:0,pilotXp:0,playerXp:0}]))
  for(const [i,heat] of revised.heats.entries())for(const pos of heat.positions){
   const member=byJid.get(pos.jid)
   if(!member)throw Error('GT 16/11: participante sem nível de largada')
   const reward=gtRaceReward(pos.place,Number(member.playerLevel))
   const original=oldResults.heats[i].positions.find(p=>p.jid===pos.jid)?.reward
   const delta=deltas.get(pos.jid)
   delta.cash+=reward.cash-Number(original?.cash||0)
   delta.pilotXp+=reward.pilotXp-Number(original?.pilotXp||0)
   delta.playerXp+=reward.playerXp-Number(original?.playerXp||0)
   pos.reward={...reward,levelUps:0}
  }
  // Todos os pilotos originais já estavam no teto de maestria da classe;
  // caso a situação tenha mudado, não corrigir só parte do XP.
  const cls=(await c.query(
   "SELECT p.jid,p.level FROM player_class_levels p JOIN stats st ON st.jid=p.jid AND st.class_id=p.class_id AND st.class_applied=TRUE WHERE p.jid=ANY($1::text[])",
   [s.participants.map(p=>p.jid)]
  )).rows
  if(cls.length!==3||cls.some(p=>Number(p.level)!==100))
   throw Error('GT 16/11: classe ativa mudou, correção de XP exige revisão')
  // A diferença de cada premiação é aplicada uma vez, na mesma transação
  // da nova classificação. Sem estornar atividades externas dos jogadores.
  for(const delta of deltas.values()){
   const pilot=await c.query(
    'UPDATE racing_profiles_alpha SET xp=xp+$1 WHERE jid=$2 AND xp+$1>=0',
    [delta.pilotXp,delta.jid]
   )
   if(pilot.rowCount!==1)throw Error('GT 16/11: XP piloto não pode ser compensado')
   const wallet=await c.query(
    'UPDATE wallets SET cash=cash+$1,updated_at=$2 WHERE jid=$3 AND cash+$1>=0',
    [delta.cash,nowSec(),delta.jid]
   )
   if(wallet.rowCount!==1)throw Error('GT 16/11: carteira não pode ser compensada')
   if(delta.playerXp<0){
    const xp=await c.query(
     'UPDATE users SET exp=exp+$1,updated_at=$2 WHERE jid=$3 AND exp+$1>=0',
     [delta.playerXp,nowSec(),delta.jid]
    )
    if(xp.rowCount!==1)throw Error('GT 16/11: XP acumulado mudou; impedir reversão parcial')
   }else if(delta.playerXp>0){
    const award=await grantExpInTransaction(c,delta.jid,delta.playerXp,{
     ignoreXpBoost:true,ignoreGroupProgressionEvent:true
    })
    // O carro excluído recebe XP real e os bônus normais por subir nível.
    if(delta.jid===entrant.jid){
     for(const heat of revised.heats){
      const pos=heat.positions.find(p=>p.jid===entrant.jid)
      if(pos)pos.reward.levelUps=0
     }
     revised.correctionLevelUps=award.levels||0
    }
   }
   if(delta.cash!==0){
    const outgoing=delta.cash<0
    await c.query(
     'INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES($1,$2,$3,$4,$5)',
     [outgoing?delta.jid:'system',outgoing?'system':delta.jid,
      Math.abs(delta.cash),'gt_alpha_rematch_adjustment',
      key+':rematch:'+delta.jid]
    )
   }
  }
  const previousWins=new Map(s.participants.map(p=>[
   p.jid,oldResults.heats.filter(h=>h.positions[0]?.jid===p.jid).length
  ]))
  const revisedWins=new Map(participants.map(p=>[
   p.jid,revised.heats.filter(h=>h.positions[0]?.jid===p.jid).length
  ]))
  for(const p of s.participants){
   const winChange=(revisedWins.get(p.jid)||0)-(previousWins.get(p.jid)||0)
   if(!winChange)continue
   const upd=await c.query(
    'UPDATE racing_cars_alpha SET wins=wins+$1 WHERE id=$2 AND jid=$3 AND wins+$1>=0',
    [winChange,p.carId,p.jid]
   )
   if(upd.rowCount!==1)throw Error('GT 16/11: vitórias históricas não conciliadas')
  }
  const wear=GT_DAILY_WEAR*3
  const car=await c.query(
   'UPDATE racing_cars_alpha SET condition=condition-$1,races=races+3,wins=wins+$2 WHERE id=$3 AND jid=$4 AND condition>=$1',
   [wear,revisedWins.get(entrant.jid)||0,entrant.carId,entrant.jid]
  )
  if(car.rowCount!==1)throw Error('GT 16/11: desgaste do novo participante inválido')
  // Desfazer apenas o progresso do patrocínio ganho pela vitória anulada.
  const sponsorRows=(await c.query(
   'SELECT jid,contract_id,progress,last_day,completed_at FROM gt_sponsor_contracts_alpha WHERE week_start=$1 AND last_day=$2 FOR UPDATE',
   [gtWeekStart(day),day]
  )).rows
  for(const contract of sponsorRows){
   if(contract.contract_id!=='turbo'||Number(contract.progress)!==1||
      Number(contract.completed_at)!==0||
      (previousWins.get(contract.jid)||0)!==1)
    throw Error('GT 16/11: patrocínio requer análise antes da correção')
   const reset=await c.query(
    'UPDATE gt_sponsor_contracts_alpha SET progress=0,last_day=NULL WHERE jid=$1 AND week_start=$2 AND progress=1 AND last_day=$3',
    [contract.jid,gtWeekStart(day),day]
   )
   if(reset.rowCount!==1)throw Error('GT 16/11: falha no ajuste do patrocinador')
  }
  const sponsors=await gtSponsorProgressInTx(c,{
   day,heats:revised.heats,participants,startedAt:s.startedAt
  })
  s.correction={
   id:mark,correctedAt:Date.now(),reason:'carro equipado com melhoria em curso foi excluído',
   originalResults:oldResults,originalParticipants:s.participants,
   deltas:[...deltas.values()],sponsors
  }
  s.participants=participants
  s.results={heats:revised.heats,standings:revised.standings}
  s.completedAt=Date.now()
  addNotice(s,'replay:2026-11-16',
   '⚠️ *GT ALPHA — RESULTADOS DE 16/11 ANULADOS E CORRIGIDOS*\n\n'+
   '🚘 Um carro equipado foi excluído indevidamente porque estava em melhoria.\n'+
   '✅ As 3 provas foram reclassificadas com *4 participantes*, mantendo os desempenhos já registrados e usando as melhorias concluídas na largada.\n\n'+
   rankText(revised.standings,'🏆 *CLASSIFICAÇÃO OFICIAL CORRIGIDA*')+
   '\n\n💰 Dinheiro, XP do piloto, XP do personagem, desgaste, vitórias e patrocínios conciliados pela diferença — sem prêmios duplicados.\n📊 !gttabela • !gttabela semana'
  )
 })
}


/**
 * Reverte exatamente a inclusão excepcional de 16/11, sem simular nova prova.
 * A operação inteira é protegida por lock da etapa, BEGIN/COMMIT e marcador
 * idempotente. A liquidação original de três pilotos nunca foi descartada.
 */
async function restoreGtOriginal20261116(){
 const day='2026-11-16',key=dayKey(day)
 const previousMark='pending-upgrade-car-1-rematch-v1'
 const mark='workshop-rule-original-20261116-v1'
 const preview=await read(key)
 if(preview?.correction?.reversal?.id===mark||preview?.correction?.id!==previousMark)return
 await mutate(key,async(s,c)=>{
  await c.query("SET LOCAL statement_timeout='90000ms'")
  if(s.correction?.reversal?.id===mark)return
  if(s.phase!=='completed'||s.stage!==3||s.correction?.id!==previousMark)
   throw Error('GT 16/11: etapa não está no replay que deve ser revertido')
  const original=s.correction.originalResults
  const originalParticipants=s.correction.originalParticipants
  if(original?.heats?.length!==3||original?.standings?.length!==3||
     originalParticipants?.length!==3||s.results?.heats?.length!==3||
     s.results?.standings?.length!==4||s.participants?.length!==4)
   throw Error('GT 16/11: estrutura de corrida divergente; sem estorno')
  const originalJids=new Set(originalParticipants.map(p=>p.jid))
  const extras=s.participants.filter(p=>!originalJids.has(p.jid))
  const entrant=extras[0]
  if(extras.length!==1||Number(entrant?.carId)!==1||
     s.correction.deltas?.length!==4)
   throw Error('GT 16/11: piloto incluído e diferenças não conferem')
  const deltas=new Map(s.correction.deltas.map(d=>[d.jid,d]))
  if(deltas.size!==4||!s.participants.every(p=>deltas.has(p.jid))||
     [...deltas.values()].some(d=>![d.cash,d.pilotXp,d.playerXp].every(Number.isSafeInteger)))
   throw Error('GT 16/11: compensações sem integridade')
  const wrong=deltas.get(entrant.jid)
  if(wrong.cash!==900000||wrong.pilotXp!==2250||wrong.playerXp!==103860||
     s.correction.sponsors?.length!==1||
     s.correction.sponsors[0].jid!==entrant.jid)
   throw Error('GT 16/11: ganhos não correspondem à inclusão conhecida')
  // Provar que o diário original, o replay e seus 14 lançamentos ainda conferem.
  for(let i=0;i<3;i++){
   const positions=original.heats[i].positions
   const revised=s.results.heats[i].positions
   if(positions.length!==3||revised.length!==4)throw Error('GT 16/11: prova incompleta')
   for(const pos of positions){
    const current=revised.find(p=>p.jid===pos.jid)
    if(!current||Number(current.score)!==Number(pos.score))
     throw Error('GT 16/11: desempenho do piloto original divergiu')
   }
   if(!revised.some(p=>p.jid===entrant.jid))
    throw Error('GT 16/11: não há resultado do piloto incluído')
  }
  const ledger=(await c.query(
   "SELECT from_jid,to_jid,amount,type,note FROM transactions WHERE (type='gt_alpha_heat' AND note LIKE $1) OR (type='gt_alpha_rematch_adjustment' AND note LIKE $2) OR (type='gt_sponsor_reward' AND to_jid=$3 AND note=$4) OR (type='gt_alpha_replay_reversal' AND note LIKE $5) FOR UPDATE",
   [key+':heat:%',key+':rematch:%',entrant.jid,
    'gt:'+gtWeekStart(day)+':turbo',key+':restore:%']
  )).rows
  if(ledger.some(x=>x.type==='gt_alpha_replay_reversal')||
     ledger.filter(x=>x.type==='gt_alpha_heat').length!==9||
     ledger.filter(x=>x.type==='gt_alpha_rematch_adjustment').length!==4||
     ledger.filter(x=>x.type==='gt_sponsor_reward').length!==1)
   throw Error('GT 16/11: número de pagamentos diverge da auditoria')
  for(let i=0;i<3;i++)for(const pos of original.heats[i].positions){
   const note=key+':heat:'+(i+1)+':place:'+pos.place
   if(!ledger.some(x=>x.type==='gt_alpha_heat'&&x.note===note&&
     x.to_jid===pos.jid&&Number(x.amount)===Number(pos.reward?.cash)))
    throw Error('GT 16/11: recompensa original inconsistente')
  }
  for(const delta of deltas.values()){
   const note=key+':rematch:'+delta.jid
   if(!ledger.some(x=>x.type==='gt_alpha_rematch_adjustment'&&x.note===note&&
      Number(x.amount)===Math.abs(delta.cash)&&
      x.to_jid===(delta.cash>0?delta.jid:'system')&&
      x.from_jid===(delta.cash>0?'system':delta.jid)))
    throw Error('GT 16/11: lançamento da correção não confere')
  }
  const sponsorBonus=ledger.find(x=>x.type==='gt_sponsor_reward')
  if(sponsorBonus.from_jid!=='system'||Number(sponsorBonus.amount)!==500000)
   throw Error('GT 16/11: prêmio de patrocinador divergente')
  const originalWins=new Map(originalParticipants.map(p=>[
   p.jid,original.heats.filter(h=>h.positions[0]?.jid===p.jid).length
  ]))
  const revisedWins=new Map(s.participants.map(p=>[
   p.jid,s.results.heats.filter(h=>h.positions[0]?.jid===p.jid).length
  ]))
  const formerWinner=original.heats.find(h=>h.positions[0]?.jid!==entrant.jid)?.positions[0]?.jid
  const sponsorOther=original.heats[1]?.positions[0]?.jid
  if(!originalJids.has(formerWinner)||!originalJids.has(sponsorOther)||
     originalWins.get(sponsorOther)!==1||revisedWins.get(entrant.jid)!==3)
   throw Error('GT 16/11: vitórias e patrocinador original inconsistentes')
  const sponsors=(await c.query(
   'SELECT jid,contract_id,progress,last_day,completed_at,reward_used_at FROM gt_sponsor_contracts_alpha WHERE week_start=$1 AND jid=ANY($2::text[]) FOR UPDATE',
   [gtWeekStart(day),[entrant.jid,sponsorOther]]
  )).rows
  const entrantSponsor=sponsors.find(x=>x.jid===entrant.jid)
  const otherSponsor=sponsors.find(x=>x.jid===sponsorOther)
  if(sponsors.length!==2||entrantSponsor?.contract_id!=='turbo'||
     Number(entrantSponsor.progress)!==2||entrantSponsor.last_day!==day||
     Number(entrantSponsor.completed_at)<=0||Number(entrantSponsor.reward_used_at)<=0||
     otherSponsor?.contract_id!=='turbo'||Number(otherSponsor.progress)!==0||
     otherSponsor.last_day!==day||Number(otherSponsor.completed_at)!==0||
     Number(otherSponsor.reward_used_at)!==0)
   throw Error('GT 16/11: patrocínio já mudou, revisão manual necessária')
  // Todos os lançamentos são revertidos antes de substituir a tabela.
  // Não modificar recompensas originais; registrar novos débitos/créditos.
  for(const p of s.participants){
   const delta=deltas.get(p.jid)
   const pilot=await c.query(
    'UPDATE racing_profiles_alpha SET xp=xp-$1 WHERE jid=$2 AND xp>=$1',
    [delta.pilotXp,p.jid]
   )
   if(pilot.rowCount!==1)throw Error('GT 16/11: saldo XP do piloto insuficiente')
   const cashToReverse=delta.cash+(p.jid===entrant.jid?Number(sponsorBonus.amount):0)
   const wallet=await c.query(
    'UPDATE wallets SET cash=cash-$1,updated_at=$2 WHERE jid=$3 AND cash>=$1',
    [cashToReverse,nowSec(),p.jid]
   )
   if(wallet.rowCount!==1)throw Error('GT 16/11: saldo da carteira insuficiente')
   if(p.jid===entrant.jid){
    const user=(await c.query('SELECT level,exp FROM users WHERE jid=$1 FOR UPDATE',[p.jid])).rows[0]
    if(!user)throw Error('GT 16/11: jogador não encontrado')
    const adjusted=gtRetractPlayerXp(user.level,user.exp,delta.playerXp)
    if(Number(user.level)<500||adjusted.level<500||adjusted.level>Number(user.level)||
       adjusted.level!==Number(user.level)-2)
     throw Error('GT 16/11: evolução de nível alterada; não aplicar parcialmente')
    const xp=await c.query('UPDATE users SET level=$1,exp=$2,updated_at=$3 WHERE jid=$4',
      [adjusted.level,adjusted.exp,nowSec(),p.jid])
    const stats=await c.query(
     'UPDATE stats SET max_hp=max_hp-$1,hp=GREATEST(1,hp-$1),atk=atk-$2,def=def-$3,spd=spd-$3,updated_at=$4 WHERE jid=$5 AND max_hp>$1 AND atk>$2 AND def>$3 AND spd>$3',
     [adjusted.levelsLost*8,adjusted.levelsLost*2,adjusted.levelsLost,nowSec(),p.jid]
    )
    if(xp.rowCount!==1||stats.rowCount!==1)
     throw Error('GT 16/11: atributos de nível sem compensação segura')
   }else if(delta.playerXp<0){
    // Com o XP devolvido o personagem volta a progredir normalmente,
    // inclusive se a experiência acumulada ultrapassar um nível.
    await grantExpInTransaction(c,p.jid,-delta.playerXp,{
     ignoreXpBoost:true,ignoreGroupProgressionEvent:true
    })
   }else throw Error('GT 16/11: sinal de XP inesperado para piloto original')
   const amount=Math.abs(cashToReverse)
   if(amount>0){
    const outgoing=cashToReverse>0
    await c.query(
     'INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES($1,$2,$3,$4,$5)',
     [outgoing?p.jid:'system',outgoing?'system':p.jid,
      amount,'gt_alpha_replay_reversal',key+':restore:'+p.jid]
    )
   }
  }
  // A peça permanece em instalação; somente o desgaste e as vitórias indevidas somem.
  const wear=GT_DAILY_WEAR*3
  const car=await c.query(
   'UPDATE racing_cars_alpha SET condition=condition+$1,races=races-3,wins=wins-$2 WHERE id=$3 AND jid=$4 AND condition+$1<=100 AND races>=3 AND wins>=$2',
   [wear,revisedWins.get(entrant.jid),entrant.carId,entrant.jid]
  )
  if(car.rowCount!==1)throw Error('GT 16/11: não foi possível desfazer o desgaste do carro')
  for(const p of originalParticipants){
   const deltaWin=(originalWins.get(p.jid)||0)-(revisedWins.get(p.jid)||0)
   if(!deltaWin)continue
   const update=await c.query('UPDATE racing_cars_alpha SET wins=wins+$1 WHERE id=$2 AND jid=$3 AND wins+$1>=0',
    [deltaWin,p.carId,p.jid])
   if(update.rowCount!==1)throw Error('GT 16/11: vitórias originais não recuperadas')
  }
  const sponsorReset=await c.query(
   "UPDATE gt_sponsor_contracts_alpha SET progress=1,last_day=$1,completed_at=0,reward_used_at=0 WHERE jid=$2 AND week_start=$3 AND contract_id='turbo'",
   ['2026-11-15',entrant.jid,gtWeekStart(day)]
  )
  const sponsorOriginal=await c.query(
   "UPDATE gt_sponsor_contracts_alpha SET progress=1,last_day=$1 WHERE jid=$2 AND week_start=$3 AND contract_id='turbo'",
   [day,sponsorOther,gtWeekStart(day)]
  )
  if(sponsorReset.rowCount!==1||sponsorOriginal.rowCount!==1)
   throw Error('GT 16/11: contrato do patrocinador não restaurado')
  s.results=JSON.parse(JSON.stringify(original))
  s.participants=JSON.parse(JSON.stringify(originalParticipants))
  s.correction.reversal={
   id:mark,reversedAt:Date.now(),reason:'carro estava na oficina e não poderia disputar',
   restoredFrom:'originalResults',removedCarId:entrant.carId,removedJid:entrant.jid,
   restoredStandings:original.standings.map(p=>({jid:p.jid,points:p.points,wins:p.wins})),
   adjustmentCount:4,sponsorReversed:Number(sponsorBonus.amount)
  }
  // O marcador de rematch continua no histórico para impedir reaplicação.
  addNotice(s,'original-restored:2026-11-16',
   '📢 *GT ALPHA BOT — RESULTADO DEFINITIVO DE 16/11*\n\n'+
   '🔧 Carros em melhoria não podem competir. A inclusão posterior foi anulada e os resultados originais foram restaurados.\n\n'+
   rankText(original.standings,'🏆 *CLASSIFICAÇÃO DO DIA*')+
   '\n\n💰 Prêmios, XP, vitórias, desgaste e patrocínios reconciliados. Consulte *!gttabela* e *!gttabela semana*.')
 })
}

async function completedDays(week,c=db){
 const r=(await c.query('SELECT key,value FROM trevo_settings WHERE key BETWEEN $1 AND $2 ORDER BY key',[dayKey(week),dayKey(gtWeekEnd(week))])).rows
 return r.filter(x=>x.value?.phase==='completed'||(x.value?.phase==='cancelled'&&x.value?.fairness?.length)).map(x=>x.value)
}
function sumWeek(days){
 const m=new Map()
 for(const d of days)for(const p of d.phase==='completed'?(d.results?.standings||[]):[]){
  const row=m.get(p.jid)||{jid:p.jid,name:p.name,points:0,wins:0,performance:0,days:0}
  row.name=p.name;row.points+=p.points;row.wins+=p.wins;row.performance+=p.performance;row.days++
  m.set(p.jid,row)
 }
 for(const d of days)for(const a of d.fairness||[]){
  const row=m.get(a.jid)||{jid:a.jid,name:a.name,points:0,wins:0,performance:0,days:0}
  row.points+=Number(a.points||0)
  m.set(a.jid,row)
 }
 for(const row of m.values())row.points=Math.max(0,row.points)
 return gtLeaderboard([...m.values()])
}
async function completedMonthDays(month,c=db){
 const r=(await c.query('SELECT key,value FROM trevo_settings WHERE key BETWEEN $1 AND $2 ORDER BY key',[dayKey(month),dayKey(gtMonthEnd(month))])).rows
 return r.filter(x=>x.value?.phase==='completed'||(x.value?.phase==='cancelled'&&x.value?.fairness?.length)).map(x=>x.value)
}
async function settleMonth(month,today){
 if(!monthlyOn(month))return
 const end=gtMonthEnd(month)
 if(today<end)return
 const last=await read(dayKey(end))
 if(last&&!['completed','cancelled'].includes(last.phase))return
 if(today===end&&!last)return
 const existing=await read(monthKey(month))
 if(existing?.phase==='completed')return
 await mutate(monthKey(month),async(s,c)=>{
  if(s.phase==='completed')return
  const pending=(await c.query("SELECT key FROM trevo_settings WHERE key BETWEEN $1 AND $2 AND value->>'phase'='running' LIMIT 1",[dayKey(month),dayKey(end)])).rows
  if(pending.length)return
  const table=sumWeek(await completedMonthDays(month,c)),paid=[]
  const raced=table.filter(p=>p.days>0)
  if(raced.length>=GT_MIN_DRIVERS)for(const [i,p] of raced.slice(0,4).entries()){
   const amount=GT_MONTHLY_PRIZES[i]
   const r=await c.query('UPDATE wallets SET cash=cash+$1,updated_at=$2 WHERE jid=$3',[amount,nowSec(),p.jid])
   if(r.rowCount!==1)throw Error('Carteira ausente na premiação mensal GT')
   await c.query("INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES('system',$1,$2,'gt_alpha_monthly',$3)",[p.jid,amount,monthKey(month)+':place:'+String(i+1)])
   paid.push({jid:p.jid,name:p.name,amount})
  }
  s.phase='completed';s.month=month;s.closedAt=Date.now();s.standings=table;s.payouts=paid
  addNotice(s,'monthly-result',paid.length?'🏆 *GT ALPHA — RESULTADO MENSAL*\n\n'+paid.map((p,i)=>(i+1)+'º '+gtCleanName(p.name)+' — '+money(p.amount)).join('\n')+'\n\nPrêmios depositados.':'🏁 *GT ALPHA — MÊS ENCERRADO*\nSem dois pilotos com corrida válida.')
 })
}
async function settleWeek(sunday){
 // A estreia em 15/11 só inaugura o ranking; primeiro fechamento em 22/11.
 if(!gtDayIsSunday(sunday)||sunday<GT_FIRST_SEASON_END)return
 const last=await read(dayKey(sunday))
 if(!last||!['completed','cancelled'].includes(last.phase))return
 const week=gtWeekStart(sunday)
 await mutate(weekKey(week),async(s,c)=>{
  if(s.phase==='completed')return
  const table=sumWeek(await completedDays(week,c)),paid=[]
  const raced=table.filter(p=>p.days>0)
  if(raced.length>=GT_MIN_DRIVERS)for(const [i,p] of raced.slice(0,4).entries()){
   const amount=gtEffectiveWeeklyPrizes()[i]
   const r=await c.query('UPDATE wallets SET cash=cash+$1,updated_at=$2 WHERE jid=$3',[amount,nowSec(),p.jid])
   if(r.rowCount!==1)throw Error('Carteira não encontrada para premiação GT')
   await c.query("INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES('system',$1,$2,'gt_alpha_weekly',$3)",[p.jid,amount,weekKey(week)+':place:'+String(i+1)])
   paid.push({jid:p.jid,name:p.name,amount})
  }
  s.phase='completed';s.week=week;s.closedAt=Date.now();s.standings=table;s.payouts=paid
  addNotice(s,'weekly-result',paid.length?
   '🏆 *GT ALPHA BOT — RESULTADO SEMANAL*\n\n'+paid.map((p,i)=>
    (i===0?'🥇':i===1?'🥈':i===2?'🥉':'🏅')+' '+gtCleanName(p.name)+' — *'+money(p.amount)+'*').join('\n')+
    '\n\n💰 Premiações depositadas nas carteiras.\n📊 *!gttabela semana*':
   '🏁 *GT ALPHA BOT — SEMANA ENCERRADA*\nSem dois pilotos com corrida válida. Nenhum prêmio creditado.')
 })
}
async function flush(key){
 if(!connected()||!socket?.sendMessage)return
 const s=await read(key)
 for(const n of (s?.noticeQueue||[]).filter(x=>!x.deliveredAt&&(!x.expiresAt||Date.now()<x.expiresAt)).slice(0,5)){
  let timeout
  try{
   const msg=await Promise.race([
    socket.sendMessage(GT_GROUP,{text:n.text,...(n.mentions?.length?{mentions:n.mentions}:{})}),
    new Promise((_,rej)=>{timeout=setTimeout(()=>rej(Error('timeout de envio')),8000);timeout.unref?.()})
   ])
   if(!msg?.key?.id)throw Error('WhatsApp sem confirmação de mensagem')
   await mutate(key,state=>{
    const found=state.noticeQueue?.find(x=>x.id===n.id)
    if(found&&!found.deliveredAt){found.deliveredAt=Date.now();found.messageId=msg.key.id}
   })
  }catch(e){console.warn('[GT] aviso pendente',n.id,e?.message||e);break}
  finally{if(timeout)clearTimeout(timeout)}
 }
}
async function tick(){
 if(busy)return
 busy=true
 try{
  const day=gtBrazilDay()
  if(day<FIRST_DAY)return
  const now=Date.now(),start=gtDayStartMs(day)
  // Polling intenso só perto do evento; fora disso, uma checagem a cada 30 minutos.
  const inWindow=now>=start-20*60000&&now<=start+40*60000
  if(!inWindow&&now-lastIdleSweep<30*60000)return
  if(!inWindow)lastIdleSweep=now
   await reconcileDecemberDiscipline()
  if(now>=start-20*60000&&now<start)await prepNotice(day)
  if(now>=start-5*60000&&now<start)await finalReadinessNotice(day)
  if(now>=start){
   const s=await read(dayKey(day))
   if(!s || !s.phase || (s.phase==='running'&&now>=Number(s.nextAt)))await runDay(day)
  }
  await flush(dayKey(day))
  if(gtDayIsSunday(day)&&now>=start){
   const key=weekKey(gtWeekStart(day))
   const s=await read(key)
   if(s?.phase!=='completed')await settleWeek(day)
   await flush(key)
  }
  // Após reiniciar na segunda, recuperar liquidação dominical pendente.
  const prev=new Date(day+'T12:00:00Z');prev.setUTCDate(prev.getUTCDate()-1)
  const yesterday=prev.toISOString().slice(0,10)
   if(monthlyOn(day)){
    const month=gtMonthStart(day)
    if(day===gtMonthEnd(day)&&now>=start){await settleMonth(month,day);await flush(monthKey(month))}
    const previousMonth=gtMonthStart(new Date(Date.parse(month+'T12:00:00Z')-86400000).toISOString().slice(0,10))
    if(previousMonth>=GT_MONTHLY_START){await settleMonth(previousMonth,day);await flush(monthKey(previousMonth))}
   }
  if(gtDayIsSunday(yesterday)){
   const key=weekKey(gtWeekStart(yesterday))
   const s=await read(key)
   if(s?.phase!=='completed')await settleWeek(yesterday)
   await flush(key)
  }
 }catch(e){console.error('[GT] erro no evento',e?.stack||e)}
 finally{busy=false}
}
export function startGtAlphaScheduler(sock,{isConnected=()=>true}={}){
 socket=sock;connected=isConnected
 if(timer||starting)return
 starting=true
 void initGtSponsors().then(async()=>{
  if(process.env.GT_ALPHA_REPLAY_20261116==='1'){
   try{await rematchGtAlpha20261116()}catch(err){console.error('[GT] replay 16/11 não aplicado',err?.stack||err)}
  }
  try{await restoreGtOriginal20261116()}catch(err){console.error('[GT] restauração original 16/11 não aplicada',err?.stack||err)}
  if(timer)return
  timer=setInterval(()=>void tick(),5000);timer.unref?.();void tick()
 }).catch(err=>console.error('[GT] falha ao preparar patrocínios; scheduler não ativado',err?.message||err))
 .finally(()=>{starting=false})
}
export async function getGtAlphaTable(scope='dia',now=Date.now()){
 const day=gtBrazilDay(now)
 if(scope==='mes'&&monthlyOn(day)){
  const month=gtMonthStart(day),closed=await read(monthKey(month))
  const table=closed?.standings||sumWeek(await completedMonthDays(month))
  return rankText(table,'🏆 *GT ALPHA BOT — RANKING MENSAL*')+'\n📅 '+month+' a '+gtMonthEnd(month)+'\n🎁 '+monthlyPrizesText()+(closed?.phase==='completed'?'\n✅ Mês encerrado.':'\n⏰ Próxima etapa: 20h30.')
 }
 if(scope==='semana'){
  const week=gtWeekStart(day),closed=await read(weekKey(week))
  const table=closed?.standings||sumWeek(await completedDays(week))
  return rankText(table,'🏆 *GT ALPHA BOT — RANKING SEMANAL*')+
   '\n📅 '+week+' a '+gtWeekEnd(week)+(closed?.phase==='completed'?'\n✅ Semana encerrada.':'\n⏰ Próxima etapa: 20h30.')
 }
 const s=await read(dayKey(day))
 if(!s?.phase){
  // Antes da primeira corrida de hoje, não há estado. Exibir a última
  // classificação concluída sem recalcular pontuação nem simular corridas.
  const previous=(await db.query(
   "SELECT key,value FROM trevo_settings WHERE key>=$1 AND key<$2 AND value->>'phase'='completed' ORDER BY key DESC LIMIT 1",
   [dayKey(FIRST_DAY),dayKey(day)]
  )).rows[0]
  if(previous?.value?.results?.standings?.length){
   const previousDay=previous.key.slice(DAY_PREFIX.length)
   return rankText(previous.value.results.standings,'🏎️ *GT ALPHA BOT — ÚLTIMO RANKING DIÁRIO*')+
    '\n📅 Etapa de '+previousDay+' (última concluída).'+
    '\n📅 Hoje: '+day+' • '+(now<gtDayStartMs(day)?'largada às 20h30.':'etapa ainda sem resultado registrado.')+
    '\n📊 Ranking acumulado: *!gttabela semana*'+(monthlyOn(day)?' • *!gttabela mes*':'')+'.'
  }
 }
 const table=s?.phase==='completed'?s.results?.standings||[]:gtPartialStandings(s)
 return rankText(table,'🏎️ *GT ALPHA BOT — RANKING DIÁRIO*')+
  '\n📅 '+day+
  (s?.phase==='running'?'\n🏁 Corridas: '+s.stage+'/3':
   s?.phase==='completed'?'\n✅ Etapa encerrada.':
   s?.phase==='cancelled'?'\n⚠️ Etapa não disputada.':
   '\n⏰ Largada às 20h30 (Brasília).')+gtFairnessText(s?.fairness||[])
}
export async function getGtAlphaCar(jid){
 const r=(await db.query('SELECT c.id,c.model_id,c.condition,c.upgrades,c.pending_part,c.pending_until,p.xp FROM racing_cars_alpha c JOIN racing_profiles_alpha p ON p.jid=c.jid WHERE c.jid=$1 AND c.equipped=TRUE LIMIT 1',[jid])).rows[0]
 if(!r)return '🏎️ *GT ALPHA BOT*\nNenhum carro principal equipado. Use *!garagemcorrida* e *!equiparcorrida ID*.'
 return '🏎️ *CARRO PRINCIPAL — GT ALPHA*\n🚘 '+racingModel(r.model_id)?.name+' • ID '+r.id+
  '\n🔧 Preparação: '+racingTuning(r.upgrades)+'/42'+
  '\n👨‍✈️ Piloto Nv.'+racingDriverLevel(r.xp)+'\n❤️ Condição: '+r.condition+'/100\n'+
  (Number(r.condition)<RACING_MIN_CONDITION?'🔒 Reparo necessário.':
   r.pending_part&&Number(r.pending_until)>nowSec()?'🔒 Em melhoria. Equipe outro carro pronto antes das 20h30.':'✅ Apto, se mantiver equipado até 20h30.')
}
export async function handleGtAlphaCommand({cmd,args=[],sender,reply,openSponsorFlow,closeSponsorFlow}){
 if(!['gttabela','gtcarro','gt','gtclima','gtpistas','gtpatrocinio'].includes(cmd))return false
 try{
  if(cmd==='gtcarro'){await reply(await getGtAlphaCar(sender));return true}
  if(cmd==='gtpatrocinio'){
   if(args[0]){
    const picked=await gtSponsorChoose(sender,args[0])
    closeSponsorFlow?.()
    await reply(gtSponsorConfirmedText(picked))
   }else{
    const menu=await gtSponsorText(sender,{withStatus:true})
    // Um menu aberto é individual por jogador e por conversa, com expiração em 5 min.
    if(menu.canChoose)openSponsorFlow?.()
    else closeSponsorFlow?.()
    await reply(menu.text)
   }
   return true
  }
  if(cmd==='gtclima'||cmd==='gtpistas'){
   const day=gtBrazilDay()
   await reply('🌦️ *GT ALPHA — PISTAS DE HOJE*\n📅 '+day+' • largada 20h30\n\n'+
    gtTrackProgram(day).map((t,i)=>(i+1)+'ª '+t.name+'\n'+GT_WEATHER_LABELS[t.weather]).join('\n\n')+
    '\n\n🔧 Pneus, freios e suspensão melhorados aumentam desempenho em condições difíceis.')
   return true
  }
  if(cmd==='gt'){await reply('🏎️ *GT ALPHA BOT*\n🕣 Corridas automáticas todos os dias às 20h30.\n🚘 Só o carro equipado e fora da oficina participa.\n🏁 3 provas diárias, melhorias reais, pontos por colocação.\n📊 *!gttabela* • *!gttabela semana* • *!gtcarro*\n🌦️ *!gtclima* • 🤝 *!gtpatrocinio*\n🏆 Semanal: '+gtPrizeSummary()+'.'+(monthlyOn(gtBrazilDay())?'\n🏆 Mensal: '+monthlyPrizesText()+' • *!gttabela mes*':''));return true}
  const scope=String(args[0]||'').toLowerCase()
   await reply(await getGtAlphaTable(scope==='semana'?'semana':['mes','mês','mensal'].includes(scope)?'mes':'dia'))
 }catch(e){console.error('[GT] comando',e?.message||e);await reply('⚠️ GT Alpha indisponível. Tente novamente.')}
 return true
}
