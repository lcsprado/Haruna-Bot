import {randomInt} from 'node:crypto'
import {NATAL_PHASE2_END,NATAL_PHASE2_PRODUCTS,NATAL_PHASE2_STONE_IDS,natalPhase2Open,natalPhase2Catalog,natalPhase2PurchasePlan} from './natal-alpha-phase2-policy.js'
import {prepareNatalNoelBlade,grantNatalNoelBlade,prepareNatalNoelForge,advanceNatalNoelBlade} from './natal-noel-blade-v2.js'
import {prepareNatalNoelReindeer,grantNatalNoelReindeer} from './natal-noel-reindeer-v2.js'
import {MINING_TICK_SECONDS,modernMiningPolicy} from './mining-session-v2.js'
// Natal Alpha 2026: núcleo transacional separado do motor de recompensas.
// Não instalar/ativar em produção antes da homologação integral.
export const natalRuntimeEnabled=(env=process.env)=>env.ALPHA_NATAL_2026==='enabled'&&env.ALPHA_REBOOT_MODE==='classes_only'
const canonicalJid=jid=>typeof jid==='string'&&/^[0-9]+@s\.whatsapp\.net$/.test(jid)
async function eligible(c,jid){
 if(!canonicalJid(jid))return false
 return Boolean((await c.query("SELECT 1 FROM users u JOIN stats s USING(jid) WHERE u.jid=$1 AND s.class_applied=TRUE AND NOT u.banned",[jid])).rowCount)
}
export const NATAL_START=Date.parse('2026-12-01T00:00:00-03:00')
export const NATAL_END=Date.parse('2026-12-25T00:00:00-03:00')
// Segunda loja abriu no Natal; missões retomam apenas a partir de 30/12, sem replay de atividades de 25–29/12.
export const NATAL_EARN_RESUME=Date.parse('2026-12-30T00:00:00-03:00')
export const NATAL_EARN_END=NATAL_PHASE2_END
export const natalEarnOpen=(now=Date.now())=>Number.isFinite(now)&&now>=NATAL_START&&(now<NATAL_END||(now>=NATAL_EARN_RESUME&&now<NATAL_EARN_END))
export const NATAL_DAILY_LIMIT=20
export const NATAL_GROUP_LIMITS=Object.freeze({silver:4,gold:2,supreme:1,stone:4,box:5,potion:3})
const categories={xp:'XP',pet:'Pet',sorte:'Sorte',dinheiro:'Fortuna'}
const products=[]
for(const [tier,minutes,prices] of [['silver',60,[35,30,40,35]],['gold',120,[60,50,70,60]]]){
 for(const [i,effect] of Object.keys(categories).entries()){
  products.push({id:tier+'_'+effect,name:'Ampulheta '+(tier==='silver'?'Prateada':'Dourada')+' de '+categories[effect],group:tier,price:prices[i],minutes,effects:[effect]})
 }
}
products.push({id:'supreme',name:'Ampulheta Suprema de Natal',group:'supreme',price:100,minutes:60,effects:['xp','pet','sorte']})
for(const [family,name,price] of [['forca','Força',30],['fortaleza','Fortaleza',30],['agilidade','Agilidade',30],['precisao','Precisão',40],['furia','Fúria',40],['potencia','Potência',40],['protecao','Proteção',40]]){
 products.push({id:'stone_'+family,name:'Pedra da '+name+' Épica',group:'stone',price,itemId:'pedra_'+family+'_epica_alpha',quantity:1,family})
}
products.push({id:'box',name:'Caixa Épica',group:'box',price:15,itemId:'caixa_epica',quantity:1},{id:'potion',name:'10 Poções Full de Pet',group:'potion',price:25,itemId:'pocao_pet_full',quantity:10})
export const NATAL_PRODUCTS=Object.freeze(Object.fromEntries(products.map(p=>[p.id,Object.freeze({...p,...(p.effects?{effects:Object.freeze(p.effects)}:{})})])))
export function natalDay(now=Date.now()){
 return new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(now))
}
export function natalPhase(now=Date.now()){
 return now<NATAL_START?'before':now<NATAL_END?'first':'reserved'
}
// Raids/other goals: completion day. Mining: paid time split by activity day in Brasília.
export const NATAL_MISSIONS=Object.freeze([
 {id:'daily',counter:'daily',title:'Quadro de missões diárias',target:1,stars:4,unit:'quadro'},
 {id:'raid30',counter:'raid30',title:'Raids manuais Lv. 30–40',target:15,stars:1,unit:'vitórias'},
 {id:'raid50',counter:'raid50',title:'Raids manuais Lv. 50–55',target:10,stars:2,unit:'vitórias'},
 {id:'raid60',counter:'raid60',title:'Raids manuais Lv. 60+',target:5,stars:3,unit:'vitórias'},
 {id:'mining3',counter:'mining',title:'Mineração resgatada — 3h',target:10800,stars:3,unit:'segundos'},
 {id:'mining6',counter:'mining',title:'Mineração resgatada — 6h',target:21600,stars:7,unit:'segundos'},
 {id:'weeklyBoss',counter:'weeklyBoss',title:'Boss semanal vencido (10 mil de dano)',target:1,stars:10,unit:'vitória',bonus:true}
].map(Object.freeze))
// Rotação histórica de 02 a 06/12; a partir de 07/12, Raid 30–40 é fixa no lote.
const NATAL_RAID30_AUTO_START='2026-12-07'
export const NATAL_COOP_RAID_DAY='2026-12-22'
const NATAL_COOP_RAID_MISSION=Object.freeze({id:'raidCoop',counter:'raidCoop',title:'Raids manuais com amigos Lv. 30+ (2+ participantes)',target:5,stars:3,unit:'vitórias'})
const raid30Fixed=day=>day>=NATAL_RAID30_AUTO_START&&day<'2026-12-25'
export const NATAL_ACTIVITY_BONUS_START='2026-12-10'
const NATAL_ACTIVITY_BONUS_START_SEC=Date.parse('2026-12-10T00:00:00-03:00')/1000
const ACTIVITY_BONUS_MISSIONS=Object.freeze([
 {id:'carpinarBonus',counter:'carpinarBonus',title:'Carpinar — 30 min',target:1,stars:1,unit:'sessão',bonus:true,activityBonus:true},
 {id:'sleepBonus',counter:'sleepBonus',title:'Dormir — 30 min',target:1,stars:1,unit:'sessão',bonus:true,activityBonus:true},
 {id:'gtBonus',counter:'gtBonus',title:'GT Racing — participar de 1 prova oficial',target:1,stars:1,unit:'prova',bonus:true,activityBonus:true}
].map(Object.freeze))
const activityBonusOpen=day=>day>=NATAL_ACTIVITY_BONUS_START&&day<'2026-12-25'
const activityBonusKind=kind=>ACTIVITY_BONUS_MISSIONS.some(m=>m.counter===kind)
export function natalActivitySeconds(start,end){
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||end<=start)return 0
 return Math.max(0,Math.min(end,NATAL_END/1000)-Math.max(start,NATAL_ACTIVITY_BONUS_START_SEC))
}
export async function awardNatalTimedActivity(c,jid,kind,start,end,{enabled=false,settledAt=Date.now()}={}){
 if(!enabled||!['carpinarBonus','sleepBonus'].includes(kind)||!Number.isSafeInteger(settledAt)||end*1000>settledAt||natalActivitySeconds(start,end)<1800)return 0
 return awardNatalStars(c,jid,'activity:'+kind+':'+start,kind,{completed:true,seconds:natalActivitySeconds(start,end)},{enabled:true,now:end*1000})
}
// Em 07/12, preservar a meta manual já concluída antes da publicação.
const raid30Grandfathered=(day,progress)=>day===NATAL_RAID30_AUTO_START&&!progress.raid30AutoV5&&Number(progress.raid30)>=15
function missionsForDay(day,progress={}){
 const base=raid30Fixed(day)&&!raid30Grandfathered(day,progress)
  ?NATAL_MISSIONS.map(m=>m.id==='raid30'?{...m,target:25}:m)
  :NATAL_MISSIONS
 const scheduled=day===NATAL_COOP_RAID_DAY?base.map(m=>m.id==='raid60'?NATAL_COOP_RAID_MISSION:m):base
 return activityBonusOpen(day)?[...scheduled,...ACTIVITY_BONUS_MISSIONS]:scheduled
}
export function natalRaidMode(counter,day='2026-12-01'){
 // Recuperação 30–31/12: Raids vencidas manuais ou por Raidlote contam igualmente.
 if(day>='2026-12-30'&&day<='2026-12-31'&&['raid30','raid50','raid60'].includes(counter))return 'both'
 // Exceção aprovada exclusivamente para 04/12: as duas modalidades compartilham a meta.
 if(counter==='raid50'&&day==='2026-12-04')return 'both'
 if(counter==='raid30'&&raid30Fixed(day))return 'lote'
 if(day<'2026-12-02'||day>='2026-12-25')return 'manual'
 const even=Number(day.slice(-2))%2===0
 return (counter==='raid30'&&even||counter==='raid50'&&!even)?'lote':'manual'
}
export function natalMissionEvent(kind,{level=0,seconds=0,manual=false,automatic=false,won=false,completed=false}={},day='2026-12-01'){
 if(!completed)return null
 if(activityBonusKind(kind)){
  if(!activityBonusOpen(day))return null
  if(kind!=='gtBonus'&&(!Number.isSafeInteger(seconds)||seconds<1800))return null
  return {counter:kind,amount:1}
 }
 if(kind==='daily')return {counter:'daily',amount:1}
 if(kind==='raid'&&won&&Number.isSafeInteger(level)&&manual!==automatic){
  const counter=level>=30&&level<=40?'raid30':level>=50&&level<=55?'raid50':level>=60?'raid60':null
  const mode=natalRaidMode(counter,day)
  if(counter==='raid60'&&day===NATAL_COOP_RAID_DAY)return null
  if(counter&&(mode==='both'||mode===(automatic?'lote':'manual')))return {counter,amount:1}
 }
 if(kind==='mining'&&Number.isSafeInteger(seconds)&&seconds>0)return {counter:'mining',amount:seconds}
 if(kind==='weeklyBoss'&&won)return {counter:'weeklyBoss',amount:1}
 return null
}
// Independent goal, same settlement receipt as the normal Raid goal. Count only meaningful, distinct reward-eligible participants.
export function natalCoopRaidEvent({level=0,manual=false,automatic=false,won=false,completed=false,contributors=0}={},day='2026-12-01'){
 if(day!==NATAL_COOP_RAID_DAY||completed!==true||won!==true||manual!==true||automatic!==false||!Number.isSafeInteger(level)||level<30||!Number.isSafeInteger(contributors)||contributors<2)return null
 return {counter:'raidCoop',amount:1}
}
export function natalMissionStatus(progress={},day='2026-12-01'){
 return missionsForDay(day,progress).map(m=>{
  const value=Math.min(m.target,Math.max(0,Number(progress[m.counter])||0))
  const mode=m.counter==='raid30'&&raid30Grandfathered(day,progress)?'manual':natalRaidMode(m.counter,day)
  const title=mode==='both'?m.title.replace('Raids manuais','Raids manuais ou automáticas (Raidlote)'):mode==='lote'?m.title.replace('Raids manuais','Raids automáticas (Raidlote)'):m.title
  return {...m,title,value,completed:value>=m.target}
 })
}
export function natalMissionAdvance(progress,event,day='2026-12-01'){
 const goals=missionsForDay(day,progress).filter(m=>m.counter===event.counter)
 if(!goals.length||!Number.isSafeInteger(event.amount)||event.amount<=0)return {progress,base:0,completed:[]}
 const previous=Math.max(0,Number(progress[event.counter])||0)
 const value=Math.min(Math.max(...goals.map(m=>m.target)),previous+event.amount)
 const completed=goals.filter(m=>previous<m.target&&value>=m.target)
 const marker=event.counter==='raid30'&&day===NATAL_RAID30_AUTO_START&&!raid30Grandfathered(day,progress)?{raid30AutoV5:true}:{}
 return {progress:{...progress,[event.counter]:value,...marker},base:completed.reduce((n,m)=>n+m.stars,0),completed:completed.map(m=>m.id)}
}
export function natalPurchasePlan(id,{balance=0,purchases={},available=true}={}){
 const p=Object.hasOwn(NATAL_PRODUCTS,id)?NATAL_PRODUCTS[id]:null
 if(!p||!available)throw Error('Item indisponível.')
 const bought=Object.entries(purchases).reduce((sum,[key,n])=>sum+(NATAL_PRODUCTS[key]?.group===p.group?Number(n):0),0)
 if(bought>=NATAL_GROUP_LIMITS[p.group]||(p.family&&Number(purchases[id]||0)>=2))throw Error('Limite de compra atingido.')
 if(balance<p.price)throw Error('Estrelas insuficientes.')
 return {...p,balanceAfter:balance-p.price}
}
export function natalActiveEffects(activations,now=Date.now()){
 return new Set((activations||[]).filter(a=>Number(a.startsAt)<=now&&now<Number(a.endsAt)).flatMap(a=>NATAL_PRODUCTS[a.id]?.effects||[]))
}
export function natalActivationPlan(id,activations,now=Date.now(),legacyXpActive=false){
 const p=Object.hasOwn(NATAL_PRODUCTS,id)?NATAL_PRODUCTS[id]:null
 if(!p?.effects)throw Error('Ampulheta inválida.')
 const active=natalActiveEffects(activations,now)
 if(legacyXpActive)active.add('xp')
 if(p.effects.some(e=>active.has(e)))throw Error('Já existe um bônus desse tipo ativo.')
 return {id,startsAt:now,endsAt:now+p.minutes*60000}
}
// A loja mantém ampulhetas vinculadas em carteira própria, fora de inventários/mercado.
// Compras e ativações usam o mesmo lock de conta, com recibos idempotentes.
export async function initNatalStore(db){
 await db.query(`
 CREATE TABLE IF NOT EXISTS natal_alpha_accounts (
   jid TEXT PRIMARY KEY, stars INTEGER NOT NULL DEFAULT 0 CHECK(stars>=0),
   purchases JSONB NOT NULL DEFAULT '{}'::jsonb, holdings JSONB NOT NULL DEFAULT '{}'::jsonb,
   activations JSONB NOT NULL DEFAULT '[]'::jsonb
 );
 CREATE TABLE IF NOT EXISTS natal_alpha_days (
   jid TEXT NOT NULL, day_key TEXT NOT NULL, earned INTEGER NOT NULL DEFAULT 0 CHECK(earned BETWEEN 0 AND 20),
   PRIMARY KEY(jid,day_key)
 );
 ALTER TABLE natal_alpha_days ADD COLUMN IF NOT EXISTS progress JSONB NOT NULL DEFAULT '{}'::jsonb;
 CREATE TABLE IF NOT EXISTS natal_alpha_rebalances (version INTEGER PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now());
 CREATE TABLE IF NOT EXISTS natal_alpha_receipts (
   jid TEXT NOT NULL, operation TEXT NOT NULL, request_key TEXT NOT NULL,
   result JSONB NOT NULL, PRIMARY KEY(jid,operation,request_key)
 );
 `)
}
async function account(c,jid){
 await c.query("INSERT INTO natal_alpha_accounts(jid) VALUES($1) ON CONFLICT DO NOTHING",[jid])
 return (await c.query("SELECT * FROM natal_alpha_accounts WHERE jid=$1 FOR UPDATE",[jid])).rows[0]
}
async function prior(c,jid,operation,key){
 return (await c.query("SELECT result FROM natal_alpha_receipts WHERE jid=$1 AND operation=$2 AND request_key=$3",[jid,operation,key])).rows[0]?.result
}
async function receipt(c,jid,operation,key,result){
 await c.query("INSERT INTO natal_alpha_receipts(jid,operation,request_key,result) VALUES($1,$2,$3,$4::jsonb)",[jid,operation,key,JSON.stringify(result)])
 return result
}
function assertKey(key){
 if(typeof key!=='string'||!key.trim()||key.length>512)throw Error('Identificador da operação inválido.')
}
// Rebuild only the old rules' evidence. V2 progress is already accumulated, V1
// receipts have no counters. Keep receipts, purchases and activations immutable.
const FIRST_LIVE_SECONDS=Math.floor(Date.parse('2026-12-01T11:07:28-03:00')/1000)
export async function reconcileNatalBalances(db){
 return natalTransaction(db,async c=>{
  await c.query('LOCK TABLE natal_alpha_accounts,natal_alpha_days,natal_alpha_receipts,natal_alpha_rebalances IN SHARE ROW EXCLUSIVE MODE')
  const marker=await c.query('INSERT INTO natal_alpha_rebalances(version) VALUES(3) ON CONFLICT DO NOTHING RETURNING version')
  if(!marker.rowCount)return {applied:false}
  const accounts=(await c.query('SELECT * FROM natal_alpha_accounts ORDER BY jid')).rows
  const days=(await c.query('SELECT * FROM natal_alpha_days ORDER BY jid,day_key')).rows
  const receipts=(await c.query("SELECT jid,request_key,result FROM natal_alpha_receipts WHERE operation='earn'")).rows
  const legacy=receipts.filter(r=>!r.result.missionVersion)
  const receiptKeys=new Set(receipts.map(r=>r.jid+'|'+r.request_key))
  const dayMap=new Map(days.map(d=>[d.jid+'|'+d.day_key,{...d,progress:{...d.progress}}]))
  const accountMap=new Map(accounts.map(a=>[a.jid,a]))
  function ensureDay(jid,day){
   const key=jid+'|'+day
   if(!dayMap.has(key))dayMap.set(key,{jid,day_key:day,earned:0,progress:{}})
   return dayMap.get(key)
  }
  function add(jid,day,event){
   if(!event||day<'2026-12-01'||day>='2026-12-25')return
   const d=ensureDay(jid,day)
   d.progress=natalMissionAdvance(d.progress,event).progress
  }
  for(const r of legacy){
   const {kind,day}=r.result
   if(kind==='mining')continue // full mining durations reconstructed below
   if(!['raid','daily','weeklyBoss'].includes(kind))throw Error('Recibo de Natal legado desconhecido.')
   const level=kind==='raid'?Number(r.request_key.split(':').at(-1)):0
   if(kind==='raid'&&(!Number.isSafeInteger(level)||level<30))throw Error('Recibo de Raid legado sem nível válido.')
   add(r.jid,day,natalMissionEvent(kind,{completed:true,manual:true,won:true,level}))
  }
  // Include full expeditions claimed since the actual launch, including 30 min
  // sessions that V1 did not record. V2 receipts are already in progress.
  const hasMining=(await c.query("SELECT to_regclass('public.mining_expeditions') IS NOT NULL AS present")).rows[0].present
  const mines=hasMining?(await c.query("SELECT id,jid,started_at,ends_at,claimed_at FROM mining_expeditions WHERE status='claimed' AND claimed_at>=ends_at AND claimed_at >= $1 AND claimed_at < $2",[FIRST_LIVE_SECONDS,NATAL_END/1000])).rows:[]
  const mineByKey=new Map(mines.map(m=>[m.jid+'|mining:'+m.id,m]))
  for(const r of legacy.filter(r=>r.result.kind==='mining')){
   if(!mineByKey.has(r.jid+'|'+r.request_key))throw Error('Duração de mineração legada não comprovada.')
  }
  const legacyMineKeys=new Set(legacy.filter(r=>r.result.kind==='mining').map(r=>r.jid+'|'+r.request_key))
  for(const m of mines){
   const key='mining:'+m.id, composite=m.jid+'|'+key
   if(receiptKeys.has(composite)&&!legacyMineKeys.has(composite))continue
   if(!accountMap.has(m.jid)){
    if(!await eligible(c,m.jid))continue
    const a=await account(c,m.jid)
    accountMap.set(m.jid,a);accounts.push(a)
   }
   const day=natalDay(Number(m.claimed_at)*1000)
   const event=natalMissionEvent('mining',{completed:true,seconds:Number(m.ends_at)-Number(m.started_at)})
   if(!event)throw Error('Duração de mineração inválida.')
   add(m.jid,day,event)
   if(!receiptKeys.has(composite))await receipt(c,m.jid,'earn',key,{kind:'mining',day,earned:0,missionVersion:3,reconstructed:true,completed:[]})
  }
  const totals=new Map()
  for(const d of dayMap.values()){
   if(d.day_key<'2026-12-01'||d.day_key>='2026-12-25')continue
   const ms=natalMissionStatus(d.progress)
   const daily=ms.filter(m=>m.completed&&!m.bonus).reduce((n,m)=>n+m.stars,0)
   const bonus=ms.filter(m=>m.completed&&m.bonus).reduce((n,m)=>n+m.stars,0)
   const t=totals.get(d.jid)||{old:0,next:0}
   t.old+=Number(d.earned);t.next+=daily+bonus;totals.set(d.jid,t)
   await c.query('INSERT INTO natal_alpha_days(jid,day_key,earned,progress) VALUES($1,$2,$3,$4::jsonb) ON CONFLICT(jid,day_key) DO UPDATE SET earned=EXCLUDED.earned,progress=EXCLUDED.progress',[d.jid,d.day_key,daily,JSON.stringify(d.progress)])
  }
  for(const a of accounts){
   const t=totals.get(a.jid)||{old:0,next:0}
   const oldBalance=Number(a.stars),uncapped=oldBalance+t.next-t.old
   // Do not delete purchased items or create a negative wallet. Audit any
   // excess already spent separately rather than silently taking inventory.
   const balance=Math.max(0,uncapped)
   await c.query('UPDATE natal_alpha_accounts SET stars=$2 WHERE jid=$1',[a.jid,balance])
   await receipt(c,a.jid,'rebalance','daily-targets-v3',{version:3,oldEarned:t.old,newEarned:t.next,oldBalance,balance,delta:balance-oldBalance,spentExcess:Math.max(0,-uncapped)})
  }
  return {applied:true,accounts:accounts.length}
 })
}

