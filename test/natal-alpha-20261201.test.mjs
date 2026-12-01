import {getWebEventCenter} from '../src/neon/web-event-center.js'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {applyV2OwnerEvent,applyV2PetXpEvent} from '../src/neon/reboot-pet-xp-event.js'
import {raidLoteReward,raidLoteRelativeXp} from '../src/neon/raid-lote-policy.js'
import {formatNatalMenu,formatNatalHourglasses,natalProductFromCode,handleNatalCommand} from '../src/neon/natal-alpha-menu.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {NATAL_START,NATAL_END,NATAL_PRODUCTS,NATAL_GROUP_LIMITS,natalDay,natalPhase,natalStars,natalPurchasePlan,natalActivationPlan,natalActiveEffects,natalRuntimeEnabled,initNatalStore,natalTransaction,awardNatalStars,buyNatalProduct,activateNatalProduct,readNatalStatus,natalMultiplier,natalIntervals,natalLinearBonus,readNatalIntervals} from '../src/neon/natal-alpha.js'
const now=NATAL_START+3600000
test('Natal Alpha: calendário BRT, teto teórico, regras aprovadas',()=>{
 assert.equal(natalPhase(NATAL_START-1),'before')
 assert.equal(natalDay(NATAL_START),'2026-12-01')
 assert.equal(natalDay(NATAL_END-1),'2026-12-24')
 assert.equal(natalPhase(NATAL_END),'reserved')
 assert.equal((NATAL_END-NATAL_START)/86400000*20,480)
 assert.deepEqual(NATAL_GROUP_LIMITS,{silver:4,gold:2,supreme:1,stone:4,box:5,potion:3})
 assert.equal(natalRuntimeEnabled({ALPHA_REBOOT_MODE:'classes_only'}),false)
 assert.equal(natalRuntimeEnabled({ALPHA_REBOOT_MODE:'classes_only',ALPHA_NATAL_2026:'enabled'}),true)
})
test('fontes de estrelas: só conclusões elegíveis, sem lote',()=>{
 assert.equal(natalStars('daily',{completed:true}),5)
 assert.equal(natalStars('raid',{completed:true,level:30,won:true,manual:true}),2)
 assert.equal(natalStars('raid',{completed:true,level:50,won:true,manual:true}),4)
 for(const d of [{level:60,won:true,manual:false},{level:60,won:false,manual:true},{level:25,won:true,manual:true}]){
  assert.equal(natalStars('raid',{...d,completed:true}),0)
 }
 assert.equal(natalStars('mining',{completed:true,seconds:3599}),0)
 assert.equal(natalStars('mining',{completed:true,seconds:3600}),2)
 assert.equal(natalStars('weeklyBoss',{completed:true,won:true}),10)
 assert.equal(natalStars('weeklyBoss',{completed:true,won:false}),0)
})
test('limites compartilhados, famílias de pedra, saldo, catálogo e duração',()=>{
 assert.equal(natalPurchasePlan('silver_xp',{balance:35}).balanceAfter,0)
 assert.equal(NATAL_PRODUCTS.gold_sorte.minutes,120)
 assert.equal(NATAL_PRODUCTS.gold_sorte.price,70)
 assert.deepEqual(NATAL_PRODUCTS.supreme.effects,['xp','pet','sorte'])
 assert.throws(()=>natalPurchasePlan('silver_xp',{balance:480,purchases:{silver_pet:3,silver_sorte:1}}),/Limite/)
 assert.throws(()=>natalPurchasePlan('gold_pet',{balance:480,purchases:{gold_xp:1,gold_dinheiro:1}}),/Limite/)
 assert.throws(()=>natalPurchasePlan('stone_forca',{balance:480,purchases:{stone_forca:2}}),/Limite/)
 assert.throws(()=>natalPurchasePlan('stone_furia',{balance:480,purchases:{stone_forca:2,stone_fortaleza:2}}),/Limite/)
 assert.throws(()=>natalPurchasePlan('supreme',{balance:99}),/insuficientes/)
 assert.throws(()=>natalPurchasePlan('stone_potencia',{balance:480,available:false}),/indisponível/)
 const a=natalActivationPlan('supreme',[],now)
 assert.equal(a.endsAt-now,3600000)
 assert.throws(()=>natalActivationPlan('gold_xp',[a],now),/ativo/)
 assert.throws(()=>natalActivationPlan('supreme',[],now,true),/ativo/)
 assert.doesNotThrow(()=>natalActivationPlan('gold_dinheiro',[a],now))
 assert.equal(natalActiveEffects([a],a.endsAt).size,0)
})
test('PostgreSQL isolado: concorrência, idempotência, saldo, persistência e virada de loja',{skip:process.env.ALPHA_NATAL_TEST_PG!=='1'},async()=>{
 const url=new URL(process.env.DATABASE_URL)
 assert.equal(url.hostname,'127.0.0.1')
 assert.equal(url.pathname,'/alpha_natal_test')
 const {Pool}=await import('pg')
 const db=new Pool({connectionString:url.toString(),max:8})
 const jid='10000000001@s.whatsapp.net',other='10000000002@s.whatsapp.net'
 const tx=fn=>natalTransaction(db,fn)
 const opts={enabled:true,now}
 try{
  await db.query(`CREATE TABLE users(jid text PRIMARY KEY,banned boolean DEFAULT false);
   CREATE TABLE stats(jid text PRIMARY KEY REFERENCES users(jid),class_applied boolean);
   CREATE TABLE items(id text PRIMARY KEY);
   CREATE TABLE inventories(jid text REFERENCES users(jid),item_id text REFERENCES items(id),quantity integer CHECK(quantity>=0),PRIMARY KEY(jid,item_id));
   CREATE TABLE alpha_xp_boosts(jid text PRIMARY KEY,expires_at bigint,bonus_remaining integer);
  `)
  await db.query("INSERT INTO users(jid) VALUES($1),($2)",[jid,other])
  await db.query("INSERT INTO stats VALUES($1,true),($2,true)",[jid,other])
  await db.query("INSERT INTO items VALUES('caixa_epica'),('pocao_pet_full'),('pedra_forca_epica_alpha')")
  await initNatalStore(db)
  const earn=(key,date=now)=>tx(c=>awardNatalStars(c,jid,key,'weeklyBoss',{completed:true,won:true},{enabled:true,now:date}))
  const credits=await Promise.all(Array.from({length:10},(_,i)=>earn('boss:'+i)))
  assert.equal(credits.reduce((a,b)=>a+b,0),20)
  assert.equal(await earn('boss:1',now+86400000),0)
  for(let i=1;i<24;i++){
   await earn('day:'+i+':1',now+i*86400000)
   await earn('day:'+i+':2',now+i*86400000)
  }
  const last=now+23*86400000
  assert.equal((await readNatalStatus(db,jid,{now:last})).stars,480)
  const buy=(id,key,date=last)=>tx(c=>buyNatalProduct(c,jid,id,key,{enabled:true,now:date}))
  const receipts=await Promise.all([buy('silver_xp','buy:1'),buy('silver_xp','buy:1')])
  assert.deepEqual(receipts[0],receipts[1])
  await buy('silver_pet','buy:2')
  await buy('silver_sorte','buy:3')
  await buy('silver_dinheiro','buy:4')
  await assert.rejects(buy('silver_xp','buy:5'),/Limite/)
  await buy('supreme','buy:6')
  await buy('stone_forca','buy:7')
  await buy('potion','buy:8')
  await assert.rejects(buy('stone_potencia','buy:9'),/indisponível/)
  assert.equal((await db.query("SELECT quantity FROM inventories WHERE jid=$1 AND item_id='pocao_pet_full'",[jid])).rows[0].quantity,10)
  const status=await readNatalStatus(db,jid,{now:last})
  assert.equal(status.stars,185)
  assert.equal(status.holdings.silver_xp,1)
  assert.ok(!status.products.some(x=>x.id==='stone_potencia'))
  assert.equal((await readNatalStatus(db,other,{now:last})).stars,0)
  // As pedras percentuais só aparecem após cadastro efetivo do catálogo.
  await db.query("INSERT INTO items VALUES('pedra_potencia_epica_alpha'),('pedra_protecao_epica_alpha')")
  for(let i=0;i<4;i++)for(let k=0;k<2;k++)await tx(c=>awardNatalStars(c,other,'stones:'+i+':'+k,'weeklyBoss',{completed:true,won:true},{enabled:true,now:now+i*86400000}))
  assert.ok((await readNatalStatus(db,other,{now:last})).products.some(p=>p.id==='stone_potencia'))
  for(const id of ['stone_potencia','stone_protecao'])await tx(c=>buyNatalProduct(c,other,id,'stone:'+id,{enabled:true,now:last}))
  assert.equal((await readNatalStatus(db,other,{now:last})).stars,0)
  assert.equal((await db.query("SELECT SUM(quantity)::int AS qty FROM inventories WHERE jid=$1 AND item_id IN ('pedra_potencia_epica_alpha','pedra_protecao_epica_alpha')",[other])).rows[0].qty,2)
  await assert.rejects(buy('box','buy:10',NATAL_END),/fechada/)
  const activate=(id,key,date=NATAL_END)=>tx(c=>activateNatalProduct(c,jid,id,key,{enabled:true,now:date}))
  const act=await Promise.all([activate('supreme','act:1'),activate('supreme','act:1')])
  assert.deepEqual(act[0],act[1])
  await assert.rejects(activate('silver_xp','act:2'),/ativo/)
  await activate('silver_dinheiro','act:3')
  assert.equal(await natalMultiplier(db,jid,'xp',{enabled:true,now:NATAL_END+100}),2)
  assert.equal(await natalMultiplier(db,jid,'dinheiro',{enabled:true,now:NATAL_END+100}),2)
  assert.equal(await natalMultiplier(db,jid,'xp',{enabled:true,now:NATAL_END+3600000}),1)
  assert.equal((await readNatalStatus(db,jid,{now:NATAL_END})).stars,185)
  assert.equal((await readNatalStatus(db,jid,{now:NATAL_END})).phase,'reserved')
  const start=NATAL_END/1000-1800,end=NATAL_END/1000+5400
  await db.query("INSERT INTO alpha_xp_boosts VALUES($1,$2,1000)",[jid,NATAL_END/1000+7200])
  await assert.rejects(activate('silver_xp','act:4',NATAL_END+3600000),/ativo/)
  assert.equal((await readNatalStatus(db,jid,{now:NATAL_END+3600000})).holdings.silver_xp,1)
  await db.query("DELETE FROM alpha_xp_boosts WHERE jid=$1",[jid])
  await activate('silver_xp','act:4',NATAL_END+3600000)
  const windows=await readNatalIntervals(db,jid,'xp',start,end,{enabled:true})
  assert.deepEqual(windows,[{from:1800,to:7200,seconds:5400}])
  assert.equal(await readNatalIntervals(db,other,'xp',start,end,{enabled:true}).then(x=>x.length),0)
  assert.equal(await readNatalIntervals(db,jid,'xp',start,end,{enabled:false}).then(x=>x.length),0)
 }finally{await db.end()}
})

