import {awardNatalStars,natalRuntimeEnabled} from './natal-alpha.js'
import {db,ensureUser,grantExpInTransaction,petMaxHp,petMaxEnergy} from './db.js'
import {DAILY_V3_START,DAILY_MAIN_TYPES,dailyV3MainMissions,dailyV3SpecialMission,dailySpecialActivity,DAILY_V2_REWARD_START,DAILY_V2_COMPLETION,dailyV2RebalancedRewards,DAILY_V2_SCALED_START,dailyV2ScaledRewards,dailyV2ScaledBudget,DAILY_V2_SCALED_STREAK} from './daily-mission-rotation.js'
import {rebootEconomyEnabled,V2_EVENT_BUDGET} from './reboot-economy-policy.js'

function assertDailyDatabaseMode(databaseName){
 if(databaseName==='alpha_prod_v2'&&!rebootEconomyEnabled())
   throw new Error('Missões bloqueadas: alpha_prod_v2 exige a economia V2.')
}

const TYPES=[...DAILY_MAIN_TYPES,'legend_raid']
const MAIN=[...DAILY_MAIN_TYPES]
const DEFINITIONS=[
  {type:'battle',title:'⚔️ Guerreiro',target:5,cash:25000,xp:500,petXp:0},
  {type:'dungeon',title:'🏰 Explorador',target:2,cash:30000,xp:600,petXp:0},
  {type:'work',title:'💼 Trabalhador',target:3,cash:20000,xp:400,petXp:0},
  {type:'pet_train',title:'🐾 Treinador',target:5,cash:20000,xp:0,petXp:500},
  {type:'boss_damage',title:'👹 Caçador',target:10000,cash:40000,xp:800,petXp:0}
]
// Rotação determinística: cada dia troca as metas, sem alterar tipos de atividade,
// valores de recompensa, sequência, nem as missões já geradas no banco.
const DAILY_ROTATION_START='2026-10-19'
const MISSION_VARIANTS={
 battle:[['⚔️ Guerreiro',5],['⚔️ Duelista',3],['⚔️ Veterano da Arena',7],['⚔️ Mestre de Combate',4]],
 dungeon:[['🏰 Explorador',2],['🏰 Desbravador',3],['🏰 Caçador de Masmorras',1],['🏰 Aventureiro',4]],
 work:[['💼 Trabalhador',3],['💼 Jornada Produtiva',5],['💼 Turno Extra',2],['💼 Maratona de Trabalho',4]],
 pet_train:[['🐾 Treinador',5],['🐾 Mestre dos Pets',3],['🐾 Treino Intensivo',7],['🐾 Cuidador de Lendas',4]],
 boss_damage:[['👹 Caçador',10000],['👹 Destruidor de Boss',20000],['👹 Caçador Implacável',15000],['👹 Golpe Titânico',30000]]
}
function dailyRotatedDefinitions(day){
 if(day<DAILY_ROTATION_START)return DEFINITIONS
 const dayIndex=Math.floor(Date.parse(day+'T12:00:00Z')/86400000)
 return DEFINITIONS.map((mission,i)=>{
   const variants=MISSION_VARIANTS[mission.type]
   const index=((dayIndex*7+i*3)%variants.length+variants.length)%variants.length
   const [title,target]=variants[index]
   return {...mission,title,target}
 })
}
const MONEY=[1,1.5,2,2.5,3],XP=[1,1.25,1.5,1.75,2]
const levelTier=n=>n>=200?4:n>=150?3:n>=100?2:n>=50?1:0
const dateValue=x=>x instanceof Date?x.toISOString().slice(0,10):(String(x||'').match(/\d{4}-\d{2}-\d{2}/)?.[0]||null)
const dateDiff=(a,b)=>Math.round((Date.parse(a+'T12:00:00Z')-Date.parse(b+'T12:00:00Z'))/86400000)
const rebalancedDay=day=>rebootEconomyEnabled()&&day>=DAILY_V2_REWARD_START
const nowDay=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())
const scaledDay=day=>rebootEconomyEnabled()&&day>=DAILY_V2_SCALED_START
const completionFor=(day,level)=>scaledDay(day)?dailyV2ScaledBudget(level).completion:DAILY_V2_COMPLETION
const milestone=(streak,day=nowDay())=>{
 const d=((streak-1)%30)+1
 if(scaledDay(day))return DAILY_V2_SCALED_STREAK[d]||null
 if(rebootEconomyEnabled()){
   const cash=V2_EVENT_BUDGET.dailyStreakMilestones[d]
   const item=d===7||d===14?'caixa_rara':d===21||d===30?'caixa_epica':null
   return cash?{cash,...(item?{item,qty:1}:{})}:null
 }
 const m={3:{cash:50000},7:{cash:150000,item:'caixa_epica',qty:1},14:{cash:300000,item:'caixa_epica',qty:2},21:{cash:500000,item:'caixa_epica',qty:3},30:{cash:1000000,item:'caixa_lendaria',qty:1}}
 return m[d]||null
}
export const DAILY_V2_TYPES=TYPES