/** Paid seconds only. BRT in Dec 2026 is UTC-03. */
export function natalMiningSlices(start,creditedSeconds){
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(creditedSeconds)||creditedSeconds<=0||creditedSeconds>43200)return []
 const slices=[]
 for(const [windowStart,windowEnd] of [[FIRST_LIVE_SECONDS,NATAL_END/1000],[NATAL_EARN_RESUME/1000,NATAL_EARN_END/1000]]){
  const end=Math.min(start+creditedSeconds,windowEnd)
  let cursor=Math.max(start,windowStart)
  while(cursor<end){
   const nextMidnight=(Math.floor((cursor-10800)/86400)+1)*86400+10800
   const to=Math.min(end,nextMidnight)
   slices.push({day:natalDay(cursor*1000),from:cursor,seconds:to-cursor})
   cursor=to
  }
 }
 return slices
}
/** Reconstruct actual paid ticks from a successful persisted claim, never planned hours. */
export function natalMiningClaimSeconds(row){
 if(row.status!=='claimed'||row.claimed_at==null)return 0
 const start=Number(row.started_at),end=Number(row.ends_at),claimed=Number(row.claimed_at)
 if(![start,end,claimed].every(Number.isSafeInteger)||end<=start||end-start>43200||claimed<start)return 0
 const elapsed=Math.min(end,claimed)-start
 if(modernMiningPolicy(row.policy_version))return Math.floor(elapsed/MINING_TICK_SECONDS)*MINING_TICK_SECONDS
 return claimed>=end?end-start:0
}
const miningDayKey=(id,day)=>'mining-day:'+id+':'+day
const miningGoalStars=seconds=>NATAL_MISSIONS.filter(m=>m.counter==='mining'&&seconds>=m.target).reduce((n,m)=>n+m.stars,0)
/** Only called inside the actual settlement transaction. Late claims preserve activity day. */
export async function awardNatalMining(c,jid,id,start,creditedSeconds,{enabled=false,settledAt=Date.now()}={}){
 if(!enabled||!canonicalJid(jid)||!Number.isSafeInteger(settledAt)||start+creditedSeconds>Math.floor(settledAt/1000))return 0
 let total=0
 for(const slice of natalMiningSlices(start,creditedSeconds)){
  total+=await awardNatalStars(c,jid,miningDayKey(id,slice.day),'mining',{completed:true,seconds:slice.seconds},{enabled:true,now:slice.from*1000})
 }
 return total
}
/** Source-backed v4 correction. Lock mining first to serialize concurrent claims.
 * Preserve other counters, old receipts, purchases and holdings. Adjust only net balance.
 */
