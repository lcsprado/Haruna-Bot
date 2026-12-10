import {GT_MIN_DRIVERS,GT_MONTHLY_PRIZES} from './gt-alpha-rules.js'
const nowSec=()=>Math.floor(Date.now()/1000)
export async function debitGtFine(c,day,a){
 // The day receipt and wallet debit commit or roll back together.
 if(a.kind!=='penalty'||!a.fine||a.policy==='monthly-v1')return
 const wallet=(await c.query('SELECT cash FROM wallets WHERE jid=$1 FOR UPDATE',[a.jid])).rows[0]
 if(!wallet)throw Error('Carteira ausente na multa GT')
 const cash=Number(wallet.cash)
 if(!Number.isSafeInteger(cash))throw Error('Saldo inválido na multa GT')
 const debit=Math.max(0,Math.min(cash,a.fine))
 if(debit>0){
  const r=await c.query('UPDATE wallets SET cash=cash-$1,updated_at=$2 WHERE jid=$3 AND cash >= $1',[debit,nowSec(),a.jid])
  if(r.rowCount!==1)throw Error('Falha no débito GT')
  await c.query("INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES($1,'system',$2,'gt_alpha_fine',$3)",[a.jid,debit,'gt_alpha_day:'+day+':monthly-fine'])
 }
 a.cashDebited=debit;a.uncollected=a.fine-debit;a.policy='monthly-v1'
}
export async function creditGtMonthlyPrizes(c,month,table){
 const paid=[]
  const raced=table.filter(p=>p.days>0)
  if(raced.length>=GT_MIN_DRIVERS)for(const [i,p] of raced.slice(0,4).entries()){
   const amount=GT_MONTHLY_PRIZES[i]
   const r=await c.query('UPDATE wallets SET cash=cash+$1,updated_at=$2 WHERE jid=$3',[amount,nowSec(),p.jid])
   if(r.rowCount!==1)throw Error('Carteira ausente na premiação mensal GT')
   await c.query("INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES('system',$1,$2,'gt_alpha_monthly',$3)",[p.jid,amount,'gt_alpha_month:'+month+':place:'+String(i+1)])
   paid.push({jid:p.jid,name:p.name,amount})
  }
 return paid
}
