import test from 'node:test'
import assert from 'node:assert/strict'
import {NATAL_GUARDIAN as G,natalGuardianWindow,natalGuardianPhase,natalGuardianRewards} from '../src/neon/natal-guardian-policy-v2.js'
test('Janela de recuperação: 30/12 às 20h BRT, 45 min, desabilitada por padrão',()=>{
 assert.equal(G.start,Date.parse('2026-12-30T23:00:00Z'))
 assert.equal(G.end-G.start,45*60000)
 assert.equal(natalGuardianWindow(G.start),false)
 assert.equal(natalGuardianWindow(G.start-1,{enabled:true}),false)
 assert.equal(natalGuardianWindow(G.start,{enabled:true}),true)
 assert.equal(natalGuardianWindow(G.end-1,{enabled:true}),true)
 assert.equal(natalGuardianWindow(G.end,{enabled:true}),false)
})
test('Quatro fases de ataque e limites inclusivos',()=>{
 assert.deepEqual([700000,525001,525000,350001,350000,175001,175000,0].map(h=>natalGuardianPhase(h).atk),[180,180,210,210,240,240,280,280])
 assert.throws(()=>natalGuardianPhase(-1))
})
test('Replay de contribuição do Eclipse: prêmios coletivos limitados, sem estrelas ou exclusivos',()=>{
 const players=[231537,224918,148512,95033].map((damage,i)=>({jid:'fixture'+i,damage}))
 const r=natalGuardianRewards(players,{defeated:true})
 assert.equal(r.length,4)
 assert.deepEqual(r.map(p=>p.cash),[19846,19278,12729,8145])
 assert.ok(r.reduce((n,p)=>n+p.cash,0)<=G.cashPool)
 assert.ok(r.reduce((n,p)=>n+p.exp,0)<=G.xpPool)
 assert.ok(r.flatMap(p=>p.drops).filter(d=>d.id==='fragmento_universal_raid').reduce((n,d)=>n+d.quantity,0)<=G.fragmentPool)
 assert.ok(r.flatMap(p=>p.drops).every(d=>['fragmento_universal_raid','caixa_epica'].includes(d.id)))
 assert.deepEqual(natalGuardianRewards(players,{defeated:false}),[])
})
test('Sem contribuição mínima, sem vitória simulada, sem duplicidade ou overkill',()=>{
 const r=natalGuardianRewards([{jid:'a',damage:680001},{jid:'b',damage:19999}],{defeated:true})
 assert.equal(r.length,1)
 assert.ok(r[0].cash<G.cashPool)
 assert.throws(()=>natalGuardianRewards([{jid:'a',damage:699999}],{defeated:true}),/Dano divergente/)
 assert.throws(()=>natalGuardianRewards([{jid:'a',damage:700001}],{defeated:true}),/Dano divergente/)
 assert.throws(()=>natalGuardianRewards([{jid:'a',damage:350000},{jid:'a',damage:350000}],{defeated:true}),/duplicada/)
 assert.throws(()=>natalGuardianRewards([{jid:'a',damage:-1}]),/inválida/)
})

import {natalGuardianRuntimeEnabled,natalGuardianAvailable,natalGuardianState} from '../src/neon/natal-guardian-policy-v2.js'
import {settleNatalGuardian} from '../src/neon/natal-guardian-settlement-v2.js'
test('Guardião exige ativação explícita V2 e não aceita estado de outro Boss',()=>{
 assert.equal(natalGuardianRuntimeEnabled({ALPHA_REBOOT_MODE:'classes_only'}),false)
 assert.equal(natalGuardianRuntimeEnabled({ALPHA_NATAL_GUARDIAN_2026:'enabled'}),false)
 assert.equal(natalGuardianRuntimeEnabled({ALPHA_REBOOT_MODE:'classes_only',ALPHA_NATAL_GUARDIAN_2026:'enabled'}),true)
 const s=natalGuardianState(G.start)
 assert.equal(natalGuardianAvailable(s,G.start,true),true)
 assert.equal(natalGuardianAvailable(s,G.end,true),false)
 assert.equal(natalGuardianAvailable({...s,eventId:'eclipse'},G.start,true),false)
})
test('Liquidação: prêmio único e recibo, prazo sem emissão',async()=>{
 let prior=null,credits=0,xp=0,drops=0,saved=null
 const c={query:async(sql,args)=>{
 if(sql.startsWith('SELECT'))return {rows:prior?[{value:prior}]:[]}
 if(sql.includes('inventories'))drops+=args[2]
 if(sql.includes('INSERT INTO trevo_settings'))prior=JSON.parse(args[1])
 return {rows:[],rowCount:1}
 }}
 const deps={credit:async(c,jid,n)=>credits+=n,grantExp:async(c,jid,n)=>xp+=n,save:async(c,s)=>saved=s,now:G.end}
 const state={...natalGuardianState(G.start),hp:0,participants:{fixture:{damage:G.hp,name:'Fixture'}}}
 const r=await settleNatalGuardian(c,state,true,deps)
 assert.equal(credits,G.cashPool);assert.equal(xp,G.xpPool);assert.equal(drops,G.fragmentPool+1);assert.equal(saved.active,false)
 assert.deepEqual(await settleNatalGuardian(c,state,true,deps),r);assert.equal(credits,G.cashPool)
 prior=null;credits=0;xp=0;drops=0
 const timeout={...state,hp:G.hp-30000,participants:{fixture:{damage:30000}}}
 assert.deepEqual((await settleNatalGuardian(c,timeout,false,deps)).rewards,[])
 assert.equal(credits+xp+drops,0)
})

import {readNatalGuardianWeb,guardianWebAttackOptions} from '../src/neon/natal-guardian-web-v2.js'
test('Web: somente janela V2, sem JIDs, sem estados antigos',async()=>{
 let reads=0;const s=natalGuardianState(G.start);s.participants={'private-fixture':{name:'Fixture',damage:100,attacks:1}}
 const db={query:async()=>{reads++;return {rows:[{state:s,updated_at:1}]}}}
 assert.equal(await readNatalGuardianWeb(db,G.start,false),null)
 assert.equal(await readNatalGuardianWeb(db,G.end,true),null)
 assert.equal(reads,0)
 const result=await readNatalGuardianWeb(db,G.start,true)
 assert.equal(result.hp,G.hp);assert.equal(result.participants.length,1);assert.ok(!JSON.stringify(result).includes('private-fixture'))
 assert.deepEqual(guardianWebAttackOptions({target:'event'},true),{target:'event'})
 assert.deepEqual(guardianWebAttackOptions({target:'weekly'},true),{target:'weekly'})
 assert.deepEqual(guardianWebAttackOptions({target:'event'},false),{})
 assert.throws(()=>guardianWebAttackOptions({target:'bogus'},true),/inválido/)
})