export async function reconcileNatalMiningDays(db){
 return natalTransaction(db,async c=>{
  const hasMining=(await c.query("SELECT to_regclass('public.mining_expeditions') IS NOT NULL AS present")).rows[0].present
  if(!hasMining)return {applied:false,reason:'mining-unavailable'}
  await c.query('LOCK TABLE mining_expeditions IN SHARE MODE')
  await c.query('LOCK TABLE natal_alpha_accounts,natal_alpha_days,natal_alpha_receipts,natal_alpha_rebalances IN SHARE ROW EXCLUSIVE MODE')
  const marker=await c.query('INSERT INTO natal_alpha_rebalances(version) VALUES(4) ON CONFLICT DO NOTHING RETURNING version')
  if(!marker.rowCount)return {applied:false}
  const mines=(await c.query("SELECT id,jid,started_at,ends_at,claimed_at,status,policy_version FROM mining_expeditions WHERE status='claimed' AND claimed_at >= $1 AND started_at < $2 ORDER BY started_at,id",[FIRST_LIVE_SECONDS,NATAL_END/1000])).rows
  const oldDays=(await c.query("SELECT jid,day_key,earned,progress FROM natal_alpha_days WHERE day_key >= '2026-12-01' AND day_key < '2026-12-25' AND progress ? 'mining'")).rows
  const existing=(await c.query("SELECT jid,request_key,result FROM natal_alpha_receipts WHERE operation='earn' AND result->>'kind'='mining'")).rows
  const sourceKeys=new Set(mines.map(m=>m.jid+'|mining:'+m.id))
  const validDayKeys=new Set(mines.flatMap(m=>natalMiningSlices(Number(m.started_at),natalMiningClaimSeconds(m)).map(s=>m.jid+'|'+miningDayKey(m.id,s.day))))
  for(const r of existing){
   const key=r.jid+'|'+r.request_key
   if(!sourceKeys.has(key)&&!validDayKeys.has(key))throw Error('Recibo de mineração sem expedição comprovada.')
  }
  const receiptKeys=new Set(existing.map(r=>r.jid+'|'+r.request_key))
  const groups=new Map()
  const group=jid=>{if(!groups.has(jid))groups.set(jid,{mines:[],oldDays:[]});return groups.get(jid)}
  for(const m of mines)group(m.jid).mines.push(m)
  for(const d of oldDays)group(d.jid).oldDays.push(d)
  let accounts=0,netDelta=0
  for(const [jid,g] of groups){
   if(!await eligible(c,jid))continue
   const secondsByDay=new Map(g.oldDays.map(d=>[d.day_key,0]))
   const sources=[]
   for(const m of g.mines){
    for(const slice of natalMiningSlices(Number(m.started_at),natalMiningClaimSeconds(m))){
     secondsByDay.set(slice.day,Math.min(21600,(secondsByDay.get(slice.day)||0)+slice.seconds))
     sources.push({key:miningDayKey(m.id,slice.day),...slice})
    }
   }
   if(!secondsByDay.size)continue
   if(!g.mines.length)throw Error('Progresso de mineração sem expedição comprovada.')
   const a=await account(c,jid)
   let delta=0
   const days=[]
   for(const [day,seconds] of [...secondsByDay].sort(([a],[b])=>a.localeCompare(b))){
    await c.query("INSERT INTO natal_alpha_days(jid,day_key) VALUES($1,$2) ON CONFLICT DO NOTHING",[jid,day])
    const row=(await c.query("SELECT earned,progress FROM natal_alpha_days WHERE jid=$1 AND day_key=$2 FOR UPDATE",[jid,day])).rows[0]
    const oldSeconds=Math.max(0,Number(row.progress?.mining)||0)
    const change=miningGoalStars(seconds)-miningGoalStars(oldSeconds)
    const earned=Number(row.earned)+change
    if(earned<0||earned>NATAL_DAILY_LIMIT)throw Error('Teto de estrelas inconsistente na reconciliação de mineração.')
    const progress={...row.progress,mining:seconds}
    await c.query("UPDATE natal_alpha_days SET earned=$3,progress=$4::jsonb WHERE jid=$1 AND day_key=$2",[jid,day,earned,JSON.stringify(progress)])
    days.push({day,oldSeconds,seconds,delta:change})
    delta+=change
   }
   const oldBalance=Number(a.stars),balance=Math.max(0,oldBalance+delta)
   await c.query("UPDATE natal_alpha_accounts SET stars=$2 WHERE jid=$1",[jid,balance])
   for(const s of sources){
    if(!receiptKeys.has(jid+'|'+s.key))await receipt(c,jid,'earn',s.key,{kind:'mining',day:s.day,seconds:s.seconds,earned:0,missionVersion:4,reconstructed:true,completed:[]})
   }
   await receipt(c,jid,'rebalance','mining-activity-days-v4',{version:4,oldBalance,balance,delta:balance-oldBalance,entitlementDelta:delta,spentExcess:Math.max(0,-oldBalance-delta),days})
   accounts++;netDelta+=balance-oldBalance
  }
  return {applied:true,accounts,netDelta}
 })
}

