import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {grantCatalogPage,createV2AdminGrantMenu} from '../src/neon/admin-v2-grant-menu.js'
const scroll={id:'pergaminho_reclassificacao',name:'Pergaminho de Reclassificação',category:'special'}
const items=[...Array.from({length:18},(_,i)=>({id:'item_'+i,name:'Item '+i,category:'armor'})),scroll]
test('página não conflita com 9 e busca sem acento encontra pergaminho',()=>{
 assert.equal(grantCatalogPage(items).rows.length,8)
 assert.equal(grantCatalogPage(items,'',1).rows.length,8)
 assert.equal(grantCatalogPage(items,'',2).rows.length,3)
 assert.deepEqual(grantCatalogPage(items,'reclassificacao').rows,[scroll])
 assert.deepEqual(grantCatalogPage(items,'pergaminho_reclassificacao').rows,[scroll])
 assert.equal(grantCatalogPage(items,'ausente').total,0)
})
function harness(ctx={isOwner:true,isGroup:false}){
 let flow=null,backCount=0
 const calls=[],messages=[]
 const menu=createV2AdminGrantMenu({ctx,getPlayer:async(_,jid)=>({jid,push_name:'Jogador teste'}),catalog:async()=>items,grant:async(...args)=>{calls.push(args);return {item:scroll,qty:args[3],total:1}},setFlow:(stage,data)=>{flow={stage,data}},clearFlow:()=>{flow=null},reply:async s=>messages.push(s),back:async()=>{backCount++}})
 return {menu,calls,messages,flow:()=>flow,backCount:()=>backCount,send:input=>menu.handle(flow,input)}
}
test('concessão exige seleção, quantidade válida e confirmação; recibo identifica item',async()=>{
 const h=harness()
 await h.menu.open('test-player')
 await h.send('buscar reclassificacao')
 assert.deepEqual(h.flow().data.ids,[scroll.id])
 await h.send('1')
 await h.send('1x')
 assert.equal(h.flow().stage,'admin_v2_grant_qty')
 await h.send('1000')
 assert.equal(h.calls.length,0)
 await h.send('1')
 assert.equal(h.flow().stage,'admin_v2_grant_confirm')
 assert.match(h.messages.at(-1),/Pergaminho de Reclassificação ×1/)
 assert.match(h.messages.at(-1),/Jogador teste/)
 assert.equal(h.calls.length,0)
 await h.send('1')
 assert.equal(h.calls.length,1)
 assert.equal(h.calls[0][1],'test-player')
 assert.equal(h.calls[0][2],scroll.id)
 assert.equal(h.calls[0][3],1)
 assert.match(h.calls[0][4],/^[0-9a-f-]{36}$/)
 assert.equal(h.flow(),null)
})
test('cancelar não concede, 9 volta na lista e 9 é quantidade válida',async()=>{
 const h=harness()
 await h.menu.open('test-player')
 await h.send('9')
 assert.equal(h.backCount(),1)
 await h.menu.open('test-player','pergaminho')
 await h.send('1')
 await h.send('9')
 assert.equal(h.flow().data.qty,9)
 await h.send('2')
 assert.equal(h.calls.length,0)
 assert.equal(h.flow().stage,'admin_v2_grant_select')
 await h.send('0')
 assert.equal(h.flow(),null)
})
test('nega grupo e não proprietário antes de consultar ou conceder',async()=>{
 for(const ctx of [{isOwner:false,isGroup:false},{isOwner:true,isGroup:true}]){
  const h=harness(ctx)
  await assert.rejects(h.menu.open('test-player'),/privado/)
  await assert.rejects(h.menu.handle({stage:'admin_v2_grant_confirm',data:{}},'1'),/privado/)
  assert.equal(h.calls.length,0)
 }
})
test('integração mantém catálogo da loja independente e valida autorização e recibo',()=>{
 const db=readFileSync(new URL('../src/neon/db.js',import.meta.url),'utf8')
 const bot=readFileSync(new URL('../src/neon/index.js',import.meta.url),'utf8')
 const fn=db.slice(db.indexOf('export async function ownerGrantV2Item'),db.indexOf('const XP_ITEM_EFFECTS'))
 assert.match(fn,/assertRebootItemAllowed\(itemId\)/)
 assert.match(fn,/FOR UPDATE OF u/)
 assert.match(fn,/starts_with\(note,\$2\)/)
 assert.match(fn,/ON CONFLICT\(jid,item_id\)/)
 assert.match(fn,/admin_item_grant/)
 assert.match(bot,/return adminV2GrantMenu\.open\(target\)/)
 assert.match(bot,/return await adminV2GrantMenu\.handle\(flow,input\)/)
 assert.match(db,/WHERE price > 0/)
})