async function tx(fn){
 const c=await db.connect()
 try{await c.query('BEGIN');const result=await fn(c);await c.query('COMMIT');return result}
 catch(e){await c.query('ROLLBACK');throw e}finally{c.release()}
}

export async function initDailyV2(){
 const {rows:[database]}=await db.query('SELECT current_database() AS database_name')
 assertDailyDatabaseMode(database.database_name)
 await db.query(`
   ALTER TABLE daily_missions ADD COLUMN IF NOT EXISTS reward_xp INTEGER NOT NULL DEFAULT 0;
   ALTER TABLE daily_missions ADD COLUMN IF NOT EXISTS reward_pet_xp INTEGER NOT NULL DEFAULT 0;
   ALTER TABLE daily_missions ADD COLUMN IF NOT EXISTS level_snapshot INTEGER NOT NULL DEFAULT 0;
   ALTER TABLE daily_missions ADD COLUMN IF NOT EXISTS money_factor NUMERIC NOT NULL DEFAULT 1;
   ALTER TABLE daily_missions ADD COLUMN IF NOT EXISTS xp_factor NUMERIC NOT NULL DEFAULT 1;
   ALTER TABLE daily_streaks ADD COLUMN IF NOT EXISTS last_protection_used_day DATE;
   CREATE TABLE IF NOT EXISTS daily_activity_events(
     jid TEXT NOT NULL REFERENCES users(jid) ON DELETE CASCADE,
     day_key TEXT NOT NULL,
     source_key TEXT NOT NULL,
     activity_type TEXT NOT NULL,
     amount INTEGER NOT NULL,
     created_at BIGINT NOT NULL DEFAULT (EXTRACT(EPOCH FROM NOW())::BIGINT),
     PRIMARY KEY(jid,day_key,source_key)
   );
   CREATE TABLE IF NOT EXISTS daily_reward_claims(
     jid TEXT NOT NULL REFERENCES users(jid) ON DELETE CASCADE,
     day_key TEXT NOT NULL,
     reward_type TEXT NOT NULL,
     created_at BIGINT NOT NULL DEFAULT (EXTRACT(EPOCH FROM NOW())::BIGINT),
     PRIMARY KEY(jid,day_key,reward_type)
   );
 `)
 console.log('[DAILY V2] schema ready')
 if(rebootEconomyEnabled()){
   // Do not run historical user repair or create a smoke-test user in V2.
   validateDailyV2Formulas()
   return
 }
 try{await auditAndRepairLp20261010()}catch(err){console.error('[DAILY V2] LP repair audit failed; no speculative repair',err?.message||err)}
 try{await runDailyV2SmokeTest()}catch(err){console.error('[DAILY V2 SMOKE FAIL]',err?.stack||err)}
}

function matchesScaledMission(row,expected,level){
 return Boolean(row&&expected&&row.title===expected.title&&Number(row.target)===expected.target
   &&Number(row.reward_cash)===expected.cash&&Number(row.reward_xp)===expected.xp
   &&Number(row.reward_pet_xp)===expected.petXp&&Number(row.reward_box)===0
   &&Number(row.level_snapshot)===level&&Number(row.money_factor)===1&&Number(row.xp_factor)===1)
}

async function ensureScaledBoard(c,jid,today,currentLevel,rows){
 const level=Number(rows.find(row=>Number(row.level_snapshot)>0)?.level_snapshot||currentLevel)
 const plan=dailyV2ScaledRewards([...dailyV3MainMissions(today),dailyV3SpecialMission(today,level)],level)
   .map(m=>({...m,petXp:Math.round(m.petXp*(m.type==='legend_raid'?1:XP[levelTier(level)]))}))
 const expected=new Map(plan.map(m=>[m.type,m]))
 const saved=new Map(rows.map(row=>[row.mission_type,row]))
 const mismatches=plan.filter(m=>!matchesScaledMission(saved.get(m.type),m,level))
 const blocked=new Set()
 if(!mismatches.length)return {today,level,expected,blocked}

 const activities=(await c.query(`
   SELECT activity_type,SUM(amount) AS total FROM daily_activity_events
   WHERE jid=$1 AND day_key=$2 GROUP BY activity_type`,[jid,today])).rows
 const totals=new Map(activities.map(a=>[a.activity_type,Number(a.total)]))
 // Take existing row locks in the same order as the claim query.
 for(const m of mismatches.sort((a,b)=>a.type.localeCompare(b.type))){
   const old=saved.get(m.type)
   const activity=m.type==='legend_raid'?dailySpecialActivity(m.title):m.type
   const proven=Math.min(m.target,Math.max(0,totals.get(activity)||0))
   if(old?.claimed){
     // Keep the historical receipt and never claim it again.
     if(proven<m.target)blocked.add(m.type)
     continue
   }
   await c.query(`
     INSERT INTO daily_missions
       (jid,day_key,mission_type,title,target,reward_cash,reward_xp,reward_pet_xp,reward_box,level_snapshot,money_factor,xp_factor,progress)
     VALUES($1,$2,$3,$4,$5,$6,$7,$8,0,$9,1,1,$10)
     ON CONFLICT(jid,day_key,mission_type) DO UPDATE
     SET title=EXCLUDED.title,target=EXCLUDED.target,reward_cash=EXCLUDED.reward_cash,
         reward_xp=EXCLUDED.reward_xp,reward_pet_xp=EXCLUDED.reward_pet_xp,reward_box=0,
         level_snapshot=EXCLUDED.level_snapshot,money_factor=1,xp_factor=1,
         progress=CASE WHEN daily_missions.title=EXCLUDED.title
           THEN LEAST(EXCLUDED.target,GREATEST(daily_missions.progress,EXCLUDED.progress)) ELSE EXCLUDED.progress END
     WHERE NOT daily_missions.claimed`,
     [jid,today,m.type,m.title,m.target,m.cash,m.xp,m.petXp,level,proven])
 }
 return {today,level,expected,blocked}
}