/**
 * Compensação única e comprovada de 30–31/12. Executar na inicialização da V2,
 * antes do consumidor WhatsApp. Identificadores das fontes originais servem como
 * chaves de recibo idempotentes, como nos caminhos normais de mineração/Raid.
 * Não lê/corrige dias de 25–29/12; não reabre outras lojas.
 */
export async function reconcileNatalResumedSources(db){
 return natalTransaction(db,async c=>{
  const inserted=await c.query('INSERT INTO natal_alpha_rebalances(version) VALUES(5) ON CONFLICT DO NOTHING RETURNING version')
  if(!inserted.rowCount)return {applied:false}
  const summary={applied:true,mines:0,raids:0,completedDaily:0,stars:0}
  // Não tratar sessão ativa como vitória: apenas claims liquidated e attempts WON.
  const mines=(await c.query(`SELECT id,jid,started_at,ends_at,claimed_at,status,policy_version
    FROM mining_expeditions WHERE status='claimed' AND claimed_at >= $1
      AND started_at < $2 ORDER BY claimed_at,id`,[NATAL_EARN_RESUME/1000,NATAL_EARN_END/1000])).rows
  for(const m of mines){
   const paid=natalMiningClaimSeconds(m)
   if(!paid)continue
   const stars=await awardNatalMining(c,m.jid,String(m.id),Number(m.started_at),paid,{enabled:true,settledAt:Number(m.claimed_at)*1000})
   summary.mines++;summary.stars+=stars
  }
  const claims=(await c.query(`SELECT jid,day_key FROM daily_reward_claims
    WHERE reward_type='all_five' AND day_key BETWEEN '2026-12-30' AND '2026-12-31'
    ORDER BY day_key,jid`)).rows
  for(const d of claims){
   const timestamp=Date.parse(d.day_key+'T12:00:00-03:00')
   summary.stars+=await awardNatalStars(c,d.jid,'daily:'+d.day_key,'daily',{completed:true},{enabled:true,now:timestamp})
   summary.completedDaily++
  }
  const raids=(await c.query(`SELECT a.id,j.jid,a.level,a.finished_at
    FROM raid_lote_attempts a JOIN raid_lote_jobs j ON j.id=a.job_id
    WHERE a.status='won' AND a.finished_at >= $1 AND a.finished_at < $2
      AND (a.level BETWEEN 30 AND 40 OR a.level BETWEEN 50 AND 55 OR a.level >= 60)
    ORDER BY a.finished_at,a.id`,[new Date(NATAL_EARN_RESUME),new Date(NATAL_EARN_END)])).rows
  if(raids.length>10000)throw Error('Quantidade anormal de Raidlote, reconciliacao abortada.')
  for(const r of raids){
   const now=new Date(r.finished_at).getTime()
   const stars=await awardNatalStars(c,r.jid,'raidlote:'+r.id+':'+r.level,'raid',
     {completed:true,manual:false,automatic:true,won:true,level:Number(r.level)},{enabled:true,now})
   summary.raids++;summary.stars+=stars
  }
  return summary
 })
}