test('WhatsApp: código permanece estável se pedra não estiver cadastrada e catálogo for serializado',()=>{
 const products=JSON.parse(JSON.stringify(Object.values(NATAL_PRODUCTS))).filter(p=>p.id!=='stone_potencia')
 const s={phase:'first',stars:100,earnedToday:5,dailyLimit:20,products,purchases:{},limits:NATAL_GROUP_LIMITS,holdings:{},activations:[]}
 const menu=formatNatalMenu(s,now)
 const boxCode=Object.keys(NATAL_PRODUCTS).indexOf('box')+1
 assert.ok(menu.includes('*'+boxCode+'.* Caixa Épica'))
 assert.equal(natalProductFromCode(String(boxCode)).id,'box')
 assert.equal(natalProductFromCode('0'),undefined)
 assert.equal(natalProductFromCode('1.5'),undefined)
 assert.ok(formatNatalHourglasses(s,now).includes('Nenhuma disponível'))
 assert.ok(formatNatalMenu({...s,phase:'reserved'},now).includes('estrelas estão guardadas'))
})
test('WhatsApp: comando explícito, identidade e chave de mensagem; sem efeitos se desabilitado',async()=>{
 const calls=[],messages=[]
 const opts={db:{},jid:'10000000001@s.whatsapp.net',cmd:'natal',args:['comprar','1'],requestKey:'group:message',reply:async m=>messages.push(m),action:async(...args)=>{calls.push(args);return {name:'Ampulheta',spent:35,balance:65}},enabled:true}
 assert.equal(await handleNatalCommand({...opts,enabled:false}),true)
 assert.equal(calls.length,0)
 assert.equal(await handleNatalCommand({...opts,args:['comprar','0']}),true)
 assert.equal(calls.length,0)
 await assert.rejects(handleNatalCommand({...opts,requestKey:null}),/identificar/)
 assert.equal(await handleNatalCommand(opts),true)
 assert.deepEqual(calls[0],[opts.db,opts.jid,'buy','silver_xp','group:message'])
 assert.ok(messages.at(-1).includes('Compra concluída'))
 assert.equal(await handleNatalCommand({...opts,cmd:'ampulhetas',args:['usar',String(Object.keys(NATAL_PRODUCTS).indexOf('box')+1)]}),true)
 assert.equal(calls.length,1)
 assert.equal(await handleNatalCommand({...opts,cmd:'outro'}),false)
})

