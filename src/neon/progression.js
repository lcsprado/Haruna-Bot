import crypto from 'node:crypto'
import {effectiveAsset} from './reboot-assets-policy.js'
import {homeTrainingReward,homeRestCapacity} from './home-menu.js'
import { db, ensureUser, claimCooldown, getDoubleEventMultiplier, grantExpInTransaction, petMaxHp, petMaxEnergy } from './db.js'
import {getOwnerEventMultiplier} from './owner-event-center.js'
import {applyV2OwnerEvent} from './reboot-pet-xp-event.js'
import {levelIncomeGross} from './economy-income-v21.js'
import {initDailyV2,getDailyMissionsV2,progressDailyMissionV2,claimDailyMissionsV2} from './daily-v2.js'
import {businessIntervalGross,businessCollectionElapsedSeconds,businessCollectionCooldownRemainingSeconds} from './business-profit.js'
import {rebootEconomyEnabled,V2_BUSINESS_ECONOMY,V2_GROUP_FLASH,v2GroupFlashBudgetRemaining,v2GroupFlashCash,candidateBusinessCatalog,businessIntervalGrossV2,businessSettlementV2,businessV3Enabled} from './reboot-economy-policy.js'
import {BUSINESS_V3_LEVEL_GROWTH_PERCENT,BUSINESS_V3_UPGRADE_PRICE_RATES} from './business-rebalance-v3.js'
import {groupWeeklyChoice,groupWeeklyV2Choice,GROUP_WEEKLY_V2_START} from './group-weekly-mission-policy.js'
import {v2TransportFare,v2ManualPaidFleet,v2TravelSettlement,v2CltTripNet,cltNewShiftTripNet,cltFrozenTripNet} from './reboot-transport-policy.js'
import {UBER_MANUAL_COOLDOWN_SECONDS,UBER_RIDE_TYPES,UBER_TIP_CHANCE,UBER_TIP_MIN,UBER_TIP_RANGE,UBER_CLT_SHIFT_SECONDS,uberCltBaseTripNet,carPaybackQuote,formatCarPayback,carPaybackAssumptions} from './car-payback.js'

const nowSql='(EXTRACT(EPOCH FROM NOW())::BIGINT)'

async function tx(fn){
  const c=await db.connect()
  try{
    await c.query('BEGIN')
    const out=await fn(c)
    await c.query('COMMIT')
    return out
  }catch(err){
    await c.query('ROLLBACK')
    throw err
  }finally{
    c.release()
  }
}

export const HOUSES=[
  {id:'kitnet',name:'Kitnet',price:25000,trainingXp:100,trainingPercent:0.5,petRestPercent:15,reserveRestSlots:0,sleepXpPercent:3},
  {id:'casa',name:'Casa',price:80000,trainingXp:180,trainingPercent:0.75,petRestPercent:25,reserveRestSlots:0,sleepXpPercent:5},
  {id:'sobrado',name:'Sobrado',price:200000,trainingXp:300,trainingPercent:1,petRestPercent:35,reserveRestSlots:1,sleepXpPercent:7},
  {id:'mansao',name:'Mansão',price:600000,trainingXp:450,trainingPercent:1.25,petRestPercent:50,reserveRestSlots:2,sleepXpPercent:9},
  {id:'cobertura',name:'Cobertura',price:1500000,trainingXp:650,trainingPercent:1.5,petRestPercent:70,reserveRestSlots:3,sleepXpPercent:12},
].map(row=>effectiveAsset(row))

export const CARS=[
  {id:'popular',name:'Chevrolet Corsa',price:35000},
  {id:'sedan_esportivo',name:'Hyundai HB20',price:85000},
  {id:'nivus',name:'Volkswagen Nivus',price:130000},
  {id:'jetta_gli',name:'Volkswagen Jetta GLI',price:175000},
  {id:'suv_premium',name:'Honda Civic Type R',price:220000},
  {id:'bmw_320i',name:'BMW 320i',price:350000},
  {id:'audi_a5',name:'Audi A5',price:500000},
  {id:'porsche_911',name:'Porsche 911 GT3 RS',price:750000},
  {id:'mercedes_c43',name:'Mercedes-AMG C43',price:1050000},
  {id:'superesportivo',name:'Ferrari 296 GTB',price:1500000},
  {id:'lamborghini_revuelto',name:'Lamborghini Revuelto',price:3000000},
  {id:'mclaren_p1',name:'McLaren P1',price:4500000},
  {id:'hipercarro',name:'Bugatti Chiron Super Sport',price:6000000},
].map(row=>effectiveAsset(row))

export const MOTORCYCLES=[
  {id:'bicicleta',name:'Bicicleta',price:1500},
  {id:'moto_125',name:'Moto 125cc',price:9000},
  {id:'moto_160',name:'Moto 160cc',price:16000},
  {id:'moto_300',name:'Moto 300cc',price:35000},
  {id:'moto_600',name:'Moto 600cc',price:90000},
  {id:'moto_1000',name:'Superbike 1000cc',price:220000},
].map(row=>effectiveAsset(row))

export const UBER_TIERS={
  popular:{category:'UberX — Corsa',min:320,max:620},
  sedan_esportivo:{category:'Uber Comfort — HB20',min:650,max:1100},
  nivus:{category:'Uber Comfort — Nivus',min:850,max:1350},
  jetta_gli:{category:'Uber Comfort+ — Jetta GLI',min:1050,max:1600},
  suv_premium:{category:'Uber Black — Civic Type R',min:1200,max:1900},
  bmw_320i:{category:'Uber Black — BMW 320i',min:1500,max:2300},
  audi_a5:{category:'Uber Black+ — Audi A5',min:1850,max:2800},
  porsche_911:{category:'Uber Black — Porsche',min:2200,max:3400},
  mercedes_c43:{category:'Uber Executive — Mercedes-AMG C43',min:3000,max:4600},
  superesportivo:{category:'Uber Elite — Ferrari',min:4200,max:6200},
  lamborghini_revuelto:{category:'Uber Hyper — Lamborghini',min:6000,max:8500},
  mclaren_p1:{category:'Uber Hyper — McLaren',min:7200,max:10000},
  hipercarro:{category:'Uber Hyper — Bugatti',min:9000,max:13500},
}

export const CLT_UBER_TYPES=[
  {id:'comum',name:'Motorista Comum',price:25000,intervalMin:20,efficiency:.55,commission:.35},
  {id:'experiente',name:'Motorista Experiente',price:75000,intervalMin:15,efficiency:.65,commission:.25},
  {id:'executivo',name:'Motorista Executivo',price:200000,intervalMin:12,efficiency:.75,commission:.18},
]
const CLT_UBER_SHIFT_SECONDS=UBER_CLT_SHIFT_SECONDS
export const CLT_IFOOD_TYPES=[
  {id:'comum',name:'Motoboy Comum',price:15000,intervalMin:20,efficiency:.55,commission:.35},
  {id:'experiente',name:'Motoboy Experiente',price:45000,intervalMin:15,efficiency:.65,commission:.25},
  {id:'premium',name:'Motoboy Premium',price:120000,intervalMin:12,efficiency:.75,commission:.18}
]
const CLT_IFOOD_SHIFT_SECONDS=8*3600
const IFOOD_FARES={
  bicicleta:[45,95],moto_125:[130,230],moto_160:[240,380],
  moto_300:[430,650],moto_600:[780,1100],moto_1000:[1350,1900]
}

const SUNDAY_RUSH_START=Date.parse('2026-10-04T10:30:00-03:00')
const SUNDAY_RUSH_END=Date.parse('2026-10-04T11:30:00-03:00')
const sundayRushMultiplier=()=>Date.now()>=SUNDAY_RUSH_START&&Date.now()<SUNDAY_RUSH_END?1.5:1

const HORA_CORRE_START=Date.parse('2026-10-06T19:30:00-03:00')
const HORA_CORRE_END=Date.parse('2026-10-06T20:00:00-03:00')
const EXTRA_CORRE_START=Date.parse('2026-10-17T22:30:00-03:00')
const EXTRA_CORRE_END=Date.parse('2026-10-17T23:00:00-03:00')
const horaCorreMultiplier=()=>((Date.now()>=HORA_CORRE_START&&Date.now()<HORA_CORRE_END)||(Date.now()>=EXTRA_CORRE_START&&Date.now()<EXTRA_CORRE_END))?2:1


export const BUSINESSES=[
  // Recuperação parcial da renda passiva em cinco negócios de alto nível,
  // com TAXADE de 10% e sem restaurar a emissão descontrolada anterior.
  {id:'carrinho_lanche',name:'Carrinho de Lanche',price:15000,profitHour:300,capacityHours:8},
  {id:'barbearia',name:'Barbearia',price:45000,profitHour:800,capacityHours:8},
  {id:'loja_roupas',name:'Loja de Roupas',price:120000,profitHour:2000,capacityHours:10},
  {id:'restaurante',name:'Restaurante',price:300000,profitHour:4500,capacityHours:10},
  {id:'posto',name:'Posto de Combustível',price:750000,profitHour:7000,capacityHours:12},
  {id:'mercado',name:'Supermercado',price:1800000,profitHour:12000,capacityHours:12},
  {id:'hotel',name:'Hotel',price:4500000,profitHour:24000,capacityHours:16},
  {id:'shopping',name:'Shopping Center',price:12000000,profitHour:50000,capacityHours:18},
  {id:'tech',name:'Empresa de Tecnologia',price:30000000,profitHour:110000,capacityHours:24},
]

const MISSION_POOL=[
  {type:'daily',title:'Resgate o prêmio diário',target:1,rewardCash:1000,rewardBox:0},
  {type:'work',title:'Trabalhe 3 vezes',target:3,rewardCash:2000,rewardBox:0},
  {type:'dungeon',title:'Entre em 1 dungeon',target:1,rewardCash:2500,rewardBox:0},
  {type:'battle',title:'Complete 1 batalha',target:1,rewardCash:2000,rewardBox:0},
  {type:'shop',title:'Compre 1 item na loja',target:1,rewardCash:1500,rewardBox:0},
  {type:'game',title:'Jogue 3 minigames',target:3,rewardCash:1500,rewardBox:1},
]

function dayKey(){
  const parts=new Intl.DateTimeFormat('en-CA',{
    timeZone:'America/Sao_Paulo',
    year:'numeric',month:'2-digit',day:'2-digit'
  }).formatToParts(new Date())
  const map=Object.fromEntries(parts.map(p=>[p.type,p.value]))
  return `${map.year}-${map.month}-${map.day}`
}

function dailySelection(jid,key){
  const digest=crypto.createHash('sha256').update(`${jid}:${key}:trevo`).digest()
  return MISSION_POOL
    .map((mission,index)=>({mission,score:digest[index]}))
    .sort((a,b)=>a.score-b.score)
    .slice(0,3)
    .map(x=>x.mission)
}

export async function initProgression(){
  await db.query(`
    CREATE TABLE IF NOT EXISTS alpha_reputation (
      jid TEXT PRIMARY KEY REFERENCES users(jid) ON DELETE CASCADE,
      karma INTEGER NOT NULL DEFAULT 0 CHECK (karma BETWEEN -100 AND 100),
      updated_at BIGINT NOT NULL DEFAULT (EXTRACT(EPOCH FROM NOW())::BIGINT)
    );
    CREATE TABLE IF NOT EXISTS alpha_reputation_events (
      id BIGSERIAL PRIMARY KEY,
      jid TEXT NOT NULL,
      action TEXT NOT NULL,
      change INTEGER NOT NULL,
      created_at BIGINT NOT NULL DEFAULT (EXTRACT(EPOCH FROM NOW())::BIGINT)
    );
    CREATE INDEX IF NOT EXISTS alpha_reputation_events_jid_idx ON alpha_reputation_events(jid,created_at DESC);
  `)

  await db.query(`
    CREATE TABLE IF NOT EXISTS alpha_contracts (
      jid TEXT NOT NULL,
      period BIGINT NOT NULL,
      contract_id TEXT NOT NULL,
      task TEXT NOT NULL,
      target INTEGER NOT NULL,
      progress INTEGER NOT NULL DEFAULT 0,
      reward_cash BIGINT NOT NULL,
      reward_xp INTEGER NOT NULL,
      reward_item TEXT,
      accepted_at BIGINT NOT NULL,
      expires_at BIGINT NOT NULL,
      claimed BOOLEAN NOT NULL DEFAULT FALSE,
      PRIMARY KEY(jid,period)
    );
    CREATE INDEX IF NOT EXISTS alpha_contracts_active_idx ON alpha_contracts(jid,expires_at);
  `)
  await db.query(`
    CREATE TABLE IF NOT EXISTS daily_missions(
      jid TEXT NOT NULL,
      day_key TEXT NOT NULL,
      mission_type TEXT NOT NULL,
      title TEXT NOT NULL,
      target INTEGER NOT NULL,
      reward_cash BIGINT NOT NULL DEFAULT 0,
      reward_box INTEGER NOT NULL DEFAULT 0,
      progress INTEGER NOT NULL DEFAULT 0,
      claimed BOOLEAN NOT NULL DEFAULT FALSE,
      created_at BIGINT NOT NULL DEFAULT ${nowSql},
      PRIMARY KEY(jid,day_key,mission_type)
    );

    CREATE TABLE IF NOT EXISTS clans(
      id BIGSERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      owner_jid TEXT NOT NULL,
      treasury BIGINT NOT NULL DEFAULT 0,
      xp BIGINT NOT NULL DEFAULT 0,
      created_at BIGINT NOT NULL DEFAULT ${nowSql}
    );

    CREATE UNIQUE INDEX IF NOT EXISTS clans_name_lower_uq
      ON clans(LOWER(name));

    CREATE TABLE IF NOT EXISTS clan_members(
      jid TEXT PRIMARY KEY,
      clan_id BIGINT NOT NULL REFERENCES clans(id) ON DELETE CASCADE,
      role TEXT NOT NULL DEFAULT 'member',
      joined_at BIGINT NOT NULL DEFAULT ${nowSql}
    );

    CREATE INDEX IF NOT EXISTS clan_members_clan_idx
      ON clan_members(clan_id);

    CREATE TABLE IF NOT EXISTS clan_invites(
      clan_id BIGINT NOT NULL REFERENCES clans(id) ON DELETE CASCADE,
      invitee_jid TEXT NOT NULL,
      inviter_jid TEXT NOT NULL,
      expires_at BIGINT NOT NULL,
      created_at BIGINT NOT NULL DEFAULT ${nowSql},
      PRIMARY KEY(clan_id,invitee_jid)
    );
    CREATE TABLE IF NOT EXISTS clan_donations(
      id BIGSERIAL PRIMARY KEY,
      clan_id BIGINT NOT NULL,
      clan_name TEXT NOT NULL,
      donor_jid TEXT NOT NULL,
      donor_name TEXT NOT NULL,
      amount BIGINT NOT NULL CHECK(amount>=100),
      created_at BIGINT NOT NULL DEFAULT ${nowSql}
    );
    CREATE INDEX IF NOT EXISTS clan_donations_by_clan_idx ON clan_donations(clan_id,created_at DESC);
    CREATE INDEX IF NOT EXISTS clan_donations_by_donor_idx ON clan_donations(donor_jid);


    CREATE TABLE IF NOT EXISTS user_homes(
      jid TEXT PRIMARY KEY,
      house_id TEXT NOT NULL,
      price_paid BIGINT NOT NULL,
      acquired_at BIGINT NOT NULL DEFAULT ${nowSql}
    );

    CREATE TABLE IF NOT EXISTS user_cars(
      id BIGSERIAL PRIMARY KEY,
      jid TEXT NOT NULL,
      car_id TEXT NOT NULL,
      price_paid BIGINT NOT NULL,
      acquired_at BIGINT NOT NULL DEFAULT ${nowSql},
      UNIQUE(jid,car_id)
    );

    CREATE INDEX IF NOT EXISTS user_cars_jid_idx
      ON user_cars(jid);

    CREATE TABLE IF NOT EXISTS user_motorcycles(
      id BIGSERIAL PRIMARY KEY,
      jid TEXT NOT NULL,
      motorcycle_id TEXT NOT NULL,
      price_paid BIGINT NOT NULL,
      acquired_at BIGINT NOT NULL DEFAULT ${nowSql},
      UNIQUE(jid,motorcycle_id)
    );

    CREATE INDEX IF NOT EXISTS user_motorcycles_jid_idx
      ON user_motorcycles(jid);

    CREATE TABLE IF NOT EXISTS user_businesses(
      id BIGSERIAL PRIMARY KEY,
      jid TEXT NOT NULL,
      business_id TEXT NOT NULL,
      price_paid BIGINT NOT NULL,
      acquired_at BIGINT NOT NULL DEFAULT ${nowSql},
      last_collected_at BIGINT NOT NULL DEFAULT ${nowSql},
      UNIQUE(jid,business_id)
    );
    ALTER TABLE user_businesses ADD COLUMN IF NOT EXISTS level INTEGER NOT NULL DEFAULT 1;
    ALTER TABLE user_businesses ADD COLUMN IF NOT EXISTS accrued_gross BIGINT NOT NULL DEFAULT 0 CHECK(accrued_gross>=0);

    CREATE INDEX IF NOT EXISTS user_businesses_jid_idx
      ON user_businesses(jid);

    CREATE TABLE IF NOT EXISTS group_missions(
      chat_jid TEXT NOT NULL,
      week_key TEXT NOT NULL,
      mission_type TEXT NOT NULL,
      title TEXT NOT NULL,
      target INTEGER NOT NULL,
      progress INTEGER NOT NULL DEFAULT 0,
      reward_cash BIGINT NOT NULL,
      completed BOOLEAN NOT NULL DEFAULT FALSE,
      PRIMARY KEY(chat_jid,week_key)
    );

    CREATE TABLE IF NOT EXISTS group_mission_members(
      chat_jid TEXT NOT NULL,
      week_key TEXT NOT NULL,
      jid TEXT NOT NULL,
      contribution INTEGER NOT NULL DEFAULT 0,
      claimed BOOLEAN NOT NULL DEFAULT FALSE,
      PRIMARY KEY(chat_jid,week_key,jid)
    );

    CREATE TABLE IF NOT EXISTS group_events(
      chat_jid TEXT PRIMARY KEY,
      event_type TEXT NOT NULL,
      reward_cash BIGINT NOT NULL,
      spawned_at BIGINT NOT NULL,
      expires_at BIGINT NOT NULL,
      claimed_by TEXT
    );

    CREATE TABLE IF NOT EXISTS clt_uber_drivers(
      id BIGSERIAL PRIMARY KEY,
      jid TEXT NOT NULL,
      driver_type TEXT NOT NULL,
      car_id TEXT,
      hired_at BIGINT NOT NULL DEFAULT ${nowSql},
      shift_started_at BIGINT,
      shift_ends_at BIGINT,
      last_accrual_at BIGINT,
      credited_trips INTEGER NOT NULL DEFAULT 0,
      accrued BIGINT NOT NULL DEFAULT 0
    );
    ALTER TABLE clt_uber_drivers ADD COLUMN IF NOT EXISTS credited_trips INTEGER;
    ALTER TABLE clt_uber_drivers ADD COLUMN IF NOT EXISTS price_paid BIGINT;
    ALTER TABLE clt_uber_drivers ADD COLUMN IF NOT EXISTS shift_trip_net BIGINT;
    UPDATE clt_uber_drivers SET price_paid=CASE driver_type
      WHEN 'comum' THEN 25000 WHEN 'experiente' THEN 75000 WHEN 'executivo' THEN 200000 ELSE 0 END
      WHERE price_paid IS NULL;
    CREATE INDEX IF NOT EXISTS clt_uber_drivers_jid_idx ON clt_uber_drivers(jid);
    CREATE INDEX IF NOT EXISTS clt_uber_drivers_active_car_idx ON clt_uber_drivers(jid,car_id,shift_ends_at);
    CREATE TABLE IF NOT EXISTS clt_ifood_drivers(
      id BIGSERIAL PRIMARY KEY,jid TEXT NOT NULL,driver_type TEXT NOT NULL,motorcycle_id TEXT,
      price_paid BIGINT NOT NULL,hired_at BIGINT NOT NULL DEFAULT ${nowSql},
      shift_started_at BIGINT,shift_ends_at BIGINT,last_accrual_at BIGINT,
      credited_trips INTEGER NOT NULL DEFAULT 0,accrued BIGINT NOT NULL DEFAULT 0
    );
    ALTER TABLE clt_ifood_drivers ADD COLUMN IF NOT EXISTS shift_trip_net BIGINT;
    CREATE INDEX IF NOT EXISTS clt_ifood_drivers_jid_idx ON clt_ifood_drivers(jid);
  `)
  await initDailyV2()
}