async function ensureRows(c,jid){
 const today=nowDay()
 const scaled=scaledDay(today)
 const ur=await c.query(scaled?`
   SELECT u.level,current_database() AS database_name,
     COALESCE((SELECT jsonb_agg(to_jsonb(m) ORDER BY m.created_at,m.mission_type)
       FROM daily_missions m WHERE m.jid=u.jid AND m.day_key=$2 AND m.mission_type=ANY($3::text[])), '[]'::jsonb) AS mission_rows
   FROM users u WHERE u.jid=$1
 `:`
   SELECT u.level,current_database() AS database_name,
     (SELECT COUNT(*)::integer FROM daily_missions
       WHERE jid=$1 AND day_key=$2 AND mission_type=ANY($3::text[])) AS mission_count
   FROM users u WHERE u.jid=$1
 `,[jid,today,TYPES])
 if(!ur.rows.length)throw new Error('Jogador não encontrado para missões diárias.')
 assertDailyDatabaseMode(ur.rows[0].database_name)
 const level=Number(ur.rows[0].level||1),tier=levelTier(level)
 if(scaled)return ensureScaledBoard(c,jid,today,level,ur.rows[0].mission_rows)
 if(Number(ur.rows[0].mission_count||0)===6)return {today,level,tier}
 const special=today>=DAILY_V3_START
   ?dailyV3SpecialMission(today,level)
   :level<10
     ?{type:'legend_raid',title:'🌟 Caçador de Lendas (alternativa: Boss)',target:2500,cash:25000,xp:1500,petXp:500}
     :{type:'legend_raid',title:'🌟 Caçador de Lendas (Raids)',target:50000,cash:25000,xp:1500,petXp:500}
 // A data de hoje não pode ser reescrita: se as seis linhas já existem,
 // ensureRows retorna antes daqui. O novo quadro começa em 14/11.
 const base=[...(today>=DAILY_V3_START?dailyV3MainMissions(today):dailyRotatedDefinitions(today)),special]
 const rebalanced=rebalancedDay(today)
 const insert=rebalanced?dailyV2RebalancedRewards(base):base
 for(const m of insert){
   const cash=rebootEconomyEnabled()?V2_EVENT_BUDGET.dailyMissionCash[m.type]
     :Math.round(m.cash*(m.type==='legend_raid'?1:MONEY[tier]))
   const missionCash=rebalanced?m.cash:cash
   const xp=rebalanced?m.xp:Math.round(m.xp*(m.type==='legend_raid'?1:XP[tier]))
   const petXp=Math.round(m.petXp*(m.type==='legend_raid'?1:XP[tier]))
   await c.query(`INSERT INTO daily_missions
     (jid,day_key,mission_type,title,target,reward_cash,reward_xp,reward_pet_xp,reward_box,level_snapshot,money_factor,xp_factor)
     VALUES($1,$2,$3,$4,$5,$6,$7,$8,0,$9,$10,$11)
     ON CONFLICT(jid,day_key,mission_type) DO NOTHING`,
     [jid,today,m.type,m.title,m.target,missionCash,xp,petXp,level,rebootEconomyEnabled()?1:MONEY[tier],rebalanced?1:XP[tier]])
   // Só migra missões legadas NÃO resgatadas. O snapshot após isso nunca muda.
   await c.query(`UPDATE daily_missions SET title=$4,target=$5,reward_cash=$6,reward_xp=$7,
       reward_pet_xp=$8,level_snapshot=$9,money_factor=$10,xp_factor=$11,reward_box=0
     WHERE jid=$1 AND day_key=$2 AND mission_type=$3 AND claimed=FALSE AND level_snapshot=0`,
     [jid,today,m.type,m.title,m.target,missionCash,xp,petXp,level,rebootEconomyEnabled()?1:MONEY[tier],rebalanced?1:XP[tier]])
 }
 return {today,level,tier}
}

