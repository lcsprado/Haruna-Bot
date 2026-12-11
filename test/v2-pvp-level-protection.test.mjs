import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pvpLevelGapTier,pvpPairVictoryKey,checkV2PvpPair,recordV2PvpPairVictory} from '../src/neon/v2-pvp-level-protection.js'
const attacker={jid:'a',level:151},defender={jid:'b',level:100}
const now=new Date('2026-12-12T02:59:59Z'),tomorrow=new Date('2026-12-12T03:00:00Z')
const options={enabled:true,now}
function fake(){
 const state=new Map(),calls=[]
 return {state,calls,query:async(sql,params)=>{
  calls.push(sql)
  if(sql.startsWith('SELECT'))return {rows:state.has(params[0])?[{value:state.get(params[0])}]:[]}
  state.set(params[0],JSON.parse(params[1]));return {rows:[]}
 }}
}
test('limites assimétricos 30/31/50/51; nenhuma exceção individual',async()=>{
 for(const [gap,tier] of [[-103,'normal'],[0,'normal'],[30,'normal'],[31,'daily'],[50,'daily'],[51,'blocked']])assert.equal(pvpLevelGapTier(100+gap,100),tier)
 const c=fake()
 await assert.rejects(checkV2PvpPair(c,attacker,defender,options),/PROTEÇÃO DE COMBATE/)
 assert.equal(c.calls.length,0)
 assert.ok(await checkV2PvpPair(c,defender,attacker,options))
 assert.equal(await checkV2PvpPair(c,attacker,defender,{...options,enabled:false}),null)
})
test('limite diário só depois da vitória de quem iniciou, por par e dia de Brasília',async()=>{
 const c=fake(),a={...attacker,level:150}
 const receipt=await checkV2PvpPair(c,a,defender,options)
 await recordV2PvpPairVictory(c,receipt,a.jid,defender.jid)
 assert.equal(c.state.size,0)
 assert.ok(await checkV2PvpPair(c,a,defender,options))
 await recordV2PvpPairVictory(c,receipt,a.jid,a.jid)
 assert.deepEqual(c.state.get(pvpPairVictoryKey('a','b')),{day:'2026-12-11'})
 await assert.rejects(checkV2PvpPair(c,a,defender,options),/já venceu/)
 assert.ok(await checkV2PvpPair(c,a,{...defender,jid:'c'},options))
 assert.ok(await checkV2PvpPair(c,defender,a,options))
 assert.ok(await checkV2PvpPair(c,{...a,level:130},defender,options))
 assert.ok(await checkV2PvpPair(c,a,defender,{...options,now:tomorrow}))
 assert.equal(c.state.size,1)
})
test('WA/Web usam a mesma transação e a trava antecede cooldown e liquidação',()=>{
 const db=readFileSync(new URL('../src/neon/db.js',import.meta.url),'utf8')
 const b=db.slice(db.indexOf('export async function battle('),db.indexOf('export async function combatLeaderboard('))
 assert.ok(b.indexOf('FOR UPDATE')<b.indexOf('await checkV2PvpPair'))
 assert.ok(b.indexOf('await checkV2PvpPair')<b.indexOf('await claimCooldown'))
 assert.ok(b.indexOf('await recordV2PvpPairVictory')<b.indexOf('UPDATE stats SET hp='))
 assert.match(readFileSync(new URL('../src/neon/index.js',import.meta.url),'utf8'),/await battle\(sender,target\)/)
 assert.match(readFileSync(new URL('../src/neon/web-api.js',import.meta.url),'utf8'),/await battle\(jid,member\.jid/)
})
