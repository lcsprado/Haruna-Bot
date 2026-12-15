import {randomUUID} from 'node:crypto'
import {adminName,adminNumber,adminPetSelection,ADMIN_ROSTER_PAGE,ADMIN_PET_PAGE} from './admin-v2-pets.js'

export function createAdminV2Menu({ops,ctx,setFlow,clearFlow,reply,mainMenu}){
 const set=(stage,data)=>setFlow(stage,data,300000)
 const roster=async(offset=0)=>{
  const r=await ops.roster(ctx,offset)
  set('admin_v2_roster',{offset,ids:r.players.map(p=>p.jid),more:r.more})
  await reply('👑 *JOGADORES ALPHA V2 — GERAL*\n\n'+(r.players.map((p,i)=>(i+1)+'. '+adminName(p.push_name)+' — Nv. '+p.level+(p.jid===ctx.actor?' (você)':'')).join('\n')||'Nenhum jogador nesta página.')+'\n\nEscolha pelo número.'+(offset?'\nANT — página anterior':'')+(r.more?'\nPROX — próxima página':'')+'\nVOLTAR — menu principal\n0 — Sair')
 }
 const player=async(target)=>{
  const p=await ops.getPlayer(ctx,target)
  set('admin_players',{target:p.jid})
  await reply('👤 *ADMIN — '+adminName(p.push_name)+' (Nv. '+p.level+')*\n\n1️⃣ Adicionar saldo\n2️⃣ Remover saldo\n3️⃣ Adicionar EXP\n4️⃣ Alterar nível do personagem\n5️⃣ Curar jogador\n6️⃣ Dar item\n7️⃣ Resetar / ajustar jogador\n8️⃣ Gerenciar pets\n9️⃣ Voltar à lista\n🔟 Missões diárias\n11 — Consultar inventário\n12 — Histórico administrativo\n0️⃣ Sair')
 }
 const pet=async(target)=>{
  const p=await ops.getPlayer(ctx,target)
  set('admin_v2_pet_action',{target})
  await reply('🐾 *PETS — '+adminName(p.push_name)+'*\n\n1️⃣ Alterar nível (1–100)\n2️⃣ Adicionar XP\n3️⃣ Restaurar HP e energia\n4️⃣ Conceder pet de Raid'+(target===ctx.actor?'\n5️⃣ Autorizar invocação Web única — Quimera Rubra':'')+'\n9️⃣ Voltar\n0️⃣ Sair')
 }
 const list=async(target,action,offset=0)=>{
  const all=action==='grant'?await ops.grantChoices(ctx,target):await ops.readPets(ctx,target)
  const page=all.slice(offset,offset+ADMIN_PET_PAGE)
  set('admin_v2_pet_select',{target,action,offset,ids:page.map(p=>action==='grant'?p.species:Number(p.id)),allIds:action==='grant'?[]:all.map(p=>Number(p.id)),more:all.length>offset+ADMIN_PET_PAGE})
  await reply('🐾 *SELECIONE '+(action==='grant'?'UM PET PARA CONCEDER':'OS PETS')+'*\n\n'+(page.map((p,i)=>(i+1)+'. '+adminName(p.name)+(action==='grant'?' — Raid '+p.raidLevel:' — Nv. '+p.level+(p.away?' 🔒 expedição':'')+(p.active?' ⭐ ativo':''))).join('\n')||'Nenhum pet disponível.')+'\n\n'+(action==='grant'?'Escolha um número.':'Envie um ou vários números (ex.: 1 2 3).\nTODOS — coleção inteira ('+all.length+' pets)\nPAGINA — somente esta página ('+page.length+' pets)')+(offset?'\nANT — página anterior':'')+(all.length>offset+ADMIN_PET_PAGE?'\nPROX — próxima página':'')+'\nVOLTAR — ações de pets\n0 — Sair')
 }
 const confirm=async(target,action,ids,value)=>{
  const p=await ops.getPlayer(ctx,target)
  const expected=await ops.preview(ctx,target,action,ids,value)
  set('admin_v2_pet_confirm',{target,action,ids,value,expected,key:randomUUID()})
  const lines=expected.map(x=>x.next?x.name+': Nv. '+x.level+' → '+x.next.level+' | XP '+x.xp+' → '+x.next.xp+' | HP '+x.hp+' → '+x.next.hp+' | Energia '+x.energy+' → '+x.next.energy:x.name+' — novo pet Nv. '+x.level)
  await reply('⚠️ *CONFIRMAR AJUSTE DE PETS*\nJogador: *'+adminName(p.push_name)+'*\nPets selecionados: '+expected.length+'\n\n'+lines.join('\n')+'\n\n1️⃣ Confirmar\n2️⃣ Cancelar')
 }
 const missions=async(target)=>{
  const r=await ops.missions(ctx,target)
  const eligible=r.rows.filter(m=>!m.claimed&&m.progress<m.target)
  set('admin_v2_mission_select',{target,today:r.today,eligible})
  await reply('📋 *MISSÕES — '+r.today+'*\n'+r.rows.map(m=>adminName(m.title)+' — '+m.progress+'/'+m.target+(m.claimed?' (resgatada)':'')).join('\n')+'\n\n*Disponíveis para ajuste:*\n'+(eligible.map((m,i)=>(i+1)+'. '+adminName(m.title)).join('\n')||'Nenhuma missão incompleta.')+'\nVOLTAR — jogador')
 }
 const inventory=async(target,offset=0)=>{
  const r=await ops.inventory(ctx,target,offset)
  set('admin_v2_inventory',{target,offset,more:r.more})
  await reply('🎒 *INVENTÁRIO*\n'+(r.rows.map(x=>adminName(x.name)+' — '+x.quantity).join('\n')||'Sem itens.')+(offset?'\nANT — anterior':'')+(r.more?'\nPROX — próxima':'')+'\nVOLTAR — jogador')
 }
 const audit=async(target)=>{
  const rows=await ops.audit(ctx,target)
  set('admin_v2_audit',{target})
  await reply('📜 *HISTÓRICO ADMINISTRATIVO*\n'+(rows.map(x=>adminName(x.type)+' • '+Number(x.amount||0)+' • '+String(x.created_at)).join('\n')||'Sem registros.')+'\nVOLTAR — jogador')
 }
 const handle=async(flow,input)=>{
  if(!ctx.isOwner||ctx.isGroup!==false){clearFlow();await reply('⛔ Abra !admin no privado do bot.');return true}
  try{
   const {target,action,offset,ids,more}=flow.data
   if(flow.stage==='admin_v2_roster'){
    if(input==='voltar')return await mainMenu(),true
    if(input==='ant'&&offset>0)return await roster(Math.max(0,offset-ADMIN_ROSTER_PAGE)),true
    if(input==='prox'&&more)return await roster(offset+ADMIN_ROSTER_PAGE),true
    const n=adminNumber(input,ids.length)
    if(!n){await reply('Escolha um número da lista.');return true}
    return await player(ids[n-1]),true
   }
   if(flow.stage==='admin_v2_mission_select'){
    if(input==='voltar')return await player(target),true
    const n=adminNumber(input,flow.data.eligible.length)
    if(!n){await reply('Escolha uma missão incompleta ou VOLTAR.');return true}
    const expected={...flow.data.eligible[n-1],today:flow.data.today}
    set('admin_v2_mission_confirm',{target,expected,key:randomUUID()})
    await reply('⚠️ *CONFIRMAR AJUSTE ADMINISTRATIVO*\n'+adminName(expected.title)+' — '+expected.progress+'/'+expected.target+' → '+expected.target+'/'+expected.target+'\nNão credita prêmios diretamente. O jogador deve resgatar normalmente.\n1️⃣ Confirmar\n2️⃣ Cancelar')
    return true
   }
   if(flow.stage==='admin_v2_mission_confirm'){
    if(input==='2')return await missions(target),true
    if(input!=='1'){await reply('Escolha 1 Confirmar ou 2 Cancelar.');return true}
    const r=await ops.completeMission(ctx,target,flow.data.expected,flow.data.key)
    clearFlow()
    await reply('✅ Ajuste administrativo registrado: '+r.before+' → '+r.after+'. O jogador pode resgatar pelo comando normal.')
    return true
   }
   if(flow.stage==='admin_v2_inventory'){
    if(input==='voltar')return await player(target),true
    if(input==='ant'&&offset>0)return await inventory(target,Math.max(0,offset-15)),true
    if(input==='prox'&&more)return await inventory(target,offset+15),true
    await reply('Use ANT, PROX ou VOLTAR.');return true
   }
   if(flow.stage==='admin_v2_audit')return await player(target),true
   if(flow.stage==='admin_v2_pet_action'){
    if(input==='9')return await player(target),true
    if(input==='5'&&target===ctx.actor){set('admin_v2_web_summon_confirm',{target});await reply('⚠️ *AUTORIZAR INVOCAÇÃO ADMINISTRATIVA*\nQuimera Rubra • Raid 60 • somente Web • uso único.\nCusto na invocação: 100 fragmentos.\n1️⃣ Confirmar\n2️⃣ Cancelar');return true}
    const a={1:'level',2:'xp',3:'restore',4:'grant'}[input]
    if(!a){await reply('Escolha 1, 2, 3 ou 4.');return true}
    return await list(target,a),true
   }
   if(flow.stage==='admin_v2_web_summon_confirm'){
    if(input==='2')return await pet(target),true
    if(input!=='1'){await reply('Escolha 1 Confirmar ou 2 Cancelar.');return true}
    const r=await ops.authorizeWebSummon(ctx,target)
    clearFlow()
    await reply(r.state==='pending'?'✅ Autorização administrativa ativa. Use uma invocação no altar Raid 60 pelo Web.':'⚠️ Autorização já consumida ou indisponível. Não foi reativada.')
    return true
   }
   if(flow.stage==='admin_v2_pet_select'){
    if(input==='voltar')return await pet(target),true
    if(input==='ant'&&offset>0)return await list(target,action,Math.max(0,offset-ADMIN_PET_PAGE)),true
    if(input==='prox'&&more)return await list(target,action,offset+ADMIN_PET_PAGE),true
    if(action==='grant'){
     const n=adminNumber(input,ids.length)
     if(!n){await reply('Escolha um pet pelo número.');return true}
     return await confirm(target,action,[],ids[n-1]),true
    }
    const isAll=input==='todos'
    if(isAll&&!Array.isArray(flow.data.allIds)){await reply('Abra !admin novamente para selecionar a coleção inteira.');return true}
    const selected=isAll?adminPetSelection('todos',flow.data.allIds):adminPetSelection(['pagina','página'].includes(input)?'todos':input,ids)
    if(!selected){await reply('Selecione pelo número, TODOS ou PAGINA.');return true}
    if(selected.length>100){await reply('Limite de 100 pets por ajuste. Selecione por página.');return true}
    if(action==='restore')return await confirm(target,action,selected,null),true
    set('admin_v2_pet_value',{target,action,ids:selected})
    await reply(action==='level'?'Digite o nível desejado (1 a 100).':'Digite o XP a adicionar (1 a 9900).')
    return true
   }
   if(flow.stage==='admin_v2_pet_value'){
    const n=adminNumber(input,action==='level'?100:9900)
    if(!n){await reply('Valor inválido.');return true}
    return await confirm(target,action,ids,n),true
   }
   if(flow.stage==='admin_v2_pet_confirm'){
    if(input==='2')return await pet(target),true
    if(input!=='1'){await reply('Escolha 1 Confirmar ou 2 Cancelar.');return true}
    const {value,expected,key}=flow.data
    const r=await ops.apply(ctx,target,action,ids,value,expected,key)
    clearFlow()
    await reply('✅ *AJUSTE ADMINISTRATIVO CONCLUÍDO*\n\n'+r.changes.map(x=>x.name+' — Nv. '+x.level+' • XP '+x.xp).join('\n')+'\nRegistro administrativo salvo.')
    return await pet(target),true
   }
   return false
  }catch(e){
   clearFlow()
   await reply('❌ '+String(e?.message||'Ajuste indisponível.')+'\nAbra !admin novamente.')
   return true
  }
 }
 return {roster,player,pet,missions,inventory,audit,handle}
}
