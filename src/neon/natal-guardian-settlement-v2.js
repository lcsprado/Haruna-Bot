import {NATAL_GUARDIAN as G,NATAL_GUARDIAN_RESULT_KEY,natalGuardianRewards} from './natal-guardian-policy-v2.js'
// Caller must hold the shared event room transaction lock. No legacy or weekly rewards.
export async function settleNatalGuardian(c,s,defeated,{credit,grantExp,save,now=Date.now()}){
 if(s?.eventId!==G.id||Number(s.maxHp)!==G.hp||s.mode!=='event')throw Error('Guardião inválido.')
 const prior=(await c.query('SELECT value FROM trevo_settings WHERE key=$1',[NATAL_GUARDIAN_RESULT_KEY])).rows[0]?.value
 if(prior)return prior
 if(defeated!== (Number(s.hp)===0))throw Error('Resultado inválido.')
 if(!defeated&&now<G.end)throw Error('Evento ainda ativo.')
 const participants=Object.entries(s.participants||{}).map(([jid,p])=>({jid,damage:p.damage}))
 const sum=participants.reduce((n,p)=>n+p.damage,0)
 if(!Number.isSafeInteger(sum)||sum!==G.hp-Number(s.hp))throw Error('Dano divergente do HP real.')
 const rewards=natalGuardianRewards(participants,{defeated}).map((p,i)=>({...p,name:String(s.participants[p.jid]?.name||'Jogador'),position:i+1,petXp:0,petXpTeam:[],drops:p.drops.map(d=>({...d,name:d.quantity+' × '+(d.id==='caixa_epica'?'Caixa Épica':'Fragmento Universal de Raid')}))}))
 for(const p of [...rewards].sort((a,b)=>a.jid.localeCompare(b.jid))){
  if(p.cash)await credit(c,p.jid,p.cash,'boss_natal_guardiao_20261225')
  if(p.exp)await grantExp(c,p.jid,p.exp,{ignoreXpBoost:true,ignoreGroupProgressionEvent:true,skipNightRate:true})
  for(const d of p.drops)await c.query('INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,$3) ON CONFLICT(jid,item_id) DO UPDATE SET quantity=inventories.quantity+EXCLUDED.quantity',[p.jid,d.id,d.quantity])
 }
 const result={bossName:G.name,maxHp:G.hp,remainingHp:Number(s.hp),defeated,rewards}
 await save(c,{...s,mode:defeated?'event_completed':'event_stopped',active:false,participants:{},completedAt:now,result})
 await c.query('INSERT INTO trevo_settings(key,value) VALUES($1,$2::jsonb)',[NATAL_GUARDIAN_RESULT_KEY,JSON.stringify(result)])
 return result
}