async function ensureMissions(jid){
  await ensureUser(jid)
  const key=dayKey()
  const selected=dailySelection(jid,key)
  for(const m of selected){
    await db.query(`
      INSERT INTO daily_missions(
        jid,day_key,mission_type,title,target,reward_cash,reward_box
      )
      VALUES($1,$2,$3,$4,$5,$6,$7)
      ON CONFLICT(jid,day_key,mission_type) DO NOTHING
    `,[jid,key,m.type,m.title,m.target,m.rewardCash,m.rewardBox])
  }
  return key
}

export async function getDailyMissions(jid){return getDailyMissionsV2(jid)}
export async function progressDailyMission(jid,type,amount=1,sourceKey=null,options={}){
  return progressDailyMissionV2(jid,type,amount,sourceKey,options)
}
export async function claimDailyMissions(jid){return claimDailyMissionsV2(jid)}

export async function getClanForUser(jid){
  const {rows}=await db.query(`
    SELECT c.id,c.name,c.owner_jid,c.treasury,c.xp,
           cm.role,
           (SELECT COUNT(*)::int FROM clan_members x WHERE x.clan_id=c.id) AS members
    FROM clan_members cm
    JOIN clans c ON c.id=cm.clan_id
    WHERE cm.jid=$1
  `,[jid])
  if(!rows[0]) return null
  const c=rows[0]
  return {...c,level:1+Math.floor(Number(c.xp||0)/25000)}
}

export async function createClan(jid,name){
  await ensureUser(jid)
  name=String(name||'').trim().replace(/\s+/g,' ')
  if(name.length<3||name.length>24) throw new Error('O nome do clã deve ter entre 3 e 24 caracteres.')
  if(await getClanForUser(jid)) throw new Error('Você já pertence a um clã.')

  return tx(async c=>{
    const w=await c.query('SELECT cash FROM wallets WHERE jid=$1 FOR UPDATE',[jid])
    if(Number(w.rows[0]?.cash||0)<10000) throw new Error('Criar um clã custa R$ 10.000.')

    let clan
    try{
      const cr=await c.query(
        'INSERT INTO clans(name,owner_jid) VALUES($1,$2) RETURNING *',
        [name,jid]
      )
      clan=cr.rows[0]
    }catch(err){
      if(err?.code==='23505') throw new Error('Já existe um clã com esse nome.')
      throw err
    }

    await c.query('UPDATE wallets SET cash=cash-10000 WHERE jid=$1',[jid])
    await c.query(
      "INSERT INTO clan_members(jid,clan_id,role) VALUES($1,$2,'leader')",
      [jid,clan.id]
    )
    return {...clan,role:'leader',members:1,level:1}
  })
}

export async function inviteToClan(jid,targetJid){
  if(!targetJid||jid===targetJid) throw new Error('Marque outra pessoa para convidar.')
  await ensureUser(targetJid)
  const clan=await getClanForUser(jid)
  if(!clan) throw new Error('Você não pertence a um clã.')
  if(clan.role!=='leader') throw new Error('Somente o líder pode convidar.')
  if(await getClanForUser(targetJid)) throw new Error('Essa pessoa já pertence a um clã.')

  const expires=Math.floor(Date.now()/1000)+(24*60*60)
  await db.query(`
    INSERT INTO clan_invites(clan_id,invitee_jid,inviter_jid,expires_at)
    VALUES($1,$2,$3,$4)
    ON CONFLICT(clan_id,invitee_jid)
    DO UPDATE SET inviter_jid=EXCLUDED.inviter_jid,
                  expires_at=EXCLUDED.expires_at,
                  created_at=${nowSql}
  `,[clan.id,targetJid,jid,expires])
  return {clan,expires}
}

export async function acceptClanInvite(jid,verifiedAliases=[]){
  if(await getClanForUser(jid)) throw new Error('Você já pertence a um clã.')
  // Aceitar convites legados criados sob o LID vinculado ao próprio remetente.
  const inviteeJids=[...new Set([jid,...verifiedAliases].filter(
    value=>typeof value==='string' && (value.endsWith('@s.whatsapp.net')||value.endsWith('@lid'))
  ))]
  const now=Math.floor(Date.now()/1000)
  return tx(async c=>{
    const r=await c.query(`
      SELECT ci.*,c.name
      FROM clan_invites ci
      JOIN clans c ON c.id=ci.clan_id
      WHERE ci.invitee_jid=ANY($1::text[]) AND ci.expires_at>$2
      ORDER BY ci.created_at DESC
      LIMIT 1
      FOR UPDATE OF ci
    `,[inviteeJids,now])
    const inv=r.rows[0]
    if(!inv) throw new Error('Você não tem convite de clã válido.')

    await c.query(
      "INSERT INTO clan_members(jid,clan_id,role) VALUES($1,$2,'member')",
      [jid,inv.clan_id]
    )
    await c.query('DELETE FROM clan_invites WHERE invitee_jid=ANY($1::text[])',[inviteeJids])
    return {clanId:inv.clan_id,name:inv.name}
  })
}

export async function transferClanLeadership(jid,targetJid){
  if(!targetJid||targetJid===jid) throw new Error('Marque outro membro do clã.')
  const clan=await getClanForUser(jid)
  if(!clan) throw new Error('Você não pertence a um clã.')
  if(clan.role!=='leader') throw new Error('Somente o líder pode transferir a liderança.')

  return tx(async c=>{
    const target=await c.query(
      'SELECT role FROM clan_members WHERE jid=$1 AND clan_id=$2 FOR UPDATE',
      [targetJid,clan.id]
    )
    if(!target.rows[0]) throw new Error('Essa pessoa não pertence ao seu clã.')

    await c.query("UPDATE clan_members SET role='member' WHERE jid=$1",[jid])
    await c.query("UPDATE clan_members SET role='leader' WHERE jid=$1",[targetJid])
    await c.query('UPDATE clans SET owner_jid=$1 WHERE id=$2',[targetJid,clan.id])
    return {name:clan.name,targetJid}
  })
}

export async function kickClanMember(jid,targetJid){
  if(!targetJid||targetJid===jid) throw new Error('Marque outro membro do clã.')
  const clan=await getClanForUser(jid)
  if(!clan) throw new Error('Você não pertence a um clã.')
  if(clan.role!=='leader') throw new Error('Somente o líder pode expulsar membros.')

  const {rows}=await db.query(
    'DELETE FROM clan_members WHERE jid=$1 AND clan_id=$2 RETURNING jid',
    [targetJid,clan.id]
  )
  if(!rows[0]) throw new Error('Essa pessoa não pertence ao seu clã.')
  return {name:clan.name,targetJid}
}

export const CLAN_DISSOLUTION_FEE=10_000_000

export async function leaveClan(jid,{confirmedClanId=null}={}){
  return tx(async c=>{
    // Read the current membership under lock to prevent a stale or duplicate charge.
    const membership=await c.query(
      'SELECT c.id,c.name,c.owner_jid,cm.role FROM clan_members cm JOIN clans c ON c.id=cm.clan_id WHERE cm.jid=$1 FOR UPDATE OF cm,c',
      [jid]
    )
    const clan=membership.rows[0]
    if(!clan) throw new Error('Você não pertence a um clã.')
    if(confirmedClanId!==null&&(String(confirmedClanId)!==String(clan.id)||clan.role!=='leader')){
      throw new Error('A liderança ou o clã mudou. Abra uma nova confirmação.')
    }
    const countR=await c.query('SELECT COUNT(*)::int AS n FROM clan_members WHERE clan_id=$1',[clan.id])
    const count=Number(countR.rows[0]?.n||0)
    if(clan.role==='leader' && count!==1){
      throw new Error('O líder não pode sair enquanto houver outros membros no clã.')
    }
    if(clan.role==='leader'){
      if(String(clan.owner_jid)!==String(jid))throw new Error('Somente o líder pode excluir o clã.')
      if(confirmedClanId===null)throw new Error('Excluir o clã custa R$ 10.000.000 da sua carteira. Confirme a exclusão no menu atualizado.')
      const siege=await c.query("SELECT 1 FROM alpha_siege_matches WHERE (blue_clan_id=$1 OR red_clan_id=$1) AND status IN ('pending','active') LIMIT 1",[clan.id])
      if(siege.rowCount)throw new Error('Não é possível excluir um clã com Cerco pendente ou ativo.')
      const debit=await c.query('UPDATE wallets SET cash=cash-$1 WHERE jid=$2 AND cash >= $1 RETURNING cash',[CLAN_DISSOLUTION_FEE,jid])
      if(!debit.rowCount)throw new Error('Saldo insuficiente na carteira. Excluir o clã custa R$ 10.000.000.')
      const deleted=await c.query('DELETE FROM clans WHERE id=$1 RETURNING id',[clan.id])
      if(!deleted.rowCount)throw new Error('Clã não encontrado. A cobrança foi cancelada.')
      return {dissolved:true,name:clan.name,fee:CLAN_DISSOLUTION_FEE}
    }
    await c.query('DELETE FROM clan_members WHERE jid=$1 AND clan_id=$2',[jid,clan.id])
    return {dissolved:false,name:clan.name}
  })
}

export async function donateClan(jid,amount){
  amount=Number(amount)
  if(!Number.isSafeInteger(amount)||amount<100) throw new Error('Doação mínima: R$ 100.')
  const clan=await getClanForUser(jid)
  if(!clan) throw new Error('Você não pertence a um clã.')

  return tx(async c=>{
    const membership=await c.query('SELECT 1 FROM clan_members WHERE jid=$1 AND clan_id=$2 FOR UPDATE',[jid,clan.id])
    if(!membership.rowCount) throw new Error('Você não pertence mais a esse clã.')
    const w=await c.query('SELECT cash FROM wallets WHERE jid=$1 FOR UPDATE',[jid])
    if(Number(w.rows[0]?.cash||0)<amount) throw new Error('Saldo insuficiente na carteira.')

    await c.query('UPDATE wallets SET cash=cash-$1 WHERE jid=$2',[amount,jid])
    const r=await c.query(`
      UPDATE clans
      SET treasury=treasury+$1,xp=xp+$1
      WHERE id=$2
      RETURNING treasury,xp
    `,[amount,clan.id])
    const row=r.rows[0]
    if(!row)throw new Error('Clã não encontrado. A doação foi cancelada.')
    // Mesma transação: ou carteira + cofre + histórico são gravados,
    // ou tudo é revertido. Nunca dar crédito de ranking sem débito real.
    await c.query(`
      INSERT INTO clan_donations(clan_id,clan_name,donor_jid,donor_name,amount)
      VALUES($1,$2,$3,COALESCE((SELECT NULLIF(TRIM(push_name),'') FROM users WHERE jid=$3),'Jogador'),$4)
    `,[clan.id,clan.name,jid,amount])
    return {
      amount,
      treasury:Number(row.treasury),
      xp:Number(row.xp),
      level:1+Math.floor(Number(row.xp)/25000)
    }
  })
}

// Ranking individual auditável: não atribui retroativamente a ninguém
// as doações anteriores à criação da tabela clan_donations.
export async function listClanDonors({clanId=null,limit=10}={}){
  const n=Math.max(1,Math.min(20,Math.floor(Number(limit)||10)))
  const {rows}=await db.query(`
    SELECT d.donor_jid,
      COALESCE(NULLIF(TRIM(u.push_name),''),MAX(d.donor_name),'Jogador') AS donor_name,
      SUM(d.amount)::bigint AS total,
      COUNT(*)::int AS donations
    FROM clan_donations d
    LEFT JOIN users u ON u.jid=d.donor_jid
    WHERE ($1::bigint IS NULL OR d.clan_id=$1::bigint)
    GROUP BY d.donor_jid,u.push_name
    ORDER BY total DESC,donations DESC,d.donor_jid ASC
    LIMIT $2
  `,[clanId,n])
  return rows
}