export async function getDailyMissionsV2(jid){
 await ensureUser(jid)
 return tx(async c=>{
   const ctx=await ensureRows(c,jid)
   const rows=(await c.query(`SELECT mission_type,title,target,reward_cash,reward_xp,reward_pet_xp,
     progress,claimed,level_snapshot FROM daily_missions
     WHERE jid=$1 AND day_key=$2 AND mission_type=ANY($3::text[])
     ORDER BY CASE mission_type WHEN 'battle' THEN 1 WHEN 'dungeon' THEN 2 WHEN 'work' THEN 3 WHEN 'pet_train' THEN 4 WHEN 'boss_damage' THEN 5 WHEN 'raid_damage' THEN 6 WHEN 'game' THEN 7 WHEN 'shop' THEN 8 ELSE 9 END`,
     [jid,ctx.today,ctx.expected?[...ctx.expected.keys()]:TYPES])).rows.map(m=>m.mission_type==='battle'&&m.title==='⚔️ Três Vitórias'?{...m,title:'⚔️ Vitórias em Duelo'}:m)
   const streak=(await c.query('SELECT streak FROM daily_streaks WHERE jid=$1',[jid])).rows[0]?.streak||0
   const already=(await c.query("SELECT 1 FROM daily_reward_claims WHERE jid=$1 AND day_key=$2 AND reward_type='all_five'",[jid,ctx.today])).rowCount>0
   if(rebalancedDay(ctx.today)){
     const bonusClaimed=(await c.query("SELECT 1 FROM daily_reward_claims WHERE jid=$1 AND day_key=$2 AND reward_type='all_six'",[jid,ctx.today])).rowCount>0
     const bonus=completionFor(ctx.today,ctx.expected?ctx.level:Number(rows[0]?.level_snapshot||ctx.level))
     return {day:ctx.today,missions:rows,streak:Number(streak),bonusItem:bonus.item,bonusQty:bonus.fragments,bonusCash:bonus.cash,bonusXp:bonus.xp,bonusBoxId:bonus.boxId||null,bonusBoxQty:bonus.boxQty||0,bonusClaimed,bonusAllSix:true}
   }
   const prize=[['caixa_rara',1],['caixa_rara',2],['caixa_epica',1],['caixa_epica',2],['caixa_epica',3]][levelTier(Number(rows.find(x=>x.mission_type!=='legend_raid')?.level_snapshot||ctx.level))]
   return {day:ctx.today,missions:rows,streak:Number(streak),bonusItem:prize[0],bonusQty:prize[1],bonusClaimed:already}
 })
}

async function creditBox(c,jid,id,qty){
 const exists=await c.query('SELECT id FROM items WHERE id=$1',[id])
 if(!exists.rows.length)throw new Error('Recompensa bloqueada: ID real inexistente '+id)
 await c.query(`INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,$3)
   ON CONFLICT(jid,item_id) DO UPDATE SET quantity=inventories.quantity+EXCLUDED.quantity`,[jid,id,qty])
}

async function givePetExp(c,jid,amount){
 if(amount<=0)return {petXp:0}
 const p=(await c.query('SELECT * FROM pets WHERE jid=$1 FOR UPDATE',[jid])).rows[0]
 if(!p)return {petXp:0,noPet:true}
 const oldXp=Number(p.xp||0),rawXp=Math.min(9900,oldXp+amount)
 const nextLv=Math.min(100,1+Math.floor(rawXp/100)),added=Math.max(0,nextLv-Number(p.level||1))
 const maxHp=petMaxHp(nextLv,rawXp,p.species)
 const maxEnergy=petMaxEnergy(nextLv,p.species)
 await c.query(`UPDATE pets SET xp=$2,level=$3,power=power+$4,max_hp=$5,hp=LEAST($5,hp+$6),
   energy=LEAST($7,energy+$8) WHERE jid=$1`,[jid,rawXp,nextLv,added*2,maxHp,Math.max(0,maxHp-Number(p.max_hp||maxHp)),maxEnergy,added*3])
 await c.query(`UPDATE pet_collection SET xp=$2,level=$3,power=power+$4,max_hp=$5,hp=LEAST($5,hp+$6),
   energy=LEAST($7,energy+$8) WHERE jid=$1 AND active=TRUE`,[jid,rawXp,nextLv,added*2,maxHp,Math.max(0,maxHp-Number(p.max_hp||maxHp)),maxEnergy,added*3])
 return {petXp:rawXp-oldXp}
}

async function creditCash(c,jid,amount,kind,day){
 if(amount<=0)return
 await c.query('UPDATE wallets SET cash=cash+$1 WHERE jid=$2',[amount,jid])
 await c.query(`INSERT INTO transactions(from_jid,to_jid,amount,type,note)
  VALUES('system',$1,$2,$3,$4)`,[jid,amount,'daily_v2',kind+':'+day])
}

