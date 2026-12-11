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
