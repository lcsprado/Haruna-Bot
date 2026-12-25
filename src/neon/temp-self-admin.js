// Separate scope for the isolated Christmas contingency. No global Owner role.
export const TEMP_SELF_ADMIN_DATASET='TEMPORARY_20261225'
export const TEMP_SELF_ADMIN_DATABASE='alpha_reboot_temp_20261225'
export const TEMP_SELF_ADMIN_KEY='temp_self_admin_allowlist_20261225'
const canonical=jid=>typeof jid==='string'&&/^\d{10,15}@s\.whatsapp\.net$/.test(jid)
export function tempSelfAdminMode(env=process.env){
 return env.ALPHA_DATASET_MODE===TEMP_SELF_ADMIN_DATASET
}
export async function tempSelfAdminAuthorized(db,{actor,isGroup,chat,env=process.env}){
 if(!tempSelfAdminMode(env)||typeof isGroup!=='boolean'||!canonical(actor)||(isGroup&&!String(chat||'').endsWith('@g.us')))return false
 const r=await db.query(`SELECT 1 FROM users u JOIN stats s USING(jid)
 JOIN trevo_settings t ON t.key=$2
 WHERE current_database()=$3 AND u.jid=$1 AND NOT u.banned
 AND s.class_applied=TRUE AND jsonb_typeof(t.value)='array' AND t.value ? u.jid
 AND (NOT $4::boolean OR EXISTS(SELECT 1 FROM trevo_settings g WHERE g.key='support_blocked_alpha_group_jid' AND g.value->>'jid'=$5))`,[actor,TEMP_SELF_ADMIN_KEY,TEMP_SELF_ADMIN_DATABASE,isGroup,String(chat||'')])
 return r.rowCount===1
}
const stages=new Set(['admin_players','admin_player_reset','admin_set_balance_value','admin_amount','admin_amount_custom','admin_level_value','admin_confirm','admin_v2_pet_action','admin_v2_pet_select','admin_v2_pet_confirm','admin_v2_mission_select','admin_v2_mission_confirm','admin_v2_inventory','admin_v2_audit','admin_v2_grant_select','admin_v2_grant_qty','admin_v2_grant_confirm'])
const actions=new Set(['addsaldo','remsaldo','addexp','setnivel','curar','setsaldo','resetsaldo','resetxp','resetinventory','resettotal'])
export function tempSelfAdminFlowAllowed(flow,actor){
 if(!canonical(actor)||!stages.has(flow?.stage)||flow?.data?.target!==actor)return false
 if(flow.stage==='admin_confirm'||flow.stage==='admin_amount'||flow.stage==='admin_amount_custom'||flow.stage==='admin_level_value')return actions.has(flow.data.action)
 return true
}
export function tempSelfAdminTargetAllowed(ctx,target){
 return !ctx?.selfOnly||canonical(ctx.actor)&&target===ctx.actor
}
