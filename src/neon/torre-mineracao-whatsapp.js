// Comandos em homologação isolada; nunca ativar na produção sem nova aprovação.
import {STONES,MINING_RARITY_WEIGHTS} from './enchantment-stones-catalog.js'
import {MINING_HOURLY,miningSessionCash,parseMiningDuration,miningSessionQuote,miningDurationOptions} from './mining-session-v2.js'
import {createHash} from 'node:crypto'
import {MINING_PICKAXES,miningPickaxesBySource,miningQuote,miningRepairQuote} from './torre-mineracao-4h.js'
import {getMiningPickaxes,getMiningStatus,buyMiningPickaxe,repairMiningPickaxe,startMiningExpedition,cancelMiningExpedition,claimMiningExpedition} from './torre-mineracao-store.js'

const commands=new Set(['minerar','picaretas','comprarpicareta','repararpicareta'])
const money=n=>Number(n).toLocaleString('pt-BR')
const time=s=>{const mins=Math.ceil(Math.max(0,Number(s)||0)/60);return `${Math.floor(mins/60)}h ${String(mins%60).padStart(2,'0')}min`}
const label=p=>p.name.replace(/^Picareta de /,'')
const stonesText=stones=>Object.entries(stones||{}).map(([id,n])=>'• '+(STONES[id]?.name||id)+' ×'+n+' — '+(STONES[id]?.label||'')).join('\n')||'🪨 Nenhuma pedra encontrada.'
const receipt=r=>`⛏️ *MINERAÇÃO ${r.early?'ENCERRADA':'CONCLUÍDA'}!*\n💰 Dinheiro: +R$ ${money(r.cash)}\n✨ XP: +${money(r.awardedXp)}\n💎 Pedras:\n${stonesText(r.stones)}\n✅ Recompensa creditada uma vez.`
const keyFor=({sender,chat,messageId,cmd})=>{
  if(!messageId||typeof messageId!=='string')throw new Error('Identificador da mensagem ausente; tente novamente.')
  return createHash('sha256').update([sender,chat,messageId,cmd].join('|')).digest('hex').slice(0,40)
}
function pickaxeId(raw){
  const id=String(raw||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  if(!Object.hasOwn(MINING_PICKAXES,id))throw new Error('Picareta inválida. Use !picaretas.')
  return id
}
async function startAndReply({db,sender,id,durationSeconds,requestKey,reply,start=startMiningExpedition}){
 const r=await start(db,{jid:sender,pickaxeId:id,durationSeconds,key:requestKey})
 const quote=miningQuote(id)
 const cash=miningSessionCash(id,durationSeconds),xp=Math.floor(MINING_HOURLY[id].xp*durationSeconds/3600)
 await reply(`⛏️ *${r.repeated?'MINERAÇÃO JÁ REGISTRADA':'MINERAÇÃO INICIADA'}!*\n🛠️ ${quote.name}\n⏳ Duração: ${time(durationSeconds)}\n💰 Previsão base: R$ ${money(cash)}\n✨ XP base: ${money(xp)}\n💎 ${durationSeconds/300} sorteios • ${quote.stoneChancePercent}% a cada 5min\n🛡️ Usos reservados: ${Math.ceil(durationSeconds/3600)}\n🛡️ Resistência restante: ${r.usesAfter==null?'já debitada':r.usesAfter+'/'+quote.maxUses}\n🔒 Raidlote, Carpinar e Dormir indisponíveis durante a expedição.\n📊 Acompanhe com *!minerar*.\n✅ No fim, use *!minerar resgatar*. Para encerrar antes e receber ciclos completos: *!minerar cancelar* (resistência reservada não devolvida).`)
}
const MENU_TTL=5*60*1000
const validMenuKey=key=>/^[a-f0-9]{40}$/.test(key||'')
const miningMenuDeps={own:getMiningPickaxes,status:getMiningStatus,start:startMiningExpedition}
async function openPickaxeMenu({db,sender,requestKey,reply,setFlow,clearFlow,deps=miningMenuDeps}){
 const rows=await deps.own(db,sender)
 if(!rows.length){clearFlow?.();await reply('⛏️ *MINERAÇÃO DA TORRE*\nVocê ainda não possui picaretas. Veja *!picaretas* para comprar uma.');return true}
 const pickaxes=rows.map(p=>p.pickaxeId)
 const options=rows.map((p,i)=>`${i+1}. *${label(p)}* — ${p.usesRemaining}/${p.maxUses} usos${p.usesRemaining===0?' (repare antes)':''}\n   💎 ${p.stoneChancePercent}% a cada 5min`)
 setFlow('mining_pickaxe',{pickaxes,requestKey},MENU_TTL)
 await reply('⛏️ *MINERAÇÃO DA TORRE*\n\n🛠️ Escolha sua picareta:\n\n'+options.join('\n\n')+'\n\n0 — Sair\n🛒 Loja e reparos: *!picaretas*')
 return true
}
async function openDurationMenu({db,sender,id,requestKey,reply,setFlow,fromPicker=false,deps=miningMenuDeps}){
 const p=(await deps.own(db,sender)).find(x=>x.pickaxeId===id)
 if(!p){await reply('⛏️ Você não possui essa picareta.');return true}
 const durations=miningDurationOptions(p.usesRemaining)
 if(!durations.length){await reply('🛠️ Sem resistência. Repare com *!repararpicareta '+id+'*.');return true}
 const options=durations.map((d,i)=>{const q=miningSessionQuote(id,p.usesRemaining,d);return (i+1)+'. *'+(d===1800?'30min':d/3600+'h')+'* — R$ '+money(q.cash)+' • '+money(q.xp)+' XP • '+q.usesCost+' uso(s)'})
 setFlow('mining_duration',{pickaxeId:id,durations,requestKey,fromPicker},MENU_TTL)
 await reply('⛏️ *MINERAÇÃO — '+label(p).toUpperCase()+'*\n🛡️ Resistência: '+p.usesRemaining+'/'+p.maxUses+'\n💎 Chance de pedra: '+p.stoneChancePercent+'% a cada 5min\n\n'+options.join('\n')+'\n\n👉 Escolha o número para iniciar. XP base.'+(fromPicker?'\n99 — Voltar':'')+'\n0 — Cancelar')
 return true
}
export async function handleMiningDurationFlow({db,stage='mining_duration',data,input,sender,reply,setFlow,clearFlow,deps=miningMenuDeps}){
 const value=String(input).trim().toLowerCase()
 if(['0','sair','cancelar','cancel'].includes(value)){clearFlow();await reply('✅ Menu de mineração encerrado. Nenhuma expedição iniciada. Use *!minerar*.');return true}
 if(!validMenuKey(data?.requestKey)){clearFlow();await reply('⌛ Menu expirado. Abra novamente com *!minerar*.');return true}
 try{
  if(stage==='mining_pickaxe'){
   const id=/^[1-6]$/.test(value)?data.pickaxes?.[Number(value)-1]:null
   if(!id){await reply('⛏️ Escolha uma picareta da lista ou 0 para sair.');return true}
   return await openDurationMenu({db,sender,id:pickaxeId(id),requestKey:data.requestKey,reply,setFlow,fromPicker:true,deps})
  }
  if(value==='99'&&data.fromPicker){return await openPickaxeMenu({db,sender,requestKey:data.requestKey,reply,setFlow,clearFlow,deps})}
  const durationSeconds=/^\d+$/.test(value)?data.durations?.[Number(value)-1]:null
  if(!durationSeconds){await reply('⛏️ Responda com um número da lista ou 0 para cancelar.');return true}
  try{await startAndReply({db,sender,id:pickaxeId(data.pickaxeId),durationSeconds,requestKey:data.requestKey,reply,start:deps.start})}
  finally{clearFlow()}
 }catch(err){await reply('⛏️ '+String(err.message||err))}
 return true
}
export async function handleMiningCommand({db,cmd,args=[],sender,chat,messageId,reply,setFlow,clearFlow,deps=miningMenuDeps}){
  if(!commands.has(cmd))return false
  const own=()=>deps.own(db,sender)
  if(cmd==='picaretas'){
    const rows=await own(),owned=new Map(rows.map(p=>[p.pickaxeId,p]))
    let output='⛏️ *PICARETAS DA TORRE*\n\n'
    for(const [id,p] of Object.entries(MINING_PICKAXES)){
      const got=owned.get(id)
      output+=`• *${label(p)}* — chance ${p.stoneChancePercent}% a cada 5min • ${p.maxUses} usos${p.source==='cerco'?' • 🏰 Cerco':p.source==='evento_inaugural'?' • 🎁 Evento inaugural':''}\n`
      output+=`  💰 R$ ${money(miningSessionCash(id,3600))} em 1h • ${money(MINING_HOURLY[id].xp)} XP base/h\n`
      output+='  💎 Se cair pedra: '+MINING_RARITY_WEIGHTS[id].map((n,i)=>['Comum','Rara','Épica','Lendária'][i]+' '+n+'%').join(' • ')+'\n'
      output+=got?`  ✅ Sua resistência: ${got.usesRemaining}/${p.maxUses} • reparo agora R$ ${money(miningRepairQuote(id,got.usesRemaining).costCash)}\n`
        :p.source==='loja'?`  🛒 R$ ${money(p.purchaseCash)} • !comprarpicareta ${id}\n`
        :`  🔒 Exclusiva: ${p.source==='cerco'?'Cerco':p.source==='eclipse_noturno'?'Caixa do Eclipse':p.source==='vharzun'?'Superboss Vharzûn':'primeiro evento'}\n`
    }
    output+='\n⏱️ Escolha 30min ou 1h a 12h, conforme resistência. 30min/1h = 1 uso; cada hora adicional = 1 uso. XP sujeito às regras da temporada.\n🛠️ Use !repararpicareta [tipo] para reparar com dinheiro.'
    await reply(output)
    return true
  }
  if(cmd==='comprarpicareta'){
    const id=pickaxeId(args[0])
    const r=await buyMiningPickaxe(db,{jid:sender,pickaxeId:id,key:keyFor({sender,chat,messageId,cmd})})
    await reply(`🛒 *PICARETA COMPRADA*\n⛏️ ${r.name}\n💰 R$ ${money(r.priceCash)}\n🛠️ Use !minerar iniciar ${id} para escolher a duração.`)
    return true
  }
  if(cmd==='repararpicareta'){
    const id=pickaxeId(args[0])
    const r=await repairMiningPickaxe(db,{jid:sender,pickaxeId:id,key:keyFor({sender,chat,messageId,cmd})})
    await reply(r.status==='full'? '🛠️ Essa picareta já está com resistência máxima.':
      `🛠️ *PICARETA REPARADA*\n⛏️ ${miningQuote(id).name}\n💰 Reparo: R$ ${money(r.costCash)}\n❤️ Resistência: ${r.usesAfterRepair}/${miningQuote(id).maxUses}`)
    return true
  }
  const action=String(args[0]||'').toLowerCase()
  if(action==='resgatar'||action==='coletar'){
    const r=await claimMiningExpedition(db,sender)
    if(r.status==='none'){await reply('⛏️ Você não tem mineração pendente para resgatar.');return true}
    if(r.status==='running'){await reply('⏳ A mineração ainda não acabou. Falta '+time(r.remainingSeconds)+'.');return true}
    await reply(receipt(r))
    return true
  }
  if(action==='cancelar'){
    const r=await cancelMiningExpedition(db,sender)
    await reply(r.status==='none'?'⛏️ Você não está minerando.':r.status==='claimed'?receipt(r):'🚪 Mineração cancelada sem ciclos concluídos. A resistência reservada não é devolvida.')
    return true
  }
  if(action==='iniciar'){
    const id=pickaxeId(args[1])
    if(!args[2]){
      if(!setFlow)throw Error('Menu indisponível. Informe a duração diretamente, ex.: !minerar iniciar '+id+' 30m.')
      clearFlow?.()
      return await openDurationMenu({db,sender,id,requestKey:keyFor({sender,chat,messageId,cmd}),reply,setFlow,deps})
    }
    const durationSeconds=parseMiningDuration(args[2])
    await startAndReply({db,sender,id,durationSeconds,requestKey:keyFor({sender,chat,messageId,cmd}),reply,start:deps.start})
    clearFlow?.()
    return true
  }
  if(action&&action!=='status'&&action!=='ajuda'){await reply('⛏️ Use !minerar iniciar [madeira|ferro|aco|ouro|diamante|obsidiana|noxaris], !minerar resgatar ou !minerar cancelar.');return true}
  const running=await deps.status(db,sender)
  if(running){
    clearFlow?.()
    await reply(running.ready?`⛏️ *EXPEDIÇÃO PRONTA!*\n⛏️ ${miningQuote(running.pickaxe_id).name}\n🎁 Use *!minerar resgatar* para receber os prêmios.`
      :`⛏️ *MINERAÇÃO EM ANDAMENTO*\n⛏️ ${miningQuote(running.pickaxe_id).name}\n⏳ Falta: ${time(running.remainingSeconds)}${running.progress?'\n💎 Pedras encontradas:\n'+stonesText(running.progress.stones)+'\n💰 Acumulado: R$ '+money(running.progress.cash)+' • '+money(running.progress.xp)+' XP base':''}\n🚪 Use !minerar cancelar para encerrar. Sessões novas pagam os ciclos completos.`)
    return true
  }
  if(action==='status'||action==='ajuda'||!setFlow){
    const owned=await own()
    await reply('⛏️ *MINERAÇÃO DA TORRE*\n⏱️ 30min ou 1h a 12h conforme resistência\n💎 Sorteio a cada 5min\n🛠️ Suas picaretas: '+(owned.length?owned.map(p=>label(p)).join(', '):'nenhuma')+'\n\nUse *!minerar* para escolher ou *!picaretas* para ver a loja.')
    return true
  }
  return await openPickaxeMenu({db,sender,requestKey:keyFor({sender,chat,messageId,cmd}),reply,setFlow,clearFlow,deps})
}