async function claimDailyInTx(c,jid,day){
 // Nos golpes seguintes do mesmo dia não é necessário INSERT/SELECT FOR UPDATE.
 // A primeira atividade ainda passa pelo bloqueio transacional original.
 const prior=(await c.query('SELECT streak,best_streak,last_claim_day FROM daily_streaks WHERE jid=$1',[jid])).rows[0]
 if(prior&&dateValue(prior.last_claim_day)===day)
   return {ok:false,streak:Number(prior.streak||0),bestStreak:Number(prior.best_streak||0)}
 await c.query(`INSERT INTO daily_streaks(jid,streak,best_streak,last_claim_day)
    VALUES($1,0,0,NULL) ON CONFLICT(jid) DO NOTHING`,[jid])
 const row=(await c.query('SELECT * FROM daily_streaks WHERE jid=$1 FOR UPDATE',[jid])).rows[0]
 const previous=dateValue(row.last_claim_day)
 if(previous===day)return {ok:false,streak:Number(row.streak||0),bestStreak:Number(row.best_streak||0)}
 const already=await c.query(`INSERT INTO daily_reward_claims(jid,day_key,reward_type) VALUES($1,$2,'daily')
   ON CONFLICT DO NOTHING RETURNING jid`,[jid,day])
 if(!already.rowCount)return {ok:false,streak:Number(row.streak||0),bestStreak:Number(row.best_streak||0)}
 const diff=previous?dateDiff(day,previous):999
 const protectedDay=dateValue(row.last_protection_used_day)
 const protectedGap=diff===2&&(!protectedDay||dateDiff(day,protectedDay)>=30)
 const continued=diff===1||protectedGap
 const streak=continued?Number(row.streak||0)+1:1
 const bestStreak=Math.max(Number(row.best_streak||0),streak)
 const level=Number((await c.query('SELECT level FROM users WHERE jid=$1',[jid])).rows[0]?.level||1)
 const tier=levelTier(level)
 const baseCash=[15000,30000,50000,75000,100000][tier],exp=[300,500,800,1000,1500][tier]
 const effectiveBaseCash=rebootEconomyEnabled()?V2_EVENT_BUDGET.dailyBaseByTier[tier]:baseCash
 const extra=milestone(streak,day),bonusCash=Number(extra?.cash||0)
 if(extra?.item)await creditBox(c,jid,extra.item,extra.qty)
 await creditCash(c,jid,effectiveBaseCash+bonusCash,'daily',day)
 await grantExpInTransaction(c,jid,exp)
 await c.query(`UPDATE daily_streaks SET streak=$2,best_streak=$3,last_claim_day=$4::date,
   last_protection_used_day=CASE WHEN $5 THEN $4::date ELSE last_protection_used_day END,
   updated_at=EXTRACT(EPOCH FROM NOW())::BIGINT WHERE jid=$1`,
   [jid,streak,bestStreak,day,protectedGap])
 console.log('[DAILY V2 CLAIM]',JSON.stringify({jid,day,level,streak,cash:effectiveBaseCash+bonusCash,exp,protectedGap}))
 return {ok:true,amount:effectiveBaseCash,bonusCash,totalCash:effectiveBaseCash+bonusCash,exp,streak,bestStreak,
   protectedGap,continued,eventMultiplier:1,reward:extra?{label:extra.item?(extra.qty+'x '+(extra.item==='caixa_lendaria'?'Caixa Lendária':extra.item==='caixa_rara'?'Caixa Rara':'Caixa Épica')):'Bônus de sequência',itemId:extra.item||null,qty:extra.qty||0,bonusCash}:null,
   next:nextMark(streak,day)}
}

function nextMark(streak,claimDay=nowDay()){
 const day=((Math.max(1,streak)-1)%30)+1
 const next=[3,7,14,21,30].find(n=>n>day)||30
 const scaled=scaledDay(claimDay)?DAILY_V2_SCALED_STREAK[next]:null
 if(scaled)return {day:next,days:Math.max(0,next-day),label:'R$ '+scaled.cash.toLocaleString('pt-BR')+(scaled.item?' + '+scaled.qty+'x '+(scaled.item==='caixa_rara'?'Caixa Rara':'Caixa Épica'):'')}
 const label=(rebootEconomyEnabled()
   ?Object.fromEntries(Object.entries(V2_EVENT_BUDGET.dailyStreakMilestones).map(([d,cash])=>[d,'R$ '+cash.toLocaleString('pt-BR')+([7,14].includes(Number(d))?' + Caixa Rara':[21,30].includes(Number(d))?' + Caixa Épica':'')]))
   :{3:'R$ 50.000',7:'R$ 150.000 + Caixa Épica',14:'R$ 300.000 + 2 Caixas Épicas',21:'R$ 500.000 + 3 Caixas Épicas',30:'R$ 1.000.000 + Caixa Lendária'})[next]
 return {day:next,days:Math.max(0,next-day),label}
}

export async function claimDailyV2(jid){
 await ensureUser(jid)
 return tx(async c=>{
   const {rows:[database]}=await c.query('SELECT current_database() AS database_name')
   assertDailyDatabaseMode(database.database_name)
   return claimDailyInTx(c,jid,nowDay())
 })
}

export async function progressDailyMissionV2(jid,type,amount=1,sourceKey=null,options={}){
 if(!['battle','dungeon','work','pet_train','boss_damage','raid_damage','game','shop'].includes(type))return null
 amount=Math.floor(Number(amount))
 if(!Number.isSafeInteger(amount)||amount<=0)return null
 // Boss já executa ensureUser no primeiro golpe da sessão (inclusive retomadas).
 // ensureRows mantém a conferência de existência em users antes de registrar XP.
 if(!options.skipEnsureUser) await ensureUser(jid)
 return tx(c=>progressDailyMissionV2InTransaction(c,jid,type,amount,sourceKey))
}