export async function listClans(limit=10){
  const {rows}=await db.query(`
    SELECT c.id,c.name,c.treasury,c.xp,
           COUNT(cm.jid)::int AS members
    FROM clans c
    LEFT JOIN clan_members cm ON cm.clan_id=c.id
    GROUP BY c.id
    ORDER BY c.xp DESC,c.treasury DESC,c.created_at ASC
    LIMIT $1
  `,[limit])
  return rows.map(r=>({...r,level:1+Math.floor(Number(r.xp||0)/25000)}))
}

function resolveCatalog(input,catalog){
  const raw=String(input||'').toLowerCase().trim()
  if(/^\d+$/.test(raw)) return catalog[Number(raw)-1]||null
  return catalog.find(x=>x.id===raw)||null
}

export async function getHome(jid){
  const {rows}=await db.query('SELECT * FROM user_homes WHERE jid=$1',[jid])
  const row=rows[0]
  if(!row) return null
  const item=HOUSES.find(x=>x.id===row.house_id)
  return item?{...row,...item}:null
}

// Duas atividades domésticas simples, cada uma com cooldown independente de 24h.
// O cooldown persiste no Neon e a recompensa só é aplicada se a transação concluir.
const HOME_ACTIVITY_COOLDOWN_SECONDS=24*60*60
const homeActivityKey=(jid,activity)=>'house:'+activity+':'+jid
const homeFromId=id=>HOUSES.find(h=>h.id===id)||null

export async function getHomeActivities(jid){
  await ensureUser(jid)
  const house=await getHome(jid)
  if(!house) return null
  const keys=[homeActivityKey(jid,'training'),homeActivityKey(jid,'pets')]
  const now=Math.floor(Date.now()/1000)
  const [cooldownResult,userResult]=await Promise.all([
    db.query('SELECT key,expires_at FROM cooldowns WHERE key=ANY($1::text[])',[keys]),
    db.query('SELECT level FROM users WHERE jid=$1',[jid])
  ])
  const cooldowns=cooldownResult.rows
  const remaining=key=>Math.max(0,Number(cooldowns.find(row=>row.key===key)?.expires_at||0)-now)
  const playerLevel=Number(userResult.rows[0]?.level||1)
  return {
    house,playerLevel,trainingReward:homeTrainingReward(house,playerLevel),
    trainingRemaining:remaining(keys[0]),petsRemaining:remaining(keys[1])
  }
}

export async function trainAtHome(jid){
  await ensureUser(jid)
  return tx(async c=>{
    const row=(await c.query('SELECT house_id FROM user_homes WHERE jid=$1 FOR UPDATE',[jid])).rows[0]
    const house=homeFromId(row?.house_id)
    if(!house) throw new Error('Você precisa ter uma casa para treinar. Use !casas.')
    // Nível máximo não consome o treino; preserva o XP fixo original.
    const player=(await c.query('SELECT level FROM users WHERE jid=$1 FOR UPDATE',[jid])).rows[0]
    const currentLevel=Number(player?.level||1)
    if(currentLevel>=999)return {ok:false,maxLevel:true,house}
    const reward=homeTrainingReward(house,currentLevel)
    const cooldown=await claimCooldown(c,homeActivityKey(jid,'training'),HOME_ACTIVITY_COOLDOWN_SECONDS)
    if(!cooldown.ok) return {ok:false,remaining:cooldown.remaining,house}
    const level=await grantExpInTransaction(c,jid,reward.total,{ignoreXpBoost:true,ignoreGroupProgressionEvent:true})
    return {ok:true,house,exp:Number(level.awardedGain??reward.total),baseExp:reward.base,bonusExp:reward.bonus,level:level.level,levels:level.levels}
  })
}

export async function restTeamPetsAtHome(jid){
  await ensureUser(jid)
  return tx(async c=>{
    const row=(await c.query('SELECT house_id FROM user_homes WHERE jid=$1 FOR UPDATE',[jid])).rows[0]
    const house=homeFromId(row?.house_id)
    if(!house) throw new Error('Você precisa ter uma casa para descansar os pets. Use !casas.')
    const team=(await c.query(
      `SELECT t.slot,p.id,p.name,p.species,p.level,p.xp,p.hp,p.max_hp,p.energy,p.active
       FROM pet_team t JOIN pet_collection p ON p.id=t.pet_id
       WHERE t.jid=$1 AND t.slot BETWEEN 1 AND 3 ORDER BY t.slot FOR UPDATE OF p`,
      [jid]
    )).rows
    if(!team.length) throw new Error('Monte uma equipe em !timepet para descansar seus pets.')
    // Sobrado, Mansão e Cobertura recuperam 1, 2 e 3 reservas adicionais.
    // Nunca seleciona pets da equipe novamente ou pets em expedição.
    const reserveLimit=Math.max(0,homeRestCapacity(house)-3)
    const reserves=reserveLimit?(await c.query(
      `SELECT NULL::integer AS slot,p.id,p.name,p.species,p.level,p.xp,p.hp,p.max_hp,p.energy,p.active
       FROM pet_collection p
       WHERE p.jid=$1 AND p.active=FALSE
         AND NOT EXISTS (SELECT 1 FROM pet_team t WHERE t.jid=p.jid AND t.pet_id=p.id)
         AND NOT EXISTS (SELECT 1 FROM pet_expeditions e
                         WHERE e.pet_id=p.id AND e.resolved=FALSE)
       ORDER BY p.id FOR UPDATE OF p`,
      [jid]
    )).rows:[]
    const awayIds=(await c.query(
      'SELECT pet_id FROM pet_expeditions WHERE jid=$1 AND pet_id=ANY($2::bigint[]) AND resolved=FALSE',
      [jid,team.map(p=>p.id)]
    )).rows.map(x=>String(x.pet_id))
    const away=new Set(awayIds)
    const restored=[],skipped=[]
    const candidates=[]
    for(const pet of team){
      if(away.has(String(pet.id))){
        skipped.push({name:pet.name,reason:'em expedição'})
        continue
      }
      const beforeHp=Math.max(0,Number(pet.hp||0))
      const beforeEnergy=Math.max(0,Number(pet.energy||0))
      const maxHp=Math.max(1,beforeHp,Number(pet.max_hp||0),petMaxHp(pet.level,pet.xp,pet.species))
      const maxEnergy=petMaxEnergy(pet.level,pet.species)
      // Valores legados acima do limite não podem ser reduzidos por uma cura.
      const hp=beforeHp>=maxHp?beforeHp:Math.min(maxHp,beforeHp+Math.ceil(maxHp*house.petRestPercent/100))
      const energy=beforeEnergy>=maxEnergy?beforeEnergy:Math.min(maxEnergy,beforeEnergy+Math.ceil(maxEnergy*house.petRestPercent/100))
      const gainedHp=hp-beforeHp
      const gainedEnergy=energy-beforeEnergy
      if(gainedHp<=0&&gainedEnergy<=0){
        skipped.push({name:pet.name,reason:'HP e energia completos'})
        continue
      }
      candidates.push({pet,hp,energy,maxHp,maxEnergy,gainedHp,gainedEnergy})
    }
    // Seleciona primeiro reservas com maior déficit de HP/energia.
    const reserveCandidates=[]
    for(const pet of reserves){
      const beforeHp=Math.max(0,Number(pet.hp||0))
      const beforeEnergy=Math.max(0,Number(pet.energy||0))
      const maxHp=Math.max(1,beforeHp,Number(pet.max_hp||0),petMaxHp(pet.level,pet.xp,pet.species))
      const maxEnergy=petMaxEnergy(pet.level,pet.species)
      const gainedHp=Math.max(0,Math.min(maxHp,beforeHp+Math.ceil(maxHp*house.petRestPercent/100))-beforeHp)
      const gainedEnergy=Math.max(0,Math.min(maxEnergy,beforeEnergy+Math.ceil(maxEnergy*house.petRestPercent/100))-beforeEnergy)
      if(gainedHp<=0&&gainedEnergy<=0)continue
      const need=Math.max(0,maxHp-beforeHp)/maxHp+Math.max(0,maxEnergy-beforeEnergy)/maxEnergy
      reserveCandidates.push({pet,hp:beforeHp+gainedHp,energy:beforeEnergy+gainedEnergy,
        maxHp,maxEnergy,gainedHp,gainedEnergy,need})
    }
    reserveCandidates.sort((a,b)=>b.need-a.need||Number(a.pet.id)-Number(b.pet.id))
    candidates.push(...reserveCandidates.slice(0,reserveLimit))
    if(!candidates.length){
      return {ok:false,full:true,house,skipped}
    }
    const cooldown=await claimCooldown(c,homeActivityKey(jid,'pets'),HOME_ACTIVITY_COOLDOWN_SECONDS)
    if(!cooldown.ok) return {ok:false,remaining:cooldown.remaining,house}
    for(const entry of candidates){
      const {pet,hp,energy,maxHp,maxEnergy,gainedHp,gainedEnergy}=entry
      await c.query(
        'UPDATE pet_collection SET hp=$1,max_hp=$2,energy=$3 WHERE jid=$4 AND id=$5',
        [hp,maxHp,energy,jid,pet.id]
      )
      if(pet.active){
        // A tabela pets é o espelho do pet principal usado no combate.
        await c.query('UPDATE pets SET hp=$1,max_hp=$2,energy=$3 WHERE jid=$4',[hp,maxHp,energy,jid])
      }
      restored.push({slot:pet.slot==null?null:Number(pet.slot),reserve:pet.slot==null,name:pet.name,hp,energy,maxHp,maxEnergy,gainedHp,gainedEnergy})
    }
    return {ok:true,house,restored,skipped}
  })
}

export async function buyHouse(jid,input){
  await ensureUser(jid)
  const house=resolveCatalog(input,HOUSES)
  if(!house) throw new Error('Casa inválida.')

  return tx(async c=>{
    const h=await c.query('SELECT * FROM user_homes WHERE jid=$1 FOR UPDATE',[jid])
    const currentId=h.rows[0]?.house_id
    const current=HOUSES.find(x=>x.id===currentId)||null
    if(current && house.price<=current.price) throw new Error('Você só pode trocar por uma casa de valor maior.')

    const tradeIn=current?Math.floor(current.price*.60):0
    const cost=Math.max(0,house.price-tradeIn)
    const w=await c.query('SELECT cash FROM wallets WHERE jid=$1 FOR UPDATE',[jid])
    if(Number(w.rows[0]?.cash||0)<cost) throw new Error(`Você precisa de R$ ${cost.toLocaleString('pt-BR')} na carteira.`)

    await c.query('UPDATE wallets SET cash=cash-$1 WHERE jid=$2',[cost,jid])
    await c.query(`
      INSERT INTO user_homes(jid,house_id,price_paid)
      VALUES($1,$2,$3)
      ON CONFLICT(jid)
      DO UPDATE SET house_id=EXCLUDED.house_id,
                    price_paid=EXCLUDED.price_paid,
                    acquired_at=${nowSql}
    `,[jid,house.id,cost])
    return {house,cost,tradeIn,previous:current}
  })
}

export async function getGarage(jid){
  const {rows}=await db.query(
    'SELECT car_id,price_paid,acquired_at FROM user_cars WHERE jid=$1 ORDER BY acquired_at',
    [jid]
  )
  return rows.map(r=>{
    const car=CARS.find(x=>x.id===r.car_id)
    return car?{...r,...car}:r
  })
}

export async function getMotorcycleGarage(jid){
  const {rows}=await db.query(
    'SELECT motorcycle_id,price_paid,acquired_at FROM user_motorcycles WHERE jid=$1 ORDER BY acquired_at',
    [jid]
  )
  return rows.map(r=>{
    const motorcycle=MOTORCYCLES.find(x=>x.id===r.motorcycle_id)
    return motorcycle?{...r,...motorcycle}:r
  })
}

export async function buyMotorcycle(jid,input){
  await ensureUser(jid)
  // Aceita número da lista (!comprarmoto 1), id ou nome exibido.
  const raw=String(input||'').trim()
  let motorcycle=resolveCatalog(raw,MOTORCYCLES)
  if(!motorcycle && raw){
    const normalized=raw.toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g,'')
      .replace(/[^a-z0-9]+/g,' ').trim()
    motorcycle=MOTORCYCLES.find(m=>{
      const name=m.name.toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g,'')
        .replace(/[^a-z0-9]+/g,' ').trim()
      return name===normalized
    })||null
  }
  if(!motorcycle) throw new Error('Moto inválida.')

  return tx(async c=>{
    const owned=await c.query('SELECT motorcycle_id FROM user_motorcycles WHERE jid=$1 FOR UPDATE',[jid])
    if(owned.rows.some(r=>r.motorcycle_id===motorcycle.id)) throw new Error('Você já possui essa moto.')
    if(owned.rows.length>=6) throw new Error('Sua garagem de delivery está cheia: limite atual de 6 veículos.')

    const w=await c.query('SELECT cash FROM wallets WHERE jid=$1 FOR UPDATE',[jid])
    if(Number(w.rows[0]?.cash||0)<motorcycle.price) throw new Error('Saldo insuficiente na carteira.')

    await c.query('UPDATE wallets SET cash=cash-$1 WHERE jid=$2',[motorcycle.price,jid])
    await c.query(
      'INSERT INTO user_motorcycles(jid,motorcycle_id,price_paid) VALUES($1,$2,$3)',
      [jid,motorcycle.id,motorcycle.price]
    )
    return motorcycle
  })
}

// Valor de revenda/troca: 70% do preço efetivamente pago, não do catálogo.
export function carTradeInCredit(paid){
  const value=Number(paid)
  if(!Number.isSafeInteger(value)||value<0)throw new Error('Valor de compra do veículo inválido.')
  return Math.floor(value*7/10)
}

// Troca atômica: valida posse, turno CLT, crédito e saldo antes de modificar
// ambos os carros. O crédito NUNCA vira saldo na carteira nessa operação.
export async function tradeCar(jid,oldInput,newInput){
  await ensureUser(jid)
  const oldCar=resolveCatalog(oldInput,CARS)
  const newCar=resolveCatalog(newInput,CARS)
  if(!oldCar||!newCar)throw new Error('Carro inválido. Confira !garagem e !carros.')
  if(oldCar.id===newCar.id)throw new Error('Escolha um carro diferente para a troca.')
  return tx(async client=>{
    // A carteira funciona como mutex por jogador também para operações paralelas.
    const wallet=await client.query('SELECT cash FROM wallets WHERE jid=$1 FOR UPDATE',[jid])
    const cash=Number(wallet.rows[0]?.cash||0)
    const owned=await client.query('SELECT car_id,price_paid FROM user_cars WHERE jid=$1 FOR UPDATE',[jid])
    const current=owned.rows.find(row=>row.car_id===oldCar.id)
    if(!current)throw new Error('Você não possui o carro oferecido como entrada.')
    if(owned.rows.some(row=>row.car_id===newCar.id))throw new Error('Você já possui o carro escolhido.')
    const credit=carTradeInCredit(Number(current.price_paid))
    // Impede trocar um carro mais caro por outro barato e gerar dinheiro do nada.
    if(newCar.price<=credit)throw new Error('Escolha um veículo com preço superior ao valor da entrada. Não há troco em dinheiro.')
    const now=Math.floor(Date.now()/1000)
    const active=await client.query(
      'SELECT 1 FROM clt_uber_drivers WHERE jid=$1 AND car_id=$2 AND shift_ends_at>$3 LIMIT 1',
      [jid,oldCar.id,now]
    )
    if(active.rowCount)throw new Error('Esse carro está em turno no CLT Uber. Aguarde o término para trocá-lo.')
    const difference=newCar.price-credit
    if(cash<difference)throw new Error('Saldo insuficiente. Faltam R$ '+(difference-cash).toLocaleString('pt-BR')+' para completar a troca.')
    await client.query('UPDATE clt_uber_drivers SET car_id=NULL WHERE jid=$1 AND car_id=$2',[jid,oldCar.id])
    await client.query('DELETE FROM user_cars WHERE jid=$1 AND car_id=$2',[jid,oldCar.id])
    await client.query('INSERT INTO user_cars(jid,car_id,price_paid) VALUES($1,$2,$3)',[jid,newCar.id,newCar.price])
    await client.query('UPDATE wallets SET cash=cash-$1 WHERE jid=$2',[difference,jid])
    await client.query("INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES($1,'system',$2,'vehicle_trade_in',$3)",
      [jid,difference,oldCar.name+' -> '+newCar.name+' | entrada: R$ '+credit])
    return {oldCar,newCar,paid:Number(current.price_paid),credit,difference,depreciation:Number(current.price_paid)-credit,cash:cash-difference}
  })
}

