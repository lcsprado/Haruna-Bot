import {tempSelfAdminTargetAllowed} from './temp-self-admin.js'
import {createV2AdminGeneral} from './admin-v2-general.js'
import {authorizeV2WebSummonAward} from './v2-web-summon-award.js'
// Private V2 owner roster and pet administration. No public command or Web endpoint.
const canonical=jid=>typeof jid==='string'&&/^\d{10,15}@s\.whatsapp\.net$/.test(jid)
export const ADMIN_ROSTER_PAGE=15
export const ADMIN_PET_PAGE=15
export const adminName=value=>String(value||'Sem nome').replace(/[\r\n*_~@`]/g,' ').trim().slice(0,48)||'Sem nome'
export function adminNumber(input,max){
 const s=String(input).trim()
 if(!/^[1-9]\d*$/.test(s))return null
 const n=Number(s)
 return Number.isSafeInteger(n)&&n<=max?n:null
}
export function adminPetSelection(input,ids){
 const s=String(input).trim().toLowerCase()
 if(s==='todos')return ids.length?[...ids]:null
 if(!/^[1-9]\d*(?:[\s,]+[1-9]\d*)*$/.test(s))return null
 const nums=s.split(/[\s,]+/).map(x=>adminNumber(x,ids.length))
 if(nums.some(n=>n===null))return null
 return [...new Set(nums.map(n=>ids[n-1]))]
}
export function adminPetPlan(p,action,value,{petMaxHp,petMaxEnergy}){
 const previous=Number(p.level),oldXp=Number(p.xp)
 if(!Number.isInteger(previous)||previous<1||previous>100||!Number.isSafeInteger(oldXp)||oldXp<0||oldXp>9900)throw Error('Progresso do pet inconsistente.')
 let level=previous,xp=oldXp
 if(action==='level'){
  if(!Number.isSafeInteger(value)||value<1||value>100)throw Error('Nível deve estar entre 1 e 100.')
  level=value
  if(level!==previous)xp=(level-1)*100
 }else if(action==='xp'){
  if(!Number.isSafeInteger(value)||value<1||value>9900)throw Error('XP deve estar entre 1 e 9.900.')
  xp=Math.min(9900,oldXp+value)
  level=Math.min(100,1+Math.floor(xp/100))
 }else if(action!=='restore')throw Error('Ação de pet inválida.')
 const maxHp=petMaxHp(level,xp,p.species),maxEnergy=petMaxEnergy(level,p.species)
 const oldMax=petMaxHp(previous,oldXp,p.species)
 const oldHp=Math.max(0,Math.min(oldMax,Number(p.hp??0)))
 const hp=action==='restore'?maxHp:oldHp===0?0:Math.min(maxHp,Math.max(0,oldHp+maxHp-oldMax))
 const energy=action==='restore'?maxEnergy:Math.min(maxEnergy,Math.max(0,Number(p.energy)||0))
 const power=Math.max(1,Number(p.power)+(level-previous)*2)
 return {level,xp,power,hp,max_hp:maxHp,energy}
}
const playerFilter="u.jid ~ '^[0-9]{10,15}@s[.]whatsapp[.]net$' AND s.class_applied=TRUE AND NOT u.banned"
const samePet=(a,b)=>['species','level','xp','power','hp','max_hp','energy'].every(k=>String(a[k])===String(b[k]))
const snapshot=p=>({id:Number(p.id),species:p.species,name:adminName(p.name),level:Number(p.level),xp:Number(p.xp),power:Number(p.power),hp:Number(p.hp),max_hp:Number(p.max_hp),energy:Number(p.energy),active:Boolean(p.active)})
export function createV2AdminPets({db,enabled,petMaxHp,petMaxEnergy,heroIds,catalog,petSummonStartLevel}){
 const guard=(ctx,target=ctx?.actor)=>{
  if(!enabled()||!ctx?.isOwner||ctx.isGroup!==false||!canonical(ctx.actor)||!tempSelfAdminTargetAllowed(ctx,target))throw Error('Administração V2 disponível apenas ao proprietário no privado.')
 }
 // Use exact canonical identities already persisted by the V2, never create accounts.
 const player=async(c,jid,lock=false)=>{
  if(!canonical(jid))throw Error('Identidade do jogador inválida.')
  const r=await c.query("SELECT u.jid,u.push_name,u.level FROM users u JOIN stats s USING(jid) WHERE "+playerFilter+" AND u.jid=$1"+(lock?" FOR UPDATE OF u":""),[jid])
  if(r.rowCount!==1)throw Error('Jogador V2 não encontrado ou bloqueado.')
  return r.rows[0]
 }
 const roster=async(ctx,offset=0)=>{
  guard(ctx)
  if(ctx.selfOnly)throw Error('Listagem geral indisponível no admin pessoal.')
  if(!Number.isSafeInteger(offset)||offset<0)throw Error('Página inválida.')
  const r=await db.query("SELECT u.jid,u.push_name,u.level FROM users u JOIN stats s USING(jid) WHERE "+playerFilter+" ORDER BY u.jid LIMIT $1 OFFSET $2",[ADMIN_ROSTER_PAGE+1,offset])
  return {players:r.rows.slice(0,ADMIN_ROSTER_PAGE),more:r.rows.length>ADMIN_ROSTER_PAGE}
 }
 const getPlayer=async(ctx,jid)=>{guard(ctx,jid);return player(db,jid)}
 const readPets=async(ctx,jid)=>{
  guard(ctx,jid);await player(db,jid)
  const r=await db.query("SELECT p.*,EXISTS(SELECT 1 FROM pet_expeditions e WHERE e.pet_id=p.id AND e.jid=p.jid AND NOT e.resolved) AS away FROM pet_collection p WHERE p.jid=$1 ORDER BY p.id",[jid])
  return r.rows.filter(p=>!heroIds.includes(p.species))
 }
 const choices=()=>catalog.flatMap(a=>a.pets.map(p=>({...p,raidLevel:a.raidLevel}))).filter(p=>!heroIds.includes(p.species))
 const grantChoices=async(ctx,jid)=>{
  const pets=await readPets(ctx,jid)
  const species=new Set(pets.map(p=>p.species))
  return choices().filter(p=>!species.has(p.species))
 }
 const preview=async(ctx,jid,action,ids,value)=>{
  const pets=await readPets(ctx,jid)
  if(action==='grant'){
   const item=choices().find(p=>p.species===value)
   if(!item||pets.some(p=>p.species===value))throw Error('Pet indisponível ou já adquirido.')
   return [{species:item.species,name:adminName(item.name),level:petSummonStartLevel(item.raidLevel)}]
  }
  if(!Array.isArray(ids)||!ids.length||ids.length>100||new Set(ids).size!==ids.length)throw Error('Seleção inválida (máximo 100 pets).')
  return ids.map(id=>{
   const p=pets.find(x=>Number(x.id)===id)
   if(!p||p.away)throw Error('Pet não encontrado ou em expedição.')
   return {...snapshot(p),next:adminPetPlan(p,action,value,{petMaxHp,petMaxEnergy})}
  })
 }
 const apply=async(ctx,jid,action,ids,value,expected,key)=>{
  guard(ctx,jid)
  if(!/^[a-f0-9-]{36}$/.test(String(key)))throw Error('Identificador de confirmação inválido.')
  if(!Array.isArray(expected)||!expected.length||expected.length>100)throw Error('Prévia inválida.')
  const c=await db.connect()
  const receiptKey='admin_v2_pet:'+key
  try{
   await c.query('BEGIN')
   // Match the membership guard used by the V2 collar operations.
   await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',['raid-membership:'+jid])
   await player(c,jid,true)
   const prior=(await c.query('SELECT value FROM trevo_settings WHERE key=$1',[receiptKey])).rows[0]?.value
   if(prior){
    if(prior.actor!==ctx.actor||prior.target!==jid||prior.action!==action)throw Error('Confirmação incompatível.')
    await c.query('COMMIT')
    return prior
   }
   const busy=(await c.query("SELECT 1 FROM raid_lote_jobs WHERE jid=$1 AND status IN ('queued','running') UNION ALL SELECT 1 FROM boss_auto_sessions WHERE jid=$1 AND status='running' UNION ALL SELECT 1 FROM trevo_games WHERE (game_type='raid' OR game_type LIKE 'raid:%') AND state->>'status' IN ('lobby','active') AND (state->'players') ? $1 UNION ALL SELECT 1 FROM trevo_games WHERE game_type IN ('boss','boss_event') AND (state->'participants') ? $1 AND COALESCE(state->>'active','true')<>'false' AND CASE WHEN jsonb_typeof(state->'hp')='number' THEN (state->>'hp')::numeric>0 ELSE FALSE END AND CASE WHEN jsonb_typeof(state->'endsAt')='number' THEN (state->>'endsAt')::numeric=0 OR (state->>'endsAt')::numeric>$2 ELSE TRUE END LIMIT 1",[jid,Date.now()])).rowCount
   if(busy)throw Error('Aguarde terminar a atividade de combate do jogador.')
   const changes=[]
   if(action==='grant'){
    const p=choices().find(x=>x.species===value)
    if(!p||expected.length!==1||expected[0].species!==value)throw Error('Prévia do pet inválida.')
    if((await c.query('SELECT 1 FROM pet_collection WHERE jid=$1 AND species=$2 FOR UPDATE',[jid,value])).rowCount)throw Error('Jogador já possui esse pet.')
    const level=petSummonStartLevel(p.raidLevel),xp=(level-1)*100
    const hp=petMaxHp(level,xp,p.species),energy=petMaxEnergy(level,p.species)
    const name=String(p.name).replace(/^[^\p{L}\p{N}]+/u,'').slice(0,24)
    const r=await c.query('INSERT INTO pet_collection(jid,species,name,level,xp,energy,power,hp,max_hp,active) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$8,FALSE) RETURNING id',[jid,p.species,name,level,xp,energy,p.power,hp])
    changes.push({id:Number(r.rows[0].id),name,species:p.species,level,xp})
   }else{
    if(!['level','xp','restore'].includes(action)||!Array.isArray(ids)||ids.length!==expected.length||new Set(ids).size!==ids.length||ids.some(id=>!Number.isSafeInteger(id)||id<=0))throw Error('Seleção inválida.')
    const pets=(await c.query('SELECT * FROM pet_collection WHERE jid=$1 AND id=ANY($2::bigint[]) ORDER BY id FOR UPDATE',[jid,ids])).rows
    if(pets.length!==ids.length||pets.some(p=>heroIds.includes(p.species)))throw Error('Pet indisponível.')
    if((await c.query('SELECT 1 FROM pet_expeditions WHERE jid=$1 AND pet_id=ANY($2::bigint[]) AND NOT resolved LIMIT 1',[jid,ids])).rowCount)throw Error('Pet em expedição.')
    for(const p of pets){
     const before=expected.find(x=>x.id===Number(p.id))
     if(!before||!samePet(p,before)||Boolean(p.active)!==before.active)throw Error('O pet mudou após a prévia. Abra o painel novamente.')
     if(p.active){
      const mirror=(await c.query('SELECT * FROM pets WHERE jid=$1 FOR UPDATE',[jid])).rows[0]
      if(!mirror||!samePet(mirror,p))throw Error('Pet ativo divergente. Nenhuma alteração aplicada.')
     }
     const next=adminPetPlan(p,action,value,{petMaxHp,petMaxEnergy})
     await c.query('UPDATE pet_collection SET level=$1,xp=$2,power=$3,hp=$4,max_hp=$5,energy=$6 WHERE jid=$7 AND id=$8',[next.level,next.xp,next.power,next.hp,next.max_hp,next.energy,jid,p.id])
     if(p.active)await c.query('UPDATE pets SET level=$1,xp=$2,power=$3,hp=$4,max_hp=$5,energy=$6 WHERE jid=$7',[next.level,next.xp,next.power,next.hp,next.max_hp,next.energy,jid])
     changes.push({id:Number(p.id),name:adminName(p.name),species:p.species,before:snapshot(p),...next})
    }
   }
   const receipt={actor:ctx.actor,target:jid,action,value,changes}
   await c.query("INSERT INTO trevo_settings(key,value,updated_at) VALUES($1,$2::jsonb,EXTRACT(EPOCH FROM NOW())::bigint)",[receiptKey,JSON.stringify(receipt)])
   await c.query("INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES($1,$2,0,'admin_pet_adjustment',$3)",[ctx.actor,jid,JSON.stringify({key:receiptKey,action,value,changes})])
   await c.query('COMMIT')
   return receipt
  }catch(e){await c.query('ROLLBACK');throw e}finally{c.release()}
 }
 const authorizeWebSummon=(ctx,target)=>{guard(ctx,target);if(ctx.selfOnly)throw Error('Autorização especial indisponível.');return authorizeV2WebSummonAward(db,{enabled:enabled(),ctx,target})}
 return {roster,getPlayer,readPets,grantChoices,preview,apply,authorizeWebSummon,...createV2AdminGeneral({db,enabled})}
}
