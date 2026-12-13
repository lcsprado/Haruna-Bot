import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const source=readFileSync(new URL('../src/neon/progression.js',import.meta.url),'utf8')
const body=source.slice(source.indexOf('export const CLAN_DISSOLUTION_FEE='),source.indexOf('export async function donateClan')).replaceAll('export ','')
function fixture({role='leader',count=1,cash=10000000,active=false,failDelete=false}={}){
 const state={cash,exists:true,member:true}
 const query=async(sql,params)=>{
  if(sql.startsWith('SELECT c.id'))return {rows:state.exists&&state.member?[{id:'7',name:'Test',owner_jid:'user',role}]:[]}
  if(sql.startsWith('SELECT COUNT'))return {rows:[{n:count}]}
  if(sql.startsWith('SELECT 1 FROM alpha_siege_matches'))return {rowCount:active?1:0}
  if(sql.startsWith('UPDATE wallets')){assert.equal(params[0],10000000);if(state.cash<params[0])return {rowCount:0};state.cash-=params[0];return {rowCount:1}}
  if(sql.startsWith('DELETE FROM clans')){if(failDelete)return {rowCount:0};state.exists=false;return {rowCount:1}}
  if(sql.startsWith('DELETE FROM clan_members')){state.member=false;return {rowCount:1}}
  throw new Error('Unexpected query '+sql)
 }
 const tx=async fn=>{const before={...state};try{return await fn({query})}catch(e){Object.assign(state,before);throw e}}
 const leave=new Function('tx',body+'\nreturn leaveClan')(tx)
 return {state,leave}
}
test('exact fee, no duplicate charge',async()=>{
 const {state,leave}=fixture();assert.equal((await leave('user',{confirmedClanId:'7'})).fee,10000000);assert.equal(state.cash,0);assert.equal(state.exists,false);await assert.rejects(leave('user',{confirmedClanId:'7'}),/não pertence/);assert.equal(state.cash,0)
})
test('reject insufficient, unconfirmed, stale, active and populated clan without charge',async()=>{
 for(const [options,confirmation,error] of [
  [{cash:9999999},'7',/Saldo insuficiente/],[{},null,/Confirme/],[{},'8',/mudou/],[{active:true},'7',/Cerco/],[{count:2},'7',/outros membros/]
 ]){const {state,leave}=fixture(options);const before={...state};await assert.rejects(leave('user',{confirmedClanId:confirmation}),error);assert.deepEqual(state,before)}
})
test('ordinary member exits for free; failed deletion rolls back fee',async()=>{
 const member=fixture({role:'member',cash:0});assert.equal((await member.leave('user')).dissolved,false);assert.equal(member.state.cash,0);assert.equal(member.state.exists,true)
 const failure=fixture({failDelete:true});await assert.rejects(failure.leave('user',{confirmedClanId:'7'}),/cobrança foi cancelada/);assert.equal(failure.state.cash,10000000);assert.equal(failure.state.exists,true)
})
test('WA and Web pass explicit confirmation to shared service',()=>{
 const wa=readFileSync(new URL('../src/neon/index.js',import.meta.url),'utf8')
 const api=readFileSync(new URL('../src/neon/web-api.js',import.meta.url),'utf8')
 const web=readFileSync(new URL('../web/app.js',import.meta.url),'utf8')
 assert.match(wa,/leaveClan\(sender,\{confirmedClanId:flow\.data/)
 assert.match(api,/case 'clan\.leave': return leaveClan\(jid,\{confirmedClanId:/)
 assert.match(web,/Excluir clã · R\$ 10\.000\.000/)
 assert.match(web,/doAction\('clan\.leave',confirmedClanId\?\{confirmedClanId\}/)
})