export async function sellCar(jid,input){
  await ensureUser(jid)
  const car=resolveCatalog(input,CARS)
  if(!car) throw new Error('Carro inválido. Veja !garagem.')
  return tx(async client=>{
    const r=await client.query('SELECT price_paid FROM user_cars WHERE jid=$1 AND car_id=$2 FOR UPDATE',[jid,car.id])
    if(!r.rows.length) throw new Error('Você não possui esse carro.')
    const now=Math.floor(Date.now()/1000)
    const active=await client.query('SELECT 1 FROM clt_uber_drivers WHERE jid=$1 AND car_id=$2 AND shift_ends_at>$3 LIMIT 1',[jid,car.id,now])
    if(active.rowCount) throw new Error('Esse carro está trabalhando no CLT Uber. Espere o turno terminar.')
    await client.query('UPDATE clt_uber_drivers SET car_id=NULL WHERE jid=$1 AND car_id=$2',[jid,car.id])
    const paid=Number(r.rows[0].price_paid??car.price)
    const resale=carTradeInCredit(paid)
    await client.query('DELETE FROM user_cars WHERE jid=$1 AND car_id=$2',[jid,car.id])
    await client.query('UPDATE wallets SET cash=cash+$1 WHERE jid=$2',[resale,jid])
    await client.query("INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES('system',$1,$2,'vehicle_sale',$3)",[jid,resale,car.name])
    return {...car,paid,resale,depreciation:paid-resale}
  })
}

export async function sellMotorcycle(jid,input){
  await ensureUser(jid)
  const vehicle=resolveCatalog(input,MOTORCYCLES)
  if(!vehicle) throw new Error('Veículo inválido. Veja !minhasmotos.')
  return tx(async client=>{
    const r=await client.query('SELECT price_paid FROM user_motorcycles WHERE jid=$1 AND motorcycle_id=$2 FOR UPDATE',[jid,vehicle.id])
    if(!r.rows.length) throw new Error('Você não possui esse veículo.')
    const busy=await client.query('SELECT 1 FROM clt_ifood_drivers WHERE jid=$1 AND motorcycle_id=$2 AND shift_ends_at>$3',[jid,vehicle.id,Math.floor(Date.now()/1000)])
    if(busy.rowCount)throw new Error('Moto em turno CLT iFood. Aguarde o fim das 8 horas.')
    const paid=Number(r.rows[0].price_paid||vehicle.price)
    const resale=Math.floor(paid*0.70)
    await client.query('DELETE FROM user_motorcycles WHERE jid=$1 AND motorcycle_id=$2',[jid,vehicle.id])
    await client.query('UPDATE wallets SET cash=cash+$1 WHERE jid=$2',[resale,jid])
    await client.query("INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES('system',$1,$2,'vehicle_sale',$3)",[jid,resale,vehicle.name])
    return {...vehicle,paid,resale,depreciation:paid-resale}
  })
}

export async function deliverIfood(jid,taxMultiplier=1){
  await ensureUser(jid)
  const garage=await getMotorcycleGarage(jid)
  if(!garage.length) throw new Error('Você precisa ter bicicleta ou moto para fazer entregas. Use !motos para comprar uma.')
  const busy=(await db.query('SELECT motorcycle_id FROM clt_ifood_drivers WHERE jid=$1 AND shift_ends_at>$2',[jid,Math.floor(Date.now()/1000)])).rows
  const busyIds=new Set(busy.map(x=>x.motorcycle_id))
  const freeGarage=v2ManualPaidFleet(garage.filter(x=>!busyIds.has(x.id)),{kind:'ifood'})
  if(!freeGarage.length)throw new Error('Todas as motos estão em turno CLT iFood.')
  const tiers={
    bicicleta:{category:'Bike',min:45,max:95}, moto_125:{category:'Básica',min:130,max:230},
    moto_160:{category:'Rápida',min:240,max:380}, moto_300:{category:'Turbo',min:430,max:650},
    moto_600:{category:'Premium',min:780,max:1100}, moto_1000:{category:'Elite',min:1350,max:1900},
  }
  return tx(async client=>{
    const cooldown=6*60
    const cd=await claimCooldown(client,`ifood:frota:${jid}`,cooldown)
    if(!cd.ok) return cd
    const types=[{name:'curta',factor:.85},{name:'média',factor:1},{name:'longa',factor:1.25},{name:'especial',factor:1.5}]
    const details=freeGarage.map(v=>{
      const tier=tiers[v.id]||tiers.bicicleta
      const delivery=types[Math.floor(Math.random()*types.length)]
      const base=Math.floor(tier.min+Math.random()*(tier.max-tier.min+1))
      const fare=Math.max(1,Math.round(base*delivery.factor))
      const tip=Math.random()<.18?Math.max(10,Math.round(fare*(.05+Math.random()*.15))):0
      const paidFare=v2TransportFare(fare,'ifood'),paidTip=v2TransportFare(tip,'ifood')
      return {vehicle:v,category:tier.category,delivery:delivery.name,fare:paidFare,tip:paidTip,total:paidFare+paidTip}
    })
    const moneyMultiplier=rebootEconomyEnabled()?1:Math.max(await getDoubleEventMultiplier(client,'money'),horaCorreMultiplier(),await getOwnerEventMultiplier(client,'corre'))*sundayRushMultiplier()
    const baseGross=Math.round(details.reduce((n,x)=>n+x.total,0)*moneyMultiplier)
    const level=rebootEconomyEnabled()?Math.max(1,Number((await client.query('SELECT level FROM users WHERE jid=$1',[jid])).rows[0]?.level)||1):1
    const incomeGross=rebootEconomyEnabled()?levelIncomeGross(baseGross,level):baseGross
    const gross=rebootEconomyEnabled()?await applyV2OwnerEvent(client,jid,['dinheiro','corre'],baseGross,{incomeFloor:incomeGross}):baseGross
    const {taxRate,tax,operating,total}=v2TravelSettlement(gross,{legacyTaxMultiplier:taxMultiplier})
    await client.query('UPDATE wallets SET cash=cash+$1 WHERE jid=$2',[total,jid])
    await client.query(`INSERT INTO transactions(from_jid,to_jid,amount,type,note)
      VALUES('system',$1,$2,'ifood',$3)`,[jid,gross,`Frota iFood | ${details.length} veículo(s)`])
    if(tax>0) await client.query(`INSERT INTO transactions(from_jid,to_jid,amount,type,note)
      VALUES($1,'system',$2,'income_tax',$3)`,[jid,tax,`TAXADE te pegou ${taxRate}% | iFood`])
    if(operating>0)await client.query("INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES($1,'system',$2,'transport_operation',$3)",[jid,operating,'Custo operacional V2 | transporte'])
    return {ok:true,details,gross,tax,taxRate,operating,total,cooldown,levelIncomeBonus:incomeGross-baseGross,eventMultiplier:rebootEconomyEnabled()?gross/Math.max(1,incomeGross):moneyMultiplier}
  })
}

export async function driveUber(jid,taxMultiplier=1){
  await ensureUser(jid)
  const fullGarage=await getGarage(jid)
  if(!fullGarage.length) throw new Error('Você precisa ter pelo menos um carro para trabalhar de Uber. Use !carros para comprar um.')
  const now=Math.floor(Date.now()/1000)
  const active=(await db.query('SELECT car_id FROM clt_uber_drivers WHERE jid=$1 AND car_id IS NOT NULL AND shift_ends_at>$2',[jid,now])).rows
  const busy=new Set(active.map(x=>x.car_id))
  const garage=v2ManualPaidFleet(fullGarage.filter(x=>!busy.has(x.id)))
  if(!garage.length) throw new Error('Todos os seus carros estão em turno no CLT Uber. Use !centraluber para acompanhar.')
  const tiers=UBER_TIERS
  return tx(async client=>{
    const cooldown=UBER_MANUAL_COOLDOWN_SECONDS
    const cd=await claimCooldown(client,`uber:${jid}`,cooldown)
    if(!cd.ok) return cd
    const types=UBER_RIDE_TYPES
    const details=garage.map(v=>{
      const tier=tiers[v.id]||tiers.popular
      const ride=types[Math.floor(Math.random()*types.length)]
      const base=Math.floor(tier.min+Math.random()*(tier.max-tier.min+1))
      const fare=Math.max(1,Math.round(base*ride.factor))
      const tip=Math.random()<UBER_TIP_CHANCE?Math.max(20,Math.round(fare*(UBER_TIP_MIN+Math.random()*UBER_TIP_RANGE))):0
      const paidFare=v2TransportFare(fare,'uber'),paidTip=v2TransportFare(tip,'uber')
      return {car:v,category:tier.category,ride:ride.name,fare:paidFare,tip:paidTip,total:paidFare+paidTip}
    })
    const moneyMultiplier=rebootEconomyEnabled()?1:Math.max(await getDoubleEventMultiplier(client,'money'),horaCorreMultiplier(),await getOwnerEventMultiplier(client,'corre'))*sundayRushMultiplier()
    const baseGross=Math.round(details.reduce((n,x)=>n+x.total,0)*moneyMultiplier)
    const level=rebootEconomyEnabled()?Math.max(1,Number((await client.query('SELECT level FROM users WHERE jid=$1',[jid])).rows[0]?.level)||1):1
    const incomeGross=rebootEconomyEnabled()?levelIncomeGross(baseGross,level):baseGross
    const gross=rebootEconomyEnabled()?await applyV2OwnerEvent(client,jid,['dinheiro','corre'],baseGross,{incomeFloor:incomeGross}):baseGross
    const {taxRate,tax,operating,total}=v2TravelSettlement(gross,{legacyTaxMultiplier:taxMultiplier})
    await client.query('UPDATE wallets SET cash=cash+$1 WHERE jid=$2',[total,jid])
    await client.query(`INSERT INTO transactions(from_jid,to_jid,amount,type,note)
      VALUES('system',$1,$2,'uber',$3)`,[jid,gross,`Frota Uber | ${details.length} carro(s)`])
    if(tax>0) await client.query(`INSERT INTO transactions(from_jid,to_jid,amount,type,note)
      VALUES($1,'system',$2,'income_tax',$3)`,[jid,tax,`TAXADE te pegou ${taxRate}% | Uber`])
    if(operating>0)await client.query("INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES($1,'system',$2,'transport_operation',$3)",[jid,operating,'Custo operacional V2 | transporte'])
    return {ok:true,details,gross,tax,taxRate,operating,total,cooldown,levelIncomeBonus:incomeGross-baseGross,eventMultiplier:rebootEconomyEnabled()?gross/Math.max(1,incomeGross):moneyMultiplier}
  })
}

export async function buyCar(jid,input){
  await ensureUser(jid)
  const car=resolveCatalog(input,CARS)
  if(!car) throw new Error('Carro inválido.')

  return tx(async c=>{
    const owned=await c.query('SELECT car_id FROM user_cars WHERE jid=$1 FOR UPDATE',[jid])
    if(owned.rows.some(r=>r.car_id===car.id)) throw new Error('Você já possui esse carro.')
    if(owned.rows.length>=5) throw new Error('Sua garagem está cheia: limite atual de 5 carros.')

    const w=await c.query('SELECT cash FROM wallets WHERE jid=$1 FOR UPDATE',[jid])
    if(Number(w.rows[0]?.cash||0)<car.price) throw new Error('Saldo insuficiente na carteira.')

    await c.query('UPDATE wallets SET cash=cash-$1 WHERE jid=$2',[car.price,jid])
    await c.query(
      'INSERT INTO user_cars(jid,car_id,price_paid) VALUES($1,$2,$3)',
      [jid,car.id,car.price]
    )
    return car
  })
}

function cltUberTripNet(carId,driverType){
  const tier=UBER_TIERS[carId]||UBER_TIERS.popular
  const d=CLT_UBER_TYPES.find(x=>x.id===driverType)||CLT_UBER_TYPES[0]
  return uberCltBaseTripNet(tier,d,{enabled:rebootEconomyEnabled()})
}

// Somente menu de compra. Não toca em turnos, carteiras ou cooldown.
export async function carCatalogText(jid,title,onlyCar=null){
  const rows=onlyCar?[onlyCar]:CARS
  const enabled=rebootEconomyEnabled()
  const level=enabled?Math.max(1,Number((await db.query('SELECT level FROM users WHERE jid=$1',[jid])).rows[0]?.level)||1):1
  const driver=CLT_UBER_TYPES.find(d=>d.id==='executivo')
  let text=title+'\n\n'
  rows.forEach((car,i)=>{
    text+=(onlyCar?'':`*${i+1}.* `)+`${car.name} — R$ ${car.price.toLocaleString('pt-BR')}\n`
    if(enabled)text+=formatCarPayback(carPaybackQuote(car,UBER_TIERS[car.id],driver,level))
  })
  if(enabled)text+='\n'+carPaybackAssumptions(level,driver)
  return text
}

// Fix the rate for the entire shift. NULL marks an existing/legacy shift.
async function cltShiftLevel(c,jid){
  if(!rebootEconomyEnabled())return 1
  return Math.max(1,Number((await c.query('SELECT level FROM users WHERE jid=$1',[jid])).rows[0]?.level)||1)
}
function cltShiftRate(base,kind,vehicle,level){
  return rebootEconomyEnabled()?cltNewShiftTripNet(base,kind,vehicle,level):null
}
async function accrueCltUber(client,jid){
  const now=Math.floor(Date.now()/1000)
  const r=await client.query('SELECT * FROM clt_uber_drivers WHERE jid=$1 ORDER BY id FOR UPDATE',[jid])
  for(const row of r.rows){
    if(!row.car_id||!row.shift_started_at||!row.shift_ends_at) continue
    const d=CLT_UBER_TYPES.find(x=>x.id===row.driver_type)
    if(!d) continue

    const startedAt=Number(row.shift_started_at)
    const until=Math.min(now,Number(row.shift_ends_at))
    const interval=d.intervalMin*60
    const completedTrips=Math.floor(Math.max(0,until-startedAt)/interval)

    // Migração segura dos turnos que já existiam antes do contador de corridas:
    // infere quantas corridas já foram creditadas pelo último timestamp, sem pagar em dobro.
    const legacyLast=Math.min(until,Math.max(startedAt,Number(row.last_accrual_at||startedAt)))
    const legacyCredited=Math.floor(Math.max(0,legacyLast-startedAt)/interval)
    let creditedTrips=row.credited_trips==null?legacyCredited:Number(row.credited_trips||0)
    creditedTrips=Math.max(0,Math.min(completedTrips,creditedTrips))

    const trips=completedTrips-creditedTrips
    if(trips<1){
      if(row.credited_trips==null){
        await client.query(
          'UPDATE clt_uber_drivers SET credited_trips=$1,last_accrual_at=$2 WHERE id=$3',
          [creditedTrips,startedAt+(creditedTrips*interval),row.id]
        )
      }
      continue
    }

    const earned=trips*cltFrozenTripNet(row.shift_trip_net,cltUberTripNet(row.car_id,row.driver_type))
    const newCreditedTrips=creditedTrips+trips
    const nextAccrual=startedAt+(newCreditedTrips*interval)
    await client.query(
      'UPDATE clt_uber_drivers SET accrued=accrued+$1,credited_trips=$2,last_accrual_at=$3 WHERE id=$4',
      [earned,newCreditedTrips,nextAccrual,row.id]
    )
  }
}

// Crédito de 70% sempre sobre o preço pago originalmente.
export function cltDriverTradeInValue(paid){
  const n=Number(paid)
  if(!Number.isSafeInteger(n)||n<0)throw new Error('Valor pago pelo motorista inválido.')
  return Math.floor(n*7/10)
}

const driverFromId=id=>CLT_UBER_TYPES.find(type=>type.id===id)||null
const driverResaleInfo=row=>{
  const type=driverFromId(row.driver_type)
  if(!type)throw new Error('Tipo de motorista inválido.')
  const paid=Number(row.price_paid??type.price)
  const resale=cltDriverTradeInValue(paid)
  return {type,paid,resale}
}

