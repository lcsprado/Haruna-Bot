// V2 owner-only, one missing Raid weapon per confirmed private request.
import {v2RaidWeaponOrigins} from './v2-raid-weapon-builds.js'
const allowedIds=new Set(Object.keys(v2RaidWeaponOrigins(true)))
const verifiedJid=/^\d{10,15}@s\.whatsapp\.net$/
export function canUseRaidGrant({enabled,isOwner,isGroup,chat}){
 return enabled===true&&isOwner===true&&isGroup===false&&typeof chat==='string'&&/^\d{10,20}@(s\.whatsapp\.net|lid)$/.test(chat)
}
export function parseRaidGrant(text){
 const parts=String(text||'').split('|').map(v=>v.trim())
 if(parts.length!==2||!allowedIds.has(parts[0])||!parts[1]||parts[1].length>80)
   throw new Error('Uso: !dararmaraid ID_DA_ARMA | nome exato do jogador')
 return {itemId:parts[0],name:parts[1]}
}
export async function previewRaidGrant(client,{itemId,name},lock=false){
 if(!allowedIds.has(itemId)||typeof name!=='string'||!name.trim()||name.length>80)
   throw new Error('Arma ou jogador inválido.')
 const {rows}=await client.query('SELECT jid,push_name FROM users WHERE lower(btrim(push_name))=lower(btrim($1)) ORDER BY jid LIMIT 2'+(lock?' FOR UPDATE':''),[name])
 if(rows.length!==1||!verifiedJid.test(rows[0].jid))
   throw new Error('Jogador não identificado de forma única. Nenhum item alterado.')
 const target=rows[0]
 const item=(await client.query("SELECT id,name FROM items WHERE id=$1 AND category='weapon'",[itemId])).rows[0]
 if(!item)throw new Error('Arma V2 indisponível.')
 const quantity=Number((await client.query('SELECT quantity FROM inventories WHERE jid=$1 AND item_id=$2',[target.jid,itemId])).rows[0]?.quantity||0)
 return {itemId,name:target.push_name,jid:target.jid,itemName:item.name,quantity}
}
// Call inside an existing transaction. Never replace quantities, grant cash,
// or execute SQL supplied by the caller. The receipt makes retries harmless.
export async function applyRaidGrant(client,quote,requestKey,actorJid){
 if(!/^admin-raid-grant:[a-f0-9]{64}$/.test(requestKey)||!verifiedJid.test(actorJid)||!allowedIds.has(quote?.itemId)||!verifiedJid.test(quote?.jid)||quote.quantity!==0)
   throw new Error('Confirmação inválida.')
 await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[requestKey])
 const prior=(await client.query('SELECT value FROM trevo_settings WHERE key=$1',[requestKey])).rows[0]?.value
 if(prior){
   if(prior.itemId!==quote.itemId||prior.jid!==quote.jid||prior.actorJid!==actorJid)throw new Error('Confirmação não corresponde à operação.')
   return {...prior,replayed:true}
 }
 const current=await previewRaidGrant(client,quote,true)
 if(current.jid!==quote.jid)throw new Error('Destinatário mudou; abra uma nova prévia.')
 const granted=current.quantity===0?await client.query(
   'INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,1) ON CONFLICT(jid,item_id) DO NOTHING RETURNING quantity',
   [current.jid,current.itemId]):{rowCount:0}
 const applied=granted.rowCount===1
 if(applied)await client.query("INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES($1,$2,0,'admin_item_grant',$3)",
   [actorJid,current.jid,current.itemId+'|qty:1|private-raid-grant'])
 const result={jid:current.jid,actorJid,itemId:current.itemId,itemName:current.itemName,name:current.name,applied}
 await client.query('INSERT INTO trevo_settings(key,value) VALUES($1,$2::jsonb)',[requestKey,JSON.stringify(result)])
 return result
}
