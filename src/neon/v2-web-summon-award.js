// Explicit, account-scoped administrative receipt. Only authenticated Web
// single-summon path calls this with source=web. Never changes the altar pool.
export async function claimV2WebSummonAward(client,{enabled,source,jid,altar}){
 if(!enabled||source!=='web'||altar?.materialId!=='fragmento_caos'||!jid)return null
 const species='quimera_rubra'
 if(!altar.pets?.some(p=>p.species===species))return null
 const key='v2_web_summon_award:'+jid+':'+altar.materialId
 const claimed=await client.query(
  "UPDATE trevo_settings SET value=value||$2::jsonb,updated_at=EXTRACT(EPOCH FROM NOW())::bigint WHERE key=$1 AND value->>'state'='pending' AND value->>'species'=$3 AND value->>'source'='web' RETURNING key",
  [key,JSON.stringify({state:'consumed',consumedAt:Date.now()}),species])
 return claimed.rowCount===1?species:null
}

 // Called only by the private owner menu; no grant, inventory deduction, or rearming.
 export async function authorizeV2WebSummonAward(db,{enabled,ctx,target}){
  if(!enabled||ctx?.isOwner!==true||ctx.isGroup!==false||target!==ctx.actor||!/^\d{10,15}@s\.whatsapp\.net$/.test(target||''))throw Error('Autorização exclusiva do proprietário no privado, para a própria conta.')
  const c=await db.connect()
  const key='v2_web_summon_award:'+target+':fragmento_caos'
  try{
   await c.query('BEGIN')
   const p=(await c.query("SELECT u.level FROM users u JOIN stats s USING(jid) WHERE u.jid=$1 AND s.class_applied=TRUE AND NOT u.banned FOR UPDATE OF u",[target])).rows[0]
   if(!p||Number(p.level)<60)throw Error('Conta V2 ou nível inválido.')
   const prior=(await c.query('SELECT value FROM trevo_settings WHERE key=$1 FOR UPDATE',[key])).rows[0]?.value
   if(prior){await c.query('COMMIT');return {state:prior.state,existing:true}}
   const wins=await c.query("SELECT 1 FROM transactions WHERE to_jid=$1 AND type='minigame' AND note='raid_60' LIMIT 1",[target])
   if(!wins.rowCount)throw Error('Vença a Raid 60 manualmente.')
   if((await c.query("SELECT 1 FROM pet_collection WHERE jid=$1 AND species='quimera_rubra' LIMIT 1",[target])).rowCount)throw Error('Você já possui a Quimera Rubra.')
   const qty=Number((await c.query("SELECT COALESCE(sum(quantity),0) AS qty FROM inventories WHERE jid=$1 AND item_id IN ('fragmento_caos','fragmento_universal_raid')",[target])).rows[0]?.qty)
   if(qty<100||!Number.isFinite(qty))throw Error('São necessários 100 fragmentos.')
   const value={state:'pending',species:'quimera_rubra',source:'web',authorizedAt:Date.now(),reason:'owner-private-admin'}
   await c.query("INSERT INTO trevo_settings(key,value,updated_at) VALUES($1,$2::jsonb,EXTRACT(EPOCH FROM NOW())::bigint)",[key,JSON.stringify(value)])
   await c.query("INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES($1,$1,0,'admin_web_summon_award',$2)",[target,'raid_60:quimera_rubra:pending'])
   await c.query('COMMIT')
   return {state:'pending',existing:false}
  }catch(e){await c.query('ROLLBACK');throw e}finally{c.release()}
 }