export async function sellCltUberDriver(jid,driverId){
  await ensureUser(jid)
  return tx(async client=>{
    // A carteira é o mutex global do usuário para vender, trocar e contratar.
    const w=(await client.query('SELECT cash FROM wallets WHERE jid=$1 FOR UPDATE',[jid])).rows[0]
    if(!w)throw new Error('Carteira não encontrada.')
    await accrueCltUber(client,jid)
    const row=(await client.query('SELECT * FROM clt_uber_drivers WHERE jid=$1 AND id=$2 FOR UPDATE',[jid,driverId])).rows[0]
    if(!row)throw new Error('Motorista não encontrado. Abra !vendermotorista novamente.')
    const now=Math.floor(Date.now()/1000)
    if(Number(row.shift_ends_at||0)>now)throw new Error('Motorista em turno ativo. Aguarde o fim das 8 horas.')
    if(Number(row.accrued||0)>0)throw new Error('Esse motorista tem R$ '+Number(row.accrued).toLocaleString('pt-BR')+' acumulados. Use !coletauber antes de vender.')
    const {type,paid,resale}=driverResaleInfo(row)
    await client.query('DELETE FROM clt_uber_drivers WHERE jid=$1 AND id=$2',[jid,driverId])
    await client.query('UPDATE wallets SET cash=cash+$1 WHERE jid=$2',[resale,jid])
    await client.query("INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES('system',$1,$2,'clt_driver_sale',$3)",[jid,resale,type.name])
    return {type,paid,resale,depreciation:paid-resale,cash:Number(w.cash)+resale}
  })
}

export async function tradeCltUberDriver(jid,driverId,newTypeInput){
  await ensureUser(jid)
  const target=resolveCatalog(newTypeInput,CLT_UBER_TYPES)
  if(!target)throw new Error('Escolha um tipo de motorista válido.')
  return tx(async client=>{
    const wallet=(await client.query('SELECT cash FROM wallets WHERE jid=$1 FOR UPDATE',[jid])).rows[0]
    if(!wallet)throw new Error('Carteira não encontrada.')
    await accrueCltUber(client,jid)
    const row=(await client.query('SELECT * FROM clt_uber_drivers WHERE jid=$1 AND id=$2 FOR UPDATE',[jid,driverId])).rows[0]
    if(!row)throw new Error('Motorista não encontrado. Abra !vendermotorista novamente.')
    const now=Math.floor(Date.now()/1000)
    if(Number(row.shift_ends_at||0)>now)throw new Error('Motorista em turno ativo. Aguarde o fim das 8 horas.')
    if(Number(row.accrued||0)>0)throw new Error('Esse motorista tem R$ '+Number(row.accrued).toLocaleString('pt-BR')+' acumulados. Use !coletauber antes de trocar.')
    const {type,paid,resale}=driverResaleInfo(row)
    if(target.price<=type.price)throw new Error('Só é possível evoluir para um motorista de categoria superior.')
    const difference=target.price-resale
    if(difference<=0)throw new Error('Essa troca não pode gerar troco em dinheiro.')
    const cash=Number(wallet.cash||0)
    if(cash<difference)throw new Error('Saldo insuficiente. Faltam R$ '+(difference-cash).toLocaleString('pt-BR')+' para trocar de motorista.')
    // Mantém o ID/vaga para não exceder o limite de 3; não herda turno anterior.
    await client.query(`UPDATE clt_uber_drivers SET driver_type=$1,price_paid=$2,car_id=NULL,
      shift_started_at=NULL,shift_ends_at=NULL,last_accrual_at=NULL,
      credited_trips=0,accrued=0,shift_trip_net=NULL WHERE jid=$3 AND id=$4`,[target.id,target.price,jid,driverId])
    await client.query('UPDATE wallets SET cash=cash-$1 WHERE jid=$2',[difference,jid])
    await client.query("INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES($1,'system',$2,'clt_driver_trade_in',$3)",
      [jid,difference,type.name+' -> '+target.name+' | entrada: R$ '+resale])
    return {previous:type,target,paid,credit:resale,difference,cash:cash-difference}
  })
}

export async function hireCltUberDriver(jid,input){
  await ensureUser(jid)
  const idx=Number(input)
  const type=CLT_UBER_TYPES[idx-1]
  if(!type) throw new Error('Motorista inválido. Use !cltuber para ver 1, 2 ou 3.')
  return tx(async client=>{
    const w=await client.query('SELECT cash FROM wallets WHERE jid=$1 FOR UPDATE',[jid])
    const count=Number((await client.query('SELECT COUNT(*)::int n FROM clt_uber_drivers WHERE jid=$1',[jid])).rows[0]?.n||0)
    if(count>=3) throw new Error('Você já atingiu o limite de 3 motoristas CLT Uber.')
    if(Number(w.rows[0]?.cash||0)<type.price) throw new Error('Saldo insuficiente. Contratação custa R$ '+type.price.toLocaleString('pt-BR')+'.')
    await client.query('UPDATE wallets SET cash=cash-$1 WHERE jid=$2',[type.price,jid])
    const ins=await client.query('INSERT INTO clt_uber_drivers(jid,driver_type,price_paid) VALUES($1,$2,$3) RETURNING id',[jid,type.id,type.price])
    await client.query("INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES($1,'system',$2,'clt_uber_hire',$3)",[jid,type.price,type.name])
    return {...type,id:Number(ins.rows[0].id),slot:count+1}
  })
}

export async function getCltUberStatus(jid){
  await ensureUser(jid)
  await tx(c=>accrueCltUber(c,jid))
  const now=Math.floor(Date.now()/1000)
  const drivers=(await db.query('SELECT * FROM clt_uber_drivers WHERE jid=$1 ORDER BY id',[jid])).rows
  const garage=await getGarage(jid)
  return {
    drivers:drivers.map((r,i)=>{
      const type=CLT_UBER_TYPES.find(x=>x.id===r.driver_type)
      const car=CARS.find(x=>x.id===r.car_id)||null
      const active=Boolean(r.car_id&&Number(r.shift_ends_at||0)>now)
      return {...r,slot:i+1,type,car,active,paid:Number(r.price_paid??type?.price??0),
        resale:cltDriverTradeInValue(Number(r.price_paid??type?.price??0)),
        remaining:active?Number(r.shift_ends_at)-now:0,finished:Boolean(r.car_id&&r.shift_ends_at&&Number(r.shift_ends_at)<=now)}
    }),
    garage
  }
}

export async function startCltUberShift(jid,driverSlot,carSlot){
  await ensureUser(jid)
  return tx(async client=>{
    await accrueCltUber(client,jid)
    const now=Math.floor(Date.now()/1000)
    const drivers=(await client.query('SELECT * FROM clt_uber_drivers WHERE jid=$1 ORDER BY id FOR UPDATE',[jid])).rows
    const driver=drivers[Number(driverSlot)-1]
    if(!driver) throw new Error('Motorista inválido.')
    if(Number(driver.shift_ends_at||0)>now) throw new Error('Esse motorista ainda está em turno.')
    const garage=(await client.query('SELECT car_id,price_paid,acquired_at FROM user_cars WHERE jid=$1 ORDER BY acquired_at',[jid])).rows
    const rawCar=garage[Number(carSlot)-1]
    if(!rawCar) throw new Error('Carro inválido.')
    const busy=await client.query('SELECT 1 FROM clt_uber_drivers WHERE jid=$1 AND car_id=$2 AND id<>$3 AND shift_ends_at>$4 LIMIT 1',[jid,rawCar.car_id,driver.id,now])
    if(busy.rowCount) throw new Error('Esse carro já está em turno com outro motorista.')
    await client.query('UPDATE clt_uber_drivers SET car_id=NULL WHERE jid=$1 AND car_id=$2 AND id<>$3 AND COALESCE(shift_ends_at,0)<=$4',[jid,rawCar.car_id,driver.id,now])
    const ends=now+CLT_UBER_SHIFT_SECONDS
    const legacyNet=cltUberTripNet(rawCar.car_id,driver.driver_type)
    const frozenNet=cltShiftRate(legacyNet,'uber',rawCar.car_id,await cltShiftLevel(client,jid))
    await client.query('UPDATE clt_uber_drivers SET car_id=$1,shift_started_at=$2,shift_ends_at=$3,last_accrual_at=$2,credited_trips=0,shift_trip_net=$5 WHERE id=$4',[rawCar.car_id,now,ends,driver.id,frozenNet])
    const type=CLT_UBER_TYPES.find(x=>x.id===driver.driver_type)
    const car=CARS.find(x=>x.id===rawCar.car_id)
    return {driverSlot:Number(driverSlot),type,car,startedAt:now,endsAt:ends,hours:8,estimated8h:Math.floor(CLT_UBER_SHIFT_SECONDS/(type.intervalMin*60))*cltFrozenTripNet(frozenNet,legacyNet)}
  })
}

export async function startCltUberShiftsAuto(jid,selection='todos'){
  await ensureUser(jid)
  return tx(async client=>{
    await accrueCltUber(client,jid)
    const now=Math.floor(Date.now()/1000)
    const rows=(await client.query('SELECT * FROM clt_uber_drivers WHERE jid=$1 ORDER BY id FOR UPDATE',[jid])).rows
    const drivers=rows.map((row,i)=>({row,slot:i+1,type:CLT_UBER_TYPES.find(x=>x.id===row.driver_type)}))
    const requested=String(selection||'todos').trim().toLowerCase()
    let selected
    if(['todos','tudo','all'].includes(requested)){
      selected=drivers.filter(x=>Number(x.row.shift_ends_at||0)<=now)
    }else{
      const slots=[...new Set(requested.split(/[\s,;]+/).map(Number).filter(Number.isInteger))]
      if(!slots.length) throw new Error('Informe todos ou os números dos motoristas. Ex.: 1 3')
      const invalid=slots.filter(slot=>!drivers.some(x=>x.slot===slot))
      if(invalid.length) throw new Error('Motorista inválido: '+invalid.join(', '))
      selected=drivers.filter(x=>slots.includes(x.slot)&&Number(x.row.shift_ends_at||0)<=now)
    }
    if(!selected.length) throw new Error('Nenhum dos motoristas escolhidos está disponível para iniciar turno.')

    const garage=(await client.query('SELECT car_id,price_paid,acquired_at FROM user_cars WHERE jid=$1 ORDER BY acquired_at',[jid])).rows
    const busyIds=new Set(rows.filter(x=>Number(x.shift_ends_at||0)>now&&x.car_id).map(x=>x.car_id))
    const freeCars=garage
      .map(raw=>({raw,car:CARS.find(x=>x.id===raw.car_id)}))
      .filter(x=>x.car&&!busyIds.has(x.raw.car_id))
      .sort((a,b)=>Number(b.car.price)-Number(a.car.price))
    if(!freeCars.length) throw new Error('Nenhum carro livre disponível na garagem.')

    selected=selected
      .filter(x=>x.type)
      .sort((a,b)=>Number(b.type.price)-Number(a.type.price))

    const count=Math.min(selected.length,freeCars.length)
    const level=await cltShiftLevel(client,jid)
    const ends=now+CLT_UBER_SHIFT_SECONDS
    const started=[]
    for(let i=0;i<count;i++){
      const d=selected[i]
      const {raw,car}=freeCars[i]
      await client.query('UPDATE clt_uber_drivers SET car_id=NULL WHERE jid=$1 AND car_id=$2 AND id<>$3 AND COALESCE(shift_ends_at,0)<=$4',[jid,raw.car_id,d.row.id,now])
      const legacyNet=cltUberTripNet(raw.car_id,d.row.driver_type)
      const frozenNet=cltShiftRate(legacyNet,'uber',raw.car_id,level)
      await client.query('UPDATE clt_uber_drivers SET car_id=$1,shift_started_at=$2,shift_ends_at=$3,last_accrual_at=$2,credited_trips=0,shift_trip_net=$5 WHERE id=$4',[raw.car_id,now,ends,d.row.id,frozenNet])
      started.push({driverSlot:d.slot,type:d.type,car,hours:8,estimated8h:Math.floor(CLT_UBER_SHIFT_SECONDS/(d.type.intervalMin*60))*cltFrozenTripNet(frozenNet,legacyNet)})
    }
    return {started,requested:selected.length,withoutCar:Math.max(0,selected.length-count)}
  })
}

export async function collectCltUber(jid){
  await ensureUser(jid)
  return tx(async client=>{
    await accrueCltUber(client,jid)
    const rows=(await client.query('SELECT id,driver_type,car_id,accrued FROM clt_uber_drivers WHERE jid=$1 ORDER BY id FOR UPDATE',[jid])).rows
    const details=rows
      .map((r,i)=>({
        id:Number(r.id),
        slot:i+1,
        driver:CLT_UBER_TYPES.find(x=>x.id===r.driver_type)||null,
        car:CARS.find(x=>x.id===r.car_id)||null,
        amount:Number(r.accrued||0)
      }))
      .filter(r=>r.amount>0)
    const total=details.reduce((n,r)=>n+r.amount,0)
    if(total<=0) return {total:0,details:[]}
    await client.query('UPDATE clt_uber_drivers SET accrued=0 WHERE jid=$1',[jid])
    await client.query('UPDATE wallets SET cash=cash+$1 WHERE jid=$2',[total,jid])
    await client.query("INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES('system',$1,$2,'clt_uber_collect','Central Uber — líquido após comissão e TAXADE')",[jid,total])
    return {total,details}
  })
}