test('recompensa longa: somente período efetivo, não duplica intervalo global',()=>{
 const start=NATAL_START/1000,end=start+12*3600
 const a={id:'silver_xp',startsAt:(end-1800)*1000,endsAt:(end+1800)*1000}
 assert.deepEqual(natalIntervals([a],'xp',start,end),[{from:41400,to:43200,seconds:1800}])
 assert.equal(natalLinearBonus(12000,43200,natalIntervals([a],'xp',start,end)),500)
 assert.deepEqual(natalIntervals([a],'dinheiro',start,end),[])
 const global={from:40500,to:42300}
 assert.deepEqual(natalIntervals([a],'xp',start,end,global),[{from:40500,to:43200,seconds:2700}])
 assert.equal(natalLinearBonus(12000,43200,natalIntervals([a],'xp',start,end,global)),750)
 assert.deepEqual(natalIntervals([a],'xp',start,end-3600),[])
})

test('multiplicadores pessoais: maior bônus, sem consumir orçamento global desnecessariamente',async()=>{
 const previous={ALPHA_NATAL_2026:process.env.ALPHA_NATAL_2026,ALPHA_REBOOT_MODE:process.env.ALPHA_REBOOT_MODE}
 Object.assign(process.env,{ALPHA_NATAL_2026:'enabled',ALPHA_REBOOT_MODE:'classes_only'})
 let active=[{id:'supreme',startsAt:now-1000,endsAt:now+3600000},{id:'silver_dinheiro',startsAt:now-1000,endsAt:now+3600000}]
 let global=[],debits=[]
 const c={query:async(sql,args)=>{
  if(sql.includes('SELECT activations FROM natal_alpha_accounts'))return {rows:[{activations:active}]}
  if(sql.includes('FROM unnest'))return {rows:global}
  if(sql.startsWith('UPDATE trevo_settings')){debits.push(args);return {rows:[]}}
  if(sql.includes('WITH eligible AS'))return {rows:[]}
  throw Error('SQL inesperado: '+sql)
 }}
 const jid='10000000001@s.whatsapp.net',opts={now,enabled:true}
 try{
  assert.equal(await applyV2OwnerEvent(c,jid,['xp','raid'],1000,opts),2000)
  assert.equal(await applyV2OwnerEvent(c,jid,['pet','raid'],100,{...opts,pet:true,limit:30}),130)
  assert.equal(await applyV2PetXpEvent(c,jid,80,9800,opts),100)
  assert.equal(await applyV2OwnerEvent(c,jid,['dinheiro'],200,opts),400)
  assert.equal(1000+await applyV2OwnerEvent(c,jid,['dinheiro'],200,opts),1400)
  assert.equal(await applyV2OwnerEvent(c,jid,['sorte'],1,{...opts,roll:true}),2)
  assert.equal(await applyV2OwnerEvent(c,jid,['drop'],1,{...opts,roll:true}),1)
  assert.equal(await applyV2OwnerEvent(c,jid,['fragmentos'],100,opts),100)
  assert.equal(await applyV2OwnerEvent(c,jid,['xp'],1000,{...opts,natalEligible:false}),1000)
  global=[{key:'global',remaining:10000,multiplier:2}]
  assert.equal(await applyV2OwnerEvent(c,jid,['xp'],1000,opts),2000)
  assert.equal(debits.length,0)
  global=[{key:'global',remaining:10000,multiplier:3}]
  assert.equal(await applyV2OwnerEvent(c,jid,['xp'],1000,opts),3000)
  assert.deepEqual(debits,[['global',8000]])
  global=[];active=[]
  assert.equal(await applyV2OwnerEvent(c,jid,['xp'],1000,opts),1000)
 }finally{for(const [k,v] of Object.entries(previous)){if(v===undefined)delete process.env[k];else process.env[k]=v}}
})
test('Raidlote: ampulheta XP aplicada sobre recompensa já reduzida, fator relativo uma única vez',()=>{
 const base=raidLoteReward(1000,'playerXp')
 assert.equal(base,600)
 assert.deepEqual(raidLoteRelativeXp(base,base,4000),{base:240,bonus:240,total:480})
 assert.deepEqual(raidLoteRelativeXp(base,0,4000),{base:240,bonus:0,total:240})
 assert.equal(raidLoteReward(1000,'petXp'),600)
})