// Chamar apenas após conclusão real, dentro da transação da recompensa original.
export async function awardNatalStars(c,jid,key,kind,details,{now=Date.now(),enabled=false}={}){
 if(!enabled||!natalEarnOpen(now)||!canonicalJid(jid))return 0
 const day=natalDay(now)
 const event=natalMissionEvent(kind,details,day)
 const coop=kind==='raid'?natalCoopRaidEvent(details,day):null
 const events=[event,coop].filter(Boolean)
 if(!events.length||!await eligible(c,jid))return 0
 assertKey(key)
 const a=await account(c,jid)
 const previous=await prior(c,jid,'earn',key)
 if(previous)return 0
 await c.query("INSERT INTO natal_alpha_days(jid,day_key) VALUES($1,$2) ON CONFLICT DO NOTHING",[jid,day])
 const row=(await c.query("SELECT earned,progress FROM natal_alpha_days WHERE jid=$1 AND day_key=$2 FOR UPDATE",[jid,day])).rows[0]
 const plan=events.reduce((acc,next)=>{
  const step=natalMissionAdvance(acc.progress,next,day)
  return {progress:step.progress,base:acc.base+step.base,completed:[...acc.completed,...step.completed]}
 },{progress:row.progress||{},base:0,completed:[]})
 const extra=kind==='weeklyBoss'||activityBonusKind(kind)
 const bonus=extra?plan.base:0
 const daily=extra?0:Math.max(0,Math.min(plan.base,NATAL_DAILY_LIMIT-Number(row.earned)))
 const earned=daily+bonus
 await c.query('UPDATE natal_alpha_days SET earned=earned+$3,progress=$4::jsonb WHERE jid=$1 AND day_key=$2',[jid,day,daily,JSON.stringify(plan.progress)])
 if(earned){
  await c.query("UPDATE natal_alpha_accounts SET stars=stars+$2 WHERE jid=$1",[jid,earned])
 }
 await receipt(c,jid,'earn',key,{kind,day,earned,balance:Number(a.stars)+earned,missionVersion:activityBonusKind(kind)?6:raid30Fixed(day)?5:day>='2026-12-02'?4:3,daily,bonus,completed:plan.completed,...(kind==='raid'?{raidMode:details.automatic?'lote':'manual',level:details.level,...(coop?{coop:true,contributors:details.contributors}:{})}:{})})
 return earned
}
async function buyNatalPhase2(c,jid,id,key,requestedNow){
 const now=requestedNow??Date.now()
 const previous=await prior(c,jid,'buy',key)
 if(previous){if(previous.id!==id)throw Error('Identificador já utilizado.');return previous}
 const p=NATAL_PHASE2_PRODUCTS[id]
 if(!natalPhase2Open(now))throw Error('Segunda loja de Natal indisponível.')
 const grants=p.kind==='stone'?[{itemId:NATAL_PHASE2_STONE_IDS[randomInt(NATAL_PHASE2_STONE_IDS.length)],quantity:1}]:p.grants||[]
 // Lock inventory before seasonal account, in the same order as reward settlement.
 for(const g of [...grants].sort((a,b)=>a.itemId.localeCompare(b.itemId))){
  if(!(await c.query('SELECT 1 FROM items WHERE id=$1',[g.itemId])).rowCount)throw Error('Recompensa indisponível.')
  await c.query('INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,0) ON CONFLICT DO NOTHING',[jid,g.itemId])
  await c.query('SELECT quantity FROM inventories WHERE jid=$1 AND item_id=$2 FOR UPDATE',[jid,g.itemId])
 }
 if(p.kind==='weapon')await prepareNatalNoelBlade(c,jid,{now,enabled:true})
 if(p.kind==='forge')await prepareNatalNoelForge(c,jid,{now,enabled:true})
 if(p.kind==='pet')await prepareNatalNoelReindeer(c,jid)
 const a=await account(c,jid)
 const settlementNow=requestedNow??Date.now()
 const plan=natalPhase2PurchasePlan(id,{now:settlementNow,enabled:true,balance:Number(a.stars),purchases:a.purchases})
 const holdings={...a.holdings}
 let reward=null
 for(const g of grants)await c.query('UPDATE inventories SET quantity=quantity+$3 WHERE jid=$1 AND item_id=$2',[jid,g.itemId,g.quantity])
 if(p.holdingId)holdings[p.holdingId]=Number(holdings[p.holdingId]||0)+1
 if(p.kind==='weapon')reward=await grantNatalNoelBlade(c,jid,{now:settlementNow,enabled:true})
 if(p.kind==='forge')reward=await advanceNatalNoelBlade(c,jid,{now:settlementNow,enabled:true,expectedStars:1+Number(a.purchases[id]||0)})
 if(p.kind==='pet')reward=await grantNatalNoelReindeer(c,jid,{now:settlementNow,enabled:true})
 await c.query('UPDATE natal_alpha_accounts SET stars=$2,purchases=$3::jsonb,holdings=$4::jsonb WHERE jid=$1',[jid,plan.balanceAfter,JSON.stringify(plan.purchasesAfter),JSON.stringify(holdings)])
 return receipt(c,jid,'buy',key,{id,name:plan.name,spent:plan.price,balance:plan.balanceAfter,...(grants.length?{grants}:{}),...(reward?{reward}:{})})
}
export async function buyNatalProduct(c,jid,id,key,{now=null,enabled=false}={}){
 if(!enabled)throw Error('Natal Alpha ainda não está ativo.')
 assertKey(key)
 if(!canonicalJid(jid))throw Error('Conta inválida.')
 await c.query('SELECT jid FROM users WHERE jid=$1 FOR UPDATE',[jid])
 if(!await eligible(c,jid))throw Error('Escolha uma classe e vincule sua conta antes de comprar.')
 if(Object.hasOwn(NATAL_PHASE2_PRODUCTS,id))return buyNatalPhase2(c,jid,id,key,now)
 const p=Object.hasOwn(NATAL_PRODUCTS,id)?NATAL_PRODUCTS[id]:null
 if(!p)throw Error('Item indisponível.')
 const available=Boolean(!p.itemId||(await c.query('SELECT 1 FROM items WHERE id=$1',[p.itemId])).rowCount)
 // Bloqueia o inventário antes da conta sazonal, na mesma ordem da liquidação de recompensas.
 if(p.itemId&&available){
  await c.query("INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,0) ON CONFLICT DO NOTHING",[jid,p.itemId])
  await c.query("SELECT quantity FROM inventories WHERE jid=$1 AND item_id=$2 FOR UPDATE",[jid,p.itemId])
 }
 const a=await account(c,jid)
 const previous=await prior(c,jid,'buy',key)
 if(previous){if(previous.id!==id)throw Error('Identificador já utilizado.');return previous}
 if(natalPhase(now??Date.now())!=='first')throw Error('A primeira loja está fechada. Suas estrelas continuam guardadas.')
 const plan=natalPurchasePlan(id,{balance:Number(a.stars),purchases:a.purchases,available})
 const purchases={...a.purchases,[id]:Number(a.purchases[id]||0)+1}
 const holdings={...a.holdings}
 if(plan.effects)holdings[id]=Number(holdings[id]||0)+1
 else await c.query("INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,$3) ON CONFLICT(jid,item_id) DO UPDATE SET quantity=inventories.quantity+EXCLUDED.quantity",[jid,plan.itemId,plan.quantity])
 await c.query("UPDATE natal_alpha_accounts SET stars=$2,purchases=$3::jsonb,holdings=$4::jsonb WHERE jid=$1",[jid,plan.balanceAfter,JSON.stringify(purchases),JSON.stringify(holdings)])
 return receipt(c,jid,'buy',key,{id,name:plan.name,spent:plan.price,balance:plan.balanceAfter})
}
export async function activateNatalProduct(c,jid,id,key,{now=null,enabled=false}={}){
 if(!enabled)throw Error('Ampulhetas sazonais ainda não disponíveis.')
 assertKey(key)
 if(!canonicalJid(jid))throw Error('Conta inválida.')
 // Mesma ordem do sistema de XP legado (users antes do boost/conta).
 await c.query("SELECT jid FROM users WHERE jid=$1 FOR UPDATE",[jid])
 if(!await eligible(c,jid))throw Error('Escolha uma classe e vincule sua conta antes de ativar.')
 const a=await account(c,jid)
 const previous=await prior(c,jid,'activate',key)
 if(previous){if(previous.id!==id)throw Error('Identificador já utilizado.');return previous}
 if(Number(a.holdings[id]||0)<1)throw Error('Você não possui esta ampulheta.')
 now=now??Date.now()
 const legacy=Boolean((await c.query("SELECT 1 FROM alpha_xp_boosts WHERE jid=$1 AND expires_at>$2 AND bonus_remaining>0",[jid,Math.floor(now/1000)])).rowCount)
 const activation=natalActivationPlan(id,a.activations,now,legacy)
 const holdings={...a.holdings,[id]:Number(a.holdings[id])-1}
 const activations=[...a.activations.filter(x=>Number(x.endsAt)>now),activation]
 await c.query("UPDATE natal_alpha_accounts SET holdings=$2::jsonb,activations=$3::jsonb WHERE jid=$1",[jid,JSON.stringify(holdings),JSON.stringify(activations)])
 return receipt(c,jid,'activate',key,activation)
}
// Ranking uses reconciled mission totals, independent of shop purchases.
export async function readNatalRanking(c,{now=Date.now()}={}){
 if(natalPhase(now)==='before')return []
 const {rows}=await c.query(`SELECT RANK() OVER (ORDER BY earned DESC) AS position,name,earned,balance
   FROM (
    SELECT a.jid,COALESCE(NULLIF(trim(u.push_name),''),'Jogador') AS name,a.stars AS balance,
           COALESCE(SUM(d.earned + CASE WHEN d.progress->>'weeklyBoss'='1' THEN $3::int ELSE 0 END + CASE WHEN d.day_key>=$4 THEN (CASE WHEN d.progress->>'carpinarBonus'='1' THEN 1 ELSE 0 END + CASE WHEN d.progress->>'sleepBonus'='1' THEN 1 ELSE 0 END + CASE WHEN d.progress->>'gtBonus'='1' THEN 1 ELSE 0 END) ELSE 0 END),0) AS earned
    FROM natal_alpha_accounts a
    JOIN users u ON u.jid=a.jid
    JOIN stats s ON s.jid=a.jid AND s.class_applied=TRUE
    LEFT JOIN natal_alpha_days d ON d.jid=a.jid AND d.day_key BETWEEN $1 AND $2
    WHERE NOT u.banned AND a.jid ~ '^[0-9]+@s[.]whatsapp[.]net$'
    GROUP BY a.jid,u.push_name,a.stars
   ) totals
   ORDER BY earned DESC,name ASC,jid ASC
   LIMIT 50`,[natalDay(NATAL_START),natalDay(Math.min(now,NATAL_EARN_END-1)),NATAL_MISSIONS.find(m=>m.id==='weeklyBoss').stars,NATAL_ACTIVITY_BONUS_START])
 return rows.map(r=>{
  const name=String(r.name||'').replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,80)
  return {position:Number(r.position),name:!name||/\d{8,}|@(?:s\.whatsapp\.net|lid|g\.us)|^\+?[\d\s().-]{8,}$/i.test(name)?'Jogador':name,earned:Number(r.earned),balance:Number(r.balance)}
 })
}
export async function readNatalStatus(c,jid,{now=Date.now()}={}){
 const a=(await c.query('SELECT * FROM natal_alpha_accounts WHERE jid=$1',[jid])).rows[0]||{stars:0,purchases:{},holdings:{},activations:[]}
 const d=(await c.query('SELECT earned,progress FROM natal_alpha_days WHERE jid=$1 AND day_key=$2',[jid,natalDay(now)])).rows[0]
 const registered=new Set((await c.query('SELECT id FROM items WHERE id=ANY($1::text[])',[products.filter(p=>p.itemId).map(p=>p.itemId)])).rows.map(r=>r.id))
 const activityBonuses=natalMissionStatus(d?.progress||{},natalDay(now)).filter(m=>m.activityBonus)
 const activityBonusToday=activityBonuses.filter(m=>m.completed).reduce((sum,m)=>sum+m.stars,0)
 return {phase:natalPhase2Open(now)?'second':now>=NATAL_PHASE2_END?'closed':natalPhase(now),earningOpen:natalEarnOpen(now),...(natalPhase2Open(now)?{phase2Products:natalPhase2Catalog({now,enabled:true,purchases:a.purchases}).map(({id,name,price,limit,detail})=>({id,name,price,limit,detail}))}:{}),stars:Number(a.stars),earnedToday:Number(d?.earned||0),dailyLimit:NATAL_DAILY_LIMIT,bonusToday:Math.min(1,Number(d?.progress?.weeklyBoss)||0)*10+activityBonusToday,activityBonusToday,activityBonuses,missions:natalMissionStatus(d?.progress||{},natalDay(now)).filter(m=>!m.bonus),weeklyBoss:{...natalMissionStatus(d?.progress||{}).find(m=>m.bonus)},purchases:a.purchases,holdings:a.holdings,activations:a.activations.filter(x=>Number(x.endsAt)>now),products:products.filter(p=>!p.itemId||registered.has(p.itemId)),limits:NATAL_GROUP_LIMITS}
}
export async function natalMultiplier(c,jid,effect,{now=Date.now(),enabled=false}={}){
 if(!enabled||!canonicalJid(jid))return 1
 const r=(await c.query('SELECT activations FROM natal_alpha_accounts WHERE jid=$1',[jid])).rows[0]
 return natalActiveEffects(r?.activations,now).has(effect)?2:1
}

