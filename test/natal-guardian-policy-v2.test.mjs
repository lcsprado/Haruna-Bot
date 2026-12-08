import test from 'node:test'
import assert from 'node:assert/strict'
import {NATAL_GUARDIAN as G,natalGuardianWindow,natalGuardianPhase,natalGuardianRewards} from '../src/neon/natal-guardian-policy-v2.js'
test('Janela candidata: 25/12 às 20h BRT, 45 min, desabilitada por padrão',()=>{
 assert.equal(G.start,Date.parse('2026-12-25T23:00:00Z'))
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