test('Web Natal: estado renderizado, saldo, estoque, limite compartilhado e virada de loja',()=>{
 const source=readFileSync(new URL('../web/app.js',import.meta.url),'utf8')
 const code=source.slice(source.indexOf('const natalPending=new Map();'),source.indexOf('function renderEvents(){'))
 const ui={token:'test',eventCenterLoading:false}
 const context={ui,esc:s=>String(s),num:String,pct:Number,Date:{now:()=>now},crypto:{randomUUID:()=> 'key'}}
 const render=runInNewContext(code+'\nrenderNatalCard',context)
 const s={phase:'first',stars:100,earnedToday:20,dailyLimit:20,products:Object.values(NATAL_PRODUCTS),limits:NATAL_GROUP_LIMITS,purchases:{silver_pet:3,silver_xp:1},holdings:{silver_xp:1},activations:[]}
 const html=render(s)
 assert.match(html,/Estrelas hoje: 20\/20/)
 assert.match(html,/data-natal-buy="silver_xp" disabled/)
 assert.match(html,/data-natal-buy="gold_xp" >/)
 assert.doesNotMatch(html,/data-natal-activate=/)
 ui.natalTab='bag'
 assert.match(render(s),/data-natal-activate="silver_xp" >/)
 assert.match(render({...s,activations:[{id:'supreme',startsAt:now-1,endsAt:now+60000}]}),/data-natal-activate="silver_xp" disabled/)
 const reserved=render({...s,phase:'reserved'})
 assert.doesNotMatch(reserved,/data-natal-buy=/)
 assert.match(reserved,/data-natal-activate="silver_xp"/)
 ui.natalTab='shop';assert.doesNotMatch(render({...s,phase:'reserved'}),/data-natal-buy=/)
 ui.natalTab='rules';assert.match(render(s),/Como ganhar estrelas/)
 assert.equal(render(null),'')
})
test('Web Natal: uma operação por vez, retry conserva chave e usa estado autoritativo',async()=>{
 const source=readFileSync(new URL('../web/app.js',import.meta.url),'utf8')
 const code=source.slice(source.indexOf('const natalPending=new Map();'),source.indexOf('function renderEvents(){'))
 const s={phase:'first',stars:100,products:[NATAL_PRODUCTS.silver_xp],holdings:{},purchases:{}}
 const ui={token:'test',eventCenter:{natal:s},eventCenterLoading:false}
 const requests=[],messages=[]
 let n=0,fail=true,release
 const context={ui,Date:{now:()=>now},crypto:{randomUUID:()=>String(++n)},confirm:()=>true,render:()=>{},sync:async()=>{},toast:m=>messages.push(m),api:async(path,options)=>{
  requests.push(JSON.parse(options.body))
  if(fail){await new Promise(r=>release=r);throw Error('rede')}
  return {result:{balance:65},natal:{...s,stars:65,holdings:{silver_xp:1},purchases:{silver_xp:1}}}
 }}
 const action=runInNewContext(code+'\nnatalWebAction',context)
 const first=action('buy','silver_xp')
 await action('buy','silver_xp')
 assert.equal(requests.length,1)
 release();await first
 assert.equal(ui.eventCenter.natal.stars,100)
 fail=false;await action('buy','silver_xp')
 assert.equal(requests.length,2)
 assert.equal(requests[0].requestKey,requests[1].requestKey)
 assert.equal(ui.eventCenter.natal.stars,65)
 assert.equal(ui.eventCenter.natal.holdings.silver_xp,1)
 await action('buy','silver_xp')
 assert.notEqual(requests[1].requestKey,requests[2].requestKey)
 assert.ok(messages.some(m=>m.includes('saldo ⭐ 65')))
})
test('API Natal: sessão obrigatória, flag, UUID e produto validados; sem identidade do corpo',async()=>{
 const source=readFileSync(new URL('../src/neon/web-api.js',import.meta.url),'utf8')
 const start=source.indexOf("if(req.method==='POST' && url.pathname==='/api/v1/me/natal')")
 const end=source.indexOf("if(req.method==='GET' && url.pathname==='/api/v1/me/avatar')",start)
 assert.ok(source.indexOf('const session=await authSession(req)')<start)
 assert.ok(source.indexOf('if(!session){')<start)
 const db={},session={jid:'authenticated'},calls=[],responses=[],headers=[]
 let enabled=true,body={action:'buy',id:'silver_xp',requestKey:'AAAAAAAA-AAAA-4AAA-8AAA-AAAAAAAAAAAA',jid:'attacker'}
 const context={db,session,NATAL_PRODUCTS,req:{method:'POST'},url:{pathname:'/api/v1/me/natal'},res:{setHeader:(...a)=>headers.push(a)},natalRuntimeEnabled:()=>enabled,enforceWebActionPolicy:async(s,name)=>calls.push(['policy',s.jid,name]),readJson:async()=>body,natalAction:async(...args)=>{calls.push(args);return {balance:65}},readNatalStatus:async(...args)=>{calls.push(args);return {stars:65}},json:(res,status,data)=>responses.push({status,data})}
 const run=runInNewContext('(async()=>{'+source.slice(start,end)+'})',context)
 enabled=false;await run();assert.equal(responses.at(-1).status,404);assert.equal(calls.length,0)
 enabled=true
 for(const invalid of [null,{...body,requestKey:'bad'},{...body,id:'constructor'},{...body,action:'activate',id:'box'}]){
  const saved=body;body=invalid;await run();assert.equal(responses.at(-1).status,400);body=saved
 }
 await run();assert.equal(responses.at(-1).status,200)
 assert.deepEqual(calls.at(-2),[db,'authenticated','buy','silver_xp','web:aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'])
 assert.deepEqual(calls.at(-1),[db,'authenticated'])
 assert.equal(responses.at(-1).data.natal.stars,65)
 assert.ok(headers.some(h=>h[0]==='cache-control'&&h[1]==='no-store'))
})