export async function natalTransaction(db,fn){
 const c=await db.connect()
 try{await c.query('BEGIN');const result=await fn(c);await c.query('COMMIT');return result}
 catch(err){await c.query('ROLLBACK').catch(()=>{});throw err}
 finally{c.release()}
}
// O tempo de início da operação deve vir do servidor, nunca do corpo do cliente.
export async function natalAction(db,jid,action,id,key){
 if(!natalRuntimeEnabled())throw Error('Natal Alpha temporariamente indisponível.')
 if(!await eligible(db,jid))throw Error('Escolha uma classe e vincule sua conta.')
 if(action==='status')return readNatalStatus(db,jid)
 if(action==='ranking')return readNatalRanking(db)
 if(action==='buy')return natalTransaction(db,c=>buyNatalProduct(c,jid,id,key,{enabled:true}))
 if(action==='activate')return natalTransaction(db,c=>activateNatalProduct(c,jid,id,key,{enabled:true}))
 throw Error('Ação de Natal inválida.')
}

// Historical activation receipts survive expiry and later activations.
// Return only completed whole seconds, clipped to actual credited activity.
export function natalIntervals(activations,effect,start,end,globalOverlap=null){
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||end<=start)return []
 const intervals=[]
 for(const a of activations||[]){
  if(!NATAL_PRODUCTS[a.id]?.effects?.includes(effect))continue
  const from=Math.max(start,Math.ceil(Number(a.startsAt)/1000))
  const to=Math.min(end,Math.floor(Number(a.endsAt)/1000))
  if(Number.isSafeInteger(from)&&Number.isSafeInteger(to)&&to>from)intervals.push({from:from-start,to:to-start})
 }
 if(globalOverlap){
  const from=Math.max(0,Number(globalOverlap.from)),to=Math.min(end-start,Number(globalOverlap.to))
  if(Number.isSafeInteger(from)&&Number.isSafeInteger(to)&&to>from)intervals.push({from,to})
 }
 intervals.sort((a,b)=>a.from-b.from)
 const merged=[]
 for(const i of intervals){
  const last=merged.at(-1)
  if(last&&i.from<=last.to)last.to=Math.max(last.to,i.to)
  else merged.push({...i})
 }
 return merged.map(i=>({...i,seconds:i.to-i.from}))
}
export async function readNatalIntervals(c,jid,effect,start,end,{enabled=natalRuntimeEnabled(),globalOverlap=null}={}){
 if(!enabled||!canonicalJid(jid)||end<=start||end*1000<=NATAL_START)return []
 const rows=(await c.query("SELECT result FROM natal_alpha_receipts WHERE jid=$1 AND operation='activate' AND (result->>'startsAt')::bigint<$3 AND (result->>'endsAt')::bigint>$2",[jid,start*1000,end*1000])).rows
 const activations=rows.map(r=>r.result)
 if(!natalIntervals(activations,effect,start,end).length)return []
 return natalIntervals(activations,effect,start,end,globalOverlap)
}
export function natalLinearBonus(base,duration,intervals){
 if(!Number.isSafeInteger(base)||base<0||!Number.isSafeInteger(duration)||duration<=0)return 0
 return Math.floor(base*Math.min(duration,intervals.reduce((n,i)=>n+i.seconds,0))/duration)
}