function cltIfoodNet(motoId,typeId){
  const fare=IFOOD_FARES[motoId]||IFOOD_FARES.bicicleta
  const d=CLT_IFOOD_TYPES.find(x=>x.id===typeId)||CLT_IFOOD_TYPES[0]
  const gross=((fare[0]+fare[1])/2)*1.15*1.018*d.efficiency
  return v2CltTripNet(gross,d.commission,'ifood')
}
async function accrueCltIfood(c,jid){
  const now=Math.floor(Date.now()/1000)
  const rows=(await c.query('SELECT * FROM clt_ifood_drivers WHERE jid=$1 ORDER BY id FOR UPDATE',[jid])).rows
  for(const r of rows){
    if(!r.motorcycle_id||!r.shift_started_at||!r.shift_ends_at)continue
    const d=CLT_IFOOD_TYPES.find(x=>x.id===r.driver_type)
    if(!d)continue
    const due=Math.floor(Math.max(0,Math.min(now,Number(r.shift_ends_at))-Number(r.shift_started_at))/(d.intervalMin*60))
    const diff=Math.max(0,due-Number(r.credited_trips||0))
    if(!diff)continue
    await c.query('UPDATE clt_ifood_drivers SET accrued=accrued+$1,credited_trips=$2,last_accrual_at=$3 WHERE id=$4',
      [diff*cltFrozenTripNet(r.shift_trip_net,cltIfoodNet(r.motorcycle_id,r.driver_type)),due,Number(r.shift_started_at)+due*d.intervalMin*60,r.id])
  }
}
export async function hireCltIfoodDriver(jid,input){
  await ensureUser(jid)
  const d=CLT_IFOOD_TYPES[Number(input)-1]
  if(!d)throw new Error('Use !cltifood 1, 2 ou 3.')
  return tx(async c=>{
    const wallet=(await c.query('SELECT cash FROM wallets WHERE jid=$1 FOR UPDATE',[jid])).rows[0]
    const count=Number((await c.query('SELECT COUNT(*)::int AS n FROM clt_ifood_drivers WHERE jid=$1',[jid])).rows[0]?.n||0)
    if(count>=3)throw new Error('Limite de 3 motoboys atingido.')
    if(Number(wallet?.cash||0)<d.price)throw new Error('Saldo insuficiente para contratar.')
    await c.query('UPDATE wallets SET cash=cash-$1 WHERE jid=$2',[d.price,jid])
    await c.query('INSERT INTO clt_ifood_drivers(jid,driver_type,price_paid) VALUES($1,$2,$3)',[jid,d.id,d.price])
    await c.query("INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES($1,'system',$2,'clt_ifood_hire',$3)",[jid,d.price,d.name])
    return {...d,slot:count+1}
  })
}
export async function getCltIfoodStatus(jid){
  await ensureUser(jid)
  return tx(async c=>{
    await accrueCltIfood(c,jid)
    const now=Math.floor(Date.now()/1000)
    const rows=(await c.query('SELECT * FROM clt_ifood_drivers WHERE jid=$1 ORDER BY id',[jid])).rows
    const garage=(await c.query('SELECT motorcycle_id FROM user_motorcycles WHERE jid=$1 ORDER BY acquired_at',[jid])).rows
    return {drivers:rows.map((r,i)=>{
      const type=CLT_IFOOD_TYPES.find(x=>x.id===r.driver_type)
      const motorcycle=MOTORCYCLES.find(x=>x.id===r.motorcycle_id)||null
      const active=Boolean(motorcycle&&Number(r.shift_ends_at||0)>now)
      return {...r,slot:i+1,type,motorcycle,active,remaining:active?Number(r.shift_ends_at)-now:0,finished:Boolean(r.shift_ends_at&&Number(r.shift_ends_at)<=now)}
    }),garage:garage.map(x=>MOTORCYCLES.find(m=>m.id===x.motorcycle_id)).filter(Boolean)}
  })
}
export async function startCltIfoodShifts(jid,selection='todos'){
  await ensureUser(jid)
  return tx(async c=>{
    await c.query('SELECT cash FROM wallets WHERE jid=$1 FOR UPDATE',[jid])
    await accrueCltIfood(c,jid)
    const now=Math.floor(Date.now()/1000)
    const rows=(await c.query('SELECT * FROM clt_ifood_drivers WHERE jid=$1 ORDER BY id FOR UPDATE',[jid])).rows
    const raw=String(selection).trim().toLowerCase()
    const slots=['todos','tudo','all'].includes(raw)?null:[...new Set(raw.split(/[ ,;]+/).map(Number))]
    if(slots&&(!slots.length||slots.some(n=>!Number.isInteger(n)||n<1||n>rows.length)))throw new Error('Selecione motoboys válidos. Ex.: !centralifood 1 3.')
    const drivers=rows.map((row,i)=>({row,slot:i+1,type:CLT_IFOOD_TYPES.find(x=>x.id===row.driver_type)}))
      .filter(x=>(!slots||slots.includes(x.slot))&&Number(x.row.shift_ends_at||0)<=now)
      .sort((a,b)=>(b.type?.price||0)-(a.type?.price||0))
    if(!drivers.length)throw new Error('Nenhum motoboy selecionado disponível.')
    const busy=new Set(rows.filter(x=>Number(x.shift_ends_at||0)>now&&x.motorcycle_id).map(x=>x.motorcycle_id))
    const garage=(await c.query('SELECT motorcycle_id FROM user_motorcycles WHERE jid=$1 ORDER BY acquired_at FOR UPDATE',[jid])).rows
    const free=garage.map(x=>MOTORCYCLES.find(m=>m.id===x.motorcycle_id)).filter(x=>x&&!busy.has(x.id)).sort((a,b)=>b.price-a.price)
    if(!free.length)throw new Error('Nenhuma moto livre na garagem.')
    const started=[]
    const level=await cltShiftLevel(c,jid)
    for(let i=0;i<Math.min(drivers.length,free.length);i++){
      const d=drivers[i],m=free[i]
      const legacyNet=cltIfoodNet(m.id,d.type.id)
      const frozenNet=cltShiftRate(legacyNet,'ifood',m.id,level)
      await c.query('UPDATE clt_ifood_drivers SET motorcycle_id=$1,shift_started_at=$2,shift_ends_at=$3,last_accrual_at=$2,credited_trips=0,shift_trip_net=$5 WHERE id=$4',[m.id,now,now+CLT_IFOOD_SHIFT_SECONDS,d.row.id,frozenNet])
      started.push({slot:d.slot,type:d.type,motorcycle:m,estimated8h:Math.floor(CLT_IFOOD_SHIFT_SECONDS/(d.type.intervalMin*60))*cltFrozenTripNet(frozenNet,legacyNet)})
    }
    return {started,withoutMoto:drivers.length-started.length}
  })
}
export async function collectCltIfood(jid){
  await ensureUser(jid)
  return tx(async c=>{
    await c.query('SELECT cash FROM wallets WHERE jid=$1 FOR UPDATE',[jid])
    await accrueCltIfood(c,jid)
    const rows=(await c.query('SELECT * FROM clt_ifood_drivers WHERE jid=$1 ORDER BY id FOR UPDATE',[jid])).rows
    const details=rows.map((r,i)=>({slot:i+1,driver:CLT_IFOOD_TYPES.find(x=>x.id===r.driver_type),
      motorcycle:MOTORCYCLES.find(x=>x.id===r.motorcycle_id),amount:Number(r.accrued||0)})).filter(x=>x.amount>0)
    const total=details.reduce((n,x)=>n+x.amount,0)
    if(!total)return {total:0,details:[]}
    await c.query('UPDATE clt_ifood_drivers SET accrued=0 WHERE jid=$1',[jid])
    await c.query('UPDATE wallets SET cash=cash+$1 WHERE jid=$2',[total,jid])
    await c.query("INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES('system',$1,$2,'clt_ifood_collect','Central iFood — líquido após comissão e TAXADE')",[jid,total])
    return {total,details}
  })
}

function sqlCase(column,catalog){
  return 'CASE '+catalog.map(x=>`WHEN ${column}='${x.id}' THEN ${x.price}`).join(' ')+' ELSE 0 END'
}
const houseCase=sqlCase('h.house_id',HOUSES)
const carCase=rebootEconomyEnabled()?'FLOOR(GREATEST(0,uc.price_paid)*0.70)':sqlCase('uc.car_id',CARS)
const motorcycleCase=rebootEconomyEnabled()?'FLOOR(GREATEST(0,um.price_paid)*0.70)':sqlCase('um.motorcycle_id',MOTORCYCLES)
const RAID_MATERIAL_PATRIMONY_SQL = "('nucleo_pedra','escama_vulcanica','olho_abissal','nucleo_titan','essencia_rei_abissal','fragmento_celestial','nucleo_alpha_corrompido','fragmento_caos','coroa_abissal','essencia_eclipse')"
const RAID_MATERIAL_PATRIMONY_VALUE=100 // Igual ao preço de recompra do bot; nunca R$100 mil por raridade.
const inventoryPatrimonyCase=rebootEconomyEnabled()?`CASE
        WHEN it.sellable=FALSE THEN 0
        WHEN it.id IN ${RAID_MATERIAL_PATRIMONY_SQL} THEN ${RAID_MATERIAL_PATRIMONY_VALUE}
        WHEN it.price>0 THEN GREATEST(1,FLOOR(it.price*0.50))
        WHEN it.rarity='legendary' THEN 8000 WHEN it.rarity='epic' THEN 2000
        WHEN it.rarity='rare' THEN 800 WHEN it.rarity='uncommon' THEN 250 ELSE 100 END`:
        `CASE
        WHEN it.id IN ${RAID_MATERIAL_PATRIMONY_SQL} THEN ${RAID_MATERIAL_PATRIMONY_VALUE}
        WHEN it.price>0 THEN it.price WHEN it.rarity='legendary' THEN 100000
        WHEN it.rarity='epic' THEN 25000 WHEN it.rarity='rare' THEN 8000 ELSE 1000 END`

export async function getPatrimony(jid){
  await ensureUser(jid)
  const {rows}=await db.query(`
    WITH inv AS (
      SELECT i.jid,COALESCE(SUM(i.quantity*${inventoryPatrimonyCase}),0)::bigint AS value
      FROM inventories i JOIN items it ON it.id=i.item_id
      WHERE i.jid=$1
      GROUP BY i.jid
    ),
    cars AS (
      SELECT uc.jid,COALESCE(SUM(${carCase}),0)::bigint AS value
      FROM user_cars uc
      WHERE uc.jid=$1
      GROUP BY uc.jid
    ),
    motorcycles AS (
      SELECT um.jid,COALESCE(SUM(${motorcycleCase}),0)::bigint AS value
      FROM user_motorcycles um
      WHERE um.jid=$1
      GROUP BY um.jid
    ),
    businesses AS (
      SELECT ub.jid,COALESCE(SUM(ub.price_paid + CASE GREATEST(1,COALESCE(ub.level,1))
        WHEN 1 THEN 0
        WHEN 2 THEN FLOOR(ub.price_paid*0.75)
        WHEN 3 THEN FLOOR(ub.price_paid*0.75)+FLOOR(ub.price_paid*1.00)
        WHEN 4 THEN FLOOR(ub.price_paid*0.75)+FLOOR(ub.price_paid*1.00)+FLOOR(ub.price_paid*1.25)
        ELSE FLOOR(ub.price_paid*0.75)+FLOOR(ub.price_paid*1.00)+FLOOR(ub.price_paid*1.25)+FLOOR(ub.price_paid*1.50)
      END),0)::bigint AS value
      FROM user_businesses ub WHERE ub.jid=$1 GROUP BY ub.jid
    ),
    home AS (
      SELECT h.jid,(${houseCase})::bigint AS value
      FROM user_homes h
      WHERE h.jid=$1
    )
    SELECT u.jid,u.push_name,w.cash,w.bank,
           COALESCE(inv.value,0)::bigint AS inventory_value,
           COALESCE(cars.value,0)::bigint AS cars_value,
           COALESCE(motorcycles.value,0)::bigint AS motorcycles_value,
           COALESCE(businesses.value,0)::bigint AS businesses_value,
           COALESCE(home.value,0)::bigint AS home_value
    FROM users u
    JOIN wallets w ON w.jid=u.jid
    LEFT JOIN inv ON inv.jid=u.jid
    LEFT JOIN cars ON cars.jid=u.jid
    LEFT JOIN motorcycles ON motorcycles.jid=u.jid
    LEFT JOIN businesses ON businesses.jid=u.jid
    LEFT JOIN home ON home.jid=u.jid
    WHERE u.jid=$1
  `,[jid])
  const r=rows[0]
  const total=['cash','bank','inventory_value','cars_value','motorcycles_value','businesses_value','home_value']
    .reduce((a,k)=>a+Number(r?.[k]||0),0)
  return {...r,total}
}

export async function patrimonyLeaderboard(limit=10){
  const {rows}=await db.query(`
    WITH inv AS (
      SELECT i.jid,COALESCE(SUM(i.quantity*${inventoryPatrimonyCase}),0)::bigint AS value
      FROM inventories i JOIN items it ON it.id=i.item_id GROUP BY i.jid
    ),
    cars AS (
      SELECT uc.jid,COALESCE(SUM(${carCase}),0)::bigint AS value FROM user_cars uc GROUP BY uc.jid
    ),
    motorcycles AS (
      SELECT um.jid,COALESCE(SUM(${motorcycleCase}),0)::bigint AS value FROM user_motorcycles um GROUP BY um.jid
    ),
    businesses AS (
      SELECT ub.jid,COALESCE(SUM(ub.price_paid + CASE GREATEST(1,COALESCE(ub.level,1))
        WHEN 1 THEN 0
        WHEN 2 THEN FLOOR(ub.price_paid*0.75)
        WHEN 3 THEN FLOOR(ub.price_paid*0.75)+FLOOR(ub.price_paid*1.00)
        WHEN 4 THEN FLOOR(ub.price_paid*0.75)+FLOOR(ub.price_paid*1.00)+FLOOR(ub.price_paid*1.25)
        ELSE FLOOR(ub.price_paid*0.75)+FLOOR(ub.price_paid*1.00)+FLOOR(ub.price_paid*1.25)+FLOOR(ub.price_paid*1.50)
      END),0)::bigint AS value FROM user_businesses ub GROUP BY ub.jid
    ),
    home AS (
      SELECT h.jid,(${houseCase})::bigint AS value FROM user_homes h
    )
    SELECT u.jid,u.push_name,
      (COALESCE(w.cash,0)+COALESCE(w.bank,0)+COALESCE(inv.value,0)+COALESCE(cars.value,0)+
       COALESCE(motorcycles.value,0)+COALESCE(businesses.value,0)+COALESCE(home.value,0))::bigint AS total
    FROM users u JOIN wallets w ON w.jid=u.jid
    LEFT JOIN inv ON inv.jid=u.jid LEFT JOIN cars ON cars.jid=u.jid
    LEFT JOIN motorcycles ON motorcycles.jid=u.jid LEFT JOIN businesses ON businesses.jid=u.jid
    LEFT JOIN home ON home.jid=u.jid
    ORDER BY total DESC,u.created_at ASC LIMIT $1
  `,[limit])
  return rows
}

export async function getBusinesses(jid){
  await ensureUser(jid)
  const {rows}=await db.query('SELECT business_id,price_paid,acquired_at,last_collected_at,level,accrued_gross FROM user_businesses WHERE jid=$1 ORDER BY acquired_at',[jid])
  return rows.map(r=>({...candidateBusinessCatalog(BUSINESSES.find(b=>b.id===r.business_id)),...r,id:r.business_id}))
}

export async function buyBusiness(jid,input){
  await ensureUser(jid)
  const business=resolveCatalog(input,BUSINESSES)
  if(!business) throw new Error('Negócio inválido. Use !negocios para ver as opções.')
  return tx(async client=>{
    const own=await client.query('SELECT 1 FROM user_businesses WHERE jid=$1 AND business_id=$2 FOR UPDATE',[jid,business.id])
    if(own.rows.length) throw new Error('Você já possui esse negócio.')
    const wallet=await client.query('SELECT cash FROM wallets WHERE jid=$1 FOR UPDATE',[jid])
    if(Number(wallet.rows[0]?.cash||0)<business.price) throw new Error('Saldo insuficiente para comprar esse negócio.')
    await client.query('UPDATE wallets SET cash=cash-$1 WHERE jid=$2',[business.price,jid])
    const now=Math.floor(Date.now()/1000)
    await client.query('INSERT INTO user_businesses(jid,business_id,price_paid,acquired_at,last_collected_at) VALUES($1,$2,$3,$4,$4)',[jid,business.id,business.price,now])
    await client.query("INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES($1,'system',$2,'business_purchase',$3)",[jid,business.price,business.name])
    return candidateBusinessCatalog(business)
  })
}