test('Central Web separa ativos, agenda, histórico e Natal sem exibir Bingo indisponível',()=>{
 const source=readFileSync(new URL('../web/app.js',import.meta.url),'utf8')
 const code=source.slice(source.indexOf('function renderBingoV2Card(){'),source.indexOf('function renderActivities(){'))
 const ui={eventTab:'active',eventCenter:{rebootV2:true,weeklyBoss:{startsAt:now+86400000,endsAt:now+2*86400000,hp:5000000,atk:180,cashPool:50000},ownerEvents:[{type:'xp',startsAt:now-1,endsAt:now+60000,multiplier:2,scope:'Raids'}],natal:{stars:100,earnedToday:5,dailyLimit:20,phase:'first',products:[],holdings:{},purchases:{}}},data:{events:{doubleReward:{startsAt:now-1,endsAt:now+60000}}},extras:{groupMission:{title:'MISSÃO LEGADA'}},bingoV2:{enabled:false,requiresApproval:true}}
 const context={ui,Date:{now:()=>now},currentGroup:()=>({}),eventCenterPhase:(s,e,n)=>n<s?'upcoming':n<e?'active':'finished',eventCenterCard:e=>'<article>'+e.title+'</article>',esc:String,num:String,pct:Number,money:String}
 const render=runInNewContext(code+'\nrenderEvents',context)
 const active=render()
 assert.match(active,/XP do jogador/)
 assert.match(active,/Abrir Natal/)
 assert.doesNotMatch(active,/Superboss 2.0|MISSÃO LEGADA|Em homologação|Evento de multiplicadores/)
 ui.eventTab='upcoming';assert.match(render(),/Superboss 2.0/)
 ui.eventTab='natal';assert.match(render(),/Loja natalina/)
 ui.eventTab='finished';assert.match(render(),/Nenhum evento encerrado/)
})

