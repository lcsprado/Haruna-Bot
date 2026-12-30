import {NATAL_PRODUCTS,natalAction,natalRuntimeEnabled} from './natal-alpha.js'
import {NATAL_PHASE2_PRODUCTS} from './natal-alpha-phase2-policy.js'
const catalog=Object.values(NATAL_PRODUCTS)
const phase2Catalog=Object.values(NATAL_PHASE2_PRODUCTS)
const fmt=n=>Number(n).toLocaleString('pt-BR')
const labels={xp:'XP',pet:'XP de pet',sorte:'Sorte nas caixas',dinheiro:'Dinheiro'}
const code=p=>String([...catalog,...phase2Catalog].findIndex(item=>item.id===p.id)+1)
const effects=p=>p.effects.map(e=>'2× '+labels[e]).join(' + ')
const stamp=ms=>new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'short'}).format(new Date(ms))
export function natalProductFromCode(value){
 const raw=String(value??'').trim()
 return /^[1-9][0-9]*$/.test(raw)?[...catalog,...phase2Catalog][Number(raw)-1]:undefined
}
export function formatNatalMenu(s,now=Date.now()){
 const lines=['🎄 *NATAL ALPHA 2026*','', '⭐ Estrelas: *'+fmt(s.stars)+'*','📅 Hoje: *'+s.earnedToday+'/'+s.dailyLimit+'* estrelas','']
 if(s.phase==='second'){
  lines.push('🎁 *LOJA ESPECIAL — 25 A 31/12*',s.earningOpen?'Missões de Natal reabertas até 31/12. Ganhe até 20 ⭐ por dia!':'Missões pausadas. Use as estrelas acumuladas.')
  if(s.earningOpen){
   lines.push('','🎯 *MISSÕES DE NATAL — HOJE*')
   for(const m of s.missions||[]){
    const progress=m.unit==='segundos'?fmt(Math.floor(m.value/60))+'/'+fmt(m.target/60)+' min':fmt(m.value)+'/'+fmt(m.target)
    lines.push((m.completed?'✅':'▫️')+' '+m.title+' — '+progress+' • '+(m.completed?'Concluída':'Recompensa: '+m.stars+' ⭐'))
   }
   lines.push('','🎁 *BÔNUS SEMANAL (FORA DO LIMITE DIÁRIO)*',(s.weeklyBoss?.completed?'✅ Boss semanal concluído hoje':'▫️ Boss semanal vencido (mín. 10 mil de dano)')+' — 10 ⭐ extras','Até 20 ⭐ por dia em missões normais; somente novas atividades de 30–31/12 são válidas. Compras e saldos anteriores permanecem.')
  }
  for(const p of s.phase2Products||[]){
   const left=Math.max(0,p.limit-Number(s.purchases[p.id]||0))
   lines.push('*'+code(p)+'.* '+p.name+' — ⭐ '+p.price+' (restam '+left+')','   '+p.detail)
  }
  lines.push('','Para comprar: *!natal comprar NÚMERO*')
 }else if(s.phase!=='first'){
  lines.push(s.phase==='before'?'A primeira loja ainda não abriu.':s.phase==='closed'?'As lojas de Natal encerraram. Seu saldo permanece registrado.':'A primeira loja encerrou. Suas estrelas estão guardadas para a próxima loja.')
 }else{
  lines.push('🎯 *MISSÕES DE NATAL — HOJE*')
  for(const m of s.missions||[]){
   const progress=m.unit==='segundos'?fmt(Math.floor(m.value/60))+'/'+fmt(m.target/60)+' min':fmt(m.value)+'/'+fmt(m.target)
   lines.push((m.completed?'✅':'▫️')+' '+m.title+' — '+progress+' • '+(m.completed?'Concluída':'Recompensa: '+m.stars+' ⭐'))
  }
  if(s.activityBonuses?.length){
   lines.push('','✨ *MISSÕES BÔNUS DIÁRIAS (+3 ⭐)*')
   for(const m of s.activityBonuses)lines.push((m.completed?'✅':'▫️')+' '+m.title+' — '+(m.completed?'Concluída':'1 ⭐'))
   lines.push('Bônus de atividades: '+fmt(s.activityBonusToday||0)+'/3 ⭐ • 1 por atividade/dia. Sono e carpina contam ao finalizar/resgatar; GT oficial conta pela prova concluída.')
  }
  lines.push('','🎁 *BÔNUS SEMANAL (FORA DO LIMITE DIÁRIO)*', (s.weeklyBoss?.completed?'✅ Boss semanal concluído hoje':'▫️ Boss semanal vencido (mín. 10 mil de dano)')+' — 10 ⭐ extras','Bônus recebido hoje: '+fmt(s.bonusToday||0)+' ⭐','Progresso diário; complete todas as metas para receber 20 estrelas. Recompensas somente ao atingir a meta.','Mineração: ao resgatar, os ciclos remunerados contam nos dias em que você minerou (Brasília), inclusive saída antecipada. Horas futuras não contam.','', '🎁 *LOJA — 01 A 24/12*')
  for(const p of s.products){
   const used=Object.entries(s.purchases).reduce((n,[id,q])=>n+(NATAL_PRODUCTS[id]?.group===p.group?Number(q):0),0)
   const left=Math.max(0,Math.min(s.limits[p.group]-used,p.family?2-Number(s.purchases[p.id]||0):Infinity))
   lines.push('*'+code(p)+'.* '+p.name+' — ⭐ '+p.price+' (restam '+left+')'+(p.effects?' • '+p.minutes+' min • '+effects(p):''))
  }
  lines.push('','Para comprar: *!natal comprar NÚMERO*','Os limites são compartilhados por categoria.','Cada meta diária conta uma vez por dia; bônus do Boss uma vez por edição semanal.','Raidlote conta nas metas que aceitam modalidade automática, conforme o quadro do dia da vitória.','', '🎄 *EM BREVE — 25/12*','⚔️ Arma especial','🦌 Pet especial','🔒 Reserve suas estrelas para a nova loja de Natal.')
 }
 lines.push('','⏳ *!ampulhetas* — consultar e ativar bônus pessoais.','🏆 *!natalrank* — ranking de estrelas conquistadas.')
 return lines.join('\n')
}
export function formatNatalHourglasses(s,now=Date.now()){
 const lines=['⏳ *AMPULHETAS DE NATAL*','','🎒 *Suas ampulhetas*']
 const owned=catalog.filter(p=>p.effects&&Number(s.holdings[p.id]||0)>0)
 if(!owned.length)lines.push('Nenhuma disponível.')
 for(const p of owned)lines.push('*'+code(p)+'.* '+p.name+' ×'+s.holdings[p.id]+' • '+p.minutes+' min • '+effects(p))
 lines.push('','✨ *Bônus ativos*')
 const active=s.activations.filter(a=>a.startsAt<=now&&now<a.endsAt&&NATAL_PRODUCTS[a.id]?.effects)
 if(!active.length)lines.push('Nenhum.')
 for(const a of active)lines.push(NATAL_PRODUCTS[a.id].name+' — '+Math.ceil((a.endsAt-now)/60000)+' min restantes • até '+stamp(a.endsAt))
 lines.push('','Ativar: *!ampulhetas usar NÚMERO*','Ampulhetas pessoais, não transferíveis. Bônus do mesmo tipo não se acumulam.','XP: Dungeon, Raids/Boss, Raidlote (XP reduzido) e coleta proporcional.','Pet: treino/aventura e Raids/Boss manuais. Sorte: raridade nas caixas, não drops diretos de Raid.','Dinheiro: atividades elegíveis, lucro de Raid manual e coleta proporcional; não duplica chave ou saldo.')
 return lines.join('\n')
}
export function formatNatalRanking(rows){
 const lines=['🎄 *RANKING — NATAL ALPHA 2026*','']
 if(!rows.length)lines.push('Nenhum participante registrado.')
 for(const r of rows){
  const medal=['🥇','🥈','🥉'][r.position-1]||r.position+'º'
  const name=String(r.name).replace(/[*_`]/g,'')
  lines.push(medal+' *'+name+'* — *'+fmt(r.earned)+' ⭐*','Saldo disponível: '+fmt(r.balance)+' ⭐','')
 }
 lines.push('Classificação por estrelas conquistadas, incluindo as gastas na loja. Até 50 jogadores.')
 return lines.join('\n')
}
export async function handleNatalCommand({db,jid,cmd,args=[],requestKey,reply,action=natalAction,enabled=natalRuntimeEnabled()}){
 if(!['natal','ampulhetas','natalrank','ranknatal'].includes(cmd))return false
 if(!enabled){await reply('🎄 Natal Alpha ainda não está disponível.');return true}
 if(['natalrank','ranknatal'].includes(cmd)){
  if(args.length){await reply('Use !natalrank ou !ranknatal.');return true}
  await reply(formatNatalRanking(await action(db,jid,'ranking')))
  return true
 }
 if(!args.length){
  const s=await action(db,jid,'status')
  await reply(cmd==='natal'?formatNatalMenu(s):formatNatalHourglasses(s))
  return true
 }
 const p=natalProductFromCode(args[1])
 const buy=cmd==='natal'&&args[0]==='comprar'
 const activate=cmd==='ampulhetas'&&args[0]==='usar'&&p?.effects
 if(args.length!==2||!p||(!buy&&!activate)){
  await reply(cmd==='natal'?'Use !natal ou !natal comprar NÚMERO.':'Use !ampulhetas ou !ampulhetas usar NÚMERO.')
  return true
 }
 if(!requestKey)throw Error('Não foi possível identificar a mensagem. Envie o comando novamente.')
 const r=await action(db,jid,buy?'buy':'activate',p.id,requestKey)
 await reply(buy?'✅ *Compra concluída!*\n'+r.name+(r.reward?.stars?' • '+ '★'.repeat(r.reward.stars)+' Lv.'+r.reward.level:'')+'\n⭐ Gastas: '+r.spent+' | Saldo: '+r.balance:'✅ *Ampulheta ativada!*\n'+p.name+'\n'+effects(p)+'\n⏳ Até '+stamp(r.endsAt))
 return true
}