export async function collectBusinesses(jid){
  await ensureUser(jid)
  return tx(async client=>{
    const {rows}=await client.query('SELECT * FROM user_businesses WHERE jid=$1 FOR UPDATE',[jid])
    if(!rows.length) throw new Error('Você ainda não possui negócios. Use !negocios.')
    const now=Math.floor(Date.now()/1000)
    // A five-minute collection window prevents second-by-second claim spam.
    // Read inside the business row lock so simultaneous WhatsApp groups are safe.
    const latest=await client.query(
      "SELECT MAX(created_at) AS last_claim FROM transactions WHERE to_jid=$1 AND type='business_profit'",
      [jid]
    )
    const lastClaim=Number(latest.rows[0]?.last_claim||0)
    const collectionElapsedSeconds=businessCollectionElapsedSeconds(now,lastClaim,rows)
    const cooldownRemaining=businessCollectionCooldownRemainingSeconds(now,lastClaim)
    if(lastClaim>0 && cooldownRemaining>0) {
      return {total:0,gross:0,tax:0,taxRate:10,details:[],cooldownRemaining}
    }
    let total=0
    const details=[]
    for(const row of rows){
      const b=BUSINESSES.find(x=>x.id===row.business_id)
      if(!b) continue
      // Ciclos da V4 sao referencias de producao, nao bloqueios do !coletar.
      // O cooldown global acima limita resgates; o rendimento reflete apenas
      // o tempo ainda nao creditado, com teto de acumulacao em 24 horas.
      const earned=Number(row.accrued_gross||0)+(rebootEconomyEnabled()
        ?businessIntervalGrossV2(b,row,now):businessIntervalGross(b,row,now))
      if(earned>0){
        total+=earned
        details.push({name:b.name,earned})
        // Consume credited time in full: retaining elapsed % 3600 lets players
        // claim nearly an hour of profit again on every rapid !coletar call.
        await client.query('UPDATE user_businesses SET last_collected_at=$1,accrued_gross=0 WHERE id=$2',[now,row.id])
      }
    }
    if(total<=0) return {total:0,gross:0,tax:0,taxRate:10,details}
    const moneyMultiplier=rebootEconomyEnabled()?1:await getDoubleEventMultiplier(client,'money')
    const gross=Math.round(total*moneyMultiplier)
    const {tax,operating,net}=rebootEconomyEnabled()?businessSettlementV2(gross):{tax:Math.floor(gross*.10),operating:0,net:gross-Math.floor(gross*.10)}
    // Settle a documented economy recovery from future net business profits.
    // No player's wallet goes negative; all changes share the collection transaction.
    const recoveryKey='economy_recovery:'+jid
    const recovery=rebootEconomyEnabled()?null:(await client.query('SELECT value FROM trevo_settings WHERE key=$1 FOR UPDATE',[recoveryKey])).rows[0]?.value
    const pending=Math.max(0,Math.trunc(Number(recovery?.remaining||0)))
    // Augusto: o saldo anterior já cobre a parcela final do estorno.
    // Quitá-la separadamente preserva a auditoria, sem reter mais lucros futuros.
    // Sempre na mesma transação e com a carteira bloqueada para evitar saldo negativo.
    const settleFromCash=jid==='5511982964423@s.whatsapp.net'
      && recovery?.case==='estorno_roleta_verde_579_tech_580'
    let cashSettled=0
    if(settleFromCash && pending>0){
      const wallet=(await client.query('SELECT cash FROM wallets WHERE jid=$1 FOR UPDATE',[jid])).rows[0]
      if(wallet && Number(wallet.cash)>=pending){
        await client.query('UPDATE wallets SET cash=cash-$1 WHERE jid=$2 AND cash>=$1',[pending,jid])
        await client.query("UPDATE trevo_settings SET value=jsonb_set(value,'{remaining}',to_jsonb(0::bigint),true),updated_at=EXTRACT(EPOCH FROM NOW())::BIGINT WHERE key=$1",[recoveryKey])
        await client.query("INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES($1,'system',$2,'economy_recovery_cash_settled',$3)",[jid,pending,String(recovery.case)])
        cashSettled=pending
      }
    }
    const remainingToRecover=pending-cashSettled
    const retained=Math.min(net,remainingToRecover)
    if(retained>0){
      await client.query("UPDATE trevo_settings SET value=jsonb_set(value,'{remaining}',to_jsonb($2::bigint),true),updated_at=EXTRACT(EPOCH FROM NOW())::BIGINT WHERE key=$1",[recoveryKey,remainingToRecover-retained])
      await client.query("INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES($1,'system',$2,'economy_recovery_withheld',$3)",[jid,retained,String(recovery.case||'auditoria')])
    }
    const creditedNet=net-retained
    if(creditedNet>0) await client.query('UPDATE wallets SET cash=cash+$1 WHERE jid=$2',[creditedNet,jid])
    await client.query("INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES('system',$1,$2,'business_profit','lucro bruto dos negócios')",[jid,gross])
    if(tax>0) await client.query(`INSERT INTO transactions(from_jid,to_jid,amount,type,note)
      VALUES($1,'system',$2,'income_tax','TAXADE te pegou 10% | negócios')`,[jid,tax])
    if(operating>0)await client.query("INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES($1,'system',$2,'business_operating','operacao 10% V2')",[jid,operating])
    return {total:creditedNet,gross,tax,operating,taxRate:10,details,eventMultiplier:moneyMultiplier,recoveryRetained:retained,recoveryRemaining:remainingToRecover-retained,recoveryCashSettled:cashSettled,collectionElapsedSeconds,firstBusinessCollection:lastClaim<=0}
  })
}


// Cotação única para o menu e a gravação: mantém exatamente a tabela
// original de 20% / 30% / 40% / 50% sobre o preço do negócio.
export function businessUpgradeQuote(business,currentLevel,targetLevel){
  const fromLevel=Math.max(1,Math.floor(Number(currentLevel)||1))
  const toLevel=Number(targetLevel)
  if(fromLevel>=5)throw new Error('Esse negócio já está no nível máximo (5).')
  if(!Number.isInteger(toLevel)||toLevel<=fromLevel||toLevel>5)
    throw new Error('Escolha um nível final entre '+(fromLevel+1)+' e 5.')
  const rates=businessV3Enabled()?BUSINESS_V3_UPGRADE_PRICE_RATES:{1:0.20,2:0.30,3:0.40,4:0.50}
  let cost=0
  for(let level=fromLevel;level<toLevel;level++)
    cost+=Math.floor(Number(business.price)*rates[level])
  const effectiveBusiness=candidateBusinessCatalog(business)
  const base=effectiveBusiness.profitHour
  const growth=businessV3Enabled()?BUSINESS_V3_LEVEL_GROWTH_PERCENT/100:(rebootEconomyEnabled()?V2_BUSINESS_ECONOMY.levelBonus:0.25)
  const extraHours=rebootEconomyEnabled()?0:1
  return {fromLevel,toLevel,levelsGained:toLevel-fromLevel,cost,
    previousProfitHour:Math.floor(base*(1+(fromLevel-1)*growth)),
    profitHour:Math.floor(base*(1+(toLevel-1)*growth)),
    previousCapacityHours:effectiveBusiness.capacityHours+extraHours*(fromLevel-1),
    capacityHours:effectiveBusiness.capacityHours+extraHours*(toLevel-1)}
}

export async function upgradeBusiness(jid,input,targetLevel=null){
  await ensureUser(jid)
  const business=resolveCatalog(input,BUSINESSES)
  if(!business) throw new Error('Negócio inválido. Use !meusnegocios.')
  if(!Number.isInteger(Number(targetLevel))||targetLevel===null) throw new Error('Informe o nível final do upgrade.')
  return tx(async client=>{
    const own=await client.query('SELECT * FROM user_businesses WHERE jid=$1 AND business_id=$2 FOR UPDATE',[jid,business.id])
    if(!own.rows.length) throw new Error('Você não possui esse negócio.')
    const level=Math.max(1,Number(own.rows[0].level||1))
    const target=Number(targetLevel)
    const quote=businessUpgradeQuote(business,level,target)
    const wallet=await client.query('SELECT cash FROM wallets WHERE jid=$1 FOR UPDATE',[jid])
    const cash=Number(wallet.rows[0]?.cash||0)
    if(cash<quote.cost) throw new Error('Saldo insuficiente. Upgrade até o Lv.'+target+' custa R$ '+quote.cost.toLocaleString('pt-BR')+'.')
    // Uma cobrança e uma atualização no Neon: sem níveis parciais se faltar saldo.
    await client.query('UPDATE wallets SET cash=cash-$1 WHERE jid=$2',[quote.cost,jid])
    const now=Math.floor(Date.now()/1000)
    const accrued=rebootEconomyEnabled()?businessIntervalGrossV2(business,own.rows[0],now)
      :businessIntervalGross(business,own.rows[0],now)
    await client.query('UPDATE user_businesses SET level=$1,accrued_gross=accrued_gross+$2,last_collected_at=$3 WHERE jid=$4 AND business_id=$5',[target,accrued,now,jid,business.id])
    await client.query("INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES($1,'system',$2,'business_upgrade',$3)",
      [jid,quote.cost,business.name+' Lv.'+level+' → Lv.'+target])
    return {...candidateBusinessCatalog(business),...quote,level:target,cost:quote.cost,
      multiplier:1+(target-1)*(businessV3Enabled()?BUSINESS_V3_LEVEL_GROWTH_PERCENT/100:(rebootEconomyEnabled()?V2_BUSINESS_ECONOMY.levelBonus:.25)),cash:cash-quote.cost}
  })
}


function groupWeekKey(){
  const d=new Date(), onejan=new Date(Date.UTC(d.getUTCFullYear(),0,1))
  const week=Math.ceil((((d-onejan)/86400000)+onejan.getUTCDay()+1)/7)
  return d.getUTCFullYear()+'-W'+String(week).padStart(2,'0')
}

export async function getGroupMission(chatJid){
  const week=groupWeekKey()
  const base=groupWeeklyChoice(chatJid,week)
  const scaled=rebootEconomyEnabled()&&new Date().toISOString().slice(0,10)>=GROUP_WEEKLY_V2_START
  const m=scaled?groupWeeklyV2Choice(week):rebootEconomyEnabled()?{...base,reward:Math.floor(base.reward/10)}:base
  // Missões de quiz abertas são convertidas sem apagar progresso, membros ou
  // resgates. Missões concluídas e semanas anteriores são preservadas.
  // Se o progresso legado superar a nova meta, falta uma ação válida para fechar.
  await db.query(`INSERT INTO group_missions(chat_jid,week_key,mission_type,title,target,reward_cash)
    VALUES($1,$2,$3,$4,$5,$6)
    ON CONFLICT(chat_jid,week_key) DO UPDATE SET
      mission_type=EXCLUDED.mission_type,
      title=EXCLUDED.title,
      target=GREATEST(EXCLUDED.target,group_missions.progress+1),
      reward_cash=EXCLUDED.reward_cash
    WHERE group_missions.mission_type='quiz'
      AND group_missions.completed=FALSE`,
    [chatJid,week,m.type,m.title,m.target,m.reward])
  const {rows}=await db.query('SELECT * FROM group_missions WHERE chat_jid=$1 AND week_key=$2',[chatJid,week])
  const row=rows[0]
  return rebootEconomyEnabled()&&!scaled?{...row,reward_cash:Math.min(Number(row.reward_cash),m.reward)}:row
}

export async function progressGroupMission(chatJid,jid,type,amount=1,options={}){
  if(!String(chatJid).endsWith('@g.us')) return null
  const m=await getGroupMission(chatJid)
  if(m.mission_type!==type || m.completed) return m
  const add=Math.floor(Number(amount))
  if(!Number.isSafeInteger(add)||add<1)return m
  const contributors=[...new Set(Array.isArray(jid)?jid:[jid])].filter(Boolean)
  if(!contributors.length||(type==='raid_coop'&&contributors.length<2))return m
  return tx(async client=>{
    const {rows}=await client.query('SELECT * FROM group_missions WHERE chat_jid=$1 AND week_key=$2 FOR UPDATE',[chatJid,m.week_key])
    const cur=rows[0]; if(!cur||cur.completed||cur.mission_type!==type) return cur
    if(options.sourceKey){
      const marker='group-mission-event:'+chatJid+':'+m.week_key+':'+String(options.sourceKey).slice(0,180)
      const recorded=await client.query("INSERT INTO trevo_settings(key,value,updated_at) VALUES($1,'{}'::jsonb,EXTRACT(EPOCH FROM NOW())::bigint) ON CONFLICT DO NOTHING RETURNING key",[marker])
      if(!recorded.rowCount)return cur
    }
    for(const member of contributors)await client.query(`INSERT INTO group_mission_members(chat_jid,week_key,jid,contribution)
      VALUES($1,$2,$3,$4) ON CONFLICT(chat_jid,week_key,jid)
      DO UPDATE SET contribution=group_mission_members.contribution+EXCLUDED.contribution`,[chatJid,m.week_key,member,add])
    const next=Math.min(Number(cur.target),Number(cur.progress)+add)
    const scaled=rebootEconomyEnabled()&&Number(cur.reward_cash)>=100000
    const members=scaled&&next>=Number(cur.target)?Number((await client.query('SELECT count(*) AS total FROM group_mission_members WHERE chat_jid=$1 AND week_key=$2 AND contribution>0',[chatJid,m.week_key])).rows[0]?.total||0):0
    const done=next>=Number(cur.target)&&(!scaled||members>=2)
    const r=await client.query('UPDATE group_missions SET progress=$1,completed=$2 WHERE chat_jid=$3 AND week_key=$4 RETURNING *',[next,done,chatJid,m.week_key])
    return r.rows[0]
  })
}

export async function getGroupMissionLeaderboard(chatJid){
  const m=await getGroupMission(chatJid)
  const {rows}=await db.query(`
    SELECT gm.jid,gm.contribution,u.push_name
    FROM group_mission_members gm
    LEFT JOIN users u ON u.jid=gm.jid
    WHERE gm.chat_jid=$1 AND gm.week_key=$2 AND gm.contribution>0
    ORDER BY gm.contribution DESC,gm.jid
  `,[chatJid,m.week_key])
  const total=rows.reduce((a,r)=>a+Number(r.contribution||0),0)
  return {mission:m,total,rows:rows.map((r,i)=>({...r,position:i+1,share:total?Math.floor(Number(m.reward_cash)*Number(r.contribution)/total):0}))}
}

export async function claimGroupMission(chatJid,jid){
  await ensureUser(jid)
  const board=await getGroupMissionLeaderboard(chatJid)
  const m=board.mission
  if(!m.completed) throw new Error('A missão coletiva ainda não foi concluída.')
  return tx(async client=>{
    const mem=await client.query('SELECT * FROM group_mission_members WHERE chat_jid=$1 AND week_key=$2 AND jid=$3 FOR UPDATE',[chatJid,m.week_key,jid])
    if(!mem.rows.length || Number(mem.rows[0].contribution)<1) throw new Error('Você precisa ter contribuído para essa missão.')
    if(mem.rows[0].claimed) throw new Error('Você já resgatou sua recompensa.')
    const reboot=rebootEconomyEnabled()
    if(reboot){
      // Global por jogador e semana: troca de grupo/canal não cria novo resgate.
      await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[`v2:group-mission:${m.week_key}:${jid}`])
      const previous=await client.query('SELECT 1 FROM group_mission_members WHERE week_key=$1 AND jid=$2 AND claimed=TRUE LIMIT 1',[m.week_key,jid])
      if(previous.rows.length) throw new Error('Você já resgatou uma missão coletiva nesta semana, em outro grupo.')
    }
    const contribution=Number(mem.rows[0].contribution)
    const total=Math.max(1,board.total)
    const moneyMultiplier=reboot?1:await getDoubleEventMultiplier(client,'money')
    const proportional=Math.floor(Number(m.reward_cash)*contribution/total)
    const share=reboot?proportional:Math.round(Math.max(1,proportional)*moneyMultiplier)
    if(reboot&&share<=0) throw new Error('Sua contribuição ainda não gera uma recompensa monetária.')
    await client.query('UPDATE wallets SET cash=cash+$1 WHERE jid=$2',[share,jid])
    await client.query('UPDATE group_mission_members SET claimed=TRUE WHERE chat_jid=$1 AND week_key=$2 AND jid=$3',[chatJid,m.week_key,jid])
    await client.query("INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES('system',$1,$2,'group_mission','missão coletiva proporcional')",[jid,share])
    return {share,contribution,total,mission:m,leaderboard:board.rows}
  })
}

function randomGroupEventCash(min,max){
  return Math.floor(min+Math.random()*(max-min+1))
}

function pickWeightedGroupEventItem(pool){
  const total=pool.reduce((sum,x)=>sum+Number(x.weight||0),0)
  let roll=Math.random()*total
  for(const item of pool){
    roll-=Number(item.weight||0)
    if(roll<=0) return item
  }
  return pool[pool.length-1]||null
}


const V2_GROUP_FLASH_LOCK='v2:group-flash:all-groups'
// Sempre chamar com o advisory lock global da transação já adquirido.
// Os pagamentos são contados pelo dia de crédito em Brasília; eventos
// anunciados e ainda válidos reservam orçamento, inclusive entre grupos.
async function v2GroupFlashBudget(client,now){
  const {rows}=await client.query(`
    SELECT
      (SELECT COALESCE(SUM(amount),0)::bigint
       FROM transactions WHERE from_jid='system' AND type='group_event'
         AND created_at >= EXTRACT(EPOCH FROM (
           date_trunc('day',to_timestamp($1::double precision) AT TIME ZONE 'America/Sao_Paulo')
           AT TIME ZONE 'America/Sao_Paulo'
         ))::bigint
      ) AS paid,
      (SELECT COALESCE(SUM(reward_cash),0)::bigint
       FROM group_events WHERE claimed_by IS NULL AND expires_at > $1
      ) AS held
  `,[now]);
  const paid=Number(rows[0]?.paid||0),held=Number(rows[0]?.held||0);
  return {paid,held,remaining:v2GroupFlashBudgetRemaining(paid,held)};
}