// Caller already holds the player lock; arena settlement and mission credit commit together.
export async function progressDailyMissionV2InTransaction(c,jid,type,amount=1,sourceKey=null){
 if(!['battle','dungeon','work','pet_train','boss_damage','raid_damage','game','shop'].includes(type))return null
 amount=Math.floor(Number(amount))
 if(!Number.isSafeInteger(amount)||amount<=0)return null
   const ctx=await ensureRows(c,jid)
   const key=sourceKey?String(sourceKey).slice(0,220):'valid:'+type+':'+Date.now()+':'+Math.random().toString(36).slice(2)
   const recorded=await c.query(`INSERT INTO daily_activity_events(jid,day_key,source_key,activity_type,amount)
     VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING RETURNING jid`,[jid,ctx.today,key,type,amount])
   if(!recorded.rowCount)return {duplicate:true}
   const changes=[]
   const alt=['raid_damage','boss_damage'].includes(type)
     ?(await c.query("SELECT title,target FROM daily_missions WHERE jid=$1 AND day_key=$2 AND mission_type='legend_raid'",[jid,ctx.today])).rows[0]:null
   const specialActivity=alt?dailySpecialActivity(alt.title):'raid_damage'
   // Antes da V3, o dano de Raid também avançava a tarefa de Boss; não
   // modificar retrospectivamente os objetivos do dia anterior.
   const targets=type==='raid_damage'
     ?['raid_damage',...(ctx.today<DAILY_V3_START?['boss_damage']:[]),
       ...(specialActivity==='raid_damage'?['legend_raid']:[])]
     :type==='boss_damage'
       ?['boss_damage',...(specialActivity==='boss_damage'?['legend_raid']:[])]
       :[type]
   for(const target of targets){
     const updated=await c.query(`UPDATE daily_missions SET progress=LEAST(target,progress+$1)
       WHERE jid=$2 AND day_key=$3 AND mission_type=$4 AND (NOT $5::boolean OR NOT claimed)
       RETURNING mission_type,progress,target`,[amount,jid,ctx.today,target,Boolean(ctx.expected)])
     if(updated.rows[0])changes.push(updated.rows[0])
   }
   const daily=await claimDailyInTx(c,jid,ctx.today)
   return {daily,changes}
}

export async function claimDailyMissionsV2(jid){
 await ensureUser(jid)
 return tx(async c=>{
   const ctx=await ensureRows(c,jid)
   const rebalanced=rebalancedDay(ctx.today)
   const board=(await c.query(`SELECT * FROM daily_missions WHERE jid=$1 AND day_key=$2
      AND mission_type=ANY($3::text[]) ORDER BY mission_type FOR UPDATE`,
      [jid,ctx.today,ctx.expected?[...ctx.expected.keys()]:TYPES])).rows
   if(ctx.expected&&(board.length!==ctx.expected.size||board.some(m=>!m.claimed&&!matchesScaledMission(m,ctx.expected.get(m.mission_type),ctx.level))))
     throw new Error('Quadro V2 inconsistente. Reabra as missões para consultar o progresso.')
   const ready=board.filter(m=>!m.claimed&&Number(m.progress)>=Number(m.target))
   let cash=0,exp=0,petXp=0,claimed=0,boxes=0
   const drops=[]
   for(const m of ready){
     const lock=await c.query(`INSERT INTO daily_reward_claims(jid,day_key,reward_type)
       VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING jid`,
       [jid,ctx.today,'mission:'+m.mission_type])
     if(!lock.rowCount)continue
     cash+=Number(m.reward_cash||0);exp+=Number(m.reward_xp||0);petXp+=Number(m.reward_pet_xp||0);claimed++
     if(m.mission_type==='legend_raid'){await creditBox(c,jid,'caixa_epica',1);boxes++;drops.push('Caixa Épica')}
     await c.query(`UPDATE daily_missions SET claimed=TRUE WHERE jid=$1 AND day_key=$2 AND mission_type=$3`,[jid,ctx.today,m.mission_type])
   }
   const all=(await c.query(`SELECT COUNT(*)::integer AS total FROM daily_missions WHERE jid=$1 AND day_key=$2
     AND mission_type=ANY($3::text[]) AND claimed=TRUE`,[jid,ctx.today,MAIN])).rows[0]?.total===5
     &&!MAIN.some(type=>ctx.blocked?.has(type))
   if(rebalanced){
     const complete=Number((await c.query(`SELECT COUNT(*)::integer AS total FROM daily_missions WHERE jid=$1 AND day_key=$2
       AND mission_type=ANY($3::text[]) AND claimed=TRUE`,[jid,ctx.today,TYPES])).rows[0]?.total)===6
     if(complete&&!ctx.blocked?.size){
       const mark=await c.query(`INSERT INTO daily_reward_claims(jid,day_key,reward_type)
         VALUES($1,$2,'all_six') ON CONFLICT DO NOTHING RETURNING jid`,[jid,ctx.today])
       if(mark.rowCount){
         const frozen=(await c.query('SELECT level_snapshot FROM daily_missions WHERE jid=$1 AND day_key=$2 ORDER BY mission_type LIMIT 1',[jid,ctx.today])).rows[0]
         const bonus=completionFor(ctx.today,ctx.expected?ctx.level:Number(frozen?.level_snapshot||ctx.level))
         cash+=bonus.cash;exp+=bonus.xp
         await creditBox(c,jid,bonus.item,bonus.fragments)
         drops.push(bonus.fragments+'x Fragmento Universal de Raid')
         if(bonus.boxId&&bonus.boxQty){await creditBox(c,jid,bonus.boxId,bonus.boxQty);boxes+=bonus.boxQty;drops.push(bonus.boxQty+'x '+(bonus.boxId==='caixa_rara'?'Caixa Rara':'Caixa Épica'))}
       }
     }
   }else if(all){
     const mark=await c.query(`INSERT INTO daily_reward_claims(jid,day_key,reward_type)
       VALUES($1,$2,'all_five') ON CONFLICT DO NOTHING RETURNING jid`,[jid,ctx.today])
     if(mark.rowCount){
       const frozen=(await c.query(`SELECT level_snapshot FROM daily_missions
         WHERE jid=$1 AND day_key=$2 AND mission_type=ANY($3::text[])
         ORDER BY mission_type LIMIT 1`,[jid,ctx.today,MAIN])).rows[0]
       const prize=[['caixa_rara',1],['caixa_rara',2],['caixa_epica',1],['caixa_epica',2],['caixa_epica',3]][levelTier(Number(frozen?.level_snapshot||ctx.level))]
       await creditBox(c,jid,prize[0],prize[1]);boxes+=prize[1];drops.push(prize[1]+'x '+(prize[0]==='caixa_rara'?'Caixa Rara':'Caixa Épica'))
     }
   }
   if(cash)await creditCash(c,jid,cash,'missions',ctx.today)
   if(exp)await grantExpInTransaction(c,jid,exp)
   const pet=await givePetExp(c,jid,petXp)
   // Quadro de cinco desafios: somente a primeira conclusão efetivamente resgatada.
   const natalStars=all&&claimed>0?await awardNatalStars(c,jid,'daily:'+ctx.today,'daily',{completed:true},{enabled:natalRuntimeEnabled()}):0
   if(claimed||drops.length)console.log('[MISSIONS V2 CLAIM]',JSON.stringify({jid,day:ctx.today,claimed,cash,exp,petXp:pet.petXp,boxes,drops}))
   return {claimed,cash,exp,petXp:pet.petXp,boxes,drops,...(natalStars?{natalStars}:{}),bonusAwarded:drops.some(x=>x.includes('x '))}
 })
}

