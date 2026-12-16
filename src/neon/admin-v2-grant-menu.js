import {randomUUID} from 'node:crypto'
import {adminName,adminNumber} from './admin-v2-pets.js'

export const ADMIN_GRANT_PAGE=8
const ttl=5*60*1000
const normalize=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
export function grantCatalogPage(items,query='',page=0){
 const q=normalize(query)
 const filtered=items.filter(i=>normalize(i.name).includes(q)||normalize(i.id).includes(q))
 const pages=Math.max(1,Math.ceil(filtered.length/ADMIN_GRANT_PAGE))
 const current=Math.min(Math.max(0,Number.isSafeInteger(page)?page:0),pages-1)
 return {rows:filtered.slice(current*ADMIN_GRANT_PAGE,(current+1)*ADMIN_GRANT_PAGE),page:current,pages,total:filtered.length}
}
export function createV2AdminGrantMenu({ctx,getPlayer,catalog,grant,setFlow,clearFlow,reply,back}){
 const guard=()=>{if(!ctx.isOwner||ctx.isGroup!==false)throw Error('Abra !admin no privado do bot.')}
 const open=async(target,query='',page=0)=>{
  guard()
  const player=await getPlayer(ctx,target)
  const result=grantCatalogPage(await catalog(),query,page)
  setFlow('admin_v2_grant_select',{target:player.jid,query,page:result.page,ids:result.rows.map(i=>i.id)},ttl)
  const lines=result.rows.map((i,n)=>(n+1)+'. '+adminName(i.name)+' • '+i.category)
  await reply('🎁 *CATÁLOGO ADMIN V2*\n👤 '+adminName(player.push_name)+'\nPágina '+(result.page+1)+'/'+result.pages+' • '+result.total+' itens\n\n'+(lines.join('\n')||'Nenhum item encontrado.')+'\n\nDigite *buscar pergaminho* (ou outro nome).\n*lista* — limpar busca\n*proxima* / *anterior* — páginas\n9 — Voltar\n0 — Sair')
  return true
 }
 const handle=async(flow,input)=>{
  guard()
  const d=flow.data||{}
  if(input==='0'){clearFlow();await reply('✅ Administração encerrada.');return true}
  if(flow.stage==='admin_v2_grant_select'){
   if(input==='9'){await back();return true}
   if(input==='lista')return open(d.target)
   if(input==='proxima'||input==='próxima')return open(d.target,d.query,d.page+1)
   if(input==='anterior')return open(d.target,d.query,d.page-1)
   const search=input.match(/^buscar\s+(.{1,100})$/u)
   if(search)return open(d.target,search[1],0)
   const n=adminNumber(input,ADMIN_GRANT_PAGE),id=n&&d.ids?.[n-1]
   if(!id){await reply('Escolha um número da página ou digite *buscar nome*.');return true}
   const item=(await catalog()).find(i=>i.id===id)
   if(!item)return open(d.target,d.query,d.page)
   const p=await getPlayer(ctx,d.target)
   setFlow('admin_v2_grant_qty',{target:p.jid,itemId:id,query:d.query,page:d.page},ttl)
   await reply('🎁 *'+adminName(item.name)+'*\n👤 '+adminName(p.push_name)+'\nDigite a quantidade (1 a 999).\n*voltar* — catálogo\n0 — Sair')
   return true
  }
  if(flow.stage==='admin_v2_grant_qty'){
   if(input==='voltar')return open(d.target,d.query,d.page)
   const qty=adminNumber(input,999)
   if(!qty){await reply('Digite um inteiro de 1 a 999 ou *voltar*.');return true}
   const p=await getPlayer(ctx,d.target),item=(await catalog()).find(i=>i.id===d.itemId)
   if(!item)return open(d.target,d.query,d.page)
   setFlow('admin_v2_grant_confirm',{...d,qty,requestKey:randomUUID()},ttl)
   await reply('⚠️ *CONFIRMAR CONCESSÃO*\n👤 '+adminName(p.push_name)+'\n🎁 '+adminName(item.name)+' ×'+qty+'\n\n1 — Confirmar\n2 — Cancelar')
   return true
  }
  if(flow.stage==='admin_v2_grant_confirm'){
   if(input==='2')return open(d.target,d.query,d.page)
   if(input!=='1'){await reply('Escolha 1 para confirmar ou 2 para cancelar.');return true}
   const p=await getPlayer(ctx,d.target)
   const result=await grant(ctx,p.jid,d.itemId,d.qty,d.requestKey)
   clearFlow()
   await reply('✅ Item '+(result.replayed?'já entregue':'entregue')+': *'+adminName(result.item.name)+' ×'+result.qty+'*\n👤 '+adminName(p.push_name)+'\n📦 Saldo após entrega: *'+result.total+'*.')
   return true
  }
  clearFlow()
  return true
 }
 return {open,handle}
}