test('Central V2 consulta apenas chaves de bônus autorizadas, não expõe registros expirados ou privados',async()=>{
 const queries=[]
 const db={query:async(sql,args)=>{
  queries.push({sql,args})
  return {rows:[
   {key:'owner_event_v2:xp',value:{id:'active',startsAt:now-60000,endsAt:now+60000,multiplier:3,internal:'secret'}},
   {key:'owner_event_v2:pet',value:{startsAt:now+60000,endsAt:now+120000,multiplier:2}},
   {key:'owner_event_v2:dinheiro',value:{startsAt:now-120000,endsAt:now-60000,multiplier:2}},
   {key:'owner_event_v2:xp:budget:private',value:{startsAt:now-60000,endsAt:now+60000,multiplier:3}},
   {key:'owner_event_v2:sorte',value:{startsAt:now+60000,endsAt:now+30000,multiplier:2}}
  ]}
 }}
 const data=await getWebEventCenter(db,'not-used',now,{reboot:true})
 assert.equal(queries.length,1)
 assert.match(queries[0].sql,/WHERE key=ANY/)
 assert.equal(queries[0].args[0].length,8)
 assert.deepEqual(data.ownerEvents.map(e=>e.type),['xp','pet'])
 assert.equal(data.ownerEvents[0].multiplier,3)
 assert.doesNotMatch(JSON.stringify(data),/secret|private/)
 assert.equal(data.weeklyBoss.startsAt,Date.parse('2026-12-04T00:01:00-03:00'))
 assert.equal(data.weeklyBoss.endsAt,Date.parse('2026-12-05T23:59:59.999-03:00'))
 assert.equal(data.mimic,null)
})