// Correção individual: só com JID e evidência transacional da atividade e streak anteriores.
export async function auditAndRepairLp20261010(){
 const jid='5511948523167@s.whatsapp.net'
 const marker='repair:lp-streak:2026-10-10:activity-v1'
 return tx(async c=>{
   if((await c.query('SELECT 1 FROM trevo_settings WHERE key=$1',[marker])).rowCount)return {status:'already'}
   const user=(await c.query('SELECT jid,push_name FROM users WHERE jid=$1',[jid])).rows[0]
   if(!user||!/LP/i.test(String(user.push_name||''))){
     console.warn('[LP STREAK AUDIT] identity not corroborated',JSON.stringify({jid,name:user?.push_name||null}))
     return {status:'identity_unconfirmed'}
   }
   const valid=(await c.query(`SELECT type,note,created_at FROM transactions
     WHERE (from_jid=$1 OR to_jid=$1)
       AND TO_CHAR(TO_TIMESTAMP(created_at) AT TIME ZONE 'America/Sao_Paulo','YYYY-MM-DD')='2026-10-10'
       AND (type IN ('work','dungeon_reward','battle_reward','uber','ifood','boss_common','boss_weekend','boss_event_eclipse','raid_reward','raid')
            OR type LIKE 'boss_event_%' OR type LIKE 'raid_%')
     ORDER BY created_at DESC LIMIT 8`,[jid])).rows
   const historical=(await c.query(`SELECT type,note,created_at FROM transactions
     WHERE to_jid=$1 AND note LIKE 'daily streak:%'
       AND TO_CHAR(TO_TIMESTAMP(created_at) AT TIME ZONE 'America/Sao_Paulo','YYYY-MM-DD')='2026-10-09'
     ORDER BY created_at DESC LIMIT 2`,[jid])).rows
   const state=(await c.query(`SELECT streak,best_streak,TO_CHAR(last_claim_day,'YYYY-MM-DD') AS day
     FROM daily_streaks WHERE jid=$1 FOR UPDATE`,[jid])).rows[0]
   const prior=Number(String(historical[0]?.note||'').match(/daily streak:(\d+)/)?.[1]||0)
   console.log('[LP STREAK AUDIT]',JSON.stringify({jid,name:user.push_name,before:state||null,priorOnOct9:prior,validOct10:valid}))
   if(!valid.length||!prior||!state||!['2026-10-09','2026-10-11'].includes(state.day)){
      console.warn('[LP STREAK AUDIT] no correction, insufficient evidence or unexpected state')
      return {status:'evidence_insufficient',validCount:valid.length,prior,day:state?.day}
   }
   const target=state.day==='2026-10-11'?prior+2:prior+1
   if(Number(state.streak||0)>=target)return {status:'already_continuous',before:state}
   const day=state.day==='2026-10-09'?'2026-10-10':'2026-10-11'
   await c.query(`UPDATE daily_streaks SET streak=$2,best_streak=GREATEST(best_streak,$2),
      last_claim_day=$3::date,updated_at=EXTRACT(EPOCH FROM NOW())::BIGINT WHERE jid=$1`,[jid,target,day])
   const result={jid,name:user.push_name,before:state,after:{streak:target,day},validOct10:valid.map(x=>({type:x.type,note:x.note,at:x.created_at})),prior}
   await c.query(`INSERT INTO trevo_settings(key,value,updated_at) VALUES($1,$2::jsonb,EXTRACT(EPOCH FROM NOW())::BIGINT)
      ON CONFLICT(key) DO NOTHING`,[marker,JSON.stringify(result)])
   console.log('[LP STREAK REPAIR APPLIED]',JSON.stringify(result))
   return {status:'repaired',...result}
 })
}

