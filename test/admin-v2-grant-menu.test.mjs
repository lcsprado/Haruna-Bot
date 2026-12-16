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

test('PostgreSQL isolado: pergaminho fora da loja, concessão concorrente única e isolamento',{skip:process.env.ALPHA_WEB_SUMMON_PG_TEST!=='1'},async()=>{
 const url=new URL(process.env.DATABASE_URL)
 assert.equal(url.hostname,'127.0.0.1')
 assert.equal(url.pathname,'/alpha_web_summon_ci')
 assert.equal(url.username,'alpha_ci')
 const {Pool}=await import('pg')
 const {randomUUID}=await import('node:crypto')
 const {assertRebootItemAllowed}=await import('../src/neon/reboot-classes-policy.js')
 const db=new Pool({connectionString:url.toString(),options:'-c search_path=admin_grant_test'})
 const actor='10000000001@s.whatsapp.net',target='10000000002@s.whatsapp.net',other='10000000003@s.whatsapp.net',ctx={actor,isOwner:true,isGroup:false}
 const transaction=async fn=>{const c=await db.connect();try{await c.query('BEGIN');const result=await fn(c);await c.query('COMMIT');return result}catch(e){await c.query('ROLLBACK');throw e}finally{c.release()}}
 // Evaluate the exact two exported routines from db.js with an isolated connection,
 // without importing the live runtime and its environment-dependent pool.
 const src=readFileSync(new URL('../src/neon/db.js',import.meta.url),'utf8')
 const code=src.slice(src.indexOf('export async function getV2AdminGrantCatalog'),src.indexOf('const XP_ITEM_EFFECTS')).replaceAll('export async function','async function')
 const {getV2AdminGrantCatalog,ownerGrantV2Item}=new Function('db','transaction','classesOnlyRebootEnabled','assertRebootItemAllowed',code+'\nreturn {getV2AdminGrantCatalog,ownerGrantV2Item}')(db,transaction,()=>true,id=>assertRebootItemAllowed(id,{enabled:true}))
 try{
  await db.query('CREATE SCHEMA admin_grant_test')
  await db.query("CREATE TABLE users(jid text PRIMARY KEY,banned boolean);CREATE TABLE stats(jid text PRIMARY KEY,class_applied boolean);CREATE TABLE items(id text PRIMARY KEY,name text,category text,price int);CREATE TABLE inventories(jid text,item_id text,quantity int CHECK(quantity>0),PRIMARY KEY(jid,item_id));CREATE TABLE transactions(from_jid text,to_jid text,amount bigint,type text,note text)")
  await db.query('INSERT INTO users VALUES($1,false),($2,false),($3,false)',[actor,target,other])
  await db.query('INSERT INTO stats VALUES($1,true),($2,true),($3,true)',[actor,target,other])
  await db.query("INSERT INTO items VALUES($1,$2,'special',0),('pecados_teste','Legado','special',0),('raid_test','Arma Raid','weapon',0)",[scroll.id,scroll.name])
  const catalog=await getV2AdminGrantCatalog()
  assert.ok(catalog.some(i=>i.id===scroll.id))
  assert.ok(catalog.some(i=>i.id==='raid_test'))
  assert.ok(!catalog.some(i=>i.id==='pecados_teste'))
  const key=randomUUID()
  await assert.rejects(ownerGrantV2Item({...ctx,isOwner:false},target,scroll.id,1,key),/proprietário/)
  await assert.rejects(ownerGrantV2Item({...ctx,isGroup:true},target,scroll.id,1,key),/privado/)
  await assert.rejects(ownerGrantV2Item(ctx,target,'pecados_teste',1,key),/indisponível/)
  await assert.rejects(ownerGrantV2Item(ctx,target,scroll.id,0,key),/inválida/)
  await assert.rejects(ownerGrantV2Item(ctx,'10000000004@s.whatsapp.net',scroll.id,1,key),/não encontrado/)
  const results=await Promise.all([ownerGrantV2Item(ctx,target,scroll.id,1,key),ownerGrantV2Item(ctx,target,scroll.id,1,key)])
  assert.equal(results.filter(x=>x.replayed).length,1)
  assert.deepEqual((await db.query('SELECT jid,item_id,quantity FROM inventories')).rows,[{jid:target,item_id:scroll.id,quantity:1}])
  assert.equal((await db.query('SELECT count(*)::int n FROM transactions')).rows[0].n,1)
  await assert.rejects(ownerGrantV2Item(ctx,target,scroll.id,2,key),/divergente/)
  await db.query("ALTER TABLE transactions ADD CONSTRAINT reject_test CHECK(type<>'admin_item_grant') NOT VALID")
  await assert.rejects(ownerGrantV2Item(ctx,target,scroll.id,1,randomUUID()))
  assert.equal((await db.query('SELECT quantity FROM inventories WHERE jid=$1',[target])).rows[0].quantity,1)
 }finally{await db.end()}
})
