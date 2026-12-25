import {tempSelfAdminTargetAllowed} from './temp-self-admin.js'
// Owner-only bounded administrative operations. Never execute arbitrary SQL.
const canonical=x=>typeof x==='string'&&/^\d{10,15}@s\.whatsapp\.net$/.test(x)
const types=['battle','dungeon','work','pet_train','boss_damage','raid_damage','game','shop','legend_raid']
const day=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())
export function createV2AdminGeneral({db,enabled}){
 const guard=(ctx,target)=>{
  if(!enabled()||ctx?.isOwner!==true||ctx.isGroup!==false||!canonical(ctx.actor)||!canonical(target)||!tempSelfAdminTargetAllowed(ctx,target))throw Error('Acesso exclusivo do proprietário no privado.')
 }
 const player=async(c,target,lock=false)=>{
  const r=await c.query("SELECT u.jid FROM users u JOIN stats s USING(jid) WHERE u.jid=$1 AND s.class_applied=TRUE AND NOT u.banned"+(lock?' FOR UPDATE OF u':''),[target])
  if(r.rowCount!==1)throw Error('Jogador V2 inválido.')
 }
 const missions=async(ctx,target)=>{
  guard(ctx,target);await player(db,target)
  const today=day()
  const r=await db.query('SELECT mission_type,title,progress,target,claimed FROM daily_missions WHERE jid=$1 AND day_key=$2 AND mission_type=ANY($3::text[]) ORDER BY mission_type',[target,today,types])
  return {today,rows:r.rows.map(x=>({...x,progress:Number(x.progress),target:Number(x.target)}))}
 }
 const inventory=async(ctx,target,offset=0)=>{
  guard(ctx,target);await player(db,target)
  if(!Number.isSafeInteger(offset)||offset<0)throw Error('Página inválida.')
  const r=await db.query('SELECT i.item_id,COALESCE(k.name,i.item_id) AS name,i.quantity FROM inventories i LEFT JOIN items k ON k.id=i.item_id WHERE i.jid=$1 AND i.quantity>0 ORDER BY i.item_id LIMIT 16 OFFSET $2',[target,offset])
  return {rows:r.rows.slice(0,15),more:r.rows.length>15}
 }
 const audit=async(ctx,target)=>{
  guard(ctx,target);await player(db,target)
  return (await db.query("SELECT type,amount,created_at FROM transactions WHERE to_jid=$1 AND type LIKE 'admin_%' ORDER BY created_at DESC,id DESC LIMIT 10",[target])).rows
 }
 const completeMission=async(ctx,target,expected,key)=>{
  guard(ctx,target)
  if(!expected||!types.includes(expected.mission_type)||typeof expected.today!=='string'||!Number.isSafeInteger(expected.progress)||!Number.isSafeInteger(expected.target)||expected.progress<0||expected.progress>=expected.target||!/^([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/.test(key))throw Error('Confirmação inválida.')
  const c=await db.connect(),receiptKey='admin_v2_mission:'+key
  try{
   await c.query('BEGIN')
   await player(c,target,true)
   const prior=(await c.query('SELECT value FROM trevo_settings WHERE key=$1',[receiptKey])).rows[0]?.value
   if(prior){if(prior.actor!==ctx.actor||prior.target!==target||prior.mission!==expected.mission_type||prior.day!==expected.today)throw Error('Recibo incompatível.');await c.query('COMMIT');return prior}
   if(day()!==expected.today)throw Error('O dia mudou. Abra as missões novamente.')
   const row=(await c.query('SELECT title,progress,target,claimed FROM daily_missions WHERE jid=$1 AND day_key=$2 AND mission_type=$3 FOR UPDATE',[target,expected.today,expected.mission_type])).rows[0]
   if(!row||row.claimed||row.title!==expected.title||Number(row.progress)!==expected.progress||Number(row.target)!==expected.target)throw Error('A missão mudou. Abra a prévia novamente.')
   if((await c.query('SELECT 1 FROM daily_reward_claims WHERE jid=$1 AND day_key=$2 AND reward_type=$3',[target,expected.today,'mission:'+expected.mission_type])).rowCount)throw Error('Missão já resgatada.')
   await c.query('UPDATE daily_missions SET progress=target WHERE jid=$1 AND day_key=$2 AND mission_type=$3 AND NOT claimed',[target,expected.today,expected.mission_type])
   const receipt={actor:ctx.actor,target,day:expected.today,mission:expected.mission_type,before:expected.progress,after:expected.target}
   await c.query('INSERT INTO trevo_settings(key,value,updated_at) VALUES($1,$2::jsonb,EXTRACT(EPOCH FROM NOW())::bigint)',[receiptKey,JSON.stringify(receipt)])
   await c.query("INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES($1,$2,0,'admin_daily_mission_adjustment',$3)",[ctx.actor,target,JSON.stringify({key:receiptKey,...receipt})])
   await c.query('COMMIT');return receipt
  }catch(e){await c.query('ROLLBACK');throw e}finally{c.release()}
 }
 return {missions,inventory,audit,completeMission}
}