export function validateDailyV2Formulas(){
  const money=[1,1.5,2,2.5,3],xp=[1,1.25,1.5,1.75,2]
  const levels=[1,49,50,99,100,149,150,199,200,500]
  const expected=[0,0,1,1,2,2,3,3,4,4]
  if(levels.some((v,i)=>levelTier(v)!==expected[i]))throw new Error('Level tier boundaries incorrect')
  const total=DEFINITIONS.reduce((n,m)=>n+m.cash,0)
  if(total!==135000)throw new Error('Base money mission pool does not total 135000')
  for(let t=0;t<5;t++){
    if(MONEY[t]!==money[t]||XP[t]!==xp[t])throw new Error('Multiplier mismatch for tier '+t)
  }
  if(rebootEconomyEnabled()){
    const expectedMilestones=[[3,500,null],[7,1000,'caixa_rara'],[14,1500,'caixa_rara'],[21,2000,'caixa_epica'],[30,3000,'caixa_epica']]
    for(const [day,cash,item] of expectedMilestones){
      const reward=milestone(day,'2026-11-27')
      if(reward?.cash!==cash||(reward?.item||null)!==item||(item&&reward.qty!==1))throw Error('V2 sequence milestone invalid: '+day)
    }
    for(let day=1;day<=30;day++)if(!expectedMilestones.some(m=>m[0]===day)&&milestone(day,'2026-11-27')!==null)throw Error('V2 unexpected milestone: '+day)
    if(milestone(31,'2026-11-27')!==null||milestone(33,'2026-11-27')?.cash!==500)throw Error('V2 sequence cycle invalid')
    return {status:'pass',mode:'classes_only',milestoneDays:[3,7,14,21,30],day31Continues:true}
  }
  if(milestone(3)?.cash!==50000||milestone(7)?.item!=='caixa_epica'||milestone(14)?.qty!==2
    ||milestone(21)?.cash!==500000||milestone(30)?.item!=='caixa_lendaria'
    ||milestone(31)!==null||milestone(33)?.cash!==50000)
    throw new Error('Sequence milestones or cycle invalid')
  return {status:'pass',tiers:5,levelBoundaries:levels.length,baseCash:total,mainMissions:5,specialMissions:1,
    milestoneDays:[3,7,14,21,30],day31Continues:true}
}

export async function runDailyV2SmokeTest(){
  const checks=validateDailyV2Formulas()
  if(rebootEconomyEnabled())return checks
  const jid='5511948523167@s.whatsapp.net'
  const catalog=await db.query("SELECT id FROM items WHERE id=ANY($1::text[])",[['caixa_rara','caixa_epica','caixa_lendaria']])
  const found=new Set(catalog.rows.map(x=>x.id))
  if(found.size!==3)throw new Error('Mission catalog is missing one or more real box IDs')
  const result=await getDailyMissionsV2(jid)
  if(result.missions.length!==6||TYPES.some(t=>!result.missions.some(m=>m.mission_type===t)))
    throw new Error('Expected 5+1 generated mission rows')
  if(result.missions.some(m=>Number(m.target)<1||Number(m.reward_cash)<0))
    throw new Error('Invalid mission rewards or targets')
  const streak=(await db.query("SELECT streak,best_streak,TO_CHAR(last_claim_day,'YYYY-MM-DD') AS day FROM daily_streaks WHERE jid=$1",[jid])).rows[0]
  const rewardDup=(await db.query("SELECT jid,day_key,reward_type FROM daily_reward_claims GROUP BY jid,day_key,reward_type HAVING COUNT(*)>1 LIMIT 1")).rows
  if(rewardDup.length)throw new Error('Duplicate reward idempotency markers detected')
  const summary={...checks,missionCount:result.missions.length,missionDay:result.day,
    currentLevelSnapshot:Number(result.missions.find(m=>m.mission_type==='battle')?.level_snapshot||0),
    ids:[...found],lpStreak:streak,
    sample:result.missions.map(m=>({type:m.mission_type,target:Number(m.target),cash:Number(m.reward_cash),
      xp:Number(m.reward_xp),petXp:Number(m.reward_pet_xp),claimed:m.claimed}))}
  console.log('[DAILY V2 SMOKE PASS]',JSON.stringify(summary))
  return summary
}