export async function maybeSpawnGroupEvent(chatJid){
  if(!String(chatJid).endsWith('@g.us')) return null
  // A tentativa tem a mesma chance por mensagem elegível. Sorteie antes da
  // transação para que a maioria das mensagens comuns não faça leituras/locks.
  if(Math.random()>.035) return null
  return tx(async client=>{
    await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[`group-event:${chatJid}`])
    const reboot=rebootEconomyEnabled()
    // Mesma ordem de locks do resgate: GLOBAL -> registro do grupo.
    if(reboot)await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[V2_GROUP_FLASH_LOCK])
    const now=Math.floor(Date.now()/1000)
    const {rows}=await client.query('SELECT * FROM group_events WHERE chat_jid=$1 FOR UPDATE',[chatJid])
    const old=rows[0]
    if(old && !old.claimed_by && Number(old.expires_at)>now) return null
    if(old && Number(old.spawned_at)>now-1800) return null
    const events=[
      {type:'maleta',reward:randomGroupEventCash(8000,16000),text:'💼 Uma *Maleta Misteriosa* apareceu no grupo!',hint:'Pode ter dinheiro e até item bônus.'},
      {type:'pix',reward:randomGroupEventCash(12000,20000),text:'💸 Um *PIX Misterioso* caiu no grupo!',hint:'Essa é focada em dinheiro.'},
      {type:'tesouro',reward:randomGroupEventCash(6000,12000),text:'🧰 Um *Tesouro Alpha* apareceu!',hint:'Menos dinheiro, mas chance alta de item.'}
    ]
    const e=events[Math.floor(Math.random()*events.length)]
    if(reboot){
      const budget=await v2GroupFlashBudget(client,now)
      // Não anunciar evento sem verba para pagar ao vencedor.
      if(budget.remaining<V2_GROUP_FLASH.minCash)return null
      e.reward=v2GroupFlashCash(e.type,budget.remaining)
    }
    await client.query(`INSERT INTO group_events(chat_jid,event_type,reward_cash,spawned_at,expires_at,claimed_by)
      VALUES($1,$2,$3,$4,$5,NULL) ON CONFLICT(chat_jid) DO UPDATE SET
      event_type=EXCLUDED.event_type,reward_cash=EXCLUDED.reward_cash,spawned_at=EXCLUDED.spawned_at,
      expires_at=EXCLUDED.expires_at,claimed_by=NULL`,[chatJid,e.type,e.reward,now,now+120])
    return {...e,expiresAt:now+120}
  })
}

export async function claimGroupEvent(chatJid,jid){
  await ensureUser(jid)
  const now=Math.floor(Date.now()/1000)
  return tx(async client=>{
    const reboot=rebootEconomyEnabled()
    // Resgates em grupos diferentes disputam o mesmo orçamento global.
    if(reboot)await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[V2_GROUP_FLASH_LOCK])
    const {rows}=await client.query('SELECT * FROM group_events WHERE chat_jid=$1 FOR UPDATE',[chatJid])
    const e=rows[0]
    if(!e || e.claimed_by || Number(e.expires_at)<now) throw new Error('Não há evento disponível agora.')

    // A disputa é livre: não existe limite ou cooldown por jogador na V2.
    const rewardCash=reboot?Math.max(0,Math.min(V2_GROUP_FLASH.maxCash,Math.round(Number(e.reward_cash||0)))):Math.round(Number(e.reward_cash||0))
    if(reboot){
      const budget=await v2GroupFlashBudget(client,now)
      // Em caso de migração/meia-noite, a guarda final impede pagamento acima do teto.
      if(budget.paid+rewardCash>V2_GROUP_FLASH.dailyCashCap)
        throw new Error('O orçamento diário dos eventos-relâmpago esgotou. Nenhum prêmio foi pago.')
    }
    await client.query('UPDATE group_events SET claimed_by=$1 WHERE chat_jid=$2',[jid,chatJid])
    await client.query('UPDATE wallets SET cash=cash+$1 WHERE jid=$2',[rewardCash,jid])
    await client.query("INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES('system',$1,$2,'group_event',$3)",[jid,rewardCash,e.event_type])

    let bonusItem=null
    const maletaPool=[
      {id:'caixa_sorte',name:'Caixa da Sorte',rarity:'Comum',weight:30},
      {id:'pocao_g',name:'Poção Grande',rarity:'Raro',weight:25},
      {id:'energetico_pet',name:'Energético de Pet',rarity:'Raro',weight:20},
      {id:'pocao_pet_rara',name:'Poção Rara de Pet',rarity:'Raro',weight:15},
      {id:'caixa_rara',name:'Caixa Rara',rarity:'Raro',weight:8},
      {id:'elixir_supremo',name:'Elixir Supremo',rarity:'Épico',weight:2}
    ]
    const tesouroPool=[
      {id:'caixa_sorte',name:'Caixa da Sorte',rarity:'Comum',weight:22},
      {id:'pocao_g',name:'Poção Grande',rarity:'Raro',weight:20},
      {id:'energetico_pet',name:'Energético de Pet',rarity:'Raro',weight:18},
      {id:'pocao_pet_rara',name:'Poção Rara de Pet',rarity:'Raro',weight:15},
      {id:'caixa_rara',name:'Caixa Rara',rarity:'Raro',weight:18},
      {id:'elixir_supremo',name:'Elixir Supremo',rarity:'Épico',weight:7}
    ]
    const itemChance=e.event_type==='tesouro'?.80:e.event_type==='maleta'?.45:0
    if(itemChance>0 && Math.random()<itemChance){
      bonusItem=pickWeightedGroupEventItem(e.event_type==='tesouro'?tesouroPool:maletaPool)
      if(bonusItem){
        await client.query(
          'INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,1) ON CONFLICT(jid,item_id) DO UPDATE SET quantity=inventories.quantity+1',
          [jid,bonusItem.id]
        )
      }
    }

    return {...e,reward_cash:rewardCash,eventMultiplier:1,bonusItem}
  })
}

/**
 * Contratos Alpha: quadro global determinístico, renovação 00h/04h/08h/12h/16h/20h (Brasília).
 * Persistência por janela e jogador impede resgates duplicados e troca de missão para farm.
 * Prêmios não herdam multiplicadores de eventos.
 */
const ALPHA_CONTRACT_SECONDS=4*3600
const ALPHA_CONTRACT_TEMPLATES=[
  [
    {id:'ladrao',level:10,title:'Mãos Leves',task:'robbery',target:1,description:'Realize 1 roubo bem-sucedido',cash:500,xp:400},
    {id:'entrega',level:10,title:'Entregador Iniciante',task:'ifood',target:2,description:'Conclua 2 rodadas de iFood',cash:600,xp:350}
  ],
  [
    {id:'carpinar',level:20,title:'Trabalho Duro',task:'carpinar',target:1,description:'Conclua pelo menos 1 hora de carpinar',cash:1000,xp:500},
    {id:'uber',level:20,title:'Correria Urbana',task:'uber',target:2,description:'Conclua 2 rodadas de Uber',cash:1000,xp:500}
  ],
  [
    {id:'boss',level:35,title:'Caçador de Boss',task:'boss',target:2,description:'Participe de 2 vitórias contra Boss',cash:2500,xp:1200},
    {id:'dungeon35',level:35,title:'Explorador',task:'dungeon',target:3,description:'Vença 3 dungeons',cash:2000,xp:1100}
  ],
  [
    {id:'dungeon50',level:50,title:'Explorador Veterano',task:'dungeon',target:5,description:'Vença 5 dungeons',cash:5000,xp:2500},
    {id:'raid20',level:50,title:'Veterano da Raid',task:'raid20',target:2,description:'Vença 2 Raids nível 20 ou superior',cash:4500,xp:2400}
  ],
  [
    {id:'raid30',level:80,title:'Lenda das Raids',task:'raid30',target:1,description:'Vença 1 Raid nível 30 ou superior',cash:8000,xp:4000,item:'caixa_epica'},
    {id:'raid40',level:80,title:'Caçador de Titãs',task:'raid40',target:1,description:'Vença 1 Raid nível 40 ou superior',cash:8000,xp:4200,item:'caixa_epica'}
  ]
]
function alphaContractPeriod(now=Date.now()){
  // UTC-3: janelas locais às 00h/04h/08h/12h/16h/20h.
  return Math.floor((now/1000-3*3600)/ALPHA_CONTRACT_SECONDS)
}
function effectiveAlphaContractReward(template){
  if(!rebootEconomyEnabled()) return template
  return {...template,cash:Math.floor(template.cash/10),xp:Math.floor(template.xp/4),...(template.item?{item:'caixa_rara'}:{})}
}
function effectiveAlphaContractRecord(row){
  if(!row||!rebootEconomyEnabled()||row.claimed) return row
  const template=ALPHA_CONTRACT_TEMPLATES.flat().find(x=>x.id===row.contract_id)
  if(!template) throw new Error('Contrato indisponível na V2.')
  const cap=effectiveAlphaContractReward(template)
  return {...row,reward_cash:Math.max(0,Math.min(Number(row.reward_cash),cap.cash)),
    reward_xp:Math.max(0,Math.min(Number(row.reward_xp),cap.xp)),
    reward_item:row.reward_item&&cap.item?cap.item:null}
}
function alphaContractBoardFor(period){
  return ALPHA_CONTRACT_TEMPLATES.map((variants,i)=>{
    const variant=variants[(period+i)%variants.length]
    return {...effectiveAlphaContractReward(variant),number:i+1}
  })
}
export async function getAlphaContractBoard(jid){
  await ensureUser(jid)
  const period=alphaContractPeriod()
  const [levelRow,activeRow]=await Promise.all([
    db.query('SELECT level FROM users WHERE jid=$1',[jid]),
    db.query('SELECT * FROM alpha_contracts WHERE jid=$1 AND period=$2',[jid,period])
  ])
  return {
    period,
    level:Number(levelRow.rows[0]?.level||1),
    nextAt:((period+1)*ALPHA_CONTRACT_SECONDS+3*3600)*1000,
    contracts:alphaContractBoardFor(period),
    active:effectiveAlphaContractRecord(activeRow.rows[0]||null)
  }
}
export async function acceptAlphaContract(jid,number){
  await ensureUser(jid)
  return tx(async client=>{
    const period=alphaContractPeriod()
    const contract=alphaContractBoardFor(period).find(x=>x.number===Number(number))
    if(!contract) throw new Error('Contrato inválido. Abra !contratos e escolha um número de 1 a 5.')
    const level=Number((await client.query('SELECT level FROM users WHERE jid=$1 FOR UPDATE',[jid])).rows[0]?.level||1)
    if(level<contract.level) throw new Error(`Você precisa estar no nível ${contract.level} para aceitar este contrato. Seu nível: ${level}.`)
    const acceptedAt=Math.floor(Date.now()/1000)
    const expiresAt=(period+1)*ALPHA_CONTRACT_SECONDS+3*3600
    const row=await client.query(`
      INSERT INTO alpha_contracts(
        jid,period,contract_id,task,target,progress,reward_cash,reward_xp,
        reward_item,accepted_at,expires_at,claimed
      ) VALUES($1,$2,$3,$4,$5,0,$6,$7,$8,$9,$10,FALSE)
      ON CONFLICT(jid,period) DO NOTHING RETURNING *
    `,[jid,period,contract.id,contract.task,contract.target,contract.cash,contract.xp,
       contract.item||null,acceptedAt,expiresAt])
    if(!row.rows.length) throw new Error('Você já aceitou um contrato neste quadro. Aguarde a próxima renovação de 4 horas.')
    return {contract,...row.rows[0]}
  })
}
export async function progressAlphaContract(jid,task,metadata={}){
  const period=alphaContractPeriod()
  const now=Math.floor(Date.now()/1000)
  const r=await db.query(`
    UPDATE alpha_contracts SET progress=LEAST(target,progress+1)
    WHERE jid=$1 AND period=$2 AND expires_at>$3
      AND claimed=FALSE AND progress<target AND (
        task=$4
        OR (task='raid20' AND $4='raid' AND $5>=20)
        OR (task='raid30' AND $4='raid' AND $5>=30)
        OR (task='raid40' AND $4='raid' AND $5>=40)
      )
    RETURNING progress,target,contract_id
  `,[jid,period,now,String(task),Number(metadata.raidLevel||0)])
  return r.rows[0]||null
}
export async function claimAlphaContract(jid){
  await ensureUser(jid)
  return tx(async client=>{
    const period=alphaContractPeriod()
    const now=Math.floor(Date.now()/1000)
    const rows=(await client.query(
      'SELECT * FROM alpha_contracts WHERE jid=$1 AND period=$2 FOR UPDATE',[jid,period]
    )).rows
    if(!rows.length) throw new Error('Você não aceitou nenhum contrato neste quadro. Use !contratos.')
    const contract=effectiveAlphaContractRecord(rows[0])
    if(contract.claimed) throw new Error('Este contrato já foi resgatado.')
    if(Number(contract.expires_at)<=now) throw new Error('Este contrato expirou.')
    if(Number(contract.progress)<Number(contract.target)) throw new Error(
      `Contrato ainda em andamento: ${contract.progress}/${contract.target}.`
    )
    if(rebootEconomyEnabled()) await client.query('UPDATE alpha_contracts SET claimed=TRUE,reward_cash=$3,reward_xp=$4,reward_item=$5 WHERE jid=$1 AND period=$2',[jid,period,contract.reward_cash,contract.reward_xp,contract.reward_item])
    else await client.query('UPDATE alpha_contracts SET claimed=TRUE WHERE jid=$1 AND period=$2',[jid,period])
    await client.query('UPDATE wallets SET cash=cash+$1 WHERE jid=$2',[contract.reward_cash,jid])
    await client.query("INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES('system',$1,$2,'alpha_contract',$3)",
      [jid,contract.reward_cash,contract.contract_id])
    // EXP e inventário são creditados no mesmo commit para evitar duplicações.
    await grantExpInTransaction(client,jid,Number(contract.reward_xp||0))
    if(contract.reward_item){
      await client.query(`
        INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,1)
        ON CONFLICT(jid,item_id) DO UPDATE SET quantity=inventories.quantity+1
      `,[jid,contract.reward_item])
    }
    return contract
  })
}

export function alphaReputationTitle(value){
  const score=Math.max(-100,Math.min(100,Number(value)||0))
  if(score<=-70) return '💀 Vilão Temido'
  if(score<=-30) return '😈 Fora da Lei'
  if(score<=-10) return '🗡️ Suspeito'
  if(score>=70) return '🌟 Herói Lendário'
  if(score>=30) return '🛡️ Defensor'
  if(score>=10) return '🤝 Benfeitor'
  return '⚖️ Neutro'
}
export async function getAlphaReputation(jid){
  await ensureUser(jid)
  const r=await db.query('SELECT karma FROM alpha_reputation WHERE jid=$1',[jid])
  const karma=Number(r.rows[0]?.karma||0)
  return {karma,title:alphaReputationTitle(karma)}
}
export async function changeAlphaReputation(jid,action,delta){
  await ensureUser(jid)
  if(!['robbery_success','robbery_failure','raid_victory','boss_victory','hero_contract','villain_contract'].includes(action))
    throw new Error('Ação de reputação inválida.')
  const change=Math.trunc(Number(delta))
  if(!Number.isFinite(change)||Math.abs(change)>5||change===0) return null
  return tx(async client=>{
    // Ganhos repetíveis de Honra têm limite diário. Punições de roubo nunca expiram:
    // ser pego (-1) ou roubar com sucesso (-3/-5) continua afetando Karma sempre.
    const rateLimitedActions=new Set(['raid_victory','boss_victory'])
    if(rateLimitedActions.has(action)){
      const count=Number((await client.query(
        "SELECT COUNT(*)::INT AS n FROM alpha_reputation_events WHERE jid=$1 AND action=$2 AND created_at>EXTRACT(EPOCH FROM NOW())::BIGINT-86400",
        [jid,action]
      )).rows[0]?.n||0)
      if(count>=12) return null
    }
    const row=(await client.query(`
      INSERT INTO alpha_reputation(jid,karma) VALUES($1,$2)
      ON CONFLICT(jid) DO UPDATE SET
        karma=GREATEST(-100,LEAST(100,alpha_reputation.karma+$2)),
        updated_at=EXTRACT(EPOCH FROM NOW())::BIGINT
      RETURNING karma
    `,[jid,change])).rows[0]
    await client.query('INSERT INTO alpha_reputation_events(jid,action,change) VALUES($1,$2,$3)',[jid,action,change])
    const karma=Number(row.karma)
    return {karma,title:alphaReputationTitle(karma)}
  })
}
