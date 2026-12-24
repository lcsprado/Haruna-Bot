import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../src/neon/index.js',import.meta.url),'utf8');
const start=source.indexOf("if(flow.stage==='loan_offer_response'){");
const end=source.indexOf("if(flow.stage==='driver_sale_select'){",start);
assert.ok(start>=0&&end>start);
const block=source.slice(start,end);
async function response(input,acceptChoice){
 const calls=[];
 const context={flow:{stage:'loan_offer_response',data:{loanId:24,...(acceptChoice?{acceptChoice}:{})}},input,chat:'group',sender:'borrower',reply:async x=>calls.push(['reply',x]),clearQuickFlow:()=>calls.push(['clear']),acceptLoan:async(sender,id)=>(calls.push(['accept',sender,id]),{id,principal:100000,due_at:0}),rejectLoan:async(sender,id)=>(calls.push(['reject',sender,id]),{id}),fmt:String,fmtDate:String};
 await vm.runInNewContext('(async()=>{'+block+'})()',context);
 return calls;
}
test('novas propostas: 1 recusa e 2 aceita; anteriores preservam 1 aceita e 2 recusa',async()=>{
 for(const [choice,input,action] of [['2','1','reject'],['2','2','accept'],[undefined,'1','accept'],[undefined,'2','reject']]){
  const calls=await response(input,choice);
  assert.deepEqual(calls.filter(x=>['accept','reject'].includes(x[0])),[[action,'borrower',24]]);
 }
});
test('entrada inválida informa a ordem gravada sem executar transação',async()=>{
 const calls=await response('3','2');assert.equal(calls.length,1);assert.match(calls[0][1],/2 para aceitar.*1 para recusar/);
});
test('mensagem e estado de novas propostas correspondem; comandos explícitos mantidos',()=>{
 assert.match(source,/setQuickFlow\(chat,target,'loan_offer_response',\{loanId:r.id,acceptChoice:'2'\}/);
 assert.match(source,/1️⃣ \*Recusar\*\n2️⃣ \*Aceitar\*/);
 assert.match(source,/cmd==='aceitaremprestimo'\)\{[\s\S]{0,150}acceptLoan\(sender,id\)/);
 assert.match(source,/cmd==='recusaremprestimo'\)\{[\s\S]{0,150}rejectLoan\(sender,id\)/);
});
