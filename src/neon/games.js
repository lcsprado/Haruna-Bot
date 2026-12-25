import {tempSelfAdminMode,TEMP_SELF_ADMIN_DATABASE} from './temp-self-admin.js'
import {TEMP_BOSS_ID,tempBossAvailable,tempBossHit} from './temp-invincible-boss.js'
import {equippedDodge} from './dodge-build-runtime.js'
import {VHARZUN,VHARZUN_RESULT_KEY,vharzunSchedule,vharzunAvailable,vharzunPhase,vharzunState,settleVharzun} from './vharzun-v2.js'
import {awardNatalStars,natalRuntimeEnabled} from './natal-alpha.js'
import {NATAL_GUARDIAN,NATAL_GUARDIAN_RESULT_KEY,natalGuardianAvailable,natalGuardianPhase,natalGuardianRuntimeEnabled,natalGuardianState,natalGuardianWindow} from './natal-guardian-policy-v2.js'
import {settleNatalGuardian} from './natal-guardian-settlement-v2.js'
import {ECLIPSE,eclipseAvailable,eclipseStats,eclipseScheduled,eclipsePhase} from './eclipse-noturno-rules.js'
import {ECLIPSE_RESULT_KEY,settleEclipseRewards} from './eclipse-noturno.js'
import {progressGroupMission} from './progression.js'
import {progressDailyMissionV2} from './daily-v2.js'
import {DAILY_V2_SCALED_START} from './daily-mission-rotation.js'
import {GROUP_WEEKLY_V2_START} from './group-weekly-mission-policy.js'
import {v2EpicRaidBoxChance} from './v2-raid-epic-box-policy.js'
import {assertNoActiveMining,assertNoActiveRest} from './torre-mineracao-activity.js'
import {expandV2RaidWeapons,expandedV2GearChance} from './v2-raid-weapon-builds.js'
import {retryBossDeadlock} from './boss-deadlock-retry.js'
import {RAID_LOTE_V1,raidLoteReward,raidLoteGearChance,raidLoteCashPayout,raidLoteRelativePolicy,raidLoteRelativeCash,resolveRaidLoteRewardSnapshot} from './raid-lote-policy.js'
import {raidLoteAutoPotionNeeded,raidLoteAutoPotionTargetHeal} from './raid-lote-auto-potion-policy.js'
import {raidGoUnavailableMessage,raidJoinUnavailableMessage,RAID_LOBBY_TTL_MS} from './raid-go-diagnostics.js'
import {BOSS_CRIT_RESISTANCE,raidBossCritResistance,effectivePveCritChance} from './boss-crit-resistance.js'
import {DAMAGE_SAMPLE_LIMIT,damageHeroKey,summarizeDamageSamples} from './damage-hero-stats.js'
import {applyVitalCombatHp,restoreVitalPersistentHp,vitalPulseHeal} from './vital-pets.js'
import {bossSettlementSnapshot} from './boss-final-results.js'
import {getOwnerEventMultiplier} from './owner-event-center.js'
import {applyV2PetXpEvent,applyV2OwnerEvent} from './reboot-pet-xp-event.js'
import { db, ensureUser, claimCooldown, equipmentStatsAtLevel, getEquipmentStarLevels, grantExpInTransaction, petMaxHp, petMaxEnergy, getDoubleEventMultiplier, getPetXpEventMultiplier, petTeamSynergy } from './db.js'
import { petCombatSpecialty, classCritBonus, classAttack, classDefense } from './game-catalog.js'
import {getActivePlayableHero,getPlayableHeroLevel,getPlayableHeroMasteryStage,awardPlayableHeroMastery,awardPlayableHeroLevel} from './playable-heroes.js'
import {rebaseRaidHeroHp} from './raid-hero-hp-sync.js'
import {raidLiveCombatHp} from './v2-pvp-hp-policy.js'
import {assertRebootDatabaseTarget,classesOnlyRebootEnabled,raidEnabledInReboot,filterRebootRaidCatalog,eligiblePlayableHero} from './reboot-classes-policy.js'
import {candidateRaidConfig,assertRaid70V2Start,raid70V2Contributors,raidCashSharesV2,raidV2EligibleRewards,rebootEconomyEnabled,V2_ROULETTE,assertV2RouletteBet} from './reboot-economy-policy.js'
import {heroCombatStats,heroEffectiveCombatHp,persistHeroHpDelta,heroAttack,heroDefense,excludeActiveHeroPet,heroCollabGearBonus,raid75MasteryBonusActive,raid75MasteryAwardXp} from './playable-heroes-core.js'
import {classCombatStats,classCombatHp} from './class-combat-balance.js'
import {activeCombatPetTeam} from './reboot-pet-team.js'
import {petTeamRewardBonuses} from './pet-team-reward-bonuses.js'
import {raidDruidSupport,raidNecromancerCurse,recordRaidAuraProtection,raidRoleReport} from './raid-cooperative-roles.js'
import {raidAttackSkillEvents,raidDefenseSkillEvents,incrementRaidSkillCounts} from './raid-skill-summary.js'
import {activeRelic} from './relics.js'
import {saturdayRaidXpMultiplier} from './raid-saturday-hunt.js'
import {weeklyInsignia} from './weekly-boss-insignias.js'
import {v2WeeklyBossConfig,commonBossRewardV2} from './reboot-pve-policy.js'
import {weeklyGolemPayoutIncrease,weeklyGolemLegendaryBoxCount,rebootWeeklyBossReward} from './weekly-golem-payouts.js'
import {isWeeklyBossPoolEdition,weeklyBossCashPoolShares} from './weekly-boss-prize-pool.js'
import {WEEKLY_GOLEM_V2_KEY,WEEKLY_GOLEM_V2_VOUCHER,WEEKLY_GOLEM_V2_GEAR,weeklyGolemV2Cash,weeklyGolemV2Choice,weeklyGolemV2GearSelection,weeklyGolemV2Ranking} from './weekly-golem-v2-20261113.js'
import {syncEffectiveGear} from './equipment-star-logic.js'
import {getEquippedEnchants} from './enchantments-alpha.js'
import {enchantedAttack,enchantedDefense,enchantedMaxHp} from './enchantment-stones-catalog.js'
import {scaleRaidHpOnLateJoin} from './raid-hp-scaling.js'
import {autoHealBossCombatPet} from './boss-pet-autocure.js'
import {chooseEconomicPetPotion} from './pet-potion-economy.js'
import {petCombatExperience} from './reboot-pet-economy.js'
import {mitigateRaidPetDamage,estimatedRaidPetHit} from './raid-pet-mitigation.js'
import {petCollarDamage,petCollarEstimate} from './pet-collars.js'
import {raidPlayerDefenseCoefficient} from './raid-pet-mitigation.js'
import {spendAutoPetPotion} from './pet-potion-auto-policy.js'
import {playerPotionHealAmount} from './player-potions.js'
import {PECADOS_HERO_IDS,PECADOS_ESSENCES,PECADOS_EDITIONS,PECADOS_BOSS_PHASES,PECADOS_MIN_BOSS_DAMAGE,PECADOS_ESSENCES_PER_PHASE,PECADOS_FULL_CLEAR_BONUS_ESSENCES,pecadosEditionCompletionBonus} from './sete-pecados-catalog.js'
import {halloweenMysticHelmetReduction} from './halloween-rules.js'
import {halloweenTitleBonusXp,ownsHalloweenTitle} from './halloween-altar.js'

// Passiva de EXP exclusiva de Boss/Raid. Não interfere em PvP, carreira ou comércio.
async function halloweenPveXp(c,jid,xp){return rebootEconomyEnabled()?xp:halloweenTitleBonusXp(xp,await ownsHalloweenTitle(c,jid))}
import {COLLAB_FRAGMENT_ITEM,COLLAB_FARM_ID,COLLAB_FARM_KEY,COLLAB_FARM_START,COLLAB_FARM_END,COLLAB_FARM_PHASES,COLLAB_FRAGMENTS_PER_PHASE,COLLAB_MIN_DAMAGE,collabRemainingPersonalDamage,collabEligibleForFragments,COLLAB_RAID_DAILY_CAP,collabRaidBrazilDay,collabRaidPayout,collabRaidEligible,COLLAB_RAID_FRAGMENTS_PER_WIN} from './collab-fragment-rules.js'
import {TITAN_EVENT_ID,TITAN_EVENT_KEY,TITAN_START,TITAN_END,TITAN_PHASES,createTitanState,rollupTitanDamage,rankTitanPlayers,titanRewards} from './titan-invasion.js'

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

export async function initGames(){
  await db.query(`
    CREATE TABLE IF NOT EXISTS player_damage_stats(
      jid TEXT NOT NULL,
      category TEXT NOT NULL CHECK(category IN ('boss','raid')),
      samples JSONB NOT NULL DEFAULT '[]'::jsonb,
      PRIMARY KEY(jid,category)
    )
  `)
  // A tabela antiga permanece intocada e consultavel via !dano historico.
  // Os golpes novos ficam em um registro append-only com identidade do heroi.
  await db.query(`
    CREATE TABLE IF NOT EXISTS player_damage_hits(
      id BIGSERIAL PRIMARY KEY,
      jid TEXT NOT NULL,
      category TEXT NOT NULL CHECK(category IN ('boss','raid')),
      hero_species TEXT NOT NULL,
      damage INTEGER NOT NULL CHECK(damage>0),
      critical BOOLEAN NOT NULL,
      occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `)
  await db.query(`
    CREATE INDEX IF NOT EXISTS player_damage_hits_recent_idx
    ON player_damage_hits(jid,hero_species,category,id DESC)
  `)
  await db.query(`
    CREATE TABLE IF NOT EXISTS trevo_games(
      chat_jid TEXT NOT NULL,
      game_type TEXT NOT NULL,
      state JSONB NOT NULL DEFAULT '{}'::jsonb,
      updated_at BIGINT NOT NULL DEFAULT (EXTRACT(EPOCH FROM NOW())::BIGINT),
      PRIMARY KEY(chat_jid,game_type)
    )
  `)
  await db.query(`
    CREATE TABLE IF NOT EXISTS boss_auto_sessions(
      jid TEXT PRIMARY KEY,
      chat_jid TEXT NOT NULL,
      name TEXT NOT NULL DEFAULT 'Jogador',
      use_pet BOOLEAN NOT NULL DEFAULT TRUE,
      status TEXT NOT NULL DEFAULT 'active',
      boss_id TEXT NOT NULL,
      ends_at BIGINT NOT NULL DEFAULT 0,
      last_attack_at BIGINT NOT NULL DEFAULT 0,
      updated_at BIGINT NOT NULL DEFAULT (EXTRACT(EPOCH FROM NOW())::BIGINT)
    )
  `)
  // Compensação pontual da Raid 65 de 17/10/2026: o HP inflou com
  // reentradas repetidas antes da correção. Não altera o HP-base nem futuras Raids.
  // A UPDATE é atômica com as rodadas (bloqueio da mesma linha no Neon).
  const raid65Repair=await db.query(`
    UPDATE trevo_games
    SET state=jsonb_set(
      jsonb_set(state,'{hp}',to_jsonb(30000::integer),true),
      '{raidHpRepair20261017}',
      jsonb_build_object(
        'reason','HP aumentado indevidamente por reentradas',
        'previousHp',(state->>'hp')::numeric,
        'hpAfter',30000,
        'round',(state->>'round')::integer,
        'appliedAt',EXTRACT(EPOCH FROM NOW())::bigint
      ),
      true
    ),
    updated_at=EXTRACT(EPOCH FROM NOW())::bigint
    WHERE chat_jid='120363429534634131@g.us'
      AND game_type='raid:65'
      AND state->>'status'='active'
      AND (state->>'round')::integer>=70
      AND (state->>'maxHp')::numeric>=993600
      AND (state->>'hp')::numeric>30000
      AND (state->>'startedAt')::bigint>=1792249200000
      AND (state->>'startedAt')::bigint<1792251000000
      AND NOT (state ? 'raidHpRepair20261017')
    RETURNING state->>'hp' AS hp_after,
              state->>'maxHp' AS max_hp,
              state->>'round' AS round,
              state->'raidHpRepair20261017' AS correction
  `).catch(err=>({rows:[],error:String(err?.message||err)}))
  console.log('[RAID 65 HP REPAIR 20261017]',JSON.stringify(raid65Repair.error?{error:raid65Repair.error}:{applied:raid65Repair.rows.length,details:raid65Repair.rows}))
  const repair=await reconcileAllWeeklyBossOutages20261009()
    .catch(err=>({status:'error',message:String(err?.message||err)}))
  console.log('[Boss All Player Repair] startup',JSON.stringify(repair))
}

async function loadGame(client,chat,type){
  await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[`trevo-game:${chat}:${type}`])
  const r=await client.query(
    'SELECT state FROM trevo_games WHERE chat_jid=$1 AND game_type=$2 FOR UPDATE',
    [chat,type]
  )
  return r.rows[0]?.state || null
}

async function saveGame(client,chat,type,state){
  await client.query(`
    INSERT INTO trevo_games(chat_jid,game_type,state,updated_at)
    VALUES($1,$2,$3::jsonb,EXTRACT(EPOCH FROM NOW())::BIGINT)
    ON CONFLICT(chat_jid,game_type)
    DO UPDATE SET state=EXCLUDED.state,updated_at=EXCLUDED.updated_at
  `,[chat,type,JSON.stringify(state)])
}

// Golpe normal: só transmite HP, o participante afetado e escala/fase caso mudem.
// loadGame já mantém o bloqueio FOR UPDATE até o COMMIT, então o ranking e
// os ataques permanecem atômicos mesmo com jogadores em grupos diferentes.
// Conclusão do Boss continua usando saveGame para persistir o resultado completo.
async function saveBossAttackProgress(client,chat,type,state,jid){
  const patch={hp:Number(state.hp)}
  if(state.maxHp!==undefined) patch.maxHp=Number(state.maxHp)
  if(state.phase!==undefined) patch.phase=state.phase
  if(state.eventId===NATAL_GUARDIAN.id||state.eventId===VHARZUN.id)patch.atk=Number(state.atk)
  if(state.mode!==undefined) patch.mode=state.mode
  if(state.weeklyCompleted!==undefined) patch.weeklyCompleted=state.weeklyCompleted
  const updated=await client.query(`
    UPDATE trevo_games
    SET state=(state || $3::jsonb) || jsonb_build_object(
      'participants',
      COALESCE(state->'participants','{}'::jsonb)
        || jsonb_build_object($4::text,$5::jsonb)
    ),updated_at=EXTRACT(EPOCH FROM NOW())::BIGINT
    WHERE chat_jid=$1 AND game_type=$2
  `,[chat,type,JSON.stringify(patch),jid,JSON.stringify(state.participants[jid])])
  if(updated.rowCount!==1) throw new Error('Estado do Boss ausente durante persistência do golpe.')
}

async function clearGame(client,chat,type){
  await client.query('DELETE FROM trevo_games WHERE chat_jid=$1 AND game_type=$2',[chat,type])
}

async function debit(client,jid,amount){
  const r=await client.query('SELECT cash FROM wallets WHERE jid=$1 FOR UPDATE',[jid])
  const cash=Number(r.rows[0]?.cash||0)
  if(cash<amount) throw new Error('Saldo insuficiente.')
  await client.query('UPDATE wallets SET cash=cash-$1 WHERE jid=$2',[amount,jid])
}

const LUCKY_3X_START=Date.parse('2026-10-06T07:30:00-03:00')
const LUCKY_3X_END=Date.parse('2026-10-06T08:30:00-03:00')
const lucky3xActive=()=>Date.now()>=LUCKY_3X_START&&Date.now()<LUCKY_3X_END
const lucky3xMultiplier=()=>lucky3xActive()?3:1
const lucky3xPlayerWins=()=>!lucky3xActive()||Math.random()<0.20

async function groupGamesEventMultiplier(queryable,chat){
  if(rebootEconomyEnabled()) return 1
  if(!String(chat||'').endsWith('@g.us')) return 1
  const row=(await queryable.query('SELECT value FROM trevo_settings WHERE key=$1',['group_games_event:'+chat])).rows[0]
  const raw=row?.value||{}
  const now=Date.now()
  const startsAt=Number(raw.startsAt||0),endsAt=Number(raw.endsAt||0)
  if(!startsAt||startsAt>now||endsAt<=now) return 1
  return Math.max(1,Number(raw.multiplier||1))
}

const CACADA_ALPHA_START=Date.parse('2026-10-06T19:00:00-03:00')
const CACADA_ALPHA_END=Date.parse('2026-10-06T20:30:00-03:00')
const cacadaAlphaActive=()=>Date.now()>=CACADA_ALPHA_START&&Date.now()<CACADA_ALPHA_END


async function credit(client,jid,amount,note){
  amount=Math.round(Number(amount)||0)
  await client.query('UPDATE wallets SET cash=cash+$1 WHERE jid=$2',[amount,jid])
  await client.query(`
    INSERT INTO transactions(from_jid,to_jid,amount,type,note)
    VALUES('system',$1,$2,'minigame',$3)
  `,[jid,amount,note])
}

// V2: o estorno e a remoção da partida devem ser confirmados antes do aviso de erro.
async function gameTxWithExpiry(fn){
  const result=await tx(fn)
  if(result?.v2ExpiredRefund) throw new Error('A partida expirou. Os valores reservados foram devolvidos.')
  return result
}
async function refundExpiredGameV2(c,chat,type,state){
  if(!rebootEconomyEnabled()||!state||Number(state.expiresAt||0)>Date.now()) return false
  let reservations
  if(type==='roulette_group') reservations=Object.entries(state.players||{}).map(([jid,bet])=>[jid,Number(bet.amount)])
  else if(type==='tournament') reservations=[...new Set(state.players||[])].map(jid=>[jid,Number(state.amount)])
  else if(type.startsWith('coin_duel:')||type.startsWith('rps_duel:')) reservations=[[state.challenger,Number(state.amount)]]
  else throw new Error('Tipo de partida inválido para estorno.')
  for(const [jid,amount] of reservations.sort((a,b)=>String(a[0]).localeCompare(String(b[0])))){
    if(!jid||!Number.isSafeInteger(amount)||amount<0) throw new Error('Reserva inválida para estorno.')
    if(amount>0) await credit(c,jid,amount,'v2-game-expiry-refund:'+type)
  }
  await clearGame(c,chat,type)
  return true
}

// Cota por jogador, compartilhada entre grupos, privado e Web, sem tabela nova.
// O bloqueio transacional do próprio jogo impede duas apostas simultâneas de furar o teto.
async function temporaryRoulette(client){
  if(!tempSelfAdminMode())return false;
  return (await client.query('SELECT current_database()=$1 AS active',[TEMP_SELF_ADMIN_DATABASE])).rows[0]?.active===true;
}
const rouletteReds=new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36])
const rouletteColor=n=>n===0?'verde':rouletteReds.has(n)?'vermelho':'preto'
async function rouletteDraw(client,choices){
  if(await temporaryRoulette(client)){
    const colors=[...new Set(choices)]
    const hasPrize=colors.length>0&&Math.random()<.01
    const numbers=Array.from({length:37},(_,n)=>n)
    // Prefer a matching number on a prize round and a non-matching number otherwise.
    // If the group covers all three colors, explicitly mark a no-prize round.
    const eligible=numbers.filter(n=>colors.includes(rouletteColor(n))===hasPrize)
    const pool=eligible.length?eligible:numbers
    const n=pool[Math.floor(Math.random()*pool.length)]
    return {n,color:rouletteColor(n),hasPrize,allColorsNoPrize:!hasPrize&&!eligible.length}
  }
  const n=Math.floor(Math.random()*37)
  return {n,color:rouletteColor(n)}
}
async function consumeRouletteAttemptV2(client,jid,amount,now=Date.now()){
  if(!rebootEconomyEnabled())return;
  const key='roulette-hourly-v2';
  const state=await loadGame(client,jid,key);
  // Individual protection: canonical account configured privately in the runtime.
  // Existing shared transaction lock serializes solo/group and WA/Web requests.
  const restrictedJid=String(process.env.ALPHA_ROULETTE_RESTRICTED_JID||'').trim();
  if(restrictedJid && restrictedJid===String(jid) && !await temporaryRoulette(client)){
    if(amount>50000)throw new Error('Roleta: seu limite individual é R$ 50.000 por aposta.');
    const {rows}=await client.query(
      "SELECT COUNT(*)::int AS attempts FROM transactions WHERE from_jid=$1 AND type='minigame_stake' AND note IN ('roleta','roleta-coletiva') AND created_at >= EXTRACT(EPOCH FROM (date_trunc('day',to_timestamp($2::double precision/1000.0) AT TIME ZONE 'America/Sao_Paulo') AT TIME ZONE 'America/Sao_Paulo')) AND created_at < EXTRACT(EPOCH FROM ((date_trunc('day',to_timestamp($2::double precision/1000.0) AT TIME ZONE 'America/Sao_Paulo')+interval '1 day') AT TIME ZONE 'America/Sao_Paulo'))",
      [jid,now]
    );
    if(Number(rows[0]?.attempts||0)>=3)throw new Error('Roleta: você atingiu seu limite individual de 3 apostas por dia. Novas tentativas à meia-noite (Brasília).');
  }
  const attempts=(Array.isArray(state?.attempts)?state.attempts:[])
    .map(Number).filter(ts=>Number.isFinite(ts)&&ts<=now&&ts>now-V2_ROULETTE.rollingWindowMs);
  if(attempts.length>=V2_ROULETTE.maxRoundsPerHour){
    const minutes=Math.max(1,Math.ceil((attempts[0]+V2_ROULETTE.rollingWindowMs-now)/60000));
    throw new Error('Roleta V2: limite de 20 apostas em 60 minutos. Tente novamente em '+minutes+' min.');
  }
  attempts.push(now);
  await saveGame(client,jid,key,{attempts});
}
async function debitRouletteV2(client,jid,amount,kind){
  await debit(client,jid,amount);
  if(rebootEconomyEnabled())await client.query(
    "INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES($1,'system',$2,'minigame_stake',$3)",
    [jid,amount,kind]
  );
}

export async function roulette(jid,amount,choice,chat=null){
  amount=Number(amount)
  choice=String(choice||'').toLowerCase()
  if(!Number.isInteger(amount)||amount<10) throw new Error('Aposta mínima: R$ 10.')
  if(!['vermelho','preto','verde'].includes(choice)) throw new Error('Escolha vermelho, preto ou verde.')
  assertV2RouletteBet(amount,choice)
  await ensureUser(jid)

  return tx(async c=>{
    await consumeRouletteAttemptV2(c,jid,amount)
    await debitRouletteV2(c,jid,amount,'roleta')
    const {n,color}=await rouletteDraw(c,[choice])
    let payout=0
    if(choice===color && (rebootEconomyEnabled()||lucky3xPlayerWins())){
      const basePayout=choice==='verde'?amount*36:amount*2
      const baseProfit=basePayout-amount
      const groupMultiplier=await groupGamesEventMultiplier(c,chat)
      // Eventos multiplicam só o lucro; a aposta devolvida continua 1x.
      payout=amount+(baseProfit*(rebootEconomyEnabled()?1:lucky3xMultiplier())*groupMultiplier)
    }
    if(payout) await credit(c,jid,payout,'roleta')
    return {number:n,color,choice,amount,payout,profit:payout-amount}
  })
}

export async function createGroupRoulette(chat,host,amount,choice){
  amount=Number(amount); choice=String(choice||'').toLowerCase()
  if(!Number.isInteger(amount)||amount<10) throw new Error('Aposta mínima: R$ 10.')
  if(!['vermelho','preto','verde'].includes(choice)) throw new Error('Escolha vermelho, preto ou verde.')
  assertV2RouletteBet(amount,choice)
  await ensureUser(host)
  return tx(async c=>{
    const old=await loadGame(c,chat,'roulette_group')
    if(old && Number(old.expiresAt||0)>Date.now()) throw new Error('Já existe uma roleta coletiva aberta neste grupo.')
    await refundExpiredGameV2(c,chat,'roulette_group',old)
    await consumeRouletteAttemptV2(c,host,amount)
    await debitRouletteV2(c,host,amount,'roleta-coletiva')
    const state={host,players:{[host]:{amount,choice}},expiresAt:Date.now()+120000}
    await saveGame(c,chat,'roulette_group',state)
    return state
  })
}

export async function joinGroupRoulette(chat,jid,amount,choice){
  amount=Number(amount); choice=String(choice||'').toLowerCase()
  if(!Number.isInteger(amount)||amount<10) throw new Error('Aposta mínima: R$ 10.')
  if(!['vermelho','preto','verde'].includes(choice)) throw new Error('Escolha vermelho, preto ou verde.')
  assertV2RouletteBet(amount,choice)
  await ensureUser(jid)
  return gameTxWithExpiry(async c=>{
    const state=await loadGame(c,chat,'roulette_group')
    if(await refundExpiredGameV2(c,chat,'roulette_group',state)) return {v2ExpiredRefund:true}
    if(!state || Number(state.expiresAt||0)<Date.now()) throw new Error('Não existe roleta coletiva aberta.')
    if(state.players?.[jid]) throw new Error('Você já entrou nesta rodada.')
    await consumeRouletteAttemptV2(c,jid,amount)
    await debitRouletteV2(c,jid,amount,'roleta-coletiva')
    state.players={...(state.players||{}),[jid]:{amount,choice}}
    await saveGame(c,chat,'roulette_group',state)
    return state
  })
}

export async function spinGroupRoulette(chat,jid){
  return gameTxWithExpiry(async c=>{
    const state=await loadGame(c,chat,'roulette_group')
    if(await refundExpiredGameV2(c,chat,'roulette_group',state)) return {v2ExpiredRefund:true}
    if(!state) throw new Error('Não existe roleta coletiva aberta.')
    if(state.host!==jid) throw new Error('Só quem abriu a roleta pode girar.')
    const {n,color,hasPrize,allColorsNoPrize}=await rouletteDraw(c,Object.values(state.players||{}).map(b=>b.choice))
    const results=[]
    for(const [player,bet] of Object.entries(state.players||{})){
      let payout=0
      if(hasPrize!==false && bet.choice===color && (rebootEconomyEnabled()||lucky3xPlayerWins())){
        const stake=Number(bet.amount)
        const basePayout=bet.choice==='verde'?stake*36:stake*2
        const baseProfit=basePayout-stake
        const groupMultiplier=await groupGamesEventMultiplier(c,chat)
        payout=stake+(baseProfit*(rebootEconomyEnabled()?1:lucky3xMultiplier())*groupMultiplier)
      }
      if(payout) await credit(c,player,payout,'roleta-coletiva')
      results.push({jid:player,amount:Number(bet.amount),choice:bet.choice,payout})
    }
    await clearGame(c,chat,'roulette_group')
    return {number:n,color,results,allColorsNoPrize:!!allColorsNoPrize}
  })
}

export async function coinFlip(jid,amount,choice,chat=null){
  amount=Number(amount)
  choice=String(choice||'').toLowerCase()
  if(!Number.isInteger(amount)||amount<10) throw new Error('Aposta mínima: R$ 10.')
  if(!['cara','coroa'].includes(choice)) throw new Error('Escolha cara ou coroa.')
  await ensureUser(jid)

  return tx(async c=>{
    await debit(c,jid,amount)
    const normalResult=Math.random()<0.5?'cara':'coroa'
    const won=!rebootEconomyEnabled()&&lucky3xActive()?Math.random()<0.20:normalResult===choice
    const result=won?choice:(choice==='cara'?'coroa':'cara')
    const groupMultiplier=await groupGamesEventMultiplier(c,chat)
    const payout=won?amount+(amount*(rebootEconomyEnabled()?1:lucky3xMultiplier())*groupMultiplier):0
    if(payout) await credit(c,jid,payout,'cara-ou-coroa')
    return {result,choice,amount,payout,profit:payout-amount,eventMultiplier:groupMultiplier}
  })
}

export async function createCoinDuel(chat,challenger,target,amount,choice){
  amount=Number(amount); choice=String(choice||'').toLowerCase()
  if(!Number.isInteger(amount)||amount<10) throw new Error('Aposta mínima: R$ 10.')
  if(!['cara','coroa'].includes(choice)) throw new Error('Escolha cara ou coroa.')
  if(!target || target===challenger) throw new Error('Marque outra pessoa para desafiar.')
  await ensureUser(challenger); await ensureUser(target)
  return tx(async c=>{
    if(!rebootEconomyEnabled()) await debit(c,challenger,amount)
    const type='coin_duel:'+target
    const old=await loadGame(c,chat,type)
    if(old && Number(old.expiresAt||0)>Date.now()) throw new Error('Essa pessoa já tem um desafio pendente neste grupo.')
    if(rebootEconomyEnabled()){
      await refundExpiredGameV2(c,chat,type,old)
      await debit(c,challenger,amount)
    }
    const state={challenger,target,amount,choice,expiresAt:Date.now()+120000}
    await saveGame(c,chat,type,state)
    return state
  })
}

export async function acceptCoinDuel(chat,target){
  return gameTxWithExpiry(async c=>{
    const type='coin_duel:'+target
    const state=await loadGame(c,chat,type)
    if(await refundExpiredGameV2(c,chat,type,state)) return {v2ExpiredRefund:true}
    if(!state) throw new Error('Você não tem desafio de cara ou coroa pendente.')
    if(Number(state.expiresAt||0)<Date.now()){
      await credit(c,state.challenger,Number(state.amount),'cara-ou-coroa-pvp-estorno')
      await clearGame(c,chat,type)
      throw new Error('O desafio expirou. A aposta foi devolvida.')
    }
    await debit(c,target,Number(state.amount))
    const result=Math.random()<0.5?'cara':'coroa'
    const winner=result===state.choice?state.challenger:target
    await credit(c,winner,Number(state.amount)*2,'cara-ou-coroa-pvp')
    await clearGame(c,chat,type)
    return {...state,result,winner,pot:Number(state.amount)*2}
  })
}

export async function createRpsDuel(chat,challenger,target,amount,choice){
  amount=Number(amount); choice=String(choice||'').toLowerCase()
  if(!Number.isInteger(amount)||amount<10) throw new Error('Aposta mínima: R$ 10.')
  if(!['pedra','papel','tesoura'].includes(choice)) throw new Error('Escolha pedra, papel ou tesoura.')
  if(!target||target===challenger) throw new Error('Marque outra pessoa para desafiar.')
  await ensureUser(challenger); await ensureUser(target)
  return tx(async c=>{
    const old=await loadGame(c,chat,'rps_duel:'+target)
    if(old&&Number(old.expiresAt||0)>Date.now()) throw new Error('Essa pessoa já tem um desafio de PPT pendente.')
    await refundExpiredGameV2(c,chat,'rps_duel:'+target,old)
    await debit(c,challenger,amount)
    const state={challenger,target,amount,choice,expiresAt:Date.now()+120000}
    await saveGame(c,chat,'rps_duel:'+target,state); return state
  })
}
export async function acceptRpsDuel(chat,target,choice){
  choice=String(choice||'').toLowerCase(); if(!['pedra','papel','tesoura'].includes(choice)) throw new Error('Use !aceitarppt pedra, papel ou tesoura.')
  return gameTxWithExpiry(async c=>{
    const type='rps_duel:'+target,s=await loadGame(c,chat,type); if(!s) throw new Error('Você não tem desafio de PPT pendente.')
    if(await refundExpiredGameV2(c,chat,type,s)) return {v2ExpiredRefund:true}
    if(Number(s.expiresAt||0)<Date.now()){await credit(c,s.challenger,Number(s.amount),'ppt-pvp-estorno');await clearGame(c,chat,type);throw new Error('O desafio expirou. A aposta foi devolvida.')}
    await debit(c,target,Number(s.amount)); const a=s.choice,b=choice
    let winner=null; if(a!==b) winner=((a==='pedra'&&b==='tesoura')||(a==='papel'&&b==='pedra')||(a==='tesoura'&&b==='papel'))?s.challenger:target
    if(winner) await credit(c,winner,Number(s.amount)*2,'ppt-pvp'); else {await credit(c,s.challenger,Number(s.amount),'ppt-pvp-empate');await credit(c,target,Number(s.amount),'ppt-pvp-empate')}
    await clearGame(c,chat,type); return {...s,targetChoice:b,winner,pot:Number(s.amount)*2}
  })
}

export async function createTournament(chat,host,amount){
  amount=Number(amount); if(!Number.isInteger(amount)||amount<0) throw new Error('Valor inválido.')
  await ensureUser(host)
  return tx(async c=>{const old=await loadGame(c,chat,'tournament');if(old&&Number(old.expiresAt||0)>Date.now())throw new Error('Já existe um torneio aberto neste grupo.');await refundExpiredGameV2(c,chat,'tournament',old);if(amount)await debit(c,host,amount);const st={host,amount,players:[host],started:false,expiresAt:Date.now()+5*60*1000};await saveGame(c,chat,'tournament',st);return st})
}
export async function joinTournament(chat,jid){
  await ensureUser(jid); return gameTxWithExpiry(async c=>{const s=await loadGame(c,chat,'tournament');if(await refundExpiredGameV2(c,chat,'tournament',s))return {v2ExpiredRefund:true};if(!s||s.started||Number(s.expiresAt||0)<Date.now())throw new Error('Não existe torneio aberto.');if(s.players.includes(jid))return s;if(s.amount)await debit(c,jid,Number(s.amount));s.players.push(jid);await saveGame(c,chat,'tournament',s);return s})
}
export async function startTournament(chat,jid){
  return gameTxWithExpiry(async c=>{const s=await loadGame(c,chat,'tournament');if(await refundExpiredGameV2(c,chat,'tournament',s))return {v2ExpiredRefund:true};if(!s)throw new Error('Não existe torneio aberto.');if(s.host!==jid)throw new Error('Só quem criou pode iniciar.');if(s.players.length<2)throw new Error('É preciso pelo menos 2 jogadores.');const shuffled=[...s.players].sort(()=>Math.random()-.5);const winner=shuffled[Math.floor(Math.random()*shuffled.length)],pot=Number(s.amount)*s.players.length;if(pot)await credit(c,winner,pot,'torneio');await clearGame(c,chat,'tournament');return {winner,pot,players:s.players}})
}

export function rps(choice){
  const valid=['pedra','papel','tesoura']
  choice=String(choice||'').toLowerCase()
  if(!valid.includes(choice)) throw new Error('Escolha pedra, papel ou tesoura.')
  const bot=valid[Math.floor(Math.random()*3)]
  const win=(choice==='pedra'&&bot==='tesoura')||(choice==='papel'&&bot==='pedra')||(choice==='tesoura'&&bot==='papel')
  return {choice,bot,result:choice===bot?'empate':win?'vitoria':'derrota'}
}

const HANG_WORDS=[
  ['abacaxi','fruta tropical'],
  ['computador','tecnologia'],
  ['futebol','esporte'],
  ['dinossauro','animal extinto'],
  ['chocolate','doce'],
  ['bicicleta','transporte'],
  ['planeta','espaço'],
  ['vampiro','criatura'],
  ['tempestade','clima'],
  ['biblioteca','livros']
]

function maskWord(word,letters){
  return [...word].map(ch=>letters.includes(ch)?ch:'_').join(' ')
}

export async function startHangman(chat){
  return tx(async c=>{
    const current=await loadGame(c,chat,'forca')
    if(current && !current.finished) return {already:true,...current}
    const [word,hint]=HANG_WORDS[Math.floor(Math.random()*HANG_WORDS.length)]
    const state={word,hint,letters:[],wrong:[],lives:6,finished:false}
    await saveGame(c,chat,'forca',state)
    return state
  })
}

export async function hangmanLetter(chat,letter){
  letter=String(letter||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').slice(0,1)
  if(!/^[a-z]$/.test(letter)) throw new Error('Envie uma letra de A a Z.')
  return tx(async c=>{
    const s=await loadGame(c,chat,'forca')
    if(!s||s.finished) throw new Error('Não há uma forca ativa. Use !forca.')
    if(s.letters.includes(letter)||s.wrong.includes(letter)) return {repeat:true,...s,masked:maskWord(s.word,s.letters)}
    if(s.word.includes(letter)) s.letters.push(letter)
    else {s.wrong.push(letter);s.lives--}
    const won=[...new Set(s.word)].every(ch=>s.letters.includes(ch))
    const lost=s.lives<=0
    s.finished=won||lost
    if(s.finished) await clearGame(c,chat,'forca')
    else await saveGame(c,chat,'forca',s)
    return {...s,won,lost,masked:maskWord(s.word,s.letters)}
  })
}

export async function hangmanWord(chat,guess){
  guess=String(guess||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  return tx(async c=>{
    const s=await loadGame(c,chat,'forca')
    if(!s||s.finished) throw new Error('Não há uma forca ativa. Use !forca.')
    const won=guess===s.word
    if(won){s.finished=true;await clearGame(c,chat,'forca')}
    else{s.lives--; if(s.lives<=0){s.finished=true;await clearGame(c,chat,'forca')} else await saveGame(c,chat,'forca',s)}
    return {...s,won,lost:!won&&s.lives<=0,masked:won?s.word:maskWord(s.word,s.letters)}
  })
}

const QUIZZES=[
  {q:"Qual é o maior planeta do Sistema Solar?",a:["Terra","Saturno","Júpiter","Netuno"],c:3},
  {q:"Qual oceano é o maior do planeta?",a:["Atlântico","Índico","Pacífico","Ártico"],c:3},
  {q:"Qual é a capital da Argentina?",a:["Santiago","Buenos Aires","Montevidéu","Lima"],c:2},
  {q:"Quantos lados tem um octógono?",a:["6","7","8","9"],c:3},
  {q:"Quanto é 12 × 9?",a:["96","108","118","128"],c:2},
  {q:"Qual elemento químico tem símbolo O?",a:["Ouro","Oxigênio","Ósmio","Prata"],c:2},
  {q:"Quem pintou a Mona Lisa?",a:["Michelangelo","Leonardo da Vinci","Van Gogh","Picasso"],c:2},
  {q:"Em que país ficam as pirâmides de Gizé?",a:["México","Egito","Peru","Índia"],c:2},
  {q:"Qual é o maior animal terrestre?",a:["Rinoceronte","Elefante-africano","Hipopótamo","Girafa"],c:2},
  {q:"Qual planeta possui os anéis mais visíveis?",a:["Marte","Saturno","Mercúrio","Vênus"],c:2},
  {q:"Quantos minutos há em 3 horas?",a:["120","150","180","210"],c:3},
  {q:"Qual é a capital da França?",a:["Roma","Madri","Paris","Lisboa"],c:3},
  {q:"Qual órgão bombeia sangue pelo corpo?",a:["Pulmão","Fígado","Coração","Rim"],c:3},
  {q:"Qual é o idioma oficial do Brasil?",a:["Espanhol","Português","Inglês","Francês"],c:2},
  {q:"Quanto é 144 ÷ 12?",a:["10","11","12","14"],c:3},
  {q:"Qual destes é um mamífero?",a:["Tubarão","Golfinho","Polvo","Pinguim"],c:2},
  {q:"Qual país sediou a Copa do Mundo de 2014?",a:["Brasil","Alemanha","Rússia","África do Sul"],c:1},
  {q:"Qual é a moeda oficial do Japão?",a:["Won","Yuan","Iene","Dólar"],c:3},
  {q:"Quantos estados tem o Brasil?",a:["25","26","27","28"],c:2},
  {q:"Qual é a capital do estado de São Paulo?",a:["Campinas","Santos","São Paulo","Sorocaba"],c:3},
  {q:"Que gás é mais abundante na atmosfera terrestre?",a:["Oxigênio","Nitrogênio","Hélio","Hidrogênio"],c:2},
  {q:"Qual é o maior órgão do corpo humano?",a:["Fígado","Cérebro","Pele","Pulmão"],c:3},
  {q:"Qual metal é líquido próximo da temperatura ambiente?",a:["Ferro","Mercúrio","Alumínio","Cobre"],c:2},
  {q:"Qual é a raiz quadrada de 81?",a:["7","8","9","10"],c:3},
  {q:"Qual país tem formato frequentemente comparado a uma bota?",a:["Portugal","Itália","Grécia","Croácia"],c:2},
  {q:"Quem escreveu Dom Casmurro?",a:["Machado de Assis","José de Alencar","Carlos Drummond","Jorge Amado"],c:1},
  {q:"Qual é o satélite natural da Terra?",a:["Sol","Lua","Marte","Vênus"],c:2},
  {q:"Qual instrumento mede a temperatura?",a:["Barômetro","Termômetro","Higrômetro","Altímetro"],c:2},
  {q:"Quantos segundos há em 5 minutos?",a:["250","300","350","500"],c:2},
  {q:"Qual é a capital de Minas Gerais?",a:["Uberlândia","Ouro Preto","Belo Horizonte","Juiz de Fora"],c:3},
  {q:"Qual destes animais é uma ave?",a:["Morcego","Avestruz","Baleia","Ornitorrinco"],c:2},
  {q:"Em qual esporte se usa uma cesta e uma bola?",a:["Vôlei","Basquete","Tênis","Golfe"],c:2},
  {q:"Qual é o resultado de 15 + 27?",a:["40","41","42","43"],c:3},
  {q:"Qual camada protege a Terra de grande parte da radiação ultravioleta?",a:["Camada de ozônio","Núcleo","Manto","Troposfera"],c:1},
  {q:"Qual é a capital do Canadá?",a:["Toronto","Vancouver","Ottawa","Montreal"],c:3},
  {q:"Qual continente contém o Brasil?",a:["América do Sul","Europa","Ásia","África"],c:1},
  {q:"Qual é o processo pelo qual plantas produzem alimento usando luz?",a:["Respiração","Fotossíntese","Fermentação","Digestão"],c:2},
  {q:"Qual é o número primo entre estes?",a:["21","27","29","33"],c:3},
  {q:"Qual país é conhecido pela Torre Eiffel?",a:["Itália","França","Bélgica","Suíça"],c:2},
  {q:"Quantos dias tem um ano comum?",a:["360","364","365","366"],c:3},
  {q:"Qual é a capital da Bahia?",a:["Salvador","Recife","Fortaleza","Maceió"],c:1},
  {q:"Qual destes é um réptil?",a:["Sapo","Cobra","Atum","Águia"],c:2},
  {q:"Quanto é 25% de 200?",a:["25","40","50","75"],c:3},
  {q:"Qual cientista é associado às leis do movimento e gravitação clássica?",a:["Newton","Darwin","Pasteur","Mendel"],c:1},
  {q:"Qual é a capital da Alemanha?",a:["Munique","Berlim","Hamburgo","Frankfurt"],c:2},
  {q:"Qual planeta é o mais próximo do Sol?",a:["Vênus","Terra","Mercúrio","Marte"],c:3},
  {q:"Qual é o plural de 'cidadão' mais comum no português padrão?",a:["cidadões","cidadãos","cidadães","cidadans"],c:2},
  {q:"Qual destes números é par?",a:["37","51","64","79"],c:3},
  {q:"Em qual continente fica a Austrália?",a:["Oceania","Ásia","Europa","América"],c:1},
  {q:"Qual é a fórmula química da água?",a:["CO2","O2","H2O","NaCl"],c:3},
  {q:"Qual é a capital de Pernambuco?",a:["Natal","Recife","João Pessoa","Aracaju"],c:2},
  {q:"Quantos meses têm 31 dias?",a:["5","6","7","8"],c:3},
  {q:"Qual é o maior osso do corpo humano?",a:["Fêmur","Tíbia","Úmero","Rádio"],c:1},
  {q:"Qual país é famoso pelas ruínas de Machu Picchu?",a:["Chile","Bolívia","Peru","Equador"],c:3},
  {q:"Quanto é 11²?",a:["111","121","131","141"],c:2},
  {q:"Qual é a capital da Itália?",a:["Milão","Roma","Nápoles","Turim"],c:2},
  {q:"Qual animal passa por metamorfose de lagarta para adulto?",a:["Abelha","Borboleta","Aranha","Minhoca"],c:2},
  {q:"Qual é a unidade básica de informação digital?",a:["Byte","Bit","Pixel","Hertz"],c:2},
  {q:"Qual é a capital do Ceará?",a:["Fortaleza","Teresina","Natal","Belém"],c:1},
  {q:"Qual destes é um planeta anão?",a:["Plutão","Europa","Titã","Lua"],c:1}
]

const HARD_QUIZZES=[
  {q:"Qual tratado encerrou oficialmente a Primeira Guerra Mundial entre a Alemanha e os Aliados?",a:["Tratado de Utrecht","Tratado de Versalhes","Tratado de Tordesilhas","Tratado de Brest-Litovsk"],c:2,d:'hard'},
  {q:"Qual elemento químico possui número atômico 74?",a:["Tungstênio","Titânio","Tântalo","Tório"],c:1,d:'hard'},
  {q:"Qual é a capital do Cazaquistão em 2026?",a:["Almaty","Astana","Bishkek","Tashkent"],c:2,d:'hard'},
  {q:"Quem formulou o princípio da incerteza na mecânica quântica?",a:["Niels Bohr","Werner Heisenberg","Max Planck","Erwin Schrödinger"],c:2,d:'hard'},
  {q:"Em qual camada da atmosfera ocorre a maior parte dos fenômenos meteorológicos?",a:["Estratosfera","Mesosfera","Troposfera","Termosfera"],c:3,d:'hard'},
  {q:"Qual filósofo escreveu 'Crítica da Razão Pura'?",a:["Hegel","Kant","Descartes","Nietzsche"],c:2,d:'hard'},
  {q:"Qual país possui a maior quantidade de fusos horários quando considerados seus territórios ultramarinos?",a:["Rússia","Estados Unidos","França","Canadá"],c:3,d:'hard'},
  {q:"Qual das seguintes estruturas celulares é responsável principalmente pela produção de ATP?",a:["Lisossomo","Ribossomo","Mitocôndria","Complexo de Golgi"],c:3,d:'hard'},
  {q:"A Batalha de Hastings, em 1066, resultou na conquista da Inglaterra por qual povo?",a:["Normandos","Vikings dinamarqueses","Saxões","Francos"],c:1,d:'hard'},
  {q:"Qual matemático demonstrou o último teorema de Fermat na década de 1990?",a:["Terence Tao","Andrew Wiles","John Nash","Grigori Perelman"],c:2,d:'hard'},
  {q:"Qual é o menor número natural que possui exatamente 12 divisores positivos?",a:["48","60","72","84"],c:2,d:'hard'},
  {q:"Qual cientista propôs a teoria da deriva continental no início do século XX?",a:["Charles Lyell","Alfred Wegener","James Hutton","Louis Agassiz"],c:2,d:'hard'},
  {q:"Qual linguagem foi criada originalmente por Guido van Rossum?",a:["Ruby","Python","Perl","Lua"],c:2,d:'hard'},
  {q:"Em redes de computadores, qual protocolo traduz nomes de domínio em endereços IP?",a:["DHCP","DNS","SMTP","SSH"],c:2,d:'hard'},
  {q:"Qual império tinha Constantinopla como capital até 1453?",a:["Império Bizantino","Império Carolíngio","Império Sassânida","Império Austro-Húngaro"],c:1,d:'hard'},
  {q:"Qual dessas luas pertence a Saturno?",a:["Europa","Titã","Fobos","Tritão"],c:2,d:'hard'},
  {q:"Qual é a unidade SI de capacitância elétrica?",a:["Henry","Tesla","Farad","Weber"],c:3,d:'hard'},
  {q:"Quem escreveu 'O Nome da Rosa'?",a:["Italo Calvino","Umberto Eco","Primo Levi","Giuseppe Tomasi di Lampedusa"],c:2,d:'hard'},
  {q:"Qual país africano era anteriormente conhecido como Abissínia?",a:["Eritreia","Etiópia","Somália","Sudão"],c:2,d:'hard'},
  {q:"Qual é o nome do processo pelo qual uma estrela massiva colapsa e explode ao fim de sua vida?",a:["Nebulização","Supernova","Fissão estelar","Pulsação térmica"],c:2,d:'hard'},
  {q:"Qual estrutura de dados opera segundo a regra LIFO?",a:["Fila","Pilha","Árvore binária","Tabela hash"],c:2,d:'hard'},
  {q:"Qual foi o primeiro elemento químico produzido artificialmente?",a:["Tecnécio","Promécio","Frâncio","Polônio"],c:1,d:'hard'},
  {q:"Qual corrente oceânica contribui fortemente para amenizar o clima da Europa Ocidental?",a:["Corrente de Humboldt","Corrente do Golfo","Corrente de Benguela","Corrente de Oyashio"],c:2,d:'hard'},
  {q:"Qual obra de George Orwell retrata a fazenda governada por animais após uma revolução?",a:["1984","A Revolução dos Bichos","Na Pior em Paris e Londres","Homenagem à Catalunha"],c:2,d:'hard'},
  {q:"Qual organela vegetal contém clorofila e realiza fotossíntese?",a:["Peroxissomo","Cloroplasto","Vacúolo","Centríolo"],c:2,d:'hard'},
  {q:"Na lógica proposicional, qual operador só é verdadeiro quando exatamente uma das proposições é verdadeira?",a:["AND","OR inclusivo","XOR","NAND"],c:3,d:'hard'},
  {q:"Qual cientista descobriu a penicilina em 1928?",a:["Robert Koch","Alexander Fleming","Joseph Lister","Edward Jenner"],c:2,d:'hard'},
  {q:"Qual dinastia chinesa construiu grande parte das seções da Grande Muralha que existem hoje?",a:["Han","Tang","Ming","Qing"],c:3,d:'hard'},
  {q:"Em astronomia, o limite de Chandrasekhar está relacionado principalmente a qual objeto?",a:["Anãs brancas","Estrelas de nêutrons","Buracos negros supermassivos","Gigantes vermelhas"],c:1,d:'hard'},
  {q:"Qual número irracional é a base dos logaritmos naturais?",a:["π","e","φ","√2"],c:2,d:'hard'}
]

// V2: quota rolling de 60 minutos, persistente e compartilhada entre chats/Web.
async function consumeQuizAttempt(c,jid,now){
  if(!jid) throw new Error('Não foi possível identificar o jogador do quiz.')
  const type='quiz-hourly-v2'
  const quota=await loadGame(c,jid,type)
  const times=(Array.isArray(quota?.times)?quota.times:[])
    .map(Number).filter(t=>Number.isFinite(t)&&t>now-3600000&&t<=now).sort((a,b)=>a-b)
  if(times.length>=10){
    const wait=Math.max(1,Math.ceil((times[0]+3600000-now)/60000))
    throw new Error('🧠 Limite de 10 perguntas por hora atingido. Tente novamente em '+wait+' min.')
  }
  times.push(now)
  await saveGame(c,jid,type,{times})
}
export async function startQuiz(chat,jid){
  return tx(async c=>{
    const current=await loadGame(c,chat,'quiz')
    const now=Date.now()
    const ttl=2*60*1000
    if(current && !current.finished && now-Number(current.started||0)<ttl){
      return {already:true,...current,remaining:Math.ceil((ttl-(now-Number(current.started||0)))/1000)}
    }
    const limited=rebootEconomyEnabled()
    if(limited) await consumeQuizAttempt(c,jid,now)
    const recent=Array.isArray(current?.recentQuestions)?current.recentQuestions:[]
    const hardPool=HARD_QUIZZES.filter(x=>!recent.includes(x.q))
    const normalPool=QUIZZES.filter(x=>!recent.includes(x.q))
    // Aproximadamente 45% das rodadas vêm do banco difícil.
    const wantHard=Math.random()<.45
    const chosenPool=(wantHard&&hardPool.length)?hardPool:(normalPool.length?normalPool:(hardPool.length?hardPool:[...QUIZZES,...HARD_QUIZZES]))
    const item=chosenPool[Math.floor(Math.random()*chosenPool.length)]
    const state={...item,difficulty:item.d==='hard'?'difícil':'normal',started:now,recentQuestions:[...recent,item.q].slice(-20),...(limited?{quotaStarter:jid}:{})}
    await saveGame(c,chat,'quiz',state)
    return state
  })
}

export async function expireQuiz(chat,expectedStarted){
  return tx(async c=>{
    const state=await loadGame(c,chat,'quiz')
    if(!state||state.finished||Number(state.started)!==Number(expectedStarted))return false
    if(Date.now()-Number(state.started||0)<120000)return false
    await saveGame(c,chat,'quiz',{...state,finished:true,answeredAt:Date.now(),expired:true})
    return true
  })
}

export async function answerQuiz(chat,jid,answer){
  answer=Number(answer)
  if(![1,2,3,4].includes(answer)) throw new Error('Responda com 1, 2, 3 ou 4.')
  await ensureUser(jid)
  return tx(async c=>{
    const s=await loadGame(c,chat,'quiz')
    if(!s || s.finished) throw new Error('Não há quiz ativo. Use !quiz.')
    const expired=Date.now()-Number(s.started||0)>=2*60*1000
    if(expired){
      await saveGame(c,chat,'quiz',{...s,finished:true,answeredAt:Date.now()})
      throw new Error('Esse quiz expirou. Use !quiz para iniciar outro.')
    }
    // A pergunta aberta pelo próprio jogador já consumiu uma tentativa.
    // Em grupos, outro jogador que responder também consome sua própria tentativa.
    if(rebootEconomyEnabled()&&s.quotaStarter!==jid) await consumeQuizAttempt(c,jid,Date.now())
    await saveGame(c,chat,'quiz',{...s,finished:true,answeredAt:Date.now()})
    const correct=answer===Number(s.c)
    const reboot=rebootEconomyEnabled()
    const moneyMultiplier=reboot?1:await getDoubleEventMultiplier(c,'money')
    const groupMultiplier=reboot?1:await groupGamesEventMultiplier(c,chat)
    let reward=correct?(reboot?100:1000)*moneyMultiplier*groupMultiplier:0
    if(reboot&&reward>0){
      const cd=await claimCooldown(c,`v2:casual-game-reward:${jid}`,1800)
      if(!cd.ok) reward=0
    }
    if(reward) await credit(c,jid,reward,'quiz')
    return {correct,reward,correctAnswer:s.c,correctText:s.a[s.c-1],eventMultiplier:moneyMultiplier*groupMultiplier,...(reboot?{rewardCooldown:correct&&reward===0}:{})}
  })
}

export async function startNumberGame(chat){
  return tx(async c=>{
    const current=await loadGame(c,chat,'numero')
    if(current) return {already:true,...current}
    const state={number:1+Math.floor(Math.random()*100),attempts:0,max:10}
    await saveGame(c,chat,'numero',state)
    return state
  })
}

export async function guessNumber(chat,jid,guess){
  guess=Number(guess)
  if(!Number.isInteger(guess)||guess<1||guess>100) throw new Error('Escolha um número de 1 a 100.')
  await ensureUser(jid)
  return tx(async c=>{
    const s=await loadGame(c,chat,'numero')
    if(!s) throw new Error('Não há jogo ativo. Use !numero.')
    s.attempts++
    if(guess===Number(s.number)){
      await clearGame(c,chat,'numero')
      const reboot=rebootEconomyEnabled()
      const moneyMultiplier=reboot?1:await getDoubleEventMultiplier(c,'money')
      const groupMultiplier=reboot?1:await groupGamesEventMultiplier(c,chat)
      let reward=Math.max(300,1500-(s.attempts-1)*100)*moneyMultiplier*groupMultiplier
      if(reboot){
        reward=Math.floor(reward/10)
        const cd=await claimCooldown(c,`v2:casual-game-reward:${jid}`,1800)
        if(!cd.ok) reward=0
      }
      if(!reboot||reward>0) await credit(c,jid,reward,'adivinhar-numero')
      return {won:true,reward,attempts:s.attempts,number:s.number,eventMultiplier:moneyMultiplier*groupMultiplier,...(reboot?{rewardCooldown:reward===0}:{})}
    }
    if(s.attempts>=s.max){
      await clearGame(c,chat,'numero')
      return {lost:true,number:s.number,attempts:s.attempts}
    }
    await saveGame(c,chat,'numero',s)
    return {won:false,hint:guess<s.number?'maior':'menor',attempts:s.attempts,left:s.max-s.attempts}
  })
}

export function bossWeekendInfo(now=new Date()){
  const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{
    timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'
  }).formatToParts(now).filter(p=>p.type!=='literal').map(p=>[p.type,p.value]))
  const open=parts.weekday==='Sat'||(parts.weekday==='Fri'&&(Number(parts.hour||0)>0||(Number(parts.hour||0)===0&&Number(parts.minute||0)>=1)))
  const localDate=`${parts.year}-${parts.month}-${parts.day}`
  const base=new Date(`${localDate}T12:00:00-03:00`)
  const friday=new Date(base)
  friday.setUTCDate(base.getUTCDate()+(parts.weekday==='Sat'?-1:0))
  const fy=friday.getUTCFullYear(),fm=String(friday.getUTCMonth()+1).padStart(2,'0'),fd=String(friday.getUTCDate()).padStart(2,'0')
  const fridayKey=`${fy}-${fm}-${fd}`
  const saturday=new Date(friday); saturday.setUTCDate(friday.getUTCDate()+1)
  const sy=saturday.getUTCFullYear(),sm=String(saturday.getUTCMonth()+1).padStart(2,'0'),sd=String(saturday.getUTCDate()).padStart(2,'0')
  const endsAt=Date.parse(`${sy}-${sm}-${sd}T23:59:59.999-03:00`)
  return {open,weekendKey:fridayKey,endsAt,endsLabel:`${sd}/${sm}/${sy} às 23:59`}
}
function bossWeekendOpen(){ return bossWeekendInfo().open }
const BOSS_BONUS_DROPS=[
  {id:'pocao_g',name:'Poção Grande',weight:42,rarity:'Raro'},
  {id:'elixir_supremo',name:'Elixir Supremo',weight:24,rarity:'Épico'},
  {id:'lamina_abissal',name:'Lâmina Abissal',weight:12,rarity:'Épico'},
  {id:'armadura_abissal',name:'Armadura Abissal',weight:12,rarity:'Épico'},
  {id:'excalibur',name:'Excalibur',weight:5,rarity:'Lendário'},
  {id:'armadura_titan',name:'Armadura do Titã',weight:5,rarity:'Lendário'},
]
const BOSS_PLACEMENT=[
  // Edições a partir de 30/10/2026: prêmio maior por um Boss 55–90% mais resistente.
  {cash:1000000,xp:12000,epicBoxes:15,bonusChance:.95,exclusiveChance:.40},
  {cash:750000,xp:9000,epicBoxes:12,bonusChance:.85,exclusiveChance:.28},
  {cash:525000,xp:6500,epicBoxes:9,bonusChance:.75,exclusiveChance:.20},
  {cash:350000,xp:4500,epicBoxes:7,bonusChance:.65,exclusiveChance:.12},
  {cash:225000,xp:3000,epicBoxes:5,bonusChance:.55,exclusiveChance:.08},
]
const OLD_BOSS_PLACEMENT=[
  {cash:650000,xp:4000,epicBoxes:12,bonusChance:.95,exclusiveChance:.40},
  {cash:450000,xp:3000,epicBoxes:9,bonusChance:.85,exclusiveChance:.28},
  {cash:300000,xp:2200,epicBoxes:7,bonusChance:.75,exclusiveChance:.20},
  {cash:200000,xp:1400,epicBoxes:5,bonusChance:.65,exclusiveChance:.12},
  {cash:125000,xp:900,epicBoxes:3,bonusChance:.55,exclusiveChance:.08},
]
const upgradedWeeklyEdition=key=>String(key||'')>='2026-10-30'
function petBossBonus(pet){
  if(pet&&PECADOS_HERO_IDS.includes(String(pet.species||'')))pet=null
  if(!pet) return {label:null,damage:0,defense:0,crit:0,dodge:0,hp:0,xp:0,drop:0,healPct:0,healCooldown:0}
  const base=petCombatSpecialty(pet.species)
  // Progressão revisada:
  // - pets comuns: até +50% sobre a especialidade base no Nv.100;
  // - pets de Raid/lendários: mantêm até +25%, pois já começam com bases maiores.
  // Os tetos continuam em 10% (comuns) e 15% (Raid) por atributo.
  const maxGrowth=base.raid?.25:.50
  const scale=1+Math.min(maxGrowth,Math.max(0,Number(pet.level||1)-1)*(maxGrowth/99))
  const cap=base.raid?.15:.10
  const scaled=k=>Math.min(cap,Number(base[k]||0)*scale)
  return {
    label:base.label||pet.species,
    damage:scaled('damage')+scaled('bossDamage'),
    defense:scaled('defense'),
    hp:scaled('hp'),
    crit:scaled('crit'),
    dodge:scaled('dodge'),
    xp:scaled('xp'),
    drop:scaled('drop'),
    healPct:scaled('healPct'),
    healCooldown:Math.max(0,Number(base.healCooldown||0))
  }
}


// Bônus passivos do esquadrão: 100% ativo, 50% slot 2, 25% slot 3.
// O slot ativo não é contado duas vezes. Habilidades especiais são do combatente.
// V2 agrega XP/drop separadamente, sem depender da sinergia.
function squadCombatBonus(activeBonus,activeSlot,team=[]){
  const total={...activeBonus}
  for(const key of ['damage','defense','crit','dodge','hp']){
    let value=Number(activeBonus?.[key]||0)
    for(const row of team){
      const slot=Number(row.slot)
      if(slot===Number(activeSlot)||![1,2,3].includes(slot)) continue
      if(Number(row.hp)<=0||Number(row.energy)<=0) continue
      const weight=slot===1 ? 1 : slot===2 ? 0.5 : 0.25
      value+=Number(petBossBonus(row)[key]||0)*weight
    }
    total[key]=Math.min(({damage:.30,defense:.25,crit:.20,dodge:.20,hp:.30})[key],Math.max(0,value))
  }
  if(rebootEconomyEnabled()) Object.assign(total,petTeamRewardBonuses(activeBonus,activeSlot,team,petBossBonus))
  return total
}
// Aplica HP temporário no snapshot de combate; não altera stats.hp.
// Principal: 100%, suporte: 50%, reserva: 25%, conforme os demais atributos.
function vitalRaidOpening(p){
  const active=p?.pet&&Number(p.pet.hp)>0&&Number(p.pet.energy)>0?p.pet:null
  const bonus=active?squadCombatBonus(active.bonus||petBossBonus(active),active.teamSlot,p.teamPassives||[]):{hp:0}
  const vitality=applyVitalCombatHp(p.hp,p.maxHp,Number(bonus.hp||0),Number(p.teamSynergy?.hp||0))
  p.hp=vitality.hp
  p.maxHp=vitality.maxHp
  p.vitalHpRate=vitality.rate
  p.vitalPulseUsed=false
  return p
}

// Mesmo cálculo de bônus fixos que a Raid/Boss usa: principal (100%),
// suporte no slot 2 (50%), reserva no slot 3 (25%) e limites por atributo.
// Se o principal ficar sem HP, a reserva pode assumir; sem energia, os
// bônus dele ficam suspensos até recuperação (sem forçar troca).
export function profileCombatPetBonuses(primaryPet,team=[]){
  const squad=Array.isArray(team)?team:[]
  const primaryReady=Boolean(primaryPet&&Number(primaryPet.hp)>0&&Number(primaryPet.energy)>0)
  const reserve=primaryPet&&!primaryReady&&Number(primaryPet.hp)<=0
    ?squad.find(row=>Number(row.slot)===3&&Number(row.hp)>0&&Number(row.energy)>0)
    :null
  const activePet=primaryReady?primaryPet:reserve||null
  const activeSlot=reserve?3:1
  const active=activePet?squadCombatBonus(petBossBonus(activePet),activeSlot,squad):petBossBonus(null)
  const recovered=primaryPet?squadCombatBonus(petBossBonus(primaryPet),1,squad):petBossBonus(null)
  return {active,recovered,activeSlot:activePet?activeSlot:0,usingReserve:Boolean(reserve)}
}

// Rebalance pós-!timepet: mais vida para absorver crítico/bônus de pet sem transformar
// o combate em puro dano recebido. ATK sobe ~10%; HP base sobe ~25–32%.
const RAID_CONFIGS=[
  {level:10,name:'Guardião de Pedra',hp:13000,atk:15,keyId:'chave_raid_10',keyPrice:10000,cashPool:20000,xpPool:1200,petXpPool:120,material:{id:'nucleo_pedra',name:'Fragmento do Núcleo de Pedra'},box:null,gear:null,gearChance:0},
  {level:15,name:'Dragão Vulcânico',hp:24000,atk:23,keyId:'chave_raid_15',keyPrice:16000,cashPool:35000,xpPool:1800,petXpPool:180,material:{id:'escama_vulcanica',name:'Escama Vulcânica'},box:'caixa_sorte',gear:['foice_carmesim','manto_fenix'],gearChance:.015},
  {level:20,name:'Devorador Abissal',hp:39000,atk:33,keyId:'chave_raid_20',keyPrice:25000,cashPool:55000,xpPool:2600,petXpPool:260,material:{id:'olho_abissal',name:'Olho Abissal'},box:'caixa_rara',gear:['lanca_solar','couraca_vulcanica'],gearChance:.0175},
  {level:25,name:'Titã de Ferro',hp:63000,atk:43,keyId:'chave_raid_25',keyPrice:40000,cashPool:80000,xpPool:3600,petXpPool:360,material:{id:'nucleo_titan',name:'Núcleo do Titã'},box:'caixa_rara',gear:['garras_vazio','armadura_vazio'],gearChance:.02},
  {level:30,name:'Rei Abissal',hp:98000,atk:55,keyId:'chave_raid_30',keyPrice:60000,cashPool:120000,xpPool:5000,petXpPool:500,material:{id:'essencia_rei_abissal',name:'Essência do Rei Abissal'},box:'caixa_epica',gear:['espada_eclipse','armadura_eclipse'],gearChance:.025},
  {level:40,name:'Serafim Caído',hp:170000,atk:77,keyId:'chave_raid_40',keyPrice:100000,cashPool:200000,xpPool:7500,petXpPool:750,material:{id:'fragmento_celestial',name:'Fragmento Celestial'},box:'caixa_epica',gear:['excalibur','armadura_titan'],gearChance:.008},
  {level:50,name:'Alpha Corrompido',hp:290000,atk:108,keyId:'chave_raid_50',keyPrice:160000,cashPool:350000,xpPool:11000,petXpPool:1100,material:{id:'nucleo_alpha_corrompido',name:'Núcleo Alpha Corrompido'},box:'caixa_epica',gear:['katana_divina','armadura_divina'],gearChance:.005},
  {level:60,name:'Titã do Caos',hp:410000,atk:135,keyId:'chave_raid_60',keyPrice:230000,cashPool:440000,xpPool:14500,petXpPool:1450,material:{id:'fragmento_caos',name:'Fragmento do Caos'},box:'caixa_epica',gear:['lamina_caos','machado_tita','couraca_caos','armadura_tita_ancestral'],gearChance:.005},
  {level:65,name:'Imperador Abissal',hp:540000,atk:165,keyId:'chave_raid_65',keyPrice:300000,cashPool:550000,xpPool:18500,petXpPool:1850,material:{id:'coroa_abissal',name:'Coroa Abissal'},box:'caixa_epica',gear:['foice_abismo','espada_aurora','manto_abismo_eterno','armadura_aurora'],gearChance:.004},
  {level:70,name:'Deus do Eclipse',hp:710000,atk:200,keyId:'chave_raid_70',keyPrice:390000,cashPool:710000,xpPool:24000,petXpPool:2400,material:{id:'essencia_eclipse',name:'Essência do Eclipse'},box:'caixa_epica',gear:['exterminadora_eclipse','armadura_deus_eclipse','egide_celestial'],gearChance:.003},
  {level:75,name:'Raid dos Sete Pecados — Abismo Sagrado',collab:true,minLevel:70,hp:1150000,atk:285,keyId:'chave_raid_75',keyPrice:480000,cashPool:720000,xpPool:29000,petXpPool:2800,material:{id:COLLAB_FRAGMENT_ITEM,name:'Fragmento da Ascensão'},box:null,gear:null,gearChance:0}
]
const raidConfig=level=>RAID_CONFIGS.find(r=>r.level===Number(level)&&raidEnabledInReboot(r))||null
const raidEffectiveConfig=level=>expandV2RaidWeapons(candidateRaidConfig(raidConfig(level)),classesOnlyRebootEnabled())
const raidDurationMinutes=level=>({10:12,15:15,20:18,25:22,30:25,40:30,50:rebootEconomyEnabled()?38:35,60:40,65:45,70:50,75:35}[Number(level)]||15)
export function getRaidCatalog(){ return filterRebootRaidCatalog(RAID_CONFIGS).map(r=>({...expandV2RaidWeapons(candidateRaidConfig(r),classesOnlyRebootEnabled()),durationMinutes:raidDurationMinutes(r.level),critResistance:raidBossCritResistance(r.level)})) }

const raidGameType=level=>`raid:${Number(level)}`
const raidIsOpen=s=>Boolean(s&&['lobby','active'].includes(s.status)&&(s.status==='active'||Number(s.expiresAt||0)>Date.now()))

async function raidRows(c,chat,forUpdate=false,statuses=null){
  const lock=forUpdate?' FOR UPDATE':''
  const statusFilter=statuses?" AND state->>'status' = ANY($2::text[])":''
  const {rows}=await c.query(
    `SELECT game_type,state,updated_at FROM trevo_games
     WHERE chat_jid=$1 AND (game_type='raid' OR game_type LIKE 'raid:%')${statusFilter}
     ORDER BY updated_at DESC${lock}`,
    statuses?[chat,statuses]:[chat]
  )
  return rows.map(r=>({gameType:r.game_type,...(r.state||{})}))
}

async function resolveRaidRoom(c,chat,level=null,{host=null,jid=null,lobbyOnly=false,activeOnly=false}={}){
  const rows=await raidRows(c,chat,true,activeOnly?['active']:null)
  let rooms=rows.filter(raidIsOpen)
  if(lobbyOnly) rooms=rooms.filter(r=>r.status==='lobby')
  if(level) rooms=rooms.filter(r=>Number(r.level)===Number(level))
  if(host) rooms=rooms.filter(r=>r.host===host)
  if(jid) rooms=rooms.filter(r=>Boolean(r.players?.[jid]))
  return rooms
}
// Bloqueio valido entre tentativas do pacote: evita abrir Raid manual no intervalo
// entre a conclusao de uma tentativa e o inicio da proxima.
// to_regclass garante compatibilidade enquanto a migration permanece desligada.
async function assertNoActiveRaidLote(c,jid){
  const hasTable=(await c.query("SELECT to_regclass('public.raid_lote_jobs') AS table_name")).rows[0]?.table_name
  if(!hasTable)return
  const active=(await c.query(
    "SELECT 1 FROM raid_lote_jobs WHERE jid=$1 AND status IN ('queued','running') LIMIT 1",
    [jid]
  )).rows[0]
  if(active)throw new Error('🔒 Pacote !raidlote em andamento. Aguarde o encerramento antes de abrir outra Raid.')
}
async function resolveGlobalPlayerRaid(c,jid){
  const {rows}=await c.query(
    `SELECT chat_jid,game_type,state,updated_at
     FROM trevo_games
     WHERE (game_type='raid' OR game_type LIKE 'raid:%')
       AND state->'players'->($1::text) IS NOT NULL
       AND state->>'status' IN ('lobby','active')
     ORDER BY updated_at DESC
     FOR UPDATE`,
    [jid]
  )
  return rows
    .map(r=>({chatJid:r.chat_jid,gameType:r.game_type,...(r.state||{})}))
    .filter(raidIsOpen)
    .find(r=>Boolean(r.players?.[jid])) || null
}


export async function getRaidStatuses(chat){
  return tx(async c=>(await raidRows(c,chat,false,['lobby','active'])).filter(r=>raidIsOpen(r)&&raidEnabledInReboot(r)))
}

export async function getRaidStatus(chat,level=null){
  return tx(async c=>{
    const rooms=(await raidRows(c,chat,false,['lobby','active'])).filter(r=>raidIsOpen(r)&&raidEnabledInReboot(r))
    if(level) return rooms.find(r=>Number(r.level)===Number(level))||null
    return rooms[0]||null
  })
}

export async function createRaid(chat,host,name='Jogador',level=10,options={}){
  const cfg=raidEffectiveConfig(level)
  if(!cfg) throw new Error(classesOnlyRebootEnabled()
    ?'Raid indisponível na nova temporada. Consulte !raid para os níveis válidos.'
    :'Raid inválida. Consulte !raid para ver os níveis e a Raid dos Sete Pecados.')
  const gameType=raidGameType(cfg.level)
  await ensureUser(host,name)
  return tx(async c=>{
    await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[`raid-membership:${host}`])
    await assertNoActiveMining(c,host)
    if(classesOnlyRebootEnabled())await assertNoActiveRest(c,host)
    await assertNoActiveRaidLote(c,host)
    const sameRoom=(await resolveRaidRoom(c,chat,cfg.level))[0]
    if(sameRoom) throw new Error(`Já existe uma sala da Raid Lv.${cfg.level} neste grupo.`)
    const otherRoom=await resolveGlobalPlayerRaid(c,host)
    if(otherRoom) throw new Error(`🔒 RAID GLOBAL ATIVA\n\nVocê já está na *Raid Lv.${otherRoom.level}*. Cada personagem pode participar de apenas *1 Raid por vez*, mesmo em outro grupo ou pelo RPG Web.\nConclua ou encerre a Raid atual antes de entrar em outra.`)
    const u=(await c.query('SELECT level FROM users WHERE jid=$1 FOR UPDATE',[host])).rows[0]
    if(Number(u?.level||1)<Number(cfg.minLevel||cfg.level)) throw new Error(`Essa Raid exige nível ${cfg.minLevel||cfg.level}. Seu nível atual: ${Number(u?.level||1)}.`)
    const st=(await c.query('SELECT hp FROM stats WHERE jid=$1 FOR UPDATE',[host])).rows[0]
    if(Number(st?.hp||0)<=0) throw new Error('Você está sem HP. Cure-se antes de abrir a Raid.')
    let autoKeyPurchased=false
    const key=(await c.query('SELECT quantity FROM inventories WHERE jid=$1 AND item_id=$2 FOR UPDATE',[host,cfg.keyId])).rows[0]
    if(Number(key?.quantity||0)<1){
      const wallet=(await c.query('SELECT cash,bank FROM wallets WHERE jid=$1 FOR UPDATE',[host])).rows[0]
      const cash=Number(wallet?.cash||0),bank=Number(wallet?.bank||0)
      if(cash+bank<cfg.keyPrice){
        const missing=Math.max(0,cfg.keyPrice-(cash+bank))
        throw new Error(`🔑 Você não possui a Chave de Raid Lv.${cfg.level}. A compra automática custa R$ ${cfg.keyPrice.toLocaleString('pt-BR')}. Faltam R$ ${missing.toLocaleString('pt-BR')}.`)
      }
      const fromCash=Math.min(cash,cfg.keyPrice),fromBank=cfg.keyPrice-fromCash
      await c.query('UPDATE wallets SET cash=cash-$1,bank=bank-$2 WHERE jid=$3',[fromCash,fromBank,host])
      await c.query(`INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,1)
        ON CONFLICT(jid,item_id) DO UPDATE SET quantity=inventories.quantity+1`,[host,cfg.keyId])
      await c.query(`INSERT INTO transactions(from_jid,to_jid,amount,type,note)
        VALUES($1,'raid_shop',$2,'raid_key_auto',$3)`,[host,cfg.keyPrice,`Compra automática — Raid Lv.${cfg.level}`])
      autoKeyPurchased=true
    }
    const state={status:'lobby',level:cfg.level,name:cfg.name,host,hostName:name||'Jogador',hp:cfg.hp,maxHp:cfg.hp,atk:cfg.atk,players:{[host]:{jid:host,name:name||'Jogador',damage:0,alive:true,...(options.usePet===false?{usePet:false}:{})}},round:0,createdAt:Date.now(),expiresAt:Date.now()+RAID_LOBBY_TTL_MS}
    await saveGame(c,chat,gameType,state)
    return {...state,gameType,autoKeyPurchased,keyPrice:cfg.keyPrice}
  })
}

export async function joinRaid(chat,jid,name='Jogador',level=null,options={}){
  if(classesOnlyRebootEnabled()&&Number(level)===75)throw new Error('Essa Raid não existe na nova temporada.');
  await ensureUser(jid,name)
  return tx(async c=>{
    await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[`raid-membership:${jid}`])
    await assertNoActiveMining(c,jid)
    if(classesOnlyRebootEnabled())await assertNoActiveRest(c,jid)
    await assertNoActiveRaidLote(c,jid)
    const joinedHere=(await resolveRaidRoom(c,chat,null,{jid}))[0]
    if(joinedHere){
      if(!level || Number(joinedHere.level)===Number(level)){
        if(options.usePet===false&&joinedHere.players[jid]?.usePet!==false){
          if(joinedHere.status!=='lobby')throw new Error('A Raid já iniciou. Escolha sempet antes de entrar ou iniciar a próxima Raid.')
          joinedHere.players[jid].usePet=false
          await saveGame(c,chat,joinedHere.gameType,joinedHere)
        }
        return {already:true,lateJoin:joinedHere.status==='active',...joinedHere}
      }
      throw new Error(`Você já está na Raid Lv.${joinedHere.level}. Não dá para participar de duas Raids ao mesmo tempo.`)
    }
    const globalRaid=await resolveGlobalPlayerRaid(c,jid)
    if(globalRaid){
      throw new Error(`🔒 RAID GLOBAL ATIVA\n\nVocê já está na *Raid Lv.${globalRaid.level}* em outro grupo.\n⚔️ Um personagem só pode participar de *1 Raid por vez* em todo o Alpha Bot, incluindo o RPG Web.\nConclua a Raid atual antes de entrar nesta.`)
    }
    const rooms=(await resolveRaidRoom(c,chat,level||null)).filter(r=>raidEnabledInReboot(r))
    if(!rooms.length) throw new Error(raidJoinUnavailableMessage({rooms:await raidRows(c,chat,true),level,now:Date.now()}))
    if(!level&&rooms.length>1) throw new Error('Há mais de uma Raid aberta. Escolha uma: '+rooms.map(r=>`!entrar ${r.level}`).join(' • '))
    const s=rooms[0]
    const gameType=s.gameType
    if(Object.keys(s.players||{}).length>=5) throw new Error('A Raid já está cheia (5 jogadores).')
    const u=(await c.query('SELECT level,push_name FROM users WHERE jid=$1 FOR UPDATE',[jid])).rows[0]
    const requiredRaidLevel=Number(raidEffectiveConfig(s.level)?.minLevel||s.level)
    if(Number(u?.level||1)<requiredRaidLevel) throw new Error(`Essa Raid exige nível ${requiredRaidLevel}. Seu nível atual: ${Number(u?.level||1)}.`)
    const st=(await c.query('SELECT s.*,COALESCE(cl.level,1)::int AS class_level FROM stats s LEFT JOIN player_class_levels cl ON cl.jid=s.jid AND cl.class_id=s.class_id WHERE s.jid=$1 FOR UPDATE OF s',[jid])).rows[0]
    if(Number(st?.hp||0)<=0) throw new Error('Você está sem HP. Cure-se antes de entrar.')
    const cfg=raidEffectiveConfig(s.level)
    if(!cfg) throw new Error('Configuração da Raid não encontrada.')
    let autoKeyPurchased=false
    const key=(await c.query('SELECT quantity FROM inventories WHERE jid=$1 AND item_id=$2 FOR UPDATE',[jid,cfg.keyId])).rows[0]
    if(Number(key?.quantity||0)<1){
      const wallet=(await c.query('SELECT cash,bank FROM wallets WHERE jid=$1 FOR UPDATE',[jid])).rows[0]
      const cash=Number(wallet?.cash||0),bank=Number(wallet?.bank||0)
      if(cash+bank<cfg.keyPrice){
        const missing=Math.max(0,cfg.keyPrice-(cash+bank))
        throw new Error(`🔑 Você não possui a Chave de Raid Lv.${cfg.level}. A compra automática custa R$ ${cfg.keyPrice.toLocaleString('pt-BR')}. Faltam R$ ${missing.toLocaleString('pt-BR')}.`)
      }
      const fromCash=Math.min(cash,cfg.keyPrice),fromBank=cfg.keyPrice-fromCash
      await c.query('UPDATE wallets SET cash=cash-$1,bank=bank-$2 WHERE jid=$3',[fromCash,fromBank,jid])
      await c.query(`INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,1)
        ON CONFLICT(jid,item_id) DO UPDATE SET quantity=inventories.quantity+1`,[jid,cfg.keyId])
      await c.query(`INSERT INTO transactions(from_jid,to_jid,amount,type,note)
        VALUES($1,'raid_shop',$2,'raid_key_auto',$3)`,[jid,cfg.keyPrice,`Compra automática ao entrar — Raid Lv.${cfg.level}`])
      autoKeyPurchased=true
    }

    if(s.status==='lobby'){
      s.players={...(s.players||{}),[jid]:{jid,name:name||'Jogador',damage:0,alive:true,...(options.usePet===false?{usePet:false}:{})}}
      await saveGame(c,chat,gameType,s)
      return {...s,lateJoin:false,autoKeyPurchased,keyPrice:cfg.keyPrice}
    }

    // Entrada tardia: consome a chave agora e cria o participante com os atributos atuais.
    // Dano começa em zero, portanto não há crédito pelas rodadas anteriores.
    await c.query('UPDATE inventories SET quantity=quantity-1 WHERE jid=$1 AND item_id=$2',[jid,cfg.keyId])
    const lev=async itemId=>itemId?Number((await c.query('SELECT level FROM equipment_upgrades WHERE jid=$1 AND item_id=$2',[jid,itemId])).rows[0]?.level||1):1
    const forgeStars=await getEquipmentStarLevels(jid,[st.weapon_id,st.armor_id,st.helmet_id,...(rebootEconomyEnabled()?[st.boot_id]:[])],c)
    const w=st.weapon_id?equipmentStatsAtLevel(st.weapon_id,await lev(st.weapon_id),forgeStars[st.weapon_id]||1):{atk:0,def:0,hp:0,crit:0}
    const a=st.armor_id?equipmentStatsAtLevel(st.armor_id,await lev(st.armor_id),forgeStars[st.armor_id]||1):{atk:0,def:0,hp:0,crit:0}
    const b=st.boot_id?equipmentStatsAtLevel(st.boot_id,await lev(st.boot_id),rebootEconomyEnabled()?forgeStars[st.boot_id]||1:1):{atk:0,def:0,hp:0,crit:0}
    const h=st.helmet_id?equipmentStatsAtLevel(st.helmet_id,await lev(st.helmet_id),forgeStars[st.helmet_id]||1):{atk:0,def:0,hp:0,crit:0}
    const gearHp=Number(w?.hp||0)+Number(a?.hp||0)+Number(b?.hp||0)+Number(h?.hp||0)
      const ench=await getEquippedEnchants(c,jid,[st.weapon_id,st.armor_id,st.boot_id,st.helmet_id])
    const heroId=await getActivePlayableHero(c,jid)
    const heroLevel=heroId?await getPlayableHeroLevel(c,jid,heroId):70
    const heroStats=heroCombatStats(st,heroId,heroLevel)
    const classStats=heroId?null:classCombatStats(st,st.class_id,st.class_level,Boolean(st.class_applied))
    const heroGear=heroCollabGearBonus(heroId,st.weapon_id,st.armor_id,'raid')
    const heroMasteryStage=heroId?await getPlayableHeroMasteryStage(c,jid,heroId):0
    const usePet=options.usePet!==false
    const pet=usePet?((await c.query('SELECT p.*,pc.id,pc.collar_id FROM pets p LEFT JOIN pet_collection pc ON pc.jid=p.jid AND pc.active=TRUE AND pc.species=p.species WHERE p.jid=$1 FOR UPDATE OF p',[jid])).rows[0]||null):null
    let reservePet=usePet?await raidReservePet(c,jid):null
    let combatPet=raidCombatPetState(pet,1)
    // O mesmo Pecado nunca luta como personagem e pet.
    if(heroId&&combatPet?.species===heroId)combatPet=null
    if(heroId&&reservePet?.species===heroId)reservePet=null
    // Mantem o time salvo: o reserva assume somente no snapshot de combate.
    if(heroId&&!combatPet&&reservePet){combatPet=reservePet;reservePet=null}
    if(combatPet&&Number(combatPet.hp)<=0&&reservePet){
      combatPet=reservePet
      reservePet=null
    }
    const awakeningStage=heroId?0:Number((await c.query('SELECT stage FROM player_awakenings WHERE jid=$1',[jid])).rows[0]?.stage||0)
    const teamPassives=usePet?excludeActiveHeroPet((await c.query('SELECT t.slot,p.species,p.level,p.hp,p.energy FROM pet_team t JOIN pet_collection p ON p.id=t.pet_id WHERE t.jid=$1 ORDER BY t.slot',[jid])).rows,heroId):[]
    s.players={...(s.players||{}),[jid]:{
      jid,name:name||u?.push_name||'Jogador',hp:heroStats?heroEffectiveCombatHp(st,heroStats,gearHp):classCombatHp(st.hp,Number(st.max_hp)+gearHp,enchantedMaxHp(Number(classStats?.maxHp??st.max_hp)+gearHp,ench.hpPct)),maxHp:enchantedMaxHp(Number(heroStats?.maxHp??classStats?.maxHp??st.max_hp)+gearHp,heroStats?0:ench.hpPct),
      atk:enchantedAttack(Number(heroStats?.atk??classStats?.atk??st.atk)+Number(w?.atk||0)+Number(a?.atk||0)+Number(b?.atk||0)+Number(h?.atk||0)+ench.atk,ench.atkPct,ench.attackPct),def:enchantedDefense(Number(heroStats?.def??classStats?.def??st.def)+Number(w?.def||0)+Number(a?.def||0)+Number(b?.def||0)+Number(h?.def||0)+ench.def,ench.defPct),
      classId:st.class_id,classApplied:Boolean(st.class_applied)&&!heroId,awakeningStage,heroId,heroMasteryStage,heroGear,heroState:{},heroCombatMaxHp:heroStats?.maxHp||null,heroPersistentMaxHp:Number(st.max_hp)+gearHp,heroStoredHp:heroId?Number(st.hp):null,heroLastHp:heroStats?heroEffectiveCombatHp(st,heroStats,gearHp):null,heroHpRemainder:0,crit:Math.max(0,.10+Number(w?.crit||0)+Number(a?.crit||0)+Number(b?.crit||0)+Number(h?.crit||0)+ench.crit+classCritBonus(st.class_id,st.class_applied&&!heroId,awakeningStage,'raid')),damage:0,petBonusDamage:0,petSkillHealing:0,classHealing:0,classHealingActivations:0,classHealingOpportunities:0,potionHealing:0,petPotionHealing:0,petPotionUses:0,alive:true,heals:0,
      ...(usePet?{}:{usePet:false}),pet:combatPet,reservePet,teamPassives,teamSynergy:petTeamSynergy(activeCombatPetTeam(teamPassives,[combatPet,reservePet])),halloweenHelmetId:st.helmet_id,equipmentDodge:equippedDodge(st.boot_id,st.armor_id,ench.dodge),enchantDamage:ench.damage,relicRaidDefense:Number((await activeRelic(c,jid))?.raid||0)
    }}
    Object.assign(s.players[jid],eclipseStats(s.players[jid],await activeRelic(c,jid)))
    vitalRaidOpening(s.players[jid])
    // Escala pelo pico de participantes simultâneos, não pelo número de entradas.
    // O maxHp persistido impede que desistir e reentrar infle o mesmo Boss.
    // Somente um novo pico acrescenta HP; o dano causado não é restaurado.
    const hpScale=scaleRaidHpOnLateJoin({
      baseHp:cfg.hp,
      currentHp:s.hp,
      currentMaxHp:s.maxHp,
      playersAfterJoin:Object.keys(s.players||{}).length
    })
    s.maxHp=hpScale.maxHp
    s.hp=hpScale.hp
    if(hpScale.addedHp>0){
      console.log('[RAID LATE JOIN HP SCALE]',JSON.stringify({level:s.level,chat,players:Object.keys(s.players||{}).length,addedHp:hpScale.addedHp,hp:s.hp,maxHp:s.maxHp}))
    }
    await saveGame(c,chat,gameType,s)
    return {...s,lateJoin:true,joinedJid:jid,autoKeyPurchased,keyPrice:cfg.keyPrice}
  })
}

export async function cancelRaid(chat,jid,level=null){
  return tx(async c=>{
    const rooms=await resolveRaidRoom(c,chat,level||null,{host:jid,lobbyOnly:true})
    if(!rooms.length) throw new Error(level?`Você não possui sala aberta da Raid Lv.${level}.`:'Você não possui Raid aguardando início.')
    if(!level&&rooms.length>1) throw new Error('Você abriu mais de uma sala. Informe qual Raid deseja cancelar.')
    const s=rooms[0]
    await clearGame(c,chat,s.gameType)
    return {level:Number(s.level),name:s.name}
  })
}

export async function withdrawRaid(chat,jid,level=null){
  return tx(async c=>{
    const rooms=(await resolveRaidRoom(c,chat,level||null,{jid})).filter(raidIsOpen)
    if(!rooms.length) throw new Error('Você não está participando de uma Raid ativa neste grupo.')
    if(rooms.length>1) throw new Error('Informe o nível da Raid: !desistir 70, por exemplo.')
    const s=rooms[0]
    const participant=s.players?.[jid]
    if(!participant) throw new Error('Você não participa desta Raid.')
    const lobby=s.status==='lobby'
    delete s.players[jid]
    const remaining=Object.keys(s.players||{}).length
    if(remaining===0){
      if(lobby) await clearGame(c,chat,s.gameType)
      else {s.status='failed';s.failReason='withdrawal';await saveGame(c,chat,s.gameType,s)}
    }else{
      if(s.host===jid){
        const next=Object.values(s.players)[0]
        s.host=next.jid
        s.hostName=next.name||'Jogador'
      }
      await saveGame(c,chat,s.gameType,s)
    }
    return {level:Number(s.level),name:s.name,lobby,remaining,ended:remaining===0,playerName:participant.name||'Jogador'}
  })
}

async function raidPetXp(c,jid,gain,{lote=false,raid=false}={}){
  gain=Math.max(0,Math.floor(Number(gain)||0))
  if(!gain) return null
  const p=(await c.query('SELECT * FROM pets WHERE jid=$1 FOR UPDATE',[jid])).rows[0]
  if(!p||PECADOS_HERO_IDS.includes(String(p.species||'')))return null
  if(!lote&&rebootEconomyEnabled())gain=raid?await applyV2OwnerEvent(c,jid,['pet','raid'],gain,{pet:true,limit:Math.max(0,9900-Number(p.xp||0)-gain)}):await applyV2PetXpEvent(c,jid,gain,p.xp)
  const rawXp=Number(p.xp||0)+gain
  const creditedXp=Math.max(0,Math.min(9900,rawXp)-Math.min(9900,Number(p.xp||0)))
  const level=Math.min(100,1+Math.floor(rawXp/100))
  const xp=level>=100?9900:rawXp
  const gained=Math.max(0,level-Math.min(100,Number(p.level||1)))
  const newMax=petMaxHp(level,xp,p.species)
  const oldMax=Math.max(1,Number(p.max_hp||petMaxHp(p.level,p.xp,p.species)))
  const hp=Math.min(newMax,Math.max(0,Number(p.hp??oldMax)+Math.max(0,newMax-oldMax)))
  const r=(await c.query('UPDATE pets SET xp=$1,level=$2,power=power+$3,energy=LEAST($8,GREATEST(0,energy+$4)),hp=$5,max_hp=$6 WHERE jid=$7 RETURNING *',[xp,level,gained*2,gained*3,hp,newMax,jid,petMaxEnergy(level,p.species)])).rows[0]
  if(r) await c.query('UPDATE pet_collection SET level=$1,xp=$2,power=$3,energy=$4,hp=$5,max_hp=$6 WHERE jid=$7 AND active=TRUE',[r.level,r.xp,r.power,r.energy,r.hp,r.max_hp,jid])
  return r?{name:r.name,xp:gain,creditedXp,level:Number(r.level),levels:gained,hp:Number(r.hp),maxHp:Number(r.max_hp)}:null
}

async function grantTeamPetXp(c,jid,baseGain,{lote=false,raid=false}={}){
  baseGain=Math.max(0,Math.floor(Number(baseGain)||0))
  if(!baseGain) return []
  const petXpEventMultiplier=lote?1:await getPetXpEventMultiplier(c)
  baseGain=rebootEconomyEnabled()?petCombatExperience(baseGain):lote?Math.floor(baseGain*(1+Number((await activeRelic(c,jid))?.petXp||0)))
    :await halloweenPveXp(c,jid,Math.max(0,Math.round(baseGain*petXpEventMultiplier*(1+Number((await activeRelic(c,jid))?.petXp||0)))))
  const awards=[]
  const primary=await raidPetXp(c,jid,baseGain,{lote,raid})
  if(primary) awards.push({slot:1,name:primary.name,xp:primary.xp,creditedXp:primary.creditedXp,level:primary.level})

  const team=(await c.query(`SELECT t.slot,p.* FROM pet_team t JOIN pet_collection p ON p.id=t.pet_id
    WHERE t.jid=$1 AND t.slot IN (2,3) ORDER BY t.slot FOR UPDATE OF p`,[jid])).rows
  const weights={2:.60,3:.35}
  for(const pet of team){
    if(PECADOS_HERO_IDS.includes(String(pet.species||'')))continue
    const slot=Number(pet.slot)
    let gain=Math.max(1,Math.floor(baseGain*Number(weights[slot]||0)))
    if(!gain) continue
    if(!lote&&rebootEconomyEnabled())gain=raid?await applyV2OwnerEvent(c,jid,['pet','raid'],gain,{pet:true,limit:Math.max(0,9900-Number(pet.xp||0)-gain)}):await applyV2PetXpEvent(c,jid,gain,pet.xp)
    const rawXp=Number(pet.xp||0)+gain
    const creditedXp=Math.max(0,Math.min(9900,rawXp)-Math.min(9900,Number(pet.xp||0)))
    const level=Math.min(100,1+Math.floor(rawXp/100))
    const xp=level>=100?9900:rawXp
    const gained=Math.max(0,level-Math.min(100,Number(pet.level||1)))
    const newMax=petMaxHp(level,xp,pet.species)
    const oldMax=Math.max(1,Number(pet.max_hp||petMaxHp(pet.level,pet.xp,pet.species)))
    const hp=Math.min(newMax,Math.max(0,Number(pet.hp??oldMax)+Math.max(0,newMax-oldMax)))
    const r=(await c.query('UPDATE pet_collection SET xp=$1,level=$2,power=power+$3,energy=LEAST($9,GREATEST(0,energy+$4)),hp=$5,max_hp=$6 WHERE id=$7 AND jid=$8 RETURNING *',[xp,level,gained*2,gained*3,hp,newMax,pet.id,jid,petMaxEnergy(level,pet.species)])).rows[0]
    if(r) awards.push({slot,name:r.name,xp:gain,creditedXp,level:Number(r.level)})
  }
  return awards
}

function raidPotion(rows,maxHp,neededHeal=maxHp){
  const names={pocao_p:'Poção Pequena',pocao_m:'Poção Média',pocao_m_bolsa_alpha:'Poção Média (Bolsa Família Alpha)',pocao_g:'Poção Grande',elixir_supremo:'Elixir Supremo'}
  const a=(rows||[]).filter(x=>Number(x.quantity)>0).map(x=>({...x,heal:playerPotionHealAmount(x.item_id,maxHp)})).sort((x,y)=>x.heal-y.heal)
  const p=a.find(x=>x.heal>=Math.max(1,Number(neededHeal)||0))||a[a.length-1]
  return p?{...p,name:names[p.item_id]}:null
}

function raidCombatPetState(pet,slot=1){
  if(!pet||PECADOS_HERO_IDS.includes(String(pet.species||'')))return null
  return {
    collectionId:Number(pet.id||0)||null,teamSlot:Number(slot)||1,
    collarId:classesOnlyRebootEnabled()?pet.collar_id||null:null,
    name:pet.name,species:pet.species,level:Number(pet.level||1),xp:Number(pet.xp||0),
    energy:Math.min(petMaxEnergy(pet.level,pet.species),Math.max(0,Number(pet.energy)||0)),hp:Number(pet.hp??petMaxHp(pet.level,pet.xp,pet.species)),
    maxHp:Number(pet.max_hp||petMaxHp(pet.level,pet.xp,pet.species)),
    bonus:petBossBonus(pet),extraDamage:0,turns:0
  }
}

async function raidReservePet(c,jid){
  const r=(await c.query(`SELECT p.* FROM pet_team t JOIN pet_collection p ON p.id=t.pet_id
    WHERE t.jid=$1 AND t.slot=3 FOR UPDATE OF p`,[jid])).rows[0]||null
  if(!r||PECADOS_HERO_IDS.includes(String(r.species||''))||Number(r.hp)<=0||Number(r.energy)<=0) return null
  return raidCombatPetState(r,3)
}

// Persist by pet identity, never by the current slot alone. A combat snapshot
// may predate a team change; only the matching species/collection receives it.
async function persistIdentifiedCombatPet(c,jid,pet){
  if(!pet?.species) return
  const base=petMaxEnergy(1,pet.species)
  const hp=Math.max(0,Number(pet.hp)||0),energy=Math.max(0,Number(pet.energy)||0)
  if(Number(pet.teamSlot)!==1&&pet.collectionId){
    await c.query('UPDATE pet_collection SET hp=LEAST(max_hp,$1),energy=LEAST($5+GREATEST(0,level-1)*2,$2) WHERE id=$3 AND jid=$4 AND species=$6',[hp,energy,pet.collectionId,jid,base,pet.species])
    return
  }
  const mirror=await c.query('UPDATE pets SET hp=LEAST(max_hp,$1),energy=LEAST($4+GREATEST(0,level-1)*2,$2) WHERE jid=$3 AND species=$5 RETURNING jid',[hp,energy,jid,base,pet.species])
  if(mirror.rowCount){
    await c.query('UPDATE pet_collection SET hp=LEAST(max_hp,$1),energy=LEAST($4+GREATEST(0,level-1)*2,$2) WHERE jid=$3 AND species=$5 AND active=TRUE',[hp,energy,jid,base,pet.species])
  }else{
    // A legacy in-flight snapshot may refer to a pet now in the collection.
    // Only update an unambiguous original pet; never overwrite the new primary.
    await c.query('UPDATE pet_collection SET hp=LEAST(max_hp,$1),energy=LEAST($4+GREATEST(0,level-1)*2,$2) WHERE jid=$3 AND species=$5 AND active=FALSE AND (SELECT COUNT(*) FROM pet_collection WHERE jid=$3 AND species=$5)=1',[hp,energy,jid,base,pet.species])
  }
}
async function persistRaidCombatPet(c,jid,pet){
  return persistIdentifiedCombatPet(c,jid,pet)
}
function raidPetPotion(rows,missingHp,context={}){
  return chooseEconomicPetPotion(rows,missingHp,context)
}

export async function startRaid(chat,host,level=null,options={}){
  return tx(async c=>{
    const loteAttemptId=options?.loteAttemptId||null
    let s,gameType
    if(loteAttemptId){
      if(!/^__alpha_raid_lote__:[0-9a-f-]{36}$/i.test(chat))throw new Error('Sala interna de lote invalida')
      // O mesmo bloqueio de personagem protege Web, WhatsApp e o worker.
      await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',['raid-membership:'+host])
      const row=(await c.query(`
        SELECT a.id,a.job_id,a.seq,a.status AS attempt_status,a.raid_chat,a.level,
               j.jid,j.status AS job_status,j.current_attempt_id,
               j.auction_pass_manual_rewards,j.use_pet,j.key_price,j.billing_mode,a.reward_rule_version,a.reward_player_level,
               j.reward_rule_version AS job_reward_rule_version,j.reward_player_level AS job_reward_player_level
        FROM raid_lote_attempts a JOIN raid_lote_jobs j ON j.id=a.job_id
        WHERE a.id=$1 FOR UPDATE OF a
      `,[loteAttemptId])).rows[0]
      if(!row||row.jid!==host||row.raid_chat!==chat||
        Number(row.level)!==Number(level)||String(row.current_attempt_id)!==String(loteAttemptId)||
        !['queued','running'].includes(row.job_status))
        throw new Error('Tentativa de pacote nao autorizada')
      gameType=raidGameType(level)
      const existing=await loadGame(c,chat,gameType)
      if(existing){
        if(existing.mode!=='lote'||existing.loteAttemptId!==loteAttemptId)
          throw new Error('Sala de lote pertence a outra tentativa')
        // Restart ou dois workers: nao reiniciar a luta e nao consumir recursos de novo.
        if(['active','completed','failed'].includes(existing.status))return {...existing,gameType}
        throw new Error('Sala de lote inconsistente; requer verificacao')
      }
      if(row.attempt_status!=='reserved')throw new Error('Tentativa ja iniciada sem batalha recuperavel')
      const globalRaid=await resolveGlobalPlayerRaid(c,host)
      if(globalRaid)throw new Error('Personagem ja esta em outra Raid')
      const now=Date.now()
      s={gameType,status:'lobby',mode:'lote',loteAttemptId,loteJobId:row.job_id,
         auctionPassManualRewards:row.auction_pass_manual_rewards===true,
         ...(resolveRaidLoteRewardSnapshot(row)||{}),
        level:Number(level),name:raidConfig(level)?.name||'Raid',host,hostName:'Jogador',
        hp:0,maxHp:0,atk:0,players:{[host]:{jid:host,name:'Jogador',damage:0,alive:true,...(row.use_pet===false?{usePet:false}:{})}},
        round:0,createdAt:now,expiresAt:now+5*60*1000}
    }else{
      const rooms=await resolveRaidRoom(c,chat,level||null,{host,lobbyOnly:true})
      if(!rooms.length){
        // A sala pode existir, mas pertencer a outro host. Não fingir que não há Raid.
        const visible=await raidRows(c,chat,true)
        throw new Error(raidGoUnavailableMessage({rooms:visible,level,sender:host,now:Date.now()}))
      }
      if(!level&&rooms.length>1) throw new Error('Você possui mais de uma sala. Informe qual Raid deseja iniciar.')
      s=rooms[0]
      gameType=s.gameType
    }
    if(Number(s.expiresAt||0)<Date.now()) throw new Error('A sala expirou. Abra outra Raid.')
    const ids=Object.keys(s.players||{})
    for(const jid of ids){
      await assertNoActiveMining(c,jid)
      if(!loteAttemptId&&classesOnlyRebootEnabled())await assertNoActiveRest(c,jid)
    }
    const cfg=raidEffectiveConfig(s.level)
    if(!cfg) throw new Error('Configuração da Raid não encontrada.')
    // Todas as Raids podem ser iniciadas solo. O tempo, HP e ATK da Raid
    // continuam sendo o desafio; entrar com mais jogadores segue opcional.
    const minPlayers=1
    if(ids.length<minPlayers) throw new Error(`A Raid Lv.${cfg.level} precisa de pelo menos 1 jogador.`)
    // V2: a Raid 70 aceita solo manual, mas não RaidLote. Validar antes dos débitos.
    assertRaid70V2Start({level:cfg.level,partySize:ids.length,mode:loteAttemptId?'lote':'manual'})

    const users=(await c.query('SELECT jid,level,push_name FROM users WHERE jid=ANY($1::text[]) FOR UPDATE',[ids])).rows
    const stats=(await c.query('SELECT s.*,COALESCE(cl.level,1)::int AS class_level FROM stats s LEFT JOIN player_class_levels cl ON cl.jid=s.jid AND cl.class_id=s.class_id WHERE s.jid=ANY($1::text[]) FOR UPDATE OF s',[ids])).rows
    if(users.some(u=>Number(u.level)<Number(cfg.minLevel||cfg.level))) throw new Error('Um participante não atende mais ao nível mínimo.')
    if(stats.some(st=>Number(st.hp)<=0)) throw new Error('Um participante está sem HP.')

    if(!loteAttemptId){
      const keys=(await c.query('SELECT jid,quantity FROM inventories WHERE jid=ANY($1::text[]) AND item_id=$2 FOR UPDATE',[ids,cfg.keyId])).rows
      const missing=ids.filter(jid=>Number(keys.find(k=>k.jid===jid)?.quantity||0)<1)
      if(missing.length){
        const names=missing.map(jid=>users.find(u=>u.jid===jid)?.push_name||s.players?.[jid]?.name||'Jogador')
        throw new Error(`🔑 Todos precisam da Chave de Raid Lv.${cfg.level}. Sem chave: ${names.join(', ')}.`)
      }
      await c.query('UPDATE inventories SET quantity=quantity-1 WHERE jid=ANY($1::text[]) AND item_id=$2',[ids,cfg.keyId])
    }
    // Selo e óleo ativam e são consumidos UMA vez ao iniciar a Raid.
    // A ressurreição não é consumida até ocorrer morte sem nenhuma cura comum.
    const raidBuffs=(await c.query(`
      SELECT jid,item_id,quantity FROM inventories
      WHERE jid=ANY($1::text[]) AND item_id=ANY($2::text[]) AND quantity>0
      FOR UPDATE
    `,[ids,['selo_guardiao','oleo_sombras']])).rows
    const eqIds=[...new Set(stats.flatMap(st=>[st.weapon_id,st.armor_id,st.boot_id,st.helmet_id]).filter(Boolean))]
    const ups=eqIds.length?(await c.query('SELECT jid,item_id,level FROM equipment_upgrades WHERE jid=ANY($1::text[]) AND item_id=ANY($2::text[])',[ids,eqIds])).rows:[]
    const forgeRows=(await c.query('SELECT jid,item_id,stars,level FROM equipment_star_forges WHERE jid=ANY($1::text[])',[ids])).rows
    const pets=(await c.query('SELECT p.*,pc.id,pc.collar_id FROM pets p LEFT JOIN pet_collection pc ON pc.jid=p.jid AND pc.active=TRUE AND pc.species=p.species WHERE p.jid=ANY($1::text[]) FOR UPDATE OF p',[ids])).rows
    const awakeningRows=(await c.query('SELECT jid,stage FROM player_awakenings WHERE jid=ANY($1::text[])',[ids])).rows
    for(const jid of ids){
      const usePet=s.players[jid]?.usePet!==false&&(Boolean(loteAttemptId)||jid!==host||options.usePet!==false)
      const st=stats.find(x=>x.jid===jid),u=users.find(x=>x.jid===jid),pet=usePet?(pets.find(x=>x.jid===jid)||null):null
      const heroId=await getActivePlayableHero(c,jid)
      const heroLevel=heroId?await getPlayableHeroLevel(c,jid,heroId):70
      const heroStats=heroCombatStats(st,heroId,heroLevel)
    const classStats=heroId?null:classCombatStats(st,st.class_id,st.class_level,Boolean(st.class_applied))
    const heroGear=heroCollabGearBonus(heroId,st.weapon_id,st.armor_id,'raid')
    const heroMasteryStage=heroId?await getPlayableHeroMasteryStage(c,jid,heroId):0
      const awakeningStage=heroId?0:Number(awakeningRows.find(x=>x.jid===jid)?.stage||0)
      const lev=itemId=>Number(ups.find(x=>x.jid===jid&&x.item_id===itemId)?.level||1)
      // Só usar as estrelas quando o nível efetivo corresponder à peça estrelada real.
      // Uma cópia comum Lv.10 não herda as estrelas de outra cópia forjada Lv.1.
      const activeStars=itemId=>{
        const forged=forgeRows.find(x=>x.jid===jid&&x.item_id===itemId)
        return forged&&Number(forged.level)===lev(itemId)?Number(forged.stars):1
      }
      const weaponStars=activeStars(st.weapon_id)
      const armorStars=activeStars(st.armor_id)
      const w=st.weapon_id?equipmentStatsAtLevel(st.weapon_id,lev(st.weapon_id),weaponStars):{atk:0,def:0,hp:0,crit:0}
      const a=st.armor_id?equipmentStatsAtLevel(st.armor_id,lev(st.armor_id),armorStars):{atk:0,def:0,hp:0,crit:0}
      const b=st.boot_id?equipmentStatsAtLevel(st.boot_id,lev(st.boot_id),rebootEconomyEnabled()?activeStars(st.boot_id):1):{atk:0,def:0,hp:0,crit:0}
      const h=st.helmet_id?equipmentStatsAtLevel(st.helmet_id,lev(st.helmet_id),activeStars(st.helmet_id)):{atk:0,def:0,hp:0,crit:0}
      const gearHp=Number(w?.hp||0)+Number(a?.hp||0)+Number(b?.hp||0)+Number(h?.hp||0)
      const ench=await getEquippedEnchants(c,jid,[st.weapon_id,st.armor_id,st.boot_id,st.helmet_id])
      let reservePet=usePet?await raidReservePet(c,jid):null
      let combatPet=raidCombatPetState(pet,1)
      if(heroId&&combatPet?.species===heroId)combatPet=null
      if(heroId&&reservePet?.species===heroId)reservePet=null
    // Mantem o time salvo: o reserva assume somente no snapshot de combate.
    if(heroId&&!combatPet&&reservePet){combatPet=reservePet;reservePet=null}
      if(combatPet&&Number(combatPet.hp)<=0&&reservePet){
        combatPet=reservePet
        reservePet=null
      }
      const teamPets=usePet?excludeActiveHeroPet((await c.query(
        'SELECT t.slot,p.species,p.level,p.hp,p.energy FROM pet_team t JOIN pet_collection p ON p.id=t.pet_id WHERE t.jid=$1 ORDER BY t.slot',
        [jid]
      )).rows,heroId):[]
      const teamSynergy=petTeamSynergy(activeCombatPetTeam(teamPets,[combatPet,reservePet]))
      const teamPassives=teamPets
      const raidShieldActive=raidBuffs.some(row=>row.jid===jid&&row.item_id==='selo_guardiao')
      const raidOilActive=raidBuffs.some(row=>row.jid===jid&&row.item_id==='oleo_sombras')
      s.players[jid]={jid,name:s.players[jid]?.name||u?.push_name||'Jogador',hp:heroStats?heroEffectiveCombatHp(st,heroStats,gearHp):classCombatHp(st.hp,Number(st.max_hp)+gearHp,enchantedMaxHp(Number(classStats?.maxHp??st.max_hp)+gearHp,ench.hpPct)),maxHp:enchantedMaxHp(Number(heroStats?.maxHp??classStats?.maxHp??st.max_hp)+gearHp,heroStats?0:ench.hpPct),atk:enchantedAttack(Number(heroStats?.atk??classStats?.atk??st.atk)+Number(w?.atk||0)+Number(a?.atk||0)+Number(b?.atk||0)+Number(h?.atk||0)+ench.atk,ench.atkPct,ench.attackPct),def:enchantedDefense(Number(heroStats?.def??classStats?.def??st.def)+Number(w?.def||0)+Number(a?.def||0)+Number(b?.def||0)+Number(h?.def||0)+ench.def,ench.defPct),classId:st.class_id,classApplied:Boolean(st.class_applied)&&!heroId,awakeningStage,heroId,heroMasteryStage,heroGear,heroState:{},heroCombatMaxHp:heroStats?.maxHp||null,heroPersistentMaxHp:Number(st.max_hp)+gearHp,heroStoredHp:heroId?Number(st.hp):null,heroLastHp:heroStats?heroEffectiveCombatHp(st,heroStats,gearHp):null,heroHpRemainder:0,crit:Math.max(0,.10+Number(w?.crit||0)+Number(a?.crit||0)+Number(b?.crit||0)+Number(h?.crit||0)+ench.crit+classCritBonus(st.class_id,st.class_applied&&!heroId,awakeningStage,'raid')),damage:0,petBonusDamage:0,petSkillHealing:0,classHealing:0,classHealingActivations:0,classHealingOpportunities:0,potionHealing:0,petPotionHealing:0,petPotionUses:0,alive:true,heals:0,...(usePet?{}:{usePet:false}),pet:combatPet,reservePet,teamSynergy,teamPassives,halloweenHelmetId:st.helmet_id,equipmentDodge:equippedDodge(st.boot_id,st.armor_id,ench.dodge),enchantDamage:ench.damage,raidShieldActive,raidOilActive,raidRevivesUsed:0,relicRaidDefense:Number((await activeRelic(c,jid))?.raid||0)}
      Object.assign(s.players[jid],eclipseStats(s.players[jid],await activeRelic(c,jid)))
    vitalRaidOpening(s.players[jid])
      if(raidShieldActive) await c.query("UPDATE inventories SET quantity=quantity-1 WHERE jid=$1 AND item_id='selo_guardiao'",[jid])
      if(raidOilActive) await c.query("UPDATE inventories SET quantity=quantity-1 WHERE jid=$1 AND item_id='oleo_sombras'",[jid])
    }
    // O grupo maior causa muito mais dano por rodada. Escala só o HP (+12% por
    // jogador extra), mantendo o ATK previsível e evitando consumo explosivo de poções.
    const partyHpMultiplier=1+Math.max(0,ids.length-1)*.12
    const raidMaxHp=Math.round(cfg.hp*partyHpMultiplier)
    s.status='active';s.round=0;s.hp=raidMaxHp;s.maxHp=raidMaxHp;s.atk=cfg.atk;s.startedAt=Date.now();s.durationMinutes=raidDurationMinutes(cfg.level);s.activeElapsedMs=0;s.lastRoundAt=0;s.expiresAt=Date.now()+s.durationMinutes*60*1000
    await saveGame(c,chat,gameType,s)
    if(loteAttemptId){
      await c.query(`
        UPDATE raid_lote_attempts
        SET raid_started_at_ms=$2,status='active'
        WHERE id=$1 AND status='reserved'
      `,[loteAttemptId,s.startedAt])
    }
    return s
  })
}

async function finishRaidRewards(c,s,cfg,chat){
  const database=(await c.query('SELECT current_database() AS name')).rows[0]?.name
  if(!database)throw new Error('Banco efetivo da liquidação não identificado')
  if(database==='alpha_prod_v2'){
    if(!rebootEconomyEnabled())throw new Error('Liquidação legada bloqueada no banco V2')
    const target=assertRebootDatabaseTarget()
    if(!target.cutover||target.databaseName!==database)throw new Error('Banco efetivo da liquidação V2 não autorizado')
  }
  const lote=s.mode==='lote'
  if(lote&&rebootEconomyEnabled()){
    // Revalidar o snapshot diretamente no job, não confiar em sala antiga após restart.
    const row=(await c.query(`SELECT a.level,a.raid_chat,a.status AS attempt_status,a.reward_rule_version,a.reward_player_level,
      j.jid,j.current_attempt_id,j.key_price,j.billing_mode,j.reward_rule_version AS job_reward_rule_version,j.reward_player_level AS job_reward_player_level
      FROM raid_lote_attempts a JOIN raid_lote_jobs j ON j.id=a.job_id WHERE a.id=$1`,[s.loteAttemptId])).rows[0]
    if(!row||row.raid_chat!==chat||row.jid!==s.host||Number(row.level)!==Number(cfg.level)||row.attempt_status!=='active'||String(row.current_attempt_id)!==String(s.loteAttemptId))
      throw new Error('Liquidação de pacote sem tentativa ativa autorizada')
    const snapshot=resolveRaidLoteRewardSnapshot(row)
    if(snapshot)Object.assign(s,snapshot)
    else if(s.loteRewardRuleVersion)throw new Error('Snapshot de recompensa do pacote inconsistente')
  }
  // Somente lotes adquiridos com o Passe Supremo mantêm a tabela base manual.
  // O identificador é persistido na sala após a validação do job no PostgreSQL.
  const loteReduced=lote&&(rebootEconomyEnabled()||s.auctionPassManualRewards!==true)
  const relative=lote&&s.loteRewardRuleVersion?raidLoteRelativePolicy(s.loteRewardPlayerLevel,cfg.level,s.loteRewardRuleVersion):null
  const ranked=raidV2EligibleRewards(Object.values(s.players||{})).sort((a,b)=>Number(b.damage||0)-Number(a.damage||0))
  const total=ranked.reduce((n,p)=>n+Number(p.damage||0),0)||1
  const natalContributors=lote?0:new Set(ranked.map(p=>p.jid).filter(Boolean)).size
  // Invasão das Raids — 04/10/2026, 14:00–15:30 America/Sao_Paulo.
  // A compensação por desconexões usa uma janela dinâmica persistida no Neon.
  const now=Date.now()
  const raidComp=(await c.query("SELECT value FROM trevo_settings WHERE key='raid_compensation_event'")).rows[0]?.value||{}
  const compensationActive=Number(raidComp.startsAt||0)<=now && now<Number(raidComp.endsAt||0)
  // Eventos de Raid podem ser ativados pelo Neon; não dependa só de data hardcoded.
  // Formatos aceitos: raid_compensation_event e raid_reward_event.
  const raidRewardEvent=(await c.query("SELECT value FROM trevo_settings WHERE key='raid_reward_event'")).rows[0]?.value||{}
  const rewardEventActive=Number(raidRewardEvent.startsAt||0)<=now && now<Number(raidRewardEvent.endsAt||0)
  // Evento independente: somente materiais de Raid em dobro durante os 30 minutos.
  // Estado único no Neon, preservado em reconexões; XP, dinheiro, caixas e gear inalterados.
  const fragmentEvent=(await c.query(
    "SELECT value FROM trevo_settings WHERE key='raid_fragment_double_20261012_30min_v1'"
  )).rows[0]?.value||{}
  const doubleRaidFragments=Number(fragmentEvent.startsAt||0)<=now &&
    now<Number(fragmentEvent.endsAt||0) &&
    Number(fragmentEvent.multiplier||0)===2
  const raidEventActive=(now>=Date.parse('2026-10-04T14:00:00-03:00') && now<Date.parse('2026-10-04T15:30:00-03:00')) || compensationActive || rewardEventActive
  const cacadaActive=!rebootEconomyEnabled()&&cacadaAlphaActive()
  const ownerRaid=rebootEconomyEnabled()?1:await getOwnerEventMultiplier(c,'raid')
  const ownerDrop=rebootEconomyEnabled()?1:await getOwnerEventMultiplier(c,'drop')
  const ownerFragments=rebootEconomyEnabled()?1:await getOwnerEventMultiplier(c,'fragmentos')
  const ownerGeneralXp=rebootEconomyEnabled()?1:await getOwnerEventMultiplier(c,'xp')
  const effectivePetXp=lote?1:await getPetXpEventMultiplier(c)
  // 18/10: hora dourada de Raid, apenas dinheiro e EXP do jogador.
  // Avaliada no encerramento da Raid; não altera XP dos pets, materiais nem drops.
  const raidGoldHour=now>=Date.parse('2026-10-18T21:00:00-03:00') &&
    now<Date.parse('2026-10-18T22:00:00-03:00')
  const moneyMultiplier=rebootEconomyEnabled()?1:(lote?1:Math.max(raidGoldHour?2:(cacadaActive?1.25:1),await getOwnerEventMultiplier(c,'dinheiro')))
  // Caçada de Sábado: aplica somente à EXP de jogador em Raids 50/60/65/70.
  // MAX evita multiplicação indevida se outro evento de Raid coincidir.
  const saturdayXp=saturdayRaidXpMultiplier(cfg.level,now)
  const xpMultiplier=rebootEconomyEnabled()?1:(lote?1:Math.max(raidGoldHour?2:(raidEventActive?1.5:(cacadaActive?1.5:1)),saturdayXp,ownerRaid,ownerGeneralXp))
  const petXpMultiplier=rebootEconomyEnabled()?1:(lote?1:Math.max(raidEventActive?1.5:(cacadaActive?1.25:1),ownerRaid,effectivePetXp)/effectivePetXp)
  const gearEventBonus=!rebootEconomyEnabled()&&!lote&&raidEventActive?0.015:0
  // Raid 75 da collab: bônus semanal preservado e 240 XP de maestria em 02/11.
  const specialRaid75Mastery=!lote&&raid75MasteryBonusActive({level:cfg.level,collab:cfg.collab,nowMs:now})
  const rewards=[]
  const v2RaidCash=raidCashSharesV2(cfg,ranked)
  for(let i=0;i<ranked.length;i++){
    const p=ranked[i],share=Number(p.damage||0)/total
    const pb=rebootEconomyEnabled()?(
      p.usePet===false?{xp:0,drop:0}:p.petRewardBonus||petTeamRewardBonuses(
        p.pet&&Number(p.pet.hp)>0&&(Number(p.pet.energy)>0||p.pet.roundActive)?p.pet.bonus:null,
        p.pet?.teamSlot||1,activeCombatPetTeam(p.teamPassives||[],[p.pet,p.reservePet],{lastEnergyActive:true}),petBossBonus)
    ):(p.pet?.bonus||{xp:0,drop:0})
    const masteryReport=p.heroId?{heroId:p.heroId,earned:0,reason:'participacao_insuficiente'}:null
    if(p.heroId&&share>=.02&&Number(p.damage||0)>=2500){
      const awardKey=(specialRaid75Mastery?'raid:75:':'raid:')+String(s.startedAt)+':'+String(p.jid)
      const levelAward={jid:p.jid,heroId:p.heroId,awardKey,
        xp:specialRaid75Mastery?180:125}
      if(loteReduced)levelAward.xp=raidLoteReward(levelAward.xp,'heroXp')
      await awardPlayableHeroLevel(c,levelAward)
      await awardPlayableHeroMastery(c,{jid:p.jid,heroId:p.heroId,awardKey,
        xp:loteReduced?raidLoteReward(raid75MasteryAwardXp({level:cfg.level,collab:cfg.collab,nowMs:now}),'masteryXp'):raid75MasteryAwardXp({level:cfg.level,collab:cfg.collab,nowMs:now}),specialRaid75:specialRaid75Mastery,
        progressReport:masteryReport})
    }
    // Vitória precisa pagar a própria chave sem transformar Raid em farm de dinheiro.
    // A base devolve 108% da chave e o bônus adicional continua proporcional à colaboração.
    // Em grupos equilibrados, isso gera ~20-30% de margem bruta antes de poções/consumíveis.
    const keyReturn=Math.floor(cfg.keyPrice*1.08)
    const collaborationBonus=Math.floor(cfg.cashPool*(.04+.12*share))
    const baseCash=v2RaidCash?v2RaidCash.payouts.get(p.jid):Math.round(Math.max(250,keyReturn+collaborationBonus)*moneyMultiplier)
    const normalCash=v2RaidCash&&!lote?cfg.keyPrice+await applyV2OwnerEvent(c,p.jid,['dinheiro'],Math.max(0,baseCash-cfg.keyPrice)):baseCash
    const originalCash=loteReduced?raidLoteCashPayout(normalCash,cfg.keyPrice):normalCash
    const cash=relative?raidLoteRelativeCash(originalCash,s.loteNominalKeyPrice,relative):originalCash
    const baseRaidExp=Math.max(20,Math.floor(cfg.xpPool*(.10+.90*share)*(1+Number(pb.xp||0))))
    const rawExp=lote?baseRaidExp:await halloweenPveXp(c,p.jid,Math.round(baseRaidExp*xpMultiplier))
    const normalExp=rebootEconomyEnabled()&&!lote?await applyV2OwnerEvent(c,p.jid,['xp','raid'],rawExp):rawExp
    const exp=loteReduced?raidLoteReward(normalExp,'playerXp'):normalExp
    await credit(c,p.jid,cash,lote?`raid_lote_${cfg.level}`:`raid_${cfg.level}`)
    const expCredit=await grantExpInTransaction(c,p.jid,exp,lote
      ?{ignoreGroupProgressionEvent:true,ignoreXpBoost:!RAID_LOTE_V1.applyActivatedXpItems,skipNightRate:true,natalRaidLoteXp:true,...(relative?{raidLoteXpBasisPoints:relative.xpBasisPoints}:{})}
      :{chatJid:chat})
    const baseRaidPetXp=p.pet&&Number(p.pet.turns||0)>0?Math.max(5,Math.floor(cfg.petXpPool*(.15+.85*share))):0
    const petXp=loteReduced?raidLoteReward(baseRaidPetXp,'petXp'):(baseRaidPetXp?Math.max(5,Math.round(baseRaidPetXp*petXpMultiplier)):0)
    const petXpTeam=petXp?await grantTeamPetXp(c,p.jid,petXp,{lote,raid:true}):[]
    const awardedPetXp=petXpTeam[0]?.xp??petXp

    let material=null,drop=null,gearDrop=null
    // Fragmentos variam por colocação e escalam com a dificuldade/tempo da Raid.
    // Top 3 precisa ter participação real (>= 2% do dano total); evita carona de 1 ataque.
    // O teto da faixa é propositalmente raro via pesos decrescentes.
    if(cfg.collab){
      // O material da collab é universal para todos os equipamentos/personagens.
      // Vitória e pagamento usam a mesma transação; não há saque em derrota.
      // O mínimo de dano impede receber fragmentos sem participar realmente.
      if(collabRaidEligible(p.damage,share)){
        // Saldo acumulado por data local do Brasil, compartilhado por todos os grupos.
        // A trava no mesmo registro garante teto mesmo se houver conclusão concorrente.
        const day=collabRaidBrazilDay(now)
        const dailyKey='collab_raid_fragments_daily:'+day+':'+p.jid
        await c.query(
          "INSERT INTO trevo_settings(key,value,updated_at) VALUES($1,$2::jsonb,EXTRACT(EPOCH FROM NOW())::BIGINT) ON CONFLICT(key) DO NOTHING",
          [dailyKey,JSON.stringify({earned:0,day})]
        )
        const stored=(await c.query('SELECT value FROM trevo_settings WHERE key=$1 FOR UPDATE',[dailyKey])).rows[0]?.value||{}
        const creditedToday=Math.max(0,Math.floor(Number(stored.earned||0)))
        const qty=loteReduced
          ?Math.min(raidLoteReward(COLLAB_RAID_FRAGMENTS_PER_WIN,'collabFragment'),Math.max(0,COLLAB_RAID_DAILY_CAP-creditedToday))
          :collabRaidPayout(creditedToday,p.damage,share)
        if(qty>0){
          await c.query(
            "UPDATE trevo_settings SET value=$2::jsonb,updated_at=EXTRACT(EPOCH FROM NOW())::BIGINT WHERE key=$1",
            [dailyKey,JSON.stringify({...stored,earned:creditedToday+qty,day})]
          )
          await c.query(
            'INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,$3) ON CONFLICT(jid,item_id) DO UPDATE SET quantity=inventories.quantity+EXCLUDED.quantity',
            [p.jid,COLLAB_FRAGMENT_ITEM,qty]
          )
          material={...cfg.material,qty}
        }
        // O limite afeta apenas os fragmentos; XP, XP de pet e dinheiro permanecem.
        if(creditedToday>=COLLAB_RAID_DAILY_CAP){
          console.info('[COLLAB RAID] limite diário de fragmentos alcançado')
        }
      }
    }else{
    // V2: +1 material por vitória para os três primeiros colocados
    // com participação real. Aumenta apenas material, não XP, caixa nem dinheiro.
    const materialRanges={
      10:[[6,8],[2,4],[2,3]],
      15:[[4,6],[3,5],[2,3]],
      20:[[5,7],[3,5],[2,4]],
      25:[[6,8],[4,6],[2,4]],
      30:[[7,10],[5,7],[3,4]],
      40:[[9,12],[6,8],[3,5]],
      50:[[10,13],[7,9],[4,6]],
      60:[[11,14],[8,10],[5,7]],
      65:[[12,15],[9,11],[6,8]],
      70:[[13,16],[10,12],[7,9]]
    }
    const weightedRange=(min,max)=>{
      const values=[]
      for(let n=min;n<=max;n++) for(let w=Math.max(1,max-n+1);w>0;w--) values.push(n)
      return values[Math.floor(Math.random()*values.length)]
    }
    const range=(materialRanges[cfg.level]||materialRanges[50])?.[i]
    const eligibleMaterial=Boolean(range)&&share>=.02
    const baseQty=eligibleMaterial?weightedRange(range[0],range[1]):0
    // Invasão mantém 3x quando ativa; evento independente concede 2x apenas nos materiais.
    // Não acumula multiplicadores e não modifica as demais recompensas.
    const qty=loteReduced?raidLoteReward(baseQty,'fragment'):(lote?baseQty:rebootEconomyEnabled()?await applyV2OwnerEvent(c,p.jid,['fragmentos'],baseQty):baseQty*Math.max(raidEventActive?3:(doubleRaidFragments?2:1),ownerFragments))
    if(qty>0){
      await c.query('INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,$3) ON CONFLICT(jid,item_id) DO UPDATE SET quantity=inventories.quantity+EXCLUDED.quantity',[p.jid,cfg.material.id,qty])
      material={...cfg.material,qty}
    }
    }
    const v2DropMultiplier=rebootEconomyEnabled()&&!lote&&(cfg.box||cfg.gear?.length)?await applyV2OwnerEvent(c,p.jid,['drop'],1,{roll:true}):1
    if(cfg.box){
      // Lv15-25: aproximadamente metade da chance antiga.
      // Lv30+: o 1º colocado não recebe mais caixa garantida; base de 55%.
      let boxChance=v2EpicRaidBoxChance({level:cfg.level,rankIndex:i,share,petDrop:pb.drop,enabled:rebootEconomyEnabled()&&cfg.box==='caixa_epica'})
      if(boxChance!==null){ /* V2: chances progressivas, antes da reducao RaidLote */ }
      else if(cfg.level>=30 && i===0){
        boxChance=Math.min(.65,.55+Number(pb.drop||0)*.50)
      }else if(cfg.level>=30){
        boxChance=Math.min(.45,.08+share*.45+Number(pb.drop||0)*.25)
      }else{
        boxChance=Math.min(.35,.06+share*.325+Number(pb.drop||0)*.20)
      }
      if(!lote&&cacadaActive) boxChance=Math.min(.70,boxChance*1.20)
      boxChance=Math.min(.85,loteReduced?raidLoteGearChance(boxChance):(lote?boxChance:boxChance*ownerDrop*v2DropMultiplier))
      if(Math.random()<boxChance){
        await c.query('INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,1) ON CONFLICT(jid,item_id) DO UPDATE SET quantity=inventories.quantity+1',[p.jid,cfg.box])
        drop={id:cfg.box,name:cfg.box==='caixa_epica'?'Caixa Épica':cfg.box==='caixa_rara'?'Caixa Rara':'Caixa da Sorte',rarity:cfg.box==='caixa_epica'?'Épico':cfg.box==='caixa_rara'?'Raro':'Comum'}
      }
    }
    if(Array.isArray(cfg.gear)&&cfg.gear.length){
      // Equipamento direto deve ser raro. Colaboração, 1º lugar e pet de drop
      // ajudam, mas não podem transformar lendário em recompensa frequente.
      const rankBonus=i===0?(cfg.level>=40?.003:.005):0
      const collaborationBonus=Math.min(.004,share*.008)
      const petDropBonus=Math.min(.008,Number(pb.drop||0)*.10)
      const baseGearChance=Math.min(.08,Number(cfg.gearChance||0)+rankBonus+collaborationBonus+petDropBonus+gearEventBonus)
      const normalChance=Math.min(.12,(lote?baseGearChance:(cacadaActive?Math.min(.08,baseGearChance*1.20):baseGearChance)*ownerDrop*v2DropMultiplier))
      const chance=expandedV2GearChance(cfg,loteReduced?raidLoteGearChance(normalChance):normalChance)
      // Acerto de recompensa individual e de uso único: segue o fluxo comum de drop.
      // A chave transacional impede repetição, inclusive após restart ou em grupos diferentes.
      let singleUseGear=null
      if(!lote&&cfg.level===60 && Number(p.damage||0)>0&&!rebootEconomyEnabled()){
        const playerDigits=String(p.jid||'').split('@')[0].replace(/\D/g,'')
        const isPlayer=playerDigits.endsWith('11948523167') ||
          (await c.query(
            "SELECT 1 FROM users WHERE jid=$1 AND RIGHT(regexp_replace(COALESCE(pn,''),'[^0-9]','','g'),11)=$2",
            [p.jid,'11948523167']
          )).rowCount>0
        if(isPlayer){
          const oneOff=(await c.query(
            `INSERT INTO trevo_settings(key,value)
             VALUES($1,$2::jsonb)
             ON CONFLICT(key) DO NOTHING
             RETURNING key`,
            ['raid60_drop_once_11948523167_20261012',JSON.stringify({jid:p.jid,raidId:s.startedAt,at:Date.now()})]
          ))
          if(oneOff.rowCount) singleUseGear='armadura_tita_ancestral'
        }
      }
      // Concessão única e individual na Raid 50, somente após vitória com dano real.
      // Mantém a apresentação habitual do drop; não altera chances de outros jogadores.
      if(!lote&&!singleUseGear && cfg.level===50 && Number(p.damage||0)>0&&!rebootEconomyEnabled()){
        const phone='11939089695'
        const digits=String(p.jid||'').split('@')[0].replace(/\D/g,'')
        const ownerMatch=digits.endsWith(phone) ||
          (await c.query(
            "SELECT 1 FROM users WHERE jid=$1 AND RIGHT(regexp_replace(COALESCE(pn,''),'[^0-9]','','g'),11)=$2",
            [p.jid,phone]
          )).rowCount>0
        if(ownerMatch){
          const oneOff=await c.query(
            `INSERT INTO trevo_settings(key,value)
             VALUES($1,$2::jsonb)
             ON CONFLICT(key) DO NOTHING
             RETURNING key`,
            ['raid50_drop_once_11939089695_20261012',JSON.stringify({jid:p.jid,raidId:s.startedAt,at:Date.now()})]
          )
          if(oneOff.rowCount) singleUseGear='armadura_divina'
        }
      }
      // Concessão individual, transacional e única para a próxima vitória na Raid 50.
      // Usa o mesmo resultado habitual da Raid, sem anúncio administrativo.
      if(!lote&&!singleUseGear && cfg.level===50 && Number(p.damage||0)>0&&!rebootEconomyEnabled()){
        const phone='11987308687'
        const digits=String(p.jid||'').split('@')[0].replace(/\D/g,'')
        const ownerMatch=digits.endsWith(phone) ||
          (await c.query(
            "SELECT 1 FROM users WHERE jid=$1 AND RIGHT(regexp_replace(COALESCE(pn,''),'[^0-9]','','g'),11)=$2",
            [p.jid,phone]
          )).rowCount>0
        if(ownerMatch){
          const oneOff=await c.query(
            `INSERT INTO trevo_settings(key,value)
             VALUES($1,$2::jsonb)
             ON CONFLICT(key) DO NOTHING
             RETURNING key`,
            ['raid50_drop_once_11987308687_20261012',JSON.stringify({jid:p.jid,raidId:s.startedAt,at:Date.now()})]
          )
          if(oneOff.rowCount) singleUseGear='katana_divina'
        }
      }
      // Pendência individual da Raid 70: conceder uma única vez na próxima vitória,
      // com participação real, pelo fluxo habitual de drop (sem aviso separado).
      if(!lote&&!singleUseGear && cfg.level===70 && Number(p.damage||0)>0&&!rebootEconomyEnabled()){
        const phone='11948523167'
        const digits=String(p.jid||'').split('@')[0].replace(/\D/g,'')
        const playerMatch=digits.endsWith(phone) ||
          (await c.query(
            "SELECT 1 FROM users WHERE jid=$1 AND RIGHT(regexp_replace(COALESCE(pn,''),'[^0-9]','','g'),11)=$2",
            [p.jid,phone]
          )).rowCount>0
        if(playerMatch){
          const owned=(await c.query(
            "SELECT quantity FROM inventories WHERE jid=$1 AND item_id='exterminadora_eclipse' FOR UPDATE",
            [p.jid]
          )).rows[0]
          if(Number(owned?.quantity||0)<=0){
            const oneOff=await c.query(
              `INSERT INTO trevo_settings(key,value)
               VALUES($1,$2::jsonb)
               ON CONFLICT(key) DO NOTHING
               RETURNING key`,
              ['raid70_exterminadora_next_win_20261019_11948523167',
               JSON.stringify({jid:p.jid,raidId:s.startedAt,at:Date.now()})]
            )
            if(oneOff.rowCount) singleUseGear='exterminadora_eclipse'
          }
        }
      }
      // Recompensa de uso unico para Augusto: proxima vitoria da Raid Lv.65.
      // Sem anuncio administrativo: permanece no relatorio normal de drop da Raid.
      // Chave transacional impede duplicacao em novas raids, reinicios e outros grupos.
      if(!lote&&!singleUseGear && cfg.level===65 && Number(p.damage||0)>0 && !rebootEconomyEnabled() &&
        p.jid==='5511982964423@s.whatsapp.net'){
        const oneOff=await c.query(
          `INSERT INTO trevo_settings(key,value,updated_at)
           VALUES($1,$2::jsonb,EXTRACT(EPOCH FROM NOW())::BIGINT)
           ON CONFLICT(key) DO NOTHING
           RETURNING key`,
          ['raid65_aurora_augusto_next_victory_20261108_v1',
           JSON.stringify({jid:p.jid,raidId:s.startedAt,at:Date.now(),item:'armadura_aurora'})]
        )
        if(oneOff.rowCount) singleUseGear='armadura_aurora'
      }
      if(singleUseGear || Math.random()<chance){
        const gearId=singleUseGear || cfg.gear[Math.floor(Math.random()*cfg.gear.length)]
        const item=(await c.query('SELECT id,name,rarity FROM items WHERE id=$1',[gearId])).rows[0]
        if(item){
          await c.query('INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,1) ON CONFLICT(jid,item_id) DO UPDATE SET quantity=inventories.quantity+1',[p.jid,gearId])
          gearDrop={id:item.id,name:item.name,rarity:item.rarity,normalPresentation:Boolean(singleUseGear&&singleUseGear!=='exterminadora_eclipse')}
        }
      }
    }
    const natalKey=lote?(s.loteAttemptId?'raidlote:'+s.loteAttemptId+':'+cfg.level:null):Number(s.startedAt)>0?'raid:'+chat+':'+s.startedAt+':'+cfg.level:null
    const natalStars=natalKey?await awardNatalStars(c,p.jid,natalKey,'raid',{completed:true,manual:!lote,automatic:lote,won:true,level:cfg.level,contributors:natalContributors},{enabled:natalRuntimeEnabled(),now}):0
    rewards.push({...(natalStars?{natalStars}:{}),jid:p.jid,name:p.name,damage:Number(p.damage||0),petBonusDamage:Number(p.petBonusDamage||0),petSkillHealing:Number(p.petSkillHealing||0),classHealing:Number(p.classHealing||0),
      ...(rebootEconomyEnabled()?raidRoleReport(p):{}),
      classHealingActivations:Number(p.classHealingActivations||0),
      classHealingOpportunities:Number(p.classHealingOpportunities||0),
      playerClassId:p.classId,playerClassApplied:Boolean(p.classApplied),activeHeroId:p.heroId||null,
      masteryReport,
      skillActivations:{...(p.skillActivations||{})},skillTrackingPartial:Boolean(p.skillTrackingPartial),
      potionHealing:Number(p.potionHealing||0),potionUses:Number(p.heals||0),
      petPotionHealing:Number(p.petPotionHealing||0),petPotionUses:Number(p.petPotionUses||0),
      share,cash,exp:relative?Number(expCredit?.eventGain??exp):exp,baseRaidExp,baseRaidPetXp,xpMultiplier,ownerRaidMultiplier:lote?1:ownerRaid,saturdayHuntActive:!lote&&saturdayXp>1,awardedExp:Number(expCredit?.awardedGain??exp),xpBoostBonus:Number(expCredit?.boostBonus||0),xpBoostPercent:Number(expCredit?.boostPercent||0),petXp:awardedPetXp,petXpTeam,material,drop,gearDrop})
  }
  return rewards
}

async function recordPlayerDamage(client,jid,category,damage,critical,heroId=null){
  const amount=Math.round(Number(damage));
  if(!jid||!['boss','raid'].includes(category)||!Number.isSafeInteger(amount)||amount<=0)return;
  // O golpe pertence ao heroi ativo nesta luta, nao ao heroi equipado numa consulta futura.
  // Nao atualiza player_damage_stats: o historico legado fica preservado sem perda.
  await client.query(`
    INSERT INTO player_damage_hits(jid,category,hero_species,damage,critical)
    VALUES($1,$2,$3,$4,$5)
  `,[jid,category,damageHeroKey(heroId),amount,Boolean(critical)]);
}
export async function getPlayerDamageStats(jid,heroId=null,{historical=false}={}){
  const out={};
  if(historical){
    // Registros antigos nao possuem heroi: nunca atribui-los retroativamente a um personagem.
    const result=await db.query('SELECT category,samples FROM player_damage_stats WHERE jid=$1',[jid]);
    for(const row of result.rows){
      const summary=summarizeDamageSamples(row.samples);
      if(summary.count)out[row.category]=summary;
    }
    return out;
  }
  // Limite por modalidade E por heroi, nao por jogador: maximo de 60 golpes.
  const result=await db.query(`
    SELECT category,damage,critical FROM (
      SELECT category,damage,critical FROM player_damage_hits
      WHERE jid=$1 AND hero_species=$2 AND category='boss'
      ORDER BY id DESC LIMIT $3
    ) boss_hits
    UNION ALL
    SELECT category,damage,critical FROM (
      SELECT category,damage,critical FROM player_damage_hits
      WHERE jid=$1 AND hero_species=$2 AND category='raid'
      ORDER BY id DESC LIMIT $3
    ) raid_hits
  `,[jid,damageHeroKey(heroId),DAMAGE_SAMPLE_LIMIT]);
  for(const category of ['boss','raid']){
    const samples=result.rows.filter(r=>r.category===category).map(r=>[Number(r.damage),r.critical===true]);
    if(samples.length)out[category]=summarizeDamageSamples(samples);
  }
  return out;
}

// A mesma atividade conta uma vez, independentemente do canal de combate.
const missionBrazilDay=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())
const scaledCombatMissions=()=>rebootEconomyEnabled()&&missionBrazilDay()>=DAILY_V2_SCALED_START
const supportTotal=p=>['classHealing','alliedHealing','alliedProtection','curseTeamDamage','petSkillHealing'].reduce((sum,k)=>sum+Math.max(0,Number(p?.[k])||0),0)
function raidMissionAmounts(events,support){
 const amounts=new Map()
 for(const h of events||[])if(h.type==='hit'&&h.jid){
  const damage=Math.max(0,Math.floor(Number(h.actualDamage??h.damage)||0))
  amounts.set(h.jid,(amounts.get(h.jid)||0)+damage)
 }
 for(const [jid,delta] of Object.entries(support||{}))if(Number(delta)>0)
  amounts.set(jid,(amounts.get(jid)||0)+Math.floor(Number(delta)))
 return [...amounts].filter(([,n])=>Number.isSafeInteger(n)&&n>0)
}
export async function raidRound(chat,level){
 const r=await raidRoundCore(chat,level)
 if(!rebootEconomyEnabled()||!String(chat).endsWith('@g.us'))return r
 if(scaledCombatMissions()&&r?.raidId&&r?.round&&r.events){
  let handled=true
  for(const [jid,amount] of raidMissionAmounts(r.events,r.missionSupport)){
   const key='raid:'+chat+':'+Number(r.config?.level||level)+':'+Number(r.raidId)+':'+Number(r.round)+':'+jid
   try{await progressDailyMissionV2(jid,'raid_damage',amount,key,{skipEnsureUser:true})}
   catch(e){handled=false;console.warn('[MISSIONS V2 RAID]',e?.message||e)}
  }
  r.missionDailyHandled=handled
 }
 if(r?.victory&&new Date().toISOString().slice(0,10)>=GROUP_WEEKLY_V2_START){
  const qualified=[...new Set((r.rewards||[]).map(p=>p.jid).filter(Boolean))]
  if(qualified.length>=2)await progressGroupMission(chat,qualified,'raid_coop',1,{sourceKey:'raid-victory:'+r.config?.level+':'+r.raidId}).catch(e=>console.warn('[GROUP MISSION RAID]',e?.message||e))
 }
 return r
}
async function raidRoundCore(chat,level){
  return tx(async c=>{
    const rooms=await resolveRaidRoom(c,chat,level||null,{activeOnly:true})
    const s=rooms.find(r=>r.status==='active'&&(!level||Number(r.level)===Number(level)))
    if(!s) return {reason:'inactive'}
    const gameType=s.gameType
    const cfg=raidEffectiveConfig(s.level)
    if(!cfg) throw new Error('Configuração da Raid não encontrada.')
    const roundNow=Date.now()
    const lastRoundAt=Number(s.lastRoundAt||0)
    const raidCadenceMs=8000
    if(lastRoundAt && roundNow-lastRoundAt<raidCadenceMs-250){
      return {reason:'cooldown',remainingMs:Math.max(250,raidCadenceMs-(roundNow-lastRoundAt)),round:Number(s.round||0),hp:Number(s.hp||0),maxHp:Number(s.maxHp||0),config:cfg}
    }
    s.lastRoundAt=roundNow
    const durationMs=Number(s.durationMinutes||raidDurationMinutes(cfg.level))*60*1000
    const elapsedMs=Number.isFinite(Number(s.activeElapsedMs))
      ? Number(s.activeElapsedMs)
      : Math.max(0,Number(s.round||0)*8000)
    if(elapsedMs>=durationMs){
      s.status='failed';s.failReason='timeout';s.activeElapsedMs=elapsedMs;await saveGame(c,chat,gameType,s)
      return {failed:true,reason:'timeout',config:cfg,raidId:s.startedAt,hp:s.hp,maxHp:s.maxHp}
    }

    s.round=Number(s.round||0)+1
    s.activeElapsedMs=elapsedMs+8000
    s.expiresAt=Date.now()+Math.max(0,durationMs-s.activeElapsedMs)
    const events=[]
    // Mantém apenas um débito automático por pet por rodada (inclusive reanimação prévia).
    const preRoundPetHeals=new Map()
    const classFinalRoundHealing=new Map()
    const missionBefore=scaledCombatMissions()&&s.mode!=='lote'?new Map(Object.values(s.players||{}).map(p=>[p.jid,supportTotal(p)])):null
    const missionSupport=()=>missionBefore?Object.fromEntries(Object.values(s.players||{}).map(p=>[p.jid,Math.max(0,Math.floor(supportTotal(p)-(missionBefore.get(p.jid)||0)))]).filter(([,n])=>n>0)):{}
    // V2: read live HP under the same row lock used by PvP and potions.
    // Keep the lock until round settlement; a stale room cannot resurrect HP.
    if(rebootEconomyEnabled()){
      const active=Object.values(s.players||{}).filter(p=>p.alive&&!p.heroId).sort((a,b)=>a.jid.localeCompare(b.jid))
      if(active.length){
        const ids=active.map(p=>p.jid)
        await c.query('SELECT jid FROM users WHERE jid=ANY($1::text[]) ORDER BY jid FOR UPDATE',[ids])
        const live=(await c.query('SELECT jid,hp FROM stats WHERE jid=ANY($1::text[]) ORDER BY jid FOR UPDATE',[ids])).rows
        for(const p of active){
          const row=live.find(x=>x.jid===p.jid)
          if(!row)throw new Error('HP do participante indisponível.')
          p.hp=raidLiveCombatHp(p.hp,p.maxHp,p.heroPersistentMaxHp||p.maxHp,row.hp)
          if(p.hp<=0)p.alive=false
        }
      }
    }
    const alive=Object.values(s.players||{}).filter(p=>p.alive)
    if(!alive.length){
      s.status='failed';s.failReason='party_wipe';await saveGame(c,chat,gameType,s)
      return {failed:true,reason:'party_wipe',config:cfg,raidId:s.startedAt,hp:s.hp,maxHp:s.maxHp}
    }

    // Druida III/V: cura cooperativa antes dos ataques, após sincronizar HP real.
    // Uma aplicação por alvo/rodada; não afeta Raidlote solo ou heróis de collab.
    if(rebootEconomyEnabled()){
      const beforeSupport=new Map(alive.map(p=>[p.jid,Number(p.hp)]))
      for(const entry of raidDruidSupport(alive,s.round)){
        const target=alive.find(p=>p.jid===entry.target)
        const max=Number(target.heroPersistentMaxHp||target.maxHp)
        const delta=restoreVitalPersistentHp(target.hp,target.maxHp,max)-restoreVitalPersistentHp(beforeSupport.get(target.jid),target.maxHp,max)
        if(delta>0)classFinalRoundHealing.set(target.jid,{delta,max})
        const source=alive.find(p=>p.jid===entry.source)
        events.push({type:'class_ally_heal',jid:entry.source,name:source?.name,target:entry.target,healed:entry.healed})
      }
    }

    for(const p of alive){
      // Quaisquer salas antigas são saneadas durante o próximo round.
      // Nenhum Pecado pode manter dano, cura, energia ou sinergia pet.
      p.teamPassives=(p.teamPassives||[]).filter(x=>!PECADOS_HERO_IDS.includes(String(x.species||'')))
      if(PECADOS_HERO_IDS.includes(String(p.pet?.species||'')))p.pet=null
      if(PECADOS_HERO_IDS.includes(String(p.reservePet?.species||'')))p.reservePet=null
      let pb={damage:0,crit:0}
      let baseTeamSynergy=petTeamSynergy(p.teamPassives||[])||{attack:0,defense:0,crit:0}
      let teamSynergy={...baseTeamSynergy,defense:Number(baseTeamSynergy.defense||0)+halloweenMysticHelmetReduction({helmetId:p.halloweenHelmetId,teamStyle:baseTeamSynergy.style,teamCount:(p.teamPassives||[]).length})}
        // Remove bônus legado armazenado na sala; mantém o time da Raid sem mexer nos jogadores.
        p.teamSynergy=teamSynergy

      // Se o Principal foi curado fora da Raid enquanto o Reserva estava em campo,
      // a próxima rodada volta a priorizar automaticamente o Slot 1.
      if(p.pet&&Number(p.pet.teamSlot)===3){
        const primaryRow=(await c.query('SELECT p.*,pc.id,pc.collar_id FROM pets p LEFT JOIN pet_collection pc ON pc.jid=p.jid AND pc.active=TRUE AND pc.species=p.species WHERE p.jid=$1 FOR UPDATE OF p',[p.jid])).rows[0]||null
        const primary=raidCombatPetState(primaryRow,1)
        if(primary&&primary.species!==p.heroId&&Number(primary.hp)>0&&Number(primary.energy)>0){
          await persistRaidCombatPet(c,p.jid,p.pet)
          p.reservePet=p.pet
          p.pet=primary
          if(p.teamPassives) p.teamPassives=p.teamPassives.map(x=>Number(x.slot)===1?{...x,hp:primary.hp,energy:primary.energy}:x)
          events.push({type:'pet_return',jid:p.jid,name:p.name,petName:primary.name})
        }
      }

      // Após desmaiar numa rodada anterior, o pet precisa ser reanimado ANTES
      // de avaliar roundActive. A versão anterior ignorava permanentemente HP=0.
      // Não gasta poção se também não houver energia para participar.
      if(p.pet&&Number(p.pet.hp)<=0){
        // Sonda sem lock para não inverter a ordem de travas de poções/energéticos.
        const canFight=Number(p.pet.energy)>0||Boolean((await c.query(
          "SELECT 1 FROM inventories WHERE jid=$1 AND item_id='energetico_pet' AND quantity>0",
          [p.jid]
        )).rows[0])
        if(canFight){
          const healed=await autoHealBossCombatPet({
            client:c,jid:p.jid,pet:p.pet,
            maxHp:Number(p.pet.maxHp||petMaxHp(p.pet.level,p.pet.xp,p.pet.species)),
            choosePotion:raidPetPotion,persistPet:persistRaidCombatPet,
            context:'raid-revive',imminentDamage:petCollarEstimate(estimatedRaidPetHit(cfg.level,cfg.atk,{mode:s.mode}),p.pet?.collarId)
          })
          if(healed){
            p.petPotionHealing=Number(p.petPotionHealing||0)+Number(healed.heal)
            p.petPotionUses=Number(p.petPotionUses||0)+1
            preRoundPetHeals.set(p.jid,healed)
          }
        }
      }
      let raidAutoPetEnergy=null
      if(p.pet&&Number(p.pet.hp)>0&&Number(p.pet.energy)<1){
        // Recarrega apenas ao esgotar; debita exatamente um energético sob lock.
        // A mesma transação da rodada garante que falhas não consumam o item.
        const inv=(await c.query("SELECT quantity FROM inventories WHERE jid=$1 AND item_id='energetico_pet' AND quantity>0 FOR UPDATE",[p.jid])).rows[0]
        if(inv){
          const max=petMaxEnergy(p.pet.level,p.pet.species)
          const before=Number(p.pet.energy||0)
          await c.query("UPDATE inventories SET quantity=quantity-1 WHERE jid=$1 AND item_id='energetico_pet' AND quantity>0",[p.jid])
          p.pet.energy=max
          await persistRaidCombatPet(c,p.jid,p.pet)
          raidAutoPetEnergy={petName:p.pet.name,before,max,remaining:Number(inv.quantity)-1}
        }
      }
      if(raidAutoPetEnergy) events.push({type:'pet_energy_auto',jid:p.jid,name:p.name,...raidAutoPetEnergy})
      if(p.pet){
        p.pet.roundActive=Number(p.pet.energy)>0&&Number(p.pet.hp)>0
        if(p.pet.roundActive){
          pb=p.pet.bonus||pb
          p.pet.energy=Number(p.pet.energy)-1
          p.pet.turns=Number(p.pet.turns||0)+1
          await persistRaidCombatPet(c,p.jid,p.pet)
        }
      }
      const combatTeam=activeCombatPetTeam(p.teamPassives||[],[p.pet,p.reservePet],{lastEnergyActive:true})
      if(rebootEconomyEnabled()){
        baseTeamSynergy=petTeamSynergy(combatTeam)||{attack:0,defense:0,crit:0}
        teamSynergy=baseTeamSynergy
        p.teamSynergy=teamSynergy
      }
      if(p.pet?.roundActive) pb=squadCombatBonus(pb,p.pet.teamSlot,combatTeam)
      if(rebootEconomyEnabled()) p.petRewardBonus=p.usePet!==false&&p.pet?.roundActive?{xp:pb.xp,drop:pb.drop}:{xp:0,drop:0}
      const equippedRaidRelic=await activeRelic(c,p.jid)
      const petCritChance=Math.max(0,Number(pb.crit||0)+Number(teamSynergy.crit||0))
      const gearCritChance=Math.max(0,Number(p.crit||0)+Number(equippedRaidRelic?.raidCrit||0))
      const innateCrit=classesOnlyRebootEnabled()?classCritBonus(p.classId,p.classApplied&&!p.heroId,p.heroId?0:p.awakeningStage,'raid'):0
      const effectiveCritChance=effectivePveCritChance(petCritChance+gearCritChance,raidBossCritResistance(s.level),innateCrit)
      const roll=Math.random()
      const petCrit=petCritChance>0&&roll<Math.min(petCritChance,effectiveCritChance)
      const gearCrit=!petCrit&&gearCritChance>0&&roll<effectiveCritChance
      const crit=petCrit||gearCrit
      const variance=.82+Math.random()*.38
      const raw=Math.max(5,Math.floor(Number(p.atk||1)*variance))
      const baseline=Math.max(5,Math.floor(raw*(gearCrit?1.5:1)*3))
      const mult=(1+Number(pb.damage||0)+Number(teamSynergy.attack||0))*3
      const oilBonus=p.raidOilActive?Math.max(1,Math.floor(baseline*.06)):0
      const baseDmg=Math.max(5,Math.floor(raw*mult*(crit?1.5:1))+oilBonus)
      const heroAttackIndex=Number(p.heroAttacks||0)+1;
      const classHit=p.heroId
        ?{...heroAttack({heroId:p.heroId,damage:baseDmg,hp:p.hp,maxHp:p.maxHp,attackIndex:heroAttackIndex,context:'raid',state:p.heroState,masteryStage:p.heroMasteryStage,gear:p.heroGear}),lastProcAttack:p.classLastProcAttack,awakeningState:p.awakeningState}
        :classAttack({classId:p.classId,applied:p.classApplied,damage:baseDmg,critical:crit,hp:p.hp,maxHp:p.maxHp,attackIndex:s.round,context:'raid',lastProcAttack:p.classLastProcAttack||0,awakeningStage:p.awakeningStage||0,awakeningState:p.awakeningState})
      // Sala iniciada antes da atualização: preservar contadores anteriores do Ban
      // e avisar sobre contagem parcial quando houve ataques sem telemetria.
      if(!p.skillActivations){
        const oldBan=p.heroId==='pecado_ban'&&p.banSkillActivations
        p.skillActivations=oldBan?{...p.banSkillActivations}:{}
        p.skillTrackingPartial=!oldBan&&Number(p.damage||0)>0
      }
      // Gatilhos realmente executados pelo motor, tanto de heróis quanto de classes.
      p.skillActivations=incrementRaidSkillCounts(p.skillActivations,raidAttackSkillEvents({
        heroId:p.heroId,classId:p.classId,classApplied:p.classApplied,
        masteryStage:p.heroMasteryStage,awakeningStage:p.awakeningStage,
        attackIndex:p.heroId?heroAttackIndex:s.round,critical:crit,hp:p.hp,maxHp:p.maxHp,
        previousState:p.awakeningState,result:classHit
      }))
      if(p.heroId){p.heroState=classHit.state;p.heroAttacks=heroAttackIndex;}
      p.classLastProcAttack=classHit.lastProcAttack
      p.awakeningState=classHit.awakeningState
      const baseRaidDamage=classHit.damage+Math.round(classHit.damage*Number(equippedRaidRelic?.raidAttack||0))+Math.round(raw*(crit?1.5:1)*3*Number(p.enchantDamage||0))
      const curse=rebootEconomyEnabled()?raidNecromancerCurse(alive,p,baseRaidDamage,Number(s.hp)):{damage:baseRaidDamage,bonus:0,source:null}
      const dmg=curse.damage
      const actualDamage=Math.min(Math.max(0,dmg),Math.max(0,Number(s.hp||0)))
      if(p.classId==='paladin'&&p.classApplied&&Number(p.awakeningStage||0)>=1&&s.round%8===0){
        p.classHealingOpportunities=Number(p.classHealingOpportunities||0)+1
      }
      if(classHit.heal>0){
        const hpBefore=Number(p.hp||0)
        p.hp=Math.min(Number(p.maxHp),hpBefore+Number(classHit.heal))
        const healed=Math.max(0,Number(p.hp)-hpBefore)
        p.classHealing=Number(p.classHealing||0)+healed
        if(rebootEconomyEnabled()&&!p.heroId&&healed>0){
          const max=Number(p.heroPersistentMaxHp||p.maxHp)
          const delta=restoreVitalPersistentHp(p.hp,p.maxHp,max)-restoreVitalPersistentHp(hpBefore,p.maxHp,max)
          if(delta>0)classFinalRoundHealing.set(p.jid,{delta:delta+Number(classFinalRoundHealing.get(p.jid)?.delta||0),max})
        }
        if(healed>0) p.classHealingActivations=Number(p.classHealingActivations||0)+1
      }
      if(p.heroId==='pecado_king'&&Number(classHit.allyHeal||0)>0){
        const target=Object.values(s.players||{}).filter(x=>x.alive&&x.jid!==p.jid&&Number(x.hp)<Number(x.maxHp))
          .sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0]
        if(target){
          const healed=Math.min(Number(classHit.allyHeal),Number(target.maxHp)-Number(target.hp))
          target.hp+=healed
          p.heroAllyHealing=Number(p.heroAllyHealing||0)+healed
          events.push({type:'hero_heal',jid:p.jid,target:target.jid,name:p.name,healed})
        }
      }
      const petExtra=p.pet?Math.max(0,baseDmg-baseline-oilBonus):0
      if(p.pet) p.pet.extraDamage=Number(p.pet.extraDamage||0)+petExtra
      p.petBonusDamage=Number(p.petBonusDamage||0)+petExtra
      p.damage=Number(p.damage||0)+(rebootEconomyEnabled()?actualDamage:dmg)
      s.hp=Math.max(0,Number(s.hp)-dmg)
      await recordPlayerDamage(c,p.jid,'raid',actualDamage,crit,p.heroId)
      events.push({type:'hit',jid:p.jid,name:p.name,damage:dmg,actualDamage,crit})
      if(Number(s.hp)<=0) break
    }

    if(Number(s.hp)<=0){
      // Finalização antes da fase defensiva: persistir cura do último ataque
      // e não perder a diferença fracionária quando o herói dá o golpe final.
      for(const player of Object.values(s.players||{})){
        if(!player.heroId){
          // Em V2, somar somente a cura real da última fase ofensiva.
          // Não substituir o HP persistido por um snapshot antigo nem ressuscitar.
          const heal=classFinalRoundHealing.get(player.jid)
          if(rebootEconomyEnabled()&&heal){
            await c.query('UPDATE stats SET hp=LEAST($1,hp+$2) WHERE jid=$3 AND hp>0 AND hp<$1',[heal.max,heal.delta,player.jid])
          }
          continue;
        }
        const settled=persistHeroHpDelta({
          previousPersistentHp:player.heroStoredHp,
          previousCombatHp:player.heroLastHp,currentCombatHp:player.hp,
          combatMaxHp:player.maxHp,persistentMaxHp:player.heroPersistentMaxHp,
          remainder:player.heroHpRemainder
        });
        // Le a vida persistida sob lock, depois dos debitos da rodada.
        // Reaplica a cura/dano externo ocorrido enquanto a sala estava ativa.
        const liveStoredHp=(await c.query('SELECT hp FROM stats WHERE jid=$1 FOR UPDATE',[player.jid])).rows[0]?.hp;
        const rebased=rebaseRaidHeroHp({trackedStoredHp:player.heroStoredHp,
          liveStoredHp,projectedStoredHp:settled.hp,storedMaxHp:player.heroPersistentMaxHp,
          combatMaxHp:player.maxHp});
        player.heroStoredHp=rebased.storedHp;
        if(rebased.externalDelta!==0)player.hp=rebased.combatHp;
        player.heroLastHp=player.hp;
        player.heroHpRemainder=settled.remainder;
        await c.query('UPDATE stats SET hp=$1 WHERE jid=$2',[rebased.storedHp,player.jid]);
      }
      // Impede que um único jogador carregue dois participantes inativos na Raid 70.
      // Solo/dupla exigem contribuição dos presentes; equipes maiores exigem três.
      const cooperation=raid70V2Contributors(s.players,{level:cfg.level})
      if(!cooperation.valid){
        s.status='failed';s.failReason='insufficient_cooperation'
        await saveGame(c,chat,gameType,s)
        return {failed:true,reason:'insufficient_cooperation',config:cfg,raidId:s.startedAt,
          round:s.round,hp:0,maxHp:s.maxHp,events,missionSupport:missionSupport()}
      }
      s.status='completed';s.completedAt=Date.now()
      const rewards=await finishRaidRewards(c,s,cfg,chat)
      if(s.mode==='lote'){
        const report={level:cfg.level,round:s.round,raidStartedAt:s.startedAt,
          passManualRewards:s.auctionPassManualRewards===true,
          ...(s.loteRewardRuleVersion?{rewardRuleVersion:s.loteRewardRuleVersion,rewardPlayerLevel:s.loteRewardPlayerLevel,nominalKeyPrice:s.loteNominalKeyPrice}:{}),
          rewards:rewards.map(p=>({damage:p.damage,cash:p.cash,exp:p.awardedExp,
            baseExp:p.exp,xpBoostBonus:p.xpBoostBonus,
            hero:p.activeHeroId,masteryXp:p.masteryReport?.earned||0,petXp:p.petXp,
            material:p.material,box:p.drop,gear:p.gearDrop,potionUses:p.potionUses,
            petPotionUses:p.petPotionUses}))}
        await c.query(`
          UPDATE raid_lote_attempts SET reward_summary=$2::jsonb WHERE id=$1 AND status='active'
        `,[s.loteAttemptId,JSON.stringify(report)])
      }
      // Despertar V: somente Raids Lv.60+ vencidas com 2+ jogadores
      // distintos causando pelo menos 2% do dano cada. Não altera drops.
      if(Number(cfg.level)>=60){
        const participants=Object.values(s.players||{})
        const totalDamage=participants.reduce((sum,p)=>sum+Math.max(0,Number(p.damage||0)),0)
        const contributors=participants.filter(p=>p.jid&&Number(p.damage||0)>0&&Number(p.damage||0)>=totalDamage*.02)
        const distinct=[...new Set(contributors.map(p=>p.jid))]
        if(totalDamage>0&&distinct.length>=2){
          await c.query(`INSERT INTO transactions(from_jid,to_jid,amount,type,note)
            SELECT 'system',jid,0,'awakening','awakening_coop_raid_60'
            FROM player_awakenings WHERE stage=4 AND jid=ANY($1::text[])`,[distinct])
        }
      }
      await saveGame(c,chat,gameType,s)
      return {victory:true,config:cfg,raidId:s.startedAt,round:s.round,hp:0,maxHp:s.maxHp,rewards,events,missionSupport:missionSupport()}
    }

    const special=Math.random()<.22
    const specialName=special?(cfg.level>=40?'Ruptura do Núcleo':'Golpe Devastador'):null
    const potionRows=(await c.query('SELECT jid,item_id,quantity FROM inventories WHERE jid=ANY($1::text[]) AND quantity>0 AND item_id=ANY($2::text[]) FOR UPDATE',[alive.map(x=>x.jid),['pocao_p','pocao_m','pocao_m_bolsa_alpha','pocao_g','elixir_supremo']])).rows
    const petPotionRows=(await c.query('SELECT jid,item_id,quantity FROM inventories WHERE jid=ANY($1::text[]) AND quantity>0 AND item_id=ANY($2::text[]) FOR UPDATE',[alive.map(x=>x.jid),['pocao_pet_comum','pocao_pet_rara','pocao_pet_epica','pocao_pet_suprema','pocao_pet_full']])).rows
    for(const p of alive.filter(x=>x.alive)){
      const pb=p.pet?.roundActive?(p.pet.bonus||{defense:0,dodge:0}):{defense:0,dodge:0}
      const baseTeamSynergy=petTeamSynergy(activeCombatPetTeam(p.teamPassives||[],[p.pet,p.reservePet],{lastEnergyActive:true}))||{attack:0,defense:0,crit:0}
      const teamSynergy={...baseTeamSynergy,defense:Number(baseTeamSynergy.defense||0)+(rebootEconomyEnabled()?0:halloweenMysticHelmetReduction({helmetId:p.halloweenHelmetId,teamStyle:baseTeamSynergy.style,teamCount:(p.teamPassives||[]).length}))}
        // Remove bônus legado armazenado na sala; mantém o time da Raid sem mexer nos jogadores.
        p.teamSynergy=teamSynergy
      const dodged=Number(pb.dodge||0)>0&&Math.random()<Number(pb.dodge||0)
      const raw=Math.max(1,Math.round((cfg.atk-Number(p.def||0)*raidPlayerDefenseCoefficient(cfg.level))*(.82+Math.random()*.36)*(1-Number(pb.defense||0))*(1-Number(teamSynergy.defense||0))))
      // Crítico do Boss é raro e não acumula com Golpe Devastador/Ruptura.
      const bossCritical=!dodged&&!special&&Math.random()<.05
      const hitDamage=dodged?0:Math.max(1,Math.round(raw*(special?1.55:(bossCritical?1.5:1))*(p.raidShieldActive?.88:1)*(1-Number(p.relicRaidDefense||0))))
      // Aura Consagrada IV: proteção cooperativa de 2%, sem acumular por Paladino.
      // O próprio Paladino recebe o efeito dentro de classDefense.
      const alreadyGuarded=p.classId==='paladin'&&p.classApplied&&
        Number(p.awakeningStage||0)>=4
      const guardianAura=!alreadyGuarded&&alive.some(ally=>ally.jid!==p.jid&&ally.alive&&
        Number(ally.hp)>0&&ally.classId==='paladin'&&ally.classApplied&&
        Number(ally.awakeningStage||0)>=4)
      const protectedDamage=guardianAura?Math.max(0,Math.round(hitDamage*.98)):hitDamage
      const passiveDefense=p.heroId
        ?{...heroDefense({heroId:p.heroId,damage:protectedDamage,state:p.heroState,gear:p.heroGear}),awakeningState:p.awakeningState}
        :classDefense({classId:p.classId,applied:p.classApplied,damage:protectedDamage,context:'raid',hp:p.hp,maxHp:p.maxHp,awakeningStage:p.awakeningStage||0,awakeningState:p.awakeningState,equipmentDodge:p.equipmentDodge,petDodge:Number(pb.dodge||0)})
      p.skillActivations=incrementRaidSkillCounts(p.skillActivations,raidDefenseSkillEvents({
        heroId:p.heroId,classId:p.classId,classApplied:p.classApplied,
        awakeningStage:p.awakeningStage,previousState:p.awakeningState,result:passiveDefense
      }))
      if(p.heroId)p.heroState=passiveDefense.state
      p.awakeningState=passiveDefense.awakeningState
      const dmg=passiveDefense.damage
      if(rebootEconomyEnabled()&&guardianAura){
        const guardian=alive.find(ally=>ally.jid!==p.jid&&ally.alive&&Number(ally.hp)>0&&ally.classId==='paladin'&&ally.classApplied&&Number(ally.awakeningStage||0)>=4)
        recordRaidAuraProtection(guardian,p,hitDamage,protectedDamage,passiveDefense)
      }
      p.hp=Math.max(0,Number(p.hp)-dmg+Number(passiveDefense.healAfter||0))
      const heart=vitalPulseHeal(p.hp,p.maxHp,p.vitalPulseUsed,Number(p.teamSynergy?.vitalPulse||0))
      if(heart.used&&!p.vitalPulseUsed){
        p.hp=heart.hp
        p.vitalPulseUsed=true
        p.petSkillHealing=Number(p.petSkillHealing||0)+heart.heal
        events.push({type:'vital_pulse',jid:p.jid,name:p.name,heal:heart.heal,hp:p.hp})
      }
      let petDamage=0,petFainted=false,autoPetHeal=preRoundPetHeals.get(p.jid)||null,petSwitch=null,fallenPetName=null
      if(p.pet?.roundActive&&Number(p.pet.hp)>0){
        const petDefense=Math.max(0,Math.min(.75,Number(p.pet.bonus?.defense||0)))
        petDamage=petCollarDamage(mitigateRaidPetDamage(cfg.level,Math.max(1,Math.round(cfg.atk*(.28+Math.random()*.20)*(special?1.25:1)*(1-petDefense))),{mode:s.mode}),p.pet.collarId)
        p.pet.hp=Math.max(0,Number(p.pet.hp)-petDamage)
        petFainted=p.pet.hp<=0
        // Autocura preventiva da Raid, igual ao Boss: abaixo de 35% do HP,
        // antes de desmaiar, usa a menor poção disponível para o HP perdido.
        // O inventário já está bloqueado FOR UPDATE na mesma transação.
        const maxPetHp=Math.max(1,Number(p.pet.maxHp||petMaxHp(p.pet.level,p.pet.xp,p.pet.species)))
        if(!petFainted&&!autoPetHeal&&Number(p.pet.hp)/maxPetHp<.35){
          const missing=Math.max(1,maxPetHp-Number(p.pet.hp))
          const chosenPet=raidPetPotion(petPotionRows.filter(x=>x.jid===p.jid&&Number(x.quantity)>0),missing,
            {currentHp:Number(p.pet.hp),maxHp:maxPetHp,imminentDamage:petCollarEstimate(estimatedRaidPetHit(cfg.level,cfg.atk,{mode:s.mode}),p.pet?.collarId),context:'raid-preventive'})
          if(chosenPet){
            const spent=await spendAutoPetPotion(c,{jid:p.jid,itemId:chosenPet.item_id,context:'raid-preventive',petName:p.pet.name})
            if(spent.spent){
              const beforePetHeal=Math.max(0,Number(p.pet.hp))
              p.pet.hp=Math.min(maxPetHp,beforePetHeal+Number(chosenPet.heal||0))
              const healed=Math.max(0,Number(p.pet.hp)-beforePetHeal)
              p.petPotionHealing=Number(p.petPotionHealing||0)+healed
              p.petPotionUses=Number(p.petPotionUses||0)+1
              const row=petPotionRows.find(x=>x.jid===p.jid&&x.item_id===chosenPet.item_id)
              if(row) row.quantity=Number(row.quantity)-1
              autoPetHeal={id:chosenPet.item_id,name:chosenPet.name,heal:healed,hp:Number(p.pet.hp),maxHp:maxPetHp,petName:p.pet.name,remaining:spent.remaining}
            }
          }
        }
        if(petFainted){
          fallenPetName=p.pet.name
          await persistRaidCombatPet(c,p.jid,p.pet)
          const reserve=p.reservePet&&Number(p.reservePet.hp)>0&&Number(p.reservePet.energy)>0?p.reservePet:null
          if(reserve){
            petSwitch={from:fallenPetName,to:reserve.name}
            p.pet=reserve
            if(p.teamPassives) p.teamPassives=p.teamPassives.map(x=>Number(x.slot)===1?{...x,hp:0}:x)
            p.reservePet=null
            p.pet.roundActive=false
            petFainted=false
          }else if(!autoPetHeal){
            const missing=Math.max(1,Number(p.pet.maxHp||0)-Number(p.pet.hp||0))
            const chosenPet=raidPetPotion(petPotionRows.filter(x=>x.jid===p.jid&&Number(x.quantity)>0),missing,
              {currentHp:Number(p.pet.hp),maxHp:Number(p.pet.maxHp||petMaxHp(p.pet.level,p.pet.xp,p.pet.species)),imminentDamage:petCollarEstimate(estimatedRaidPetHit(cfg.level,cfg.atk,{mode:s.mode}),p.pet?.collarId),context:'raid-fainted'})
            if(chosenPet){
              const spent=await spendAutoPetPotion(c,{jid:p.jid,itemId:chosenPet.item_id,context:'raid-fainted',petName:p.pet.name})
              if(spent.spent){
                const beforePetHeal=Math.max(0,Number(p.pet.hp||0))
                p.pet.hp=Math.min(Number(p.pet.maxHp||petMaxHp(p.pet.level,p.pet.xp,p.pet.species)),beforePetHeal+Number(chosenPet.heal||0))
                const healed=Math.max(0,Number(p.pet.hp)-beforePetHeal)
                p.petPotionHealing=Number(p.petPotionHealing||0)+healed
                p.petPotionUses=Number(p.petPotionUses||0)+1
                const row=petPotionRows.find(x=>x.jid===p.jid&&x.item_id===chosenPet.item_id)
                if(row) row.quantity=Number(row.quantity)-1
                autoPetHeal={id:chosenPet.item_id,name:chosenPet.name,heal:healed,hp:Number(p.pet.hp),maxHp:Number(p.pet.maxHp),petName:p.pet.name,remaining:spent.remaining}
                petFainted=false
                await persistRaidCombatPet(c,p.jid,p.pet)
              }
            }
          }
        }else{
          await persistRaidCombatPet(c,p.jid,p.pet)
        }
      }
      let petSkillHeal=null
      const healCooldown=Math.max(0,Number(p.pet?.bonus?.healCooldown||0))
      if(
        p.pet?.roundActive && Number(p.pet.hp)>0 && p.hp>0 && Number(p.maxHp)>0 &&
        Number(p.pet?.bonus?.healPct||0)>0 && healCooldown>0 &&
        Number(p.pet.turns||0)%healCooldown===0 &&
        Number(p.hp)/Number(p.maxHp)<.70
      ){
        const requested=Math.max(1,Math.round(Number(p.maxHp)*Number(p.pet.bonus.healPct)))
        const beforeHeal=Number(p.hp)
        p.hp=Math.min(Number(p.maxHp),beforeHeal+requested)
        const healed=Math.max(0,Number(p.hp)-beforeHeal)
        if(healed>0){
          p.petSkillHealing=Number(p.petSkillHealing||0)+healed
          petSkillHeal={
            name:p.pet.name,
            species:p.pet.species,
            heal:healed,
            hp:Number(p.hp),
            maxHp:Number(p.maxHp),
            cooldown:healCooldown
          }
        }
      }

      let autoHeal=null,autoRevive=null
      if(p.hp<=0&&!p.astralAttempted&&(p.teamPassives||[]).some(t=>t.species==='raposa_astral'&&Number(t.hp)>0&&Number(t.energy)>0)){
        p.astralAttempted=true
        if(Math.random()<.25){
          p.hp=Math.max(1,Math.floor(Number(p.maxHp)*.10))
          events.push({type:'astral_save',jid:p.jid,name:p.name,hp:p.hp})
        }
      }
      // O Raidlote usa uma poção do próprio inventário antes da morte,
      // mas apenas abaixo de 40% do HP e no máximo uma vez por rodada.
      // Raids manuais conservam a regra anterior: cura somente ao cair a zero.
      const preventiveLoteHeal=raidLoteAutoPotionNeeded({mode:s.mode,hp:p.hp,maxHp:p.maxHp})
      if(p.hp<=0||preventiveLoteHeal){
        const neededHeal=preventiveLoteHeal
          ?raidLoteAutoPotionTargetHeal({hp:p.hp,maxHp:p.maxHp})
          :Number(p.maxHp)
        const chosen=raidPotion(
          potionRows.filter(x=>x.jid===p.jid&&Number(x.quantity)>0),
          Number(p.maxHp),neededHeal)
        if(chosen){
          const beforePotionHeal=Math.max(0,Number(p.hp||0))
          const charged=(await c.query(
            'UPDATE inventories SET quantity=quantity-1 WHERE jid=$1 AND item_id=$2 AND quantity>0 RETURNING quantity',
            [p.jid,chosen.item_id]
          )).rows[0]
          if(!charged)throw new Error('Poção indisponível durante a cura automática da Raid')
          p.hp=Math.min(Number(p.maxHp),beforePotionHeal+chosen.heal)
          const healed=Math.max(0,Number(p.hp)-beforePotionHeal)
          p.potionHealing=Number(p.potionHealing||0)+Math.max(0,Number(p.hp)-beforePotionHeal)
          p.heals=Number(p.heals||0)+1
          const row=potionRows.find(x=>x.jid===p.jid&&x.item_id===chosen.item_id)
          if(row)row.quantity=Number(charged.quantity)
          autoHeal={id:chosen.item_id,name:chosen.name,heal:healed,
            remaining:Number(charged.quantity),preventive:preventiveLoteHeal}
        }else if(p.hp<=0){
          // Segunda chance, sem substituir cura tradicional. Apenas 1 uso por Raid.
          const revivesUsed=Number(p.raidRevivesUsed||0)
          if(revivesUsed<1){
            const revive=(await c.query(`
              SELECT quantity FROM inventories
              WHERE jid=$1 AND item_id='pocao_ressurreicao' AND quantity>0 FOR UPDATE
            `,[p.jid])).rows[0]
            if(revive){
              await c.query("UPDATE inventories SET quantity=quantity-1 WHERE jid=$1 AND item_id='pocao_ressurreicao'",[p.jid])
              p.raidRevivesUsed=revivesUsed+1
              p.hp=Math.max(1,Math.floor(Number(p.maxHp)*.30))
              autoRevive={id:'pocao_ressurreicao',name:'Poção da Ressurreição',hp:p.hp,maxHp:p.maxHp}
            }else p.alive=false
          }else p.alive=false
        }
      }
      let recordedHp=restoreVitalPersistentHp(p.hp,p.maxHp,p.heroPersistentMaxHp||p.maxHp);
      if(p.heroId){
        const settled=persistHeroHpDelta({
          previousPersistentHp:p.heroStoredHp,previousCombatHp:p.heroLastHp,
          currentCombatHp:p.hp,combatMaxHp:p.maxHp,persistentMaxHp:p.heroPersistentMaxHp,
          remainder:p.heroHpRemainder
        });
        const liveStoredHp=(await c.query('SELECT hp FROM stats WHERE jid=$1 FOR UPDATE',[p.jid])).rows[0]?.hp;
        const rebased=rebaseRaidHeroHp({trackedStoredHp:p.heroStoredHp,
          liveStoredHp,projectedStoredHp:settled.hp,storedMaxHp:p.heroPersistentMaxHp,
          combatMaxHp:p.maxHp});
        recordedHp=rebased.storedHp;
        if(rebased.externalDelta!==0)p.hp=rebased.combatHp;
        p.heroStoredHp=recordedHp;
        p.heroLastHp=p.hp;
        p.heroHpRemainder=settled.remainder;
      }
      await c.query('UPDATE stats SET hp=$1 WHERE jid=$2',[recordedHp,p.jid])
      events.push({type:'boss',jid:p.jid,name:p.name,damage:dmg,hp:p.hp,dodged:dodged||Boolean(passiveDefense.dodged),dodgeSource:dodged?'pet':passiveDefense.dodgeSource||null,critical:!passiveDefense.dodged&&bossCritical,autoHeal,autoRevive,autoPetHeal,petSkillHeal,petSwitch,fallenPetName,alive:p.alive,petDamage,petHp:p.pet?.hp??null,petMaxHp:p.pet?.maxHp??null,petName:p.pet?.name||null,petFainted})
    }

    const survivors=Object.values(s.players||{}).filter(p=>p.alive).length
    if(!survivors){
      s.status='failed';s.failReason='party_wipe';await saveGame(c,chat,gameType,s)
      return {failed:true,reason:'party_wipe',config:cfg,raidId:s.startedAt,round:s.round,hp:s.hp,maxHp:s.maxHp,events,missionSupport:missionSupport()}
    }
    await saveGame(c,chat,gameType,s)
    return {config:cfg,raidId:s.startedAt,round:s.round,hp:s.hp,maxHp:s.maxHp,survivors,special,specialName,events,missionSupport:missionSupport()}
  })
}

async function grantBossItem(c,jid,item,sourceKey=null){
  await c.query(`INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,1)
    ON CONFLICT(jid,item_id) DO UPDATE SET quantity=inventories.quantity+1`,[jid,item.id])
  // Vincula apenas equipamentos de prêmio semanal ao ganhador;
  // caixas, poções e materiais continuam utilizáveis/negociáveis.
  if(sourceKey){
    const metadata=(await c.query('SELECT category FROM items WHERE id=$1',[item.id])).rows[0]
    if(['weapon','armor','helmet','boots'].includes(metadata?.category)){
      await c.query(`
        INSERT INTO bound_inventory_items(jid,item_id,source_key,quantity)
        VALUES($1,$2,$3,1)
        ON CONFLICT(jid,item_id,source_key)
        DO UPDATE SET quantity=bound_inventory_items.quantity+1
      `,[jid,item.id,sourceKey])
    }
  }
  return item
}
const RECLASS_SCROLL_DROP=Object.freeze({
  id:'pergaminho_reclassificacao',
  name:'Pergaminho de Reclassificação',
  rarity:'Épico'
})
async function maybeGrantReclassScroll(c,jid,mode){
  const user=(await c.query('SELECT level FROM users WHERE jid=$1',[jid])).rows[0]
  if(Number(user?.level||1)<100) return null
  const chance=mode==='weekly'?.03:.01
  if(Math.random()>=chance) return null
  return grantBossItem(c,jid,RECLASS_SCROLL_DROP)
}
async function giveBossDrops(c,jid,position,extraChance=0,sourceKey=null,placement=null){
  const tier=placement||BOSS_PLACEMENT[position-1]||{cash:0,xp:0,box:null,bonusChance:.18,exclusiveChance:.02}
  const drops=[]
  // Top 5 recebe caixa garantida; demais continuam com 40% de chance de Caixa da Sorte.
  if(Number(tier.epicBoxes||0)>0){
    // Quantidade fixa por colocação: não depende de sorte e não multiplica o dinheiro.
    for(let n=0;n<Number(tier.epicBoxes);n++){
      drops.push(await grantBossItem(c,jid,{id:'caixa_epica',name:'Caixa Épica',rarity:'Épico'}))
    }
  }else if(Math.random()<.40){
    drops.push(await grantBossItem(c,jid,{id:'caixa_sorte',name:'Caixa da Sorte',rarity:'Comum'}))
  }
  const luck=Math.min(.08,Math.max(0,extraChance))
  if(Math.random()<tier.exclusiveChance+luck){
    const exclusive=Math.random()<.5
      ? {id:'armadura_golem',name:'Armadura do Golem Ancestral',rarity:'Lendário'}
      : {id:'martelo_golem',name:'Martelo do Golem Ancestral',rarity:'Lendário'}
    drops.push(await grantBossItem(c,jid,exclusive,sourceKey))
  }
  if(Math.random()<tier.bonusChance+luck){
    const total=BOSS_BONUS_DROPS.reduce((sum,d)=>sum+d.weight,0)
    let roll=Math.random()*total,chosen=BOSS_BONUS_DROPS[0]
    for(const item of BOSS_BONUS_DROPS){roll-=item.weight;if(roll<=0){chosen=item;break}}
    drops.push(await grantBossItem(c,jid,chosen,sourceKey))
  }
  return drops
}

// Todo Boss de evento é universal: um único HP/ranking/cooldown compartilhado entre todos os grupos.
// Isso impede o mesmo jogador de ganhar ataques extras só por estar em vários grupos.
const GLOBAL_BOSS_EVENT_CHAT='__alpha_global_boss_event__'
const v2SpecialBossAvailable=(s,now=Date.now())=>eclipseAvailable(s,now)||natalGuardianAvailable(s,now)||vharzunAvailable(s,now)
const specialBossAllowed=(s,chat,now=Date.now())=>s?.eventId===TEMP_BOSS_ID?tempBossAvailable(s,chat,now):(!rebootEconomyEnabled()||v2SpecialBossAvailable(s,now))
async function settleVharzunEvent(c,s,defeated,now=Date.now()){
 return settleVharzun(c,s,defeated,{credit,grantExp:grantExpInTransaction,save:(client,marker)=>saveGame(client,GLOBAL_BOSS_EVENT_CHAT,'boss_event',marker),now})
}
export async function tickVharzun(now=Date.now()){
 const schedule=vharzunSchedule()
 if(!rebootEconomyEnabled()||!schedule)return {status:'disabled'}
 if(now<schedule.start)return {status:'scheduled'}
 return tx(async c=>{
  const s=await loadGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event')
  const prior=(await c.query('SELECT value FROM trevo_settings WHERE key=$1',[VHARZUN_RESULT_KEY])).rows[0]?.value
  if(prior)return {status:'ended',result:prior}
  if(s?.eventId===VHARZUN.id){
   if(s.mode!=='event'||Number(s.endsAt)!==schedule.end)return {status:'blocked'}
   if(now>=schedule.end||Number(s.hp)===0)return {status:'ended',result:await settleVharzunEvent(c,s,Number(s.hp)===0,now)}
   return {status:'active'}
  }
  if(now>=schedule.end)return {status:'missed'}
  if(s?.active!==false&&s?.mode==='event'&&Number(s.hp)>0&&(!s.endsAt||Number(s.endsAt)>now))return {status:'blocked'}
  const items=await c.query('SELECT id FROM items WHERE id=ANY($1::text[])',[['caixa_epica','caixa_lendaria']])
  if(items.rowCount!==2)throw Error('Catálogo de recompensas de Vharzûn incompleto.')
  // Validate mining table availability before opening the event.
  await c.query('SELECT 1 FROM mining_pickaxes LIMIT 1')
  await saveGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event',vharzunState(schedule))
  return {status:'active'}
 })
}
async function settleGuardian(c,s,defeated,now=Date.now()){
 return settleNatalGuardian(c,s,defeated,{credit,grantExp:grantExpInTransaction,save:(client,marker)=>saveGame(client,GLOBAL_BOSS_EVENT_CHAT,'boss_event',marker),now})
}
export async function tickNatalGuardian(now=Date.now()){
 if(!rebootEconomyEnabled()||!natalGuardianRuntimeEnabled())return {status:'disabled'}
 if(now<NATAL_GUARDIAN.start)return {status:'scheduled'}
 return tx(async c=>{
  const s=await loadGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event')
  const prior=(await c.query('SELECT value FROM trevo_settings WHERE key=$1',[NATAL_GUARDIAN_RESULT_KEY])).rows[0]?.value
  if(prior)return {status:'ended',result:prior}
  if(s?.eventId===NATAL_GUARDIAN.id){
   if(s.mode!=='event')return {status:'blocked'}
   if(now>=NATAL_GUARDIAN.end||Number(s.hp)===0)return {status:'ended',result:await settleGuardian(c,s,Number(s.hp)===0,now)}
   return {status:'active'}
  }
  if(!natalGuardianWindow(now,{enabled:true}))return {status:'missed'}
  if(s?.active!==false&&s?.mode==='event'&&Number(s.hp)>0&&(!s.endsAt||Number(s.endsAt)>now))return {status:'blocked'}
  // Validate actual reward catalog before creating a live event.
  const items=await c.query('SELECT id FROM items WHERE id=ANY($1::text[])',[['caixa_epica','fragmento_universal_raid']])
  if(items.rowCount!==2)throw Error('Catálogo de recompensas do Guardião incompleto.')
  await saveGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event',natalGuardianState(now))
  return {status:'active'}
 })
}
async function settleEclipse(c,s,defeated,now=Date.now()){
 return settleEclipseRewards(c,s,defeated,{credit,grantExp:grantExpInTransaction,save:(client,marker)=>saveGame(client,GLOBAL_BOSS_EVENT_CHAT,'boss_event',marker),now})
}
export async function tickEclipseNoturno(now=Date.now()){
 if(!rebootEconomyEnabled()||!eclipseScheduled()||now<ECLIPSE.start)return {status:'scheduled'}
 return tx(async c=>{
 const s=await loadGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event')
 const result=(await c.query('SELECT value FROM trevo_settings WHERE key=$1',[ECLIPSE_RESULT_KEY])).rows[0]?.value
 if(result)return {status:'ended',result}
 if(s?.eventId===ECLIPSE.id){
 if(now>=ECLIPSE.end||Number(s.hp)<=0)return {status:'ended',result:await settleEclipse(c,s,Number(s.hp)<=0,now)}
 return {status:'active'}
 }
 if(now>=ECLIPSE.end)return {status:'missed'}
 if(s?.active!==false&&s?.mode==='event'&&Number(s.hp)>0&&(!s.endsAt||Number(s.endsAt)>now))return {status:'blocked'}
 const state={mode:'event',eventId:ECLIPSE.id,scheduleKey:ECLIPSE.id,active:true,origin:'scheduled',name:ECLIPSE.name,hp:ECLIPSE.hp,maxHp:ECLIPSE.hp,atk:ECLIPSE.atk,phase:1,startedAt:now,endsAt:ECLIPSE.end,participants:{}}
 await saveGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event',state)
 return {status:'active'}
 })
}



const CALCANHAR_ID='calcanhar_jp_20261016'
const CALCANHAR_START=Date.parse('2026-10-16T19:30:00-03:00')
const CALCANHAR_END=Date.parse('2026-10-16T21:30:00-03:00')
const CALCANHAR_HP=1000000
const CALCANHAR_KEY='calcanhar-jp-20261016-1930'
async function settleCalcanhar(c,state,defeated){
  const entries=Object.entries(state.participants||{})
    .map(([jid,p])=>({jid,name:p.name||'Jogador',damage:Math.max(0,Number(p.damage||0))}))
    .filter(p=>p.damage>0).sort((a,b)=>b.damage-a.damage)
  const total=entries.reduce((n,p)=>n+p.damage,0)||1
  const rewards=[]
  for(let i=0;i<entries.length;i++){
    const p=entries[i],position=i+1,share=p.damage/total
    const cash=Math.round((position===1?100000:position===2?65000:position===3?40000:20000)+80000*share)
    const exp=Math.round((position===1?3500:position===2?2500:position===3?1700:900)+2500*share)
    await credit(c,p.jid,cash,'boss_event_calcanhar_20261016')
    await grantExpInTransaction(c,p.jid,await halloweenPveXp(c,p.jid,exp),{chatJid:state.originChat||null})
    const drops=[]
    if(defeated&&position===1){
      drops.push(await grantBossItem(c,p.jid,{id:'bota_jp_aquiles',name:'Bota do JP — Passo da Lenda (+12 VEL / +2% CRIT)',rarity:'Lendário Exclusivo'},'calcanhar-jp:2026-10-16'))
    }
    // A insígnia é para TODOS os participantes, inclusive o campeão que recebeu a bota.
    const itemId='insignia_nem_cirurgia_derrubou_lenda'
    await c.query("INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,1) ON CONFLICT(jid,item_id) DO UPDATE SET quantity=GREATEST(inventories.quantity,1)",[p.jid,itemId])
    drops.push({id:itemId,name:'Insígnia Nem a Cirurgia Derrubou a Lenda (+1% dano Boss/Raid)',rarity:'Evento Único'})
    rewards.push({...p,position,share,cash,exp,petXp:0,petXpTeam:[],drops})
  }
  const marker={...state,active:false,mode:'event_completed',hp:defeated?0:state.hp,
    completedAt:Date.now(),participants:{},
    result:{bossName:state.name,maxHp:state.maxHp,defeated,rewards}}
  await saveGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event',marker)
  return {due:true,ended:true,won:defeated,rewards,result:marker.result}
}
export async function tickCalcanharBoss(now=Date.now()){
  if(now<CALCANHAR_START)return {due:false}
  return tx(async c=>{
    const current=await loadGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event')
    if(current?.eventId===CALCANHAR_ID){
      if(now>=CALCANHAR_END&&current.active!==false&&Number(current.hp)>0)return settleCalcanhar(c,current,false)
      // Reparo retroativo e silencioso do prêmio do campeão de 16/10.
      // Executa somente no resultado finalizado e é idempotente.
      if(current.mode==='event_completed'&&current.result?.defeated){
        const winner=(current.result.rewards||[]).find(p=>Number(p.position)===1)
        const itemId='insignia_nem_cirurgia_derrubou_lenda'
        if(winner?.jid&&!(winner.drops||[]).some(d=>d.id===itemId)){
          await c.query("INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,1) ON CONFLICT(jid,item_id) DO UPDATE SET quantity=GREATEST(inventories.quantity,1)",[winner.jid,itemId])
          winner.drops=[...(winner.drops||[]),{id:itemId,name:'Insígnia Nem a Cirurgia Derrubou a Lenda (+1% dano Boss/Raid)',rarity:'Evento Único'}]
          await saveGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event',current)
          console.log('[CALCANHAR JP] insignia do campeao reconciliada no inventario')
        }
      }
      return {due:true,already:true,active:current.active!==false&&Number(current.hp)>0,
        completed:current.mode==='event_completed',result:current.result}
    }
    if(now>=CALCANHAR_END)return {due:false,expired:true}
    // Nunca substituir o Boss de outro evento que tenha participantes.
    const activeOther=current&&current.active!==false&&Number(current.hp)>0&&(!current.endsAt||Number(current.endsAt)>now)
    const emptyFridayEclipse=activeOther&&current.eventId==='eclipse'&&current.scheduleKey==='2026-10-16'&&
      Object.keys(current.participants||{}).length===0
    if(activeOther&&!emptyFridayEclipse)return {due:true,blocked:true,blockingBoss:current.name}
    const state={mode:'event',eventId:CALCANHAR_ID,origin:'scheduled',active:true,
      scheduleKey:CALCANHAR_KEY,name:'Carrasco de Aquiles — Calcanhar do JP',
      hp:CALCANHAR_HP,maxHp:CALCANHAR_HP,baseHp:CALCANHAR_HP,atk:85,
      participants:{},startedAt:now,endsAt:CALCANHAR_END}
    await saveGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event',state)
    console.log('[CALCANHAR JP] iniciado',JSON.stringify({hp:state.hp,endsAt:state.endsAt}))
    return {due:true,spawned:true,...state}
  })
}

// Farm cooperativo de fragmentos: quatro fases, HP compartilhado, sem Boss duplicado.
function collabFarmState(phaseIndex,ledger,startedAt){
  const phase=COLLAB_FARM_PHASES[phaseIndex]
  return {mode:'event',eventId:COLLAB_FARM_ID,origin:'scheduled',scheduleKey:COLLAB_FARM_KEY,
    active:true,phaseIndex,phaseCount:COLLAB_FARM_PHASES.length,name:phase.name,
    hp:phase.hp,maxHp:phase.hp,baseHp:phase.hp,atk:phase.atk,
    participants:{},ledger:ledger||{},startedAt,endsAt:COLLAB_FARM_END}
}
export async function tickCollabFragmentFarm(now=Date.now()){
  if(classesOnlyRebootEnabled())return {due:false,disabled:true};
  if(now<COLLAB_FARM_START||now>COLLAB_FARM_END+120000)return {due:false}
  return tx(async c=>{
    const current=await loadGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event')
    if(current?.eventId===COLLAB_FARM_ID){
      if(now>=COLLAB_FARM_END&&current.active!==false){
        const ended={...current,mode:'event_completed',active:false,completedAt:now,outcome:'time_limit'}
        await saveGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event',ended)
        return {due:true,ended:true,phaseIndex:current.phaseIndex}
      }
      return {due:true,already:true,active:current.active!==false,hp:current.hp,phaseIndex:current.phaseIndex}
    }
    if(now>=COLLAB_FARM_END)return {due:false,expired:true}
    if(current&&current.active!==false&&Number(current.hp)>0&&(!current.endsAt||Number(current.endsAt)>now)){
      return {due:true,blocked:true,blockingBoss:current.name}
    }
    await c.query(
      "INSERT INTO items(id,name,description,category,price,rarity,sellable,stackable) VALUES($1,'Fragmento da Ascensão — 7 Pecados','Material para evoluir personagens e equipamentos da collab; não é essência para invocação.','special',0,'event',FALSE,TRUE) ON CONFLICT(id) DO UPDATE SET name=EXCLUDED.name,description=EXCLUDED.description,stackable=TRUE,sellable=FALSE",
      [COLLAB_FRAGMENT_ITEM]
    )
    const state=collabFarmState(0,{},now)
    await saveGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event',state)
    console.log('[COLLAB FRAGMENT FARM] spawned',JSON.stringify({phase:1,hp:state.maxHp,atk:state.atk}))
    return {due:true,spawned:true,...state}
  })
}
async function settleCollabFarmPhase(c,s){
  const phaseIndex=Number(s.phaseIndex||0)
  const ranked=Object.entries(s.participants||{})
    .map(([jid,p])=>({jid,name:p.name||'Jogador',damage:Math.max(0,Number(p.damage||0))}))
    .filter(p=>p.damage>0).sort((a,b)=>b.damage-a.damage)
  const ledger={...(s.ledger||{})},rewards=[]
  const total=ranked.reduce((a,p)=>a+p.damage,0)||1
  for(let i=0;i<ranked.length;i++){
    const p=ranked[i],eligible=collabEligibleForFragments(p.damage)
    const old=ledger[p.jid]||{name:p.name,phases:[]}
    ledger[p.jid]={...old,name:p.name,phases:[...new Set([...(old.phases||[]),phaseIndex+1])]}
    const drops=[]
    if(eligible){
      await c.query("INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,$3) ON CONFLICT(jid,item_id) DO UPDATE SET quantity=inventories.quantity+EXCLUDED.quantity",
        [p.jid,COLLAB_FRAGMENT_ITEM,COLLAB_FRAGMENTS_PER_PHASE])
      drops.push({id:COLLAB_FRAGMENT_ITEM,name:'Fragmento da Ascensão ×'+COLLAB_FRAGMENTS_PER_PHASE,rarity:'Collab'})
    }
    rewards.push({...p,position:i+1,share:p.damage/total,eligible,cash:0,exp:0,petXp:0,petXpTeam:[],drops})
  }
  const nextIndex=phaseIndex+1
  if(nextIndex>=COLLAB_FARM_PHASES.length){
    const ended={...s,active:false,mode:'event_completed',hp:0,participants:{},
      ledger,completedAt:Date.now(),outcome:'defeated',result:{bossName:s.name,maxHp:s.maxHp,rewards}}
    await saveGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event',ended)
    return {completed:true,rewards,phaseIndex}
  }
  const next=collabFarmState(nextIndex,ledger,s.startedAt)
  await saveGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event',next)
  return {completed:false,rewards,phaseIndex,next:{name:next.name,hp:next.hp,atk:next.atk,phaseIndex:nextIndex}}
}

const PECADOS_PHASES=PECADOS_BOSS_PHASES
// Reequilíbrio emergencial autorizado em 25/10 após quatro horas de combate.
// Só vale para as três fases finais de HOJE. 01/11 e fases já concluídas intactas.
// Restaura os HP/ATK base do domingo anterior e suspende o +35% por ingresso
// nas fases finais, sem apagar nenhum dano, ranking, ledger ou recompensa.
const PECADOS_2510_KEY='sete-pecados-collab-20261025'
const PECADOS_2510_BALANCE='20261025-finais-proporcionais-v1'
const PECADOS_2510_FINAL_PHASES=Object.freeze({
  5:Object.freeze({hp:140000,atk:90}),
  6:Object.freeze({hp:160000,atk:110}),
  7:Object.freeze({hp:200000,atk:135})
})
// 01/11 tem só duas horas: os 5,4M HP anteriores eram inviáveis.
// Equilibrar TODAS as oito fases sem aumentar HP por novos participantes.
// HP suficiente para 4+ pessoas alcançarem o mínimo de 10.000 dano por fase.
const PECADOS_0111_KEY='sete-pecados-collab-20261101'
const PECADOS_0111_BALANCE='20261101-two-hour-fixed-hp-v1'
const PECADOS_0111_PHASE_HPS=Object.freeze([180000,200000,220000,240000,250000,260000,270000,300000])
function pecadoPhaseForEdition(index,editionKey){
  const phase=PECADOS_PHASES[index]
  const override=editionKey===PECADOS_2510_KEY?PECADOS_2510_FINAL_PHASES[index]:
    editionKey===PECADOS_0111_KEY?{hp:PECADOS_0111_PHASE_HPS[index]}:null
  return override?{...phase,...override}:phase
}
const PECADOS_MIN_DAMAGE=PECADOS_MIN_BOSS_DAMAGE
const PECADOS_RELIC='insignia_sete_pecados'
const PECADOS_TITLE='titulo_conquistador_pecados'
function pecadosPhaseState(index,ledger,startedAt,edition){
  const phase=pecadoPhaseForEdition(index,edition.key)
  return {mode:'event',eventId:'sete_pecados',origin:'scheduled',scheduleKey:edition.key,
    active:true,phaseIndex:index,phaseCount:PECADOS_PHASES.length,name:phase.name,
    hp:phase.hp,maxHp:phase.hp,baseHp:phase.hp,atk:phase.atk,
    participants:{},ledger:ledger||{},startedAt,endsAt:edition.end,
    ...(edition.key===PECADOS_2510_KEY&&index>=5?{balanceVersion:PECADOS_2510_BALANCE}:{}),
    ...(edition.key===PECADOS_0111_KEY?{balanceVersion:PECADOS_0111_BALANCE}:{})}
}
export async function tickSetePecados(now=Date.now()){
  if(classesOnlyRebootEnabled())return {due:false,disabled:true};
  const edition=PECADOS_EDITIONS.find(e=>now>=e.start&&now<=e.end+120000)
  if(!edition)return {due:false}
  return tx(async c=>{
    const s=await loadGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event')
    if(s?.scheduleKey===edition.key){
      // Migração segura do evento AO VIVO de 01/11: conserva TODO dano causado,
      // participantes, ranking por fase, ledger de essências e prazo original.
      // Só recalcula HP restante da fase ativa, uma única vez.
      if(s.active!==false&&now<edition.end&&s.eventId==='sete_pecados'&&
        edition.key===PECADOS_0111_KEY&&s.balanceVersion!==PECADOS_0111_BALANCE){
        const index=Math.max(0,Math.min(PECADOS_PHASES.length-1,Number(s.phaseIndex)||0))
        const target=pecadoPhaseForEdition(index,edition.key)
        const previousHp=Math.max(0,Number(s.hp)||0)
        const previousMax=Math.max(previousHp,Number(s.maxHp)||0)
        const dealt=Math.max(0,previousMax-previousHp)
        const remaining=Math.max(1,target.hp-dealt)
        const newMax=Math.max(target.hp,dealt+remaining)
        const adjusted={...s,hp:remaining,maxHp:newMax,baseHp:target.hp,
          endsAt:edition.end,balanceVersion:PECADOS_0111_BALANCE,
          balanceAudit:{at:now,oldHp:previousHp,oldMaxHp:previousMax,
            damagePreserved:dealt,stage:index,reason:'two_hour_fixed_hp'}}
        await saveGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event',adjusted)
        console.log('[SETE PECADOS] reequilibrio 01/11 aplicado',
          JSON.stringify({phase:index,oldMaxHp:previousMax,newMaxHp:newMax,damagePreserved:dealt,remaining,participants:Object.keys(s.participants||{}).length}))
        return {due:true,rebalanced:true,active:true,phaseIndex:index,hp:remaining,
          maxHp:newMax,balanceVersion:PECADOS_0111_BALANCE}
      }
      // Recalcular somente a fase ATIVA (Ira, Soberba ou Azazel) UMA VEZ.
      // A diferença entre maxHp e hp é o dano total já registrado, incluindo
      // aumentos anteriores de HP. Nunca recriar participantes nem ledger.
      if(s.active!==false&&now<edition.end&&s.eventId==='sete_pecados'&&
         edition.key===PECADOS_2510_KEY&&Number(s.phaseIndex)>=5&&
         Number(s.phaseIndex)<=7&&s.balanceVersion!==PECADOS_2510_BALANCE){
        const target=pecadoPhaseForEdition(Number(s.phaseIndex),edition.key)
        const originalHp=Math.max(0,Number(s.hp)||0)
        const originalMax=Math.max(originalHp,Number(s.maxHp)||0)
        const damageAlreadyDone=Math.max(0,originalMax-originalHp)
        const remaining=Math.max(1,Math.min(originalHp,Number(target.hp)-damageAlreadyDone))
        // Não apagar dano histórico mesmo se ele superar o novo HP base:
        // restará 1 HP para o próximo golpe legítimo finalizar e premiar.
        const newMax=Math.max(Number(target.hp),damageAlreadyDone+remaining)
        const adjusted={...s,hp:remaining,maxHp:newMax,baseHp:target.hp,atk:target.atk,
          balanceVersion:PECADOS_2510_BALANCE,
          balanceAudit:{at:now,oldHp:originalHp,oldMaxHp:originalMax,
            oldAtk:Number(s.atk),damagePreserved:damageAlreadyDone}}
        await saveGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event',adjusted)
        console.log('[SETE PECADOS] rebalance 25/10 aplicado',
          JSON.stringify({phase:s.phaseIndex,oldHp:originalHp,newHp:remaining,
            oldMaxHp:originalMax,newMaxHp:newMax,damagePreserved:damageAlreadyDone,
            oldAtk:s.atk,newAtk:target.atk,endsAt:s.endsAt}))
        return {due:true,rebalanced:true,active:true,phaseIndex:s.phaseIndex,
          hp:remaining,maxHp:newMax}
      }
      // 25/10: o evento foi encerrado pelo prazo antigo das 20h.
      // Reabrir SOMENTE esse encerramento por tempo, mantendo fase, HP,
      // participantes, ledger de dano e recompensas já contabilizadas.
      if(s.active===false&&s.outcome==='time_limit'&&now<edition.end){
        const resumed={...s,active:true,mode:'event',endsAt:edition.end,revivedAt:now}
        delete resumed.completedAt
        delete resumed.outcome
        await saveGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event',resumed)
        console.log('[SETE PECADOS] prazo corrigido; evento reaberto',JSON.stringify({phase:resumed.phaseIndex,hp:resumed.hp,endsAt:resumed.endsAt}))
        return {due:true,resumed:true,active:true,phaseIndex:resumed.phaseIndex}
      }
      if(s.active!==false&&now>=edition.end){
        const ended={...s,active:false,mode:'event_completed',completedAt:now,outcome:'time_limit'}
        await saveGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event',ended)
        console.log('[SETE PECADOS] ended on time',JSON.stringify({phase:s.phaseIndex,hp:s.hp}))
        return {due:true,ended:true,phaseIndex:s.phaseIndex}
      }
      if(s.active!==false&&now<edition.end&&Number(s.endsAt||0)!==edition.end){
        await saveGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event',{...s,endsAt:edition.end})
        return {due:true,already:true,active:true,extended:true,phaseIndex:s.phaseIndex}
      }
      return {due:true,already:true,active:s.active!==false,phaseIndex:s.phaseIndex}
    }
    if(now>=edition.end)return {due:false,missed:true}
    if(s&&s.active!==false&&Number(s.hp)>0&&(!s.endsAt||Number(s.endsAt)>now)){
      console.warn('[SETE PECADOS] existing global boss blocks spawn',s.name)
      return {due:true,blocked:true,blockingBoss:s.name}
    }
    const state=pecadosPhaseState(0,{},now,edition)
    await saveGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event',state)
    console.log('[SETE PECADOS] started',JSON.stringify({phase:0,at:now,endsAt:edition.end}))
    return {due:true,spawned:true,...state}
  })
}
async function settlePecadoPhase(c,s,chat){
  const phaseIndex=Number(s.phaseIndex||0),phase=PECADOS_PHASES[phaseIndex]
  const participants=Object.entries(s.participants||{})
    .map(([jid,p])=>({jid,name:p.name||'Jogador',damage:Math.max(0,Number(p.damage||0))}))
    .filter(p=>p.damage>0).sort((a,b)=>b.damage-a.damage)
  const ledger={...(s.ledger||{})},rewards=[]
  for(let i=0;i<participants.length;i++){
    const p=participants[i]
    const eligible=p.damage>=PECADOS_MIN_DAMAGE
    const cash=eligible?Number(phase.cash[i]||0):0
    const exp=eligible?Math.round(250+Math.min(3000,p.damage/75)):0
    const drops=[]
    const old=ledger[p.jid]||{name:p.name,phases:{}}
    old.name=p.name
    old.phases={...(old.phases||{}),[phase.id]:p.damage}
    ledger[p.jid]=old
    if(eligible){
      if(cash)await credit(c,p.jid,cash,'boss_event_sete_pecados')
      if(exp)await grantExpInTransaction(c,p.jid,await halloweenPveXp(c,p.jid,exp),{chatJid:chat})
    }
    if(eligible&&phaseIndex<PECADOS_ESSENCES.length){
      const itemId=PECADOS_ESSENCES[phaseIndex]
      // A partir de 25/10 toda repetição acumula essência; nunca converte em dinheiro.
      await c.query("INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,$3) ON CONFLICT(jid,item_id) DO UPDATE SET quantity=inventories.quantity+EXCLUDED.quantity",[p.jid,itemId,PECADOS_ESSENCES_PER_PHASE])
      drops.push({id:itemId,name:'Essência de '+phase.name+' ×'+PECADOS_ESSENCES_PER_PHASE,rarity:'Evento'})

    }
    if(eligible&&phaseIndex===PECADOS_ESSENCES.length){
      const boxQty=Number(phase.boxes?.[i]||0)
      if(boxQty){
        await c.query("INSERT INTO inventories(jid,item_id,quantity) VALUES($1,'caixa_epica',$2) ON CONFLICT(jid,item_id) DO UPDATE SET quantity=inventories.quantity+EXCLUDED.quantity",[p.jid,boxQty])
        drops.push({id:'caixa_epica',name:'Caixa Épica ×'+boxQty,rarity:'Épico'})
      }
      const full=PECADOS_PHASES.every(x=>Number(old.phases[x.id]||0)>=PECADOS_MIN_DAMAGE)
      if(full){
        // O bônus de essências depende da edição. Em 25/10 não há bônus:
        // sete Pecados × duas essências = 14, equivalentes a dois baús.
        // A insígnia e o título de conclusão seguem independentes.
        const extraEssences=pecadosEditionCompletionBonus(s.scheduleKey)
        if(extraEssences>0){
          await c.query("INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,$3) ON CONFLICT(jid,item_id) DO UPDATE SET quantity=inventories.quantity+EXCLUDED.quantity",[p.jid,PECADOS_ESSENCES[0],extraEssences])
          drops.push({id:'bonus_conclusao_pecados',name:'🩸 Oito Bosses concluídos: +'+extraEssences+' essências extras',rarity:'Evento'})
        }
        const oldRelic=(await c.query('SELECT quantity FROM inventories WHERE jid=$1 AND item_id=$2',[p.jid,PECADOS_RELIC])).rows[0]
        if(Number(oldRelic?.quantity||0)<1){
          await c.query("INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,1) ON CONFLICT(jid,item_id) DO UPDATE SET quantity=GREATEST(inventories.quantity,1)",[p.jid,PECADOS_RELIC])
          drops.push({id:PECADOS_RELIC,name:'⚜️ Insígnia dos Sete Pecados (+2% Boss/Raid, +1pp CRIT)',rarity:'Evento Único'})
        }
        // Insígnia existente permanece única; o bônus de 7 essências acima
        // já recompensa igualmente quem a possui e quem a ganha hoje.
        const oldTitle=(await c.query('SELECT quantity FROM inventories WHERE jid=$1 AND item_id=$2',[p.jid,PECADOS_TITLE])).rows[0]
        if(Number(oldTitle?.quantity||0)<1){
          await c.query("INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,1) ON CONFLICT(jid,item_id) DO UPDATE SET quantity=GREATEST(inventories.quantity,1)",[p.jid,PECADOS_TITLE])
          await c.query("INSERT INTO inventories(jid,item_id,quantity) VALUES($1,'caixa_epica',3) ON CONFLICT(jid,item_id) DO UPDATE SET quantity=inventories.quantity+3",[p.jid])
          await c.query("INSERT INTO inventories(jid,item_id,quantity) VALUES($1,'caixa_lendaria',1) ON CONFLICT(jid,item_id) DO UPDATE SET quantity=inventories.quantity+1",[p.jid])
          drops.push({id:PECADOS_TITLE,name:'Título Conquistador dos Pecados + 3 Caixas Épicas + 1 Caixa Lendária',rarity:'Evento Único'})
        }
      }
    }
    rewards.push({...p,position:i+1,share:p.damage/(participants.reduce((n,x)=>n+x.damage,0)||1),cash,exp,petXp:0,petXpTeam:[],drops,eligible})
  }
  const nextIndex=phaseIndex+1
  if(nextIndex>=PECADOS_PHASES.length){
    const end={...s,active:false,mode:'event_completed',hp:0,participants:{},
      ledger,completedAt:Date.now(),outcome:'defeated',
      result:{bossName:s.name,maxHp:s.maxHp,rewards}}
    await saveGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event',end)
    console.log('[SETE PECADOS] completed',JSON.stringify({phase:phaseIndex,players:rewards.length}))
    return {completed:true,rewards,phaseIndex,phaseName:phase.name}
  }
  const next=pecadosPhaseState(nextIndex,ledger,s.startedAt,{key:s.scheduleKey,end:s.endsAt})
  await saveGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event',next)
  console.log('[SETE PECADOS] next phase',JSON.stringify({defeated:phaseIndex,next:nextIndex,rewards:rewards.length}))
  return {completed:false,rewards,phaseIndex,phaseName:phase.name,next:{name:next.name,hp:next.hp,atk:next.atk,phaseIndex:nextIndex}}
}


// Invasão dos Titãs: três fases, HP fixo e um pagamento somente no encerramento.
async function finishTitanInvasion(c,state,defeated){
 const ledger=rollupTitanDamage(state)
 const ranked=rankTitanPlayers(ledger),rewards=[]
 for(const player of ranked){
  const {cash,exp}=titanRewards(player.rank),drops=[]
  if(cash)await credit(c,player.jid,cash,'boss_event_titas_20261017')
  if(exp)await grantExpInTransaction(c,player.jid,exp,{chatJid:GLOBAL_BOSS_EVENT_CHAT})
  if(defeated&&player.phases.length===TITAN_PHASES.length){
    await c.query("INSERT INTO inventories(jid,item_id,quantity) VALUES($1,'insignia_matador_titas',1) ON CONFLICT(jid,item_id) DO UPDATE SET quantity=GREATEST(inventories.quantity,1)",[player.jid])
    drops.push({id:'insignia_matador_titas',name:'Insígnia Matador de Titãs (+1% Boss/Raid)',rarity:'Evento Único'})
  }
  rewards.push({...player,position:player.rank||ranked.length+1,cash,exp,petXp:0,petXpTeam:[],drops,eligible:player.rank>0})
 }
 const ended={...state,active:false,mode:'event_completed',participants:{},ledger,
  completedAt:Date.now(),outcome:defeated?'defeated':'time_limit',
  result:{bossName:state.name,maxHp:state.maxHp,defeated,rewards}}
 await saveGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event',ended)
 return {ended:true,completed:defeated,rewards}
}
export async function tickTitanInvasion(now=Date.now()){
 if(now<TITAN_START)return {due:false}
 return tx(async c=>{
  const state=await loadGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event')
  if(state?.scheduleKey===TITAN_EVENT_KEY){
    if(now>=TITAN_END&&state.active!==false)return {due:true,...await finishTitanInvasion(c,state,false)}
    return {due:true,already:true,active:state.active!==false,phaseIndex:state.phaseIndex,result:state.result||null,completedAt:state.completedAt||null}
  }
  if(now>=TITAN_END)return {due:false,missed:true}
  if(state&&state.active!==false&&Number(state.hp)>0&&(!state.endsAt||Number(state.endsAt)>now))
    return {due:true,blocked:true,blockingBoss:state.name}
  const next=createTitanState(0,{},now)
  await saveGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event',next)
  return {due:true,spawned:true,...next}
 })
}
async function defeatTitanPhase(c,state){
 const index=Number(state.phaseIndex||0)
 if(index===TITAN_PHASES.length-1)return {...await finishTitanInvasion(c,state,true),next:null}
 const next=createTitanState(index+1,rollupTitanDamage(state),state.startedAt)
 await saveGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event',next)
 return {completed:false,rewards:[],next:{name:next.name,hp:next.hp,atk:next.atk,phaseIndex:next.phaseIndex}}
}

const RUPTURA_INICIO=Date.parse('2026-10-09T20:00:00-03:00')
const RUPTURA_FIM=Date.parse('2026-10-09T21:00:00-03:00')
const RUPTURA_ID='ruptura-estelar-2026-10-09'
export async function iniciarRupturaEstelar(chat,now=new Date()){
  const t=now.getTime()
  if(t<RUPTURA_INICIO||t>=RUPTURA_FIM) return {due:false}
  return tx(async c=>{
    const current=await loadGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event')
    if(current?.scheduleKey===RUPTURA_ID) return {due:true,already:current.active!==false&&Number(current.hp)>0,...current}
    if(current&&current.active!==false&&Number(current.hp)>0&&(!current.endsAt||Number(current.endsAt)>t))
      return {due:true,blocked:true,blockingBoss:current.name}
    const maxHp=480000
    const state={mode:'event',eventId:'ruptura_estelar',active:true,origin:'scheduled',scheduleKey:RUPTURA_ID,
      name:'Nharok, o Devorador de Mundos',hp:maxHp,maxHp,atk:28,phase:1,participants:{},startedAt:t,endsAt:RUPTURA_FIM}
    await saveGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event',state)
    return {due:true,spawned:true,...state}
  })
}
async function premiarRupturaEstelar(c,s,chat,outcome){
  const entries=Object.entries(s.participants||{}).map(([jid,v])=>({
    jid,name:v.name||'Jogador',damage:Math.max(0,Number(v.damage||0)),
    attacks:Number(v.attacks||0),phases:Array.isArray(v.phases)?v.phases:[]
  })).filter(p=>p.damage>0).sort((a,b)=>b.damage-a.damage)
  const total=entries.reduce((n,p)=>n+p.damage,0)||1
  const rewards=[]
  for(let i=0;i<entries.length;i++){
    const p=entries[i],position=i+1,share=p.damage/total
    const pet=(await c.query('SELECT species,name,level FROM pets WHERE jid=$1',[p.jid])).rows[0]||null
    const bonus=petBossBonus(pet)
    const positionXp=[900,600,350,200,100][i]||50
    const baseExp=Math.floor((900+6000*share+positionXp)*(1+bonus.xp))
    const xp=baseExp*2
    const cash=Math.round(3000+12000*share)
    await credit(c,p.jid,cash,'boss_event_ruptura')
    await grantExpInTransaction(c,p.jid,await halloweenPveXp(c,p.jid,xp),{chatJid:chat})
    const petXp=pet?Math.round((200+1200*share+(i===0?300:i===1?150:0))*1.5):0
    const petXpTeam=pet?await grantTeamPetXp(c,p.jid,petXp):[]
    const drops=[]
    const epicBoxes=position===1?20:position===2?5:position===3?3:0
    if(epicBoxes>0){
      await c.query("INSERT INTO inventories(jid,item_id,quantity) VALUES($1,'caixa_epica',$2) ON CONFLICT(jid,item_id) DO UPDATE SET quantity=inventories.quantity+EXCLUDED.quantity",[p.jid,epicBoxes])
      drops.push({id:'caixa_epica',name:'Caixa Épica ×'+epicBoxes,rarity:'Épico'})
    }
    const relicId='insignia_guardiao_ruptura'
    const hasRelic=(await c.query('SELECT quantity FROM inventories WHERE jid=$1 AND item_id=$2',[p.jid,relicId])).rows[0]
    const relicChance=position<=3?1:(p.attacks>=10?.15:0)
    if(Number(hasRelic?.quantity||0)<1&&Math.random()<relicChance){
      await c.query('INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,1) ON CONFLICT(jid,item_id) DO UPDATE SET quantity=GREATEST(inventories.quantity,1)',[p.jid,relicId])
      drops.push({id:relicId,name:'Insígnia Guardião da Ruptura',rarity:'Evento Único'})
    }
    const phases=new Set(p.phases.map(Number))
    const missionXP=outcome==='defeated'&&p.attacks>=10&&phases.size>=2&&phases.has(3)?500:0
    if(missionXP){
      await grantExpInTransaction(c,p.jid,await halloweenPveXp(c,p.jid,missionXP),{chatJid:chat})
      drops.push({id:'desafio_ruptura',name:'Missões concluídas: +500 EXP',rarity:'Especial'})
    }
    rewards.push({...p,position,share,cash,exp:xp+missionXP,petXp,petXpTeam,drops})
  }
  const marker={...s,mode:'event_completed',active:false,hp:0,participants:{},completedAt:Date.now(),
    outcome,rankings:rewards.map(p=>({position:p.position,name:p.name,damage:p.damage})),scheduleKey:RUPTURA_ID}
  await saveGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event',marker)
  return {rewards,marker}
}
export async function encerrarRupturaEstelar(chat,now=new Date()){
  if(now.getTime()<RUPTURA_FIM) return {due:false}
  return tx(async c=>{
    const s=await loadGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event')
    if(s?.scheduleKey!==RUPTURA_ID) return {due:false}
    if(s.active===false||s.mode==='event_completed') return {due:true,alreadyEnded:true,...s}
    const result=await premiarRupturaEstelar(c,s,chat,'time_limit')
    return {due:true,ended:true,...result.marker,rewards:result.rewards}
  })
}

const SIEGE_EVENT_START=Date.parse('2026-10-04T18:00:00-03:00')
const SIEGE_EVENT_END=Date.parse('2026-10-04T20:10:00-03:00')
const SIEGE_EVENT_KEY='cerco-colosso-2026-10-04'

async function createSiegeBossEventState(c,chat){
  const maxHp=170000+Math.floor(Math.random()*30001)
  const state={
    mode:'event',eventId:'cerco_colosso',active:true,origin:'scheduled',
    scheduleKey:SIEGE_EVENT_KEY,name:'Colosso do Cerco',
    hp:maxHp,maxHp,atk:26,participants:{},startedAt:Date.now(),endsAt:SIEGE_EVENT_END
  }
  await saveGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event',state)
  return state
}

export async function autoStartSiegeBossEvent(chat,now=new Date()){
  const ts=now.getTime()
  return tx(async c=>{
    const current=await loadGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event')
    if(ts>=SIEGE_EVENT_END){
      if(current?.eventId==='cerco_colosso'&&current.active!==false&&Number(current.hp)>0){
        current.active=false;current.mode='event_stopped';current.stoppedAt=Date.now()
        await saveGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event',current)
        return {due:false,ended:true,stopped:true,...current}
      }
      return {due:false,ended:true}
    }
    if(ts<SIEGE_EVENT_START) return {due:false}

    // Recuperação única do Cerco de 04/10: a versão antiga encerrou às 20:00
    // antes da extensão entrar em produção. Reabre o mesmo estado, preservando
    // participantes/dano/recompensas, somente até o novo fim às 20:10.
    if(
      current?.eventId==='cerco_colosso' &&
      current.mode==='event_stopped' &&
      Number(current.hp)>0 &&
      current.scheduleKey===SIEGE_EVENT_KEY
    ){
      current.active=true
      current.mode='event'
      current.endsAt=SIEGE_EVENT_END
      current.reopenedAfterExtension=true
      delete current.stoppedAt
      if(Number(current.hp)>5000) current.hp=5000
      await saveGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event',current)
      return {due:true,reopened:true,...current}
    }

    if(current&&current.active!==false&&Number(current.hp)>0){
      if(current.eventId==='cerco_colosso'){
        if(Number(current.hp)>5000){
          current.hp=5000
          current.manualHpAdjustment='2026-10-04:set-to-5000'
          await saveGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event',current)
        }
        return {due:true,already:true,...current}
      }
      return {due:true,blocked:true}
    }
    if(current?.scheduleKey===SIEGE_EVENT_KEY) return {due:true,alreadyRun:true,...current}
    const state=await createSiegeBossEventState(c,chat)
    return {due:true,spawned:true,...state}
  })
}

// Boss global de 01h: top 3 recebe valor FIXO, mesmo quando o tempo termina.
const INICIO_MADRUGADA_ID='inicio_madrugada_20261010_0100'
const INICIO_MADRUGADA_START=Date.parse('2026-10-10T01:00:00-03:00')
const INICIO_MADRUGADA_END=Date.parse('2026-10-10T01:30:00-03:00')
const INICIO_MADRUGADA_PRIZES=[1000000,500000,200000]
const INICIO_MADRUGADA_MIN_DAMAGE=1000

async function settleInicioMadrugada(c,s,defeated){
  const ranked=Object.entries(s.participants||{}).map(([jid,p])=>({
    jid,name:p.name||'Jogador',damage:Math.max(0,Number(p.damage||0))
  })).filter(p=>p.damage>=INICIO_MADRUGADA_MIN_DAMAGE).sort((a,b)=>b.damage-a.damage)
  const rewards=[]
  for(let i=0;i<ranked.length;i++){
    const p=ranked[i],cash=INICIO_MADRUGADA_PRIZES[i]||0
    // Não pagar dinheiro fora do Top 3; não conceder EXP ao personagem.
    if(cash)await credit(c,p.jid,cash,'boss_event_inicio_madrugada_20261010')
    const petXp=Math.round(220+Math.min(1600,p.damage/80))
    const petXpTeam=await grantTeamPetXp(c,p.jid,petXp)
    rewards.push({...p,position:i+1,cash,exp:0,petXp,petXpTeam,drops:[]})
  }
  const marker={...s,mode:defeated?'event_completed':'event_stopped',active:false,
    hp:defeated?0:Number(s.hp||0),completedAt:Date.now(),participants:{},
    result:{bossName:s.name,maxHp:s.maxHp,defeated,rewards}}
  await saveGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event',marker)
  return {due:true,ended:true,stopped:!defeated,...marker,rewards}
}

export async function autoStartInicioMadrugada(chat,now=new Date()){
  const ts=now.getTime()
  if(ts<INICIO_MADRUGADA_START)return {due:false}
  return tx(async c=>{
    const current=await loadGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event')
    if(ts>=INICIO_MADRUGADA_END){
      if(current?.eventId===INICIO_MADRUGADA_ID&&current.active!==false&&Number(current.hp)>0)
        return settleInicioMadrugada(c,current,false)
      return {due:false,ended:true}
    }
    if(current?.eventId===INICIO_MADRUGADA_ID)return {due:true,alreadyRun:true}
    if(current&&current.active!==false&&Number(current.hp)>0&&(!current.endsAt||Number(current.endsAt)>ts))
      return {due:true,blocked:true,boss:current.name}
    const maxHp=90000
    const state={mode:'event',eventId:INICIO_MADRUGADA_ID,active:true,origin:'scheduled',
      scheduleKey:INICIO_MADRUGADA_ID,name:'Vigia do Primeiro Breu',hp:maxHp,maxHp,atk:120,
      participants:{},startedAt:ts,endsAt:INICIO_MADRUGADA_END,
      minDamage:INICIO_MADRUGADA_MIN_DAMAGE}
    await saveGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event',state)
    return {due:true,spawned:true,...state}
  })
}



const CAM_START=Date.parse('2026-10-10T23:15:00-03:00'),CAM_END=Date.parse('2026-10-10T23:45:00-03:00'),CAM_ID='camaleao_20261010'
async function finishCam(c,state,beaten){
 const ranking=Object.entries(state.participants||{}).map(([jid,v])=>({jid,name:v.name||'Jogador',damage:Number(v.damage||0)})).filter(x=>x.damage>0).sort((a,b)=>b.damage-a.damage)
 const eligible=ranking.filter(x=>x.damage>0),win=beaten,total=ranking.reduce((a,p)=>a+p.damage,0)||1,rewards=[]
 for(const p of ranking){
   const cash=Math.round(1000+18000*p.damage/total),exp=Math.round(150+2400*p.damage/total),drops=[]
   await credit(c,p.jid,cash,'boss_camaleao');await grantExpInTransaction(c,p.jid,await halloweenPveXp(c,p.jid,exp))
   if(win&&p.jid===eligible[0].jid){
     const got=await c.query("INSERT INTO pet_collection(jid,species,name,level,xp,hunger,hygiene,energy,power,hp,max_hp,active) VALUES($1,'camaleao_lendario','🦎 Camaleão Lendário',1,0,100,100,100,145,145,145,FALSE) RETURNING id",[p.jid])
     drops.push({id:'camaleao_lendario',name:'🦎 Camaleão Lendário #'+got.rows[0].id,rarity:'Lendário'})
   }
   rewards.push({...p,position:rewards.length+1,cash,exp,petXp:0,petXpTeam:[],drops})
 }
 const end={...state,active:false,mode:'event_completed',participants:{},result:{bossName:state.name,maxHp:state.maxHp,defeated:win,rewards}}
 await saveGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event',end)
 return {ended:true,won:win,rewards}
}
export async function autoStartCamEvent(now=new Date()){
 const ts=now.getTime();if(ts<CAM_START)return {due:false}
 return tx(async c=>{
  const old=await loadGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event')
  if(old?.eventId===CAM_ID&&Number(old.startedAt||0)>=CAM_START){if(ts>=CAM_END&&old.active!==false)return finishCam(c,old,false);return {due:true}}
  if(ts>=CAM_END)return {due:false,expired:true}
  if(old?.eventId!==CAM_ID&&old?.active!==false&&Number(old?.hp)>0&&(!old.endsAt||Number(old.endsAt)>ts))return {due:true,blocked:true}
  const state={mode:'event',eventId:CAM_ID,scheduleKey:CAM_ID,origin:'scheduled',active:true,name:'Quimera Cromática',hp:1300000,maxHp:1300000,atk:220,participants:{},startedAt:ts,endsAt:CAM_END}
  await saveGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event',state);return {due:true,spawned:true}
 })
}

const AURORA_START=Date.parse('2026-10-11T07:00:00-03:00')
const AURORA_END=Date.parse('2026-10-11T07:45:00-03:00')
const AURORA_KEY='guardiao-aurora-2026-10-11-0700'
const AURORA_ID='aurora_20261011'
const AURORA_MIN_DAMAGE=20000
async function settleAurora(c,s,defeated){
  const entries=Object.entries(s.participants||{}).map(([jid,p])=>({jid,name:p.name||'Jogador',damage:Number(p.damage||0)})).filter(p=>p.damage>0).sort((a,b)=>b.damage-a.damage)
  const total=entries.reduce((n,p)=>n+p.damage,0)||1
  let eligibleRank=0
  const rewards=[]
  for(const p of entries){
    const share=p.damage/total
    const cash=Math.round(2500+45000*share)
    const exp=Math.round(350+4800*share)
    await credit(c,p.jid,cash,'boss_event_aurora_20261011')
    await grantExpInTransaction(c,p.jid,await halloweenPveXp(c,p.jid,exp))
    const drops=[]
    if(p.damage>=AURORA_MIN_DAMAGE && eligibleRank<3){
      eligibleRank++
      drops.push(await grantBossItem(c,p.jid,{id:'elmo_aurora',name:'Elmo da Aurora (+40 DEF / +100 HP)',rarity:'Épico'}))
    }
    rewards.push({...p,position:rewards.length+1,cash,exp,petXp:0,petXpTeam:[],drops,eligible:p.damage>=AURORA_MIN_DAMAGE})
  }
  const marker={...s,active:false,mode:'event_completed',hp:defeated?0:s.hp,completedAt:Date.now(),participants:{},result:{bossName:s.name,maxHp:s.maxHp,defeated,rewards}}
  await saveGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event',marker)
  return {due:true,ended:true,stopped:!defeated,rewards,result:marker.result}
}
export async function autoStartAuroraBossEvent(chat,now=new Date()){
  const ts=now.getTime()
  if(ts<AURORA_START)return {due:false}
  return tx(async c=>{
    const current=await loadGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event')
    if(current?.eventId===AURORA_ID){
      if(ts>=AURORA_END&&current.active!==false&&Number(current.hp)>0)return settleAurora(c,current,false)
      return {due:true,alreadyRun:true,completed:current.active===false}
    }
    if(ts>=AURORA_END)return {due:false,expired:true}
    if(current&&current.active!==false&&Number(current.hp)>0&&(!current.endsAt||Number(current.endsAt)>ts))
      return {due:true,blocked:true,blockingBoss:current.name}
    const state={mode:'event',eventId:AURORA_ID,active:true,origin:'scheduled',scheduleKey:AURORA_KEY,name:'Guardião da Aurora',hp:180000,maxHp:180000,atk:35,participants:{},startedAt:ts,endsAt:AURORA_END,minDamage:AURORA_MIN_DAMAGE}
    await saveGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event',state)
    return {due:true,spawned:true,...state}
  })
}

const NIGHT_EVENT_START=Date.parse('2026-10-10T04:04:00-03:00')
const NIGHT_EVENT_END=Date.parse('2026-10-10T04:34:00-03:00')
const NIGHT_EVENT_KEY='madrugada-maldita-2026-10-10-0404'
const NIGHT_EVENT_ID='night_0404_20261010'
const NIGHT_EVENT_MIN_DAMAGE=25000

async function createNightBossEventState(c,chat){
  const maxHp=350000
  const state={mode:'event',eventId:NIGHT_EVENT_ID,active:true,origin:'scheduled',scheduleKey:NIGHT_EVENT_KEY,name:'Madrugada Maldita',hp:maxHp,maxHp,atk:24,participants:{},startedAt:Date.now(),endsAt:NIGHT_EVENT_END,minDamage:NIGHT_EVENT_MIN_DAMAGE}
  await saveGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event',state)
  return state
}

// Finalização transacional: se o boss resistir, apenas moedas e XP proporcionais;
// nenhuma bota nem morcego poderá ser entregue.
async function settleUnbeatenNightBoss(c,state){
  const entries=Object.entries(state.participants||{}).map(([jid,p])=>({jid,name:p.name||'Jogador',damage:Number(p.damage||0)})).filter(x=>x.damage>0).sort((a,b)=>b.damage-a.damage)
  const total=entries.reduce((sum,p)=>sum+p.damage,0)||1
  const rewards=[]
  for(let i=0;i<entries.length;i++){
    const p=entries[i],share=p.damage/total
    const cash=Math.round(1500+35000*share)
    const exp=Math.round(150+2400*share)
    await credit(c,p.jid,cash,'boss_event_night_0404_survived')
    await grantExpInTransaction(c,p.jid,await halloweenPveXp(c,p.jid,exp),{chatJid:state.originChat||null})
    const drops=[]
    if(p.damage>=NIGHT_EVENT_MIN_DAMAGE){
      drops.push(await grantBossItem(c,p.jid,{id:'bota_celestial',name:'Bota Celestial Lendária (+10 VEL)',rarity:'Lendário'},'night-0404:'+NIGHT_EVENT_KEY))
    }
    rewards.push({...p,position:i+1,cash,exp,petXp:0,petXpTeam:[],drops})
  }
  const marker={...state,active:false,mode:'event_stopped',stoppedAt:Date.now(),participants:{},
    result:{bossName:state.name,maxHp:state.maxHp,defeated:false,rewards}}
  await saveGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event',marker)
  return {due:false,ended:true,stopped:true,...marker}
}

export async function autoStartNightBossEvent(chat,now=new Date()){
  const ts=now.getTime()
  if(ts<NIGHT_EVENT_START)return {due:false}
  return tx(async c=>{
    const current=await loadGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event')
    if(ts>=NIGHT_EVENT_END){
      if(current?.eventId===NIGHT_EVENT_ID&&current.active!==false&&Number(current.hp)>0)
        return settleUnbeatenNightBoss(c,current)
      return {due:false,ended:true}
    }
    if(current?.scheduleKey===NIGHT_EVENT_KEY)return {due:true,alreadyRun:true}
    if(current&&current.active!==false&&Number(current.hp)>0)return {due:true,blocked:true}
    const state=await createNightBossEventState(c,chat)
    console.log('[NIGHT 04:04] boss ativado',JSON.stringify({eventId:state.eventId,maxHp:state.maxHp,endsAt:state.endsAt}))
    return {due:true,spawned:true,...state}
  })
}

const BOSS_EVENT_AUTO_NOT_BEFORE=Date.parse('2026-10-09T19:00:00-03:00')

function bossEventFridayInfo(now=new Date()){
  const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{
    timeZone:'America/Sao_Paulo',
    year:'numeric',month:'2-digit',day:'2-digit',weekday:'short',
    hour:'2-digit',minute:'2-digit',hourCycle:'h23'
  }).formatToParts(now).filter(p=>p.type!=='literal').map(p=>[p.type,p.value]))
  const friday=parts.weekday==='Fri'
  const hour=Number(parts.hour||0),minute=Number(parts.minute||0)
  const due=friday&&(hour>19||(hour===19&&minute>=0))
  const fridayKey=friday?`${parts.year}-${parts.month}-${parts.day}`:null
  return {due,friday,fridayKey,hour,minute}
}

async function createBossEventState(c,chat,{scheduleKey=null,origin='manual'}={}){
  const maxHp=55000+Math.floor(Math.random()*10001)
  const state={
    mode:'event',
    eventId:'eclipse',
    active:true,
    origin,
    scheduleKey,
    name:'Imperador do Eclipse',
    hp:maxHp,
    maxHp,
    atk:24,
    participants:{},
    startedAt:Date.now()
  }
  await saveGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event',state)
  return state
}

async function maybeGrantEventRelic(c,jid,chance){
  const owned=(await c.query('SELECT quantity FROM inventories WHERE jid=$1 AND item_id=$2',[jid,'insignia_eclipse'])).rows[0]
  if(Number(owned?.quantity||0)>0 || Math.random()>=Math.max(0,Math.min(.50,Number(chance)||0))) return null
  await c.query(`INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,1)
    ON CONFLICT(jid,item_id) DO UPDATE SET quantity=GREATEST(inventories.quantity,1)`,[jid,'insignia_eclipse'])
  return {id:'insignia_eclipse',name:'Insígnia do Eclipse',rarity:'Evento Único'}
}

export async function getBossEventStatus(chat){
  return tx(async c=>{
    const s=await loadGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event')
    return s&&s.active!==false&&Number(s.hp)>0&&(!s.endsAt||Number(s.endsAt)>Date.now())?s:null
  })
}

export async function activateBossEvent(chat){
  // Eclipse da V1 não integra a temporada V2: não permitir reaparecimento manual.
  if(rebootEconomyEnabled())return {disabled:true,reason:'eclipse_v2_disabled'}
  return tx(async c=>{
    const current=await loadGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event')
    if(current&&current.active!==false&&Number(current.hp)>0) return {already:true,...current}
    return createBossEventState(c,chat,{origin:'manual'})
  })
}

export async function autoStartBossEvent(chat,now=new Date()){
  // O agendamento legado não pode reintroduzir o Eclipse na V2.
  if(rebootEconomyEnabled())return {due:false,disabled:true,reason:'eclipse_v2_disabled'}
  if(now.getTime()<BOSS_EVENT_AUTO_NOT_BEFORE) return {due:false,notBefore:BOSS_EVENT_AUTO_NOT_BEFORE}
  const schedule=bossEventFridayInfo(now)
  if(!schedule.due) return {due:false}
  // Sexta 16/10 reservada para o Calcanhar do JP às 19:30.
  if(schedule.fridayKey==='2026-10-16')return {due:false,reservedFor:'calcanhar_jp_20261016'}
  return tx(async c=>{
    const current=await loadGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event')

    // O evento manual que já estava ativo quando o agendamento foi criado
    // conta como o evento desta sexta, evitando um segundo spawn no mesmo dia.
    if(current&&current.active!==false&&Number(current.hp)>0){
      if(!current.scheduleKey){
        current.scheduleKey=schedule.fridayKey
        current.origin=current.origin||'manual'
        await saveGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event',current)
      }
      return {due:true,already:true,...current}
    }

    // Derrotado ou encerrado: nunca recria o Boss na mesma sexta.
    if(current?.scheduleKey===schedule.fridayKey||current?.scheduleKey===RUPTURA_ID){
      return {due:true,alreadyRun:true,...current}
    }

    const state=await createBossEventState(c,chat,{scheduleKey:schedule.fridayKey,origin:'scheduled'})
    return {due:true,spawned:true,...state}
  })
}

export async function deactivateBossEvent(chat){
  return tx(async c=>{
    const current=await loadGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event')
    if(!current||current.active===false||Number(current.hp)<=0) return {active:false,already:true}
    const marker={...current,mode:'event_stopped',active:false,stoppedAt:Date.now()}
    await saveGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event',marker)
    return {active:false,stopped:true,name:current.name,hp:Number(current.hp),maxHp:Number(current.maxHp)}
  })
}

// O Boss semanal é único para todos os grupos. Migra o progresso já causado em
// Bosses de grupo durante o fim de semana sem duplicar HP nem recompensas.
const GLOBAL_WEEKLY_BOSS_CHAT='__alpha_global_weekly_boss__'
// 13/11/2026: XP por classificacao em dano, sem alterar outras edicoes.
// Apenas participantes com pelo menos 10.000 de dano sao elegiveis.
const GOLEM_20261113_XP=Object.freeze([40_000,30_000,20_000,10_000,5_000])
function golem20261113Xp(weekendKey,position,damage){
 if(String(weekendKey)!==WEEKLY_GOLEM_V2_KEY)return null
 if(!Number.isFinite(Number(damage))||Number(damage)<10_000)return 0
 const rank=Number(position)
 return Number.isInteger(rank)&&rank>=1?(GOLEM_20261113_XP[rank-1]??2_500):0
}

// Prêmio de escolha é concedido uma só vez, na transação que encerra o evento.
async function grantWeeklyGolemChoice(c,jid){
 const inserted=await c.query(`INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,1)
 ON CONFLICT(jid,item_id) DO UPDATE SET quantity=GREATEST(inventories.quantity,1)
 RETURNING quantity`,[jid,WEEKLY_GOLEM_V2_VOUCHER])
 if(Number(inserted.rows[0]?.quantity||0)<1)throw new Error('Vale de escolha não persistido.')
 return {id:WEEKLY_GOLEM_V2_VOUCHER,name:'Direito de Escolha — Equipamento ★★★★★ Lv.10 (!golempremio)',rarity:'Evento Único'}
}

// Se o Golem resistir até sábado 23:59, ainda há prêmio de ranking.
// Carimbo de conclusão + crédito em UMA transação, com a mesma trava do ataque.
// Não ressuscita o Boss nem altera o dano/HP acumulado.
export async function settleExpiredWeeklyBoss(nowMs=Date.now()){
 return tx(async c=>{
  const s=await loadGame(c,GLOBAL_WEEKLY_BOSS_CHAT,'boss')
  if(!s||s.mode!=='weekly'||Number(s.hp)<=0||nowMs<=Number(s.endsAt||0)||(rebootEconomyEnabled()&&s.rebootV2!==true))return null
  const specialNov13=!rebootEconomyEnabled()&&s.weekendKey===WEEKLY_GOLEM_V2_KEY
  const proportionalPool=isWeeklyBossPoolEdition(s.weekendKey)||
    (rebootEconomyEnabled()&&/^\d{4}-\d{2}-\d{2}$/.test(String(s.weekendKey||'')))
  if(!specialNov13&&!proportionalPool)return null
  // Nao retroagir nem prolongar o evento de 13/11; eventos futuros seguem o prazo no estado.
  if(specialNov13&&(nowMs<Date.parse('2026-11-15T00:00:00-03:00')||
      nowMs>Date.parse('2026-11-17T00:00:00-03:00')))return null
  const entries=weeklyGolemV2Ranking(s.participants)
  const weeklyCashShares=weeklyBossCashPoolShares(s.weekendKey,entries)
  const rewards=[]
  for(let i=0;i<entries.length;i++){
   const p=entries[i],position=i+1
   const cash=rebootEconomyEnabled()?(weeklyCashShares?.get(p.jid)||0):weeklyCashShares===null
     ?weeklyGolemV2Cash({weekendKey:s.weekendKey,position,damage:p.damage})
     :(weeklyCashShares.get(p.jid)||0)
   const exp=rebootEconomyEnabled()?0:(golem20261113Xp(s.weekendKey,position,p.damage)??0)
   if(cash>0)await credit(c,p.jid,cash,proportionalPool?'boss_weekend_pool_timeout':'boss_weekend_timeout_20261113')
   if(exp>0)await grantExpInTransaction(c,p.jid,exp)
   const drops=[]
   if(!rebootEconomyEnabled()&&weeklyGolemV2Choice({weekendKey:s.weekendKey,position,damage:p.damage}))
     drops.push(await grantWeeklyGolemChoice(c,p.jid))
   rewards.push({...p,position,cash,exp,petXp:0,petXpTeam:[],drops})
  }
  const marker={mode:'completed',name:s.name,hp:Number(s.hp),
    maxHp:Number(s.maxHp),participants:{},weekendKey:s.weekendKey,
    weeklyCompleted:true,endsAt:s.endsAt,completedAt:Date.now(),
    ...(s.rebootV2===true?{rebootV2:true}:{}),
    result:{bossName:s.name,maxHp:Number(s.maxHp),remainingHp:Number(s.hp),
      defeated:false,rewards}}
  await saveGame(c,GLOBAL_WEEKLY_BOSS_CHAT,'boss',marker)
  return {settled:true,defeated:false,remainingHp:marker.hp,rewards:rewards.length}
 })
}

export async function getWeeklyGolemChoiceStatus(jid){
 const r=await db.query('SELECT quantity FROM inventories WHERE jid=$1 AND item_id=$2',[jid,WEEKLY_GOLEM_V2_VOUCHER])
 return {available:Number(r.rows[0]?.quantity||0)>0,gear:WEEKLY_GOLEM_V2_GEAR}
}

export async function claimWeeklyGolemChoice(jid,selection){
 const gear=weeklyGolemV2GearSelection(selection)
 if(!gear)throw new Error('Escolha 1 para arma, 2 para armadura ou 3 para elmo.')
 return tx(async c=>{
  const voucher=(await c.query('SELECT quantity FROM inventories WHERE jid=$1 AND item_id=$2 FOR UPDATE',
   [jid,WEEKLY_GOLEM_V2_VOUCHER])).rows[0]
  if(Number(voucher?.quantity||0)<1)throw new Error('Você não possui Direito de Escolha do Golem. Apenas o 1º e o 2º colocados elegíveis recebem.')
  // Não substituir uma forja maior do mesmo modelo nem consumir recursos do jogador.
  const existing=(await c.query('SELECT quantity FROM inventories WHERE jid=$1 AND item_id=$2 FOR UPDATE',[jid,gear.id])).rows[0]
  if(Number(existing?.quantity||0)>0)throw new Error('Você já possui essa peça exclusiva. Escolha outro modelo.')
  const consumed=await c.query('DELETE FROM inventories WHERE jid=$1 AND item_id=$2 AND quantity=1 RETURNING 1',
    [jid,WEEKLY_GOLEM_V2_VOUCHER])
  if(consumed.rowCount!==1)throw new Error('Vale indisponível para resgate.')
  await c.query('INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,1)',[jid,gear.id])
  await c.query(`INSERT INTO bound_inventory_items(jid,item_id,source_key,quantity)
    VALUES($1,$2,$3,1) ON CONFLICT(jid,item_id,source_key)
    DO UPDATE SET quantity=GREATEST(bound_inventory_items.quantity,1)`,
    [jid,gear.id,'weekly-boss:'+WEEKLY_GOLEM_V2_KEY])
  await c.query(`INSERT INTO equipment_star_forges(jid,item_id,stars,level,updated_at)
    VALUES($1,$2,5,10,EXTRACT(EPOCH FROM NOW())::BIGINT)
    ON CONFLICT(jid,item_id) DO UPDATE SET stars=5,level=10,updated_at=EXCLUDED.updated_at`,
    [jid,gear.id])
  await syncEffectiveGear(c,jid,gear.id)
  const forged=(await c.query('SELECT stars,level FROM equipment_star_forges WHERE jid=$1 AND item_id=$2',[jid,gear.id])).rows[0]
  if(Number(forged?.stars)!==5||Number(forged?.level)!==10)throw new Error('Forja completa não confirmada.')
  return {gear,stars:5,level:10}
 })
}
async function loadWeeklyBoss(c,weekend,{create=false}={}){
  const current=await loadGame(c,GLOBAL_WEEKLY_BOSS_CHAT,'boss')
  if(current?.weekendKey===weekend.weekendKey&&(!rebootEconomyEnabled()||current.rebootV2===true)) return current
  if(!create||!weekend.open) return null
  const rows=rebootEconomyEnabled()?[]:(await c.query(`
    SELECT chat_jid,state FROM trevo_games
    WHERE game_type='boss' AND chat_jid<>$1
      AND state->>'weekendKey'=$2
      AND (state->>'mode'='weekly'
           OR (state->>'mode' IS NULL AND COALESCE((state->>'maxHp')::numeric,0)>=25000))
  `,[GLOBAL_WEEKLY_BOSS_CHAT,weekend.weekendKey])).rows
  const bosses=rows.map(r=>r.state).filter(x=>Number(x.maxHp)>0)
  const maxHp=rebootEconomyEnabled()?v2WeeklyBossConfig(weekend.weekendKey).hp:bosses.length?Math.max(...bosses.map(x=>Number(x.maxHp))):8000000+Math.floor(Math.random()*1500001)
  const participants={}
  let totalDamage=0
  for(const boss of bosses){
    totalDamage+=Math.max(0,Number(boss.maxHp)-Number(boss.hp))
    for(const [jid,p] of Object.entries(boss.participants||{})){
      const prev=participants[jid]
      participants[jid]=prev?{
        ...prev,damage:Number(prev.damage||0)+Number(p.damage||0),
        attacks:Number(prev.attacks||0)+Number(p.attacks||0),
        lastAttackAt:Math.max(Number(prev.lastAttackAt||0),Number(p.lastAttackAt||0)),
        oilChecked:Boolean(prev.oilChecked||p.oilChecked),
        oilActive:Boolean(prev.oilActive||p.oilActive)
      }:{...p}
    }
  }
  const state={
    mode:'weekly',name:'Golem Ancestral do Alpha',
    hp:Math.max(0,maxHp-totalDamage),maxHp,atk:rebootEconomyEnabled()?v2WeeklyBossConfig(weekend.weekendKey).atk:200,participants,
    ...(rebootEconomyEnabled()?{rebootV2:true}:{}),
    startedAt:bosses.length?Math.min(...bosses.map(x=>Number(x.startedAt||Date.now()))):Date.now(),
    weekendKey:weekend.weekendKey,weeklyCompleted:bosses.some(x=>x.weeklyCompleted),
    endsAt:weekend.endsAt,endsLabel:weekend.endsLabel
  }
  await saveGame(c,GLOBAL_WEEKLY_BOSS_CHAT,'boss',state)
  return state
}


/**
 * Reposição única, auditável e conservadora dos ataques perdidos após reinícios.
 * 00:19 -> 02:45: Boss ficou no mesmo HP em duas capturas.
 * O total é limitado pela cadência observada de 00:01 a 00:19 e
 * repartido proporcionalmente ao dano médio por ataque dos 3 participantes.
 * Não cria dinheiro, XP, itens, poções ou ataques fictícios nos logs.
 */
export async function compensateFrozenWeeklyBoss20261009(){
  const marker='boss-auto-repair-20261009-0019-0245-v1'
  return tx(async c=>{
    const previous=(await c.query('SELECT value FROM trevo_settings WHERE key=$1',[marker])).rows[0]?.value
    if(previous) return {status:'already',...previous}
    const state=await loadGame(c,GLOBAL_WEEKLY_BOSS_CHAT,'boss')
    if(!state||state.mode!=='weekly'||state.weekendKey!=='2026-10-09'||Number(state.maxHp)!==5681920||Number(state.hp)<=0){
      return {status:'skipped',reason:'boss semanal de 09/10/2026 indisponível ou diferente da captura'}
    }
    const startAt=Date.parse('2026-10-09T00:19:00-03:00')
    // Inclui quem entrou até o fim do congelamento, com tempo individual reduzido.
    const eligibleBy=Date.parse('2026-10-09T02:45:00-03:00')
    const endAt=Date.parse('2026-10-09T02:45:00-03:00')
    const maxBudget=Math.floor((5681920-5611086)*(146/18))
    const candidates=[]
    for(const [jid,p] of Object.entries(state.participants||{})){
      if(Number(p.attacks||0)<=0||Number(p.damage||0)<=0) continue
      const claimKey='weekly_boss_group:2026-10-09:'+jid
      const claim=(await c.query('SELECT value,updated_at FROM trevo_settings WHERE key=$1',[claimKey])).rows[0]
      const joinedAt=Number(claim?.updated_at||0)*1000
      if(!claim?.value?.chat||joinedAt<=0||joinedAt>eligibleBy) continue
      const missedMs=endAt-Math.max(startAt,joinedAt)
      const missedAttacks=Math.max(0,Math.floor(missedMs/10000))
      if(!missedAttacks) continue
      candidates.push({jid,name:p.name||'Jogador',missedAttacks,
        averageDamage:Number(p.damage)/Number(p.attacks),
        weight:missedAttacks*Number(p.damage)/Number(p.attacks)})
    }
    // Apenas jogadores comprovadamente vinculados antes do fim da falha.
    // Limite de 3 impede premiar adesões posteriores/participação desconhecida.
    if(candidates.length<2||candidates.length>3){
      console.warn('[Boss Compensation] revisão necessária: participantes elegíveis=',candidates.length)
      return {status:'skipped',reason:'participantes comprovados fora do intervalo de segurança de 2 a 3',found:candidates.length}
    }
    const totalWeight=candidates.reduce((sum,p)=>sum+p.weight,0)
    if(!(totalWeight>0)) return {status:'skipped',reason:'sem dano médio confiável'}
    // A compensação não deve disparar uma vitória artificial sem finalizar recompensas.
    if(Number(state.hp)<=maxBudget){
      return {status:'skipped',reason:'HP atual insuficiente para reposição sem finalizar prematuramente o Boss'}
    }
    let remainder=maxBudget
    const allocations=candidates.map((p,i)=>{
      const damage=i===candidates.length-1?remainder:Math.min(remainder,Math.floor(maxBudget*p.weight/totalWeight))
      remainder-=damage
      state.participants[p.jid].damage=Number(state.participants[p.jid].damage||0)+damage
      state.participants[p.jid].recoveredDamage=Number(state.participants[p.jid].recoveredDamage||0)+damage
      return {jid:p.jid,name:p.name,damage,missedAttacks:p.missedAttacks,averageDamage:Math.round(p.averageDamage)}
    })
    const hpBefore=Number(state.hp)
    state.hp=hpBefore-maxBudget
    const record={status:'applied',bossKey:state.weekendKey,hpBefore,hpAfter:state.hp,
      amount:maxBudget,method:'00:01-00:19 HP delta / 18 min multiplied by 146 min, distributed by average attack damage and time active',
      allocations,appliedAt:Date.now()}
    await saveGame(c,GLOBAL_WEEKLY_BOSS_CHAT,'boss',state)
    await c.query('INSERT INTO trevo_settings(key,value) VALUES($1,$2::jsonb)',[marker,JSON.stringify(record)])
    console.log('[Boss Compensation] applied',JSON.stringify({amount:maxBudget,hpBefore,hpAfter:state.hp,participants:allocations.map(p=>({name:p.name,damage:p.damage}))}))
    return record
  })
}

/**
 * Auditoria corretiva 09/10: a primeira repartição considerou indevidamente
 * o timestamp de criação da trava de grupo como início real do combate.
 * A vinculação tardia não comprova ausência de ataques nas horas anteriores.
 *
 * Redistribui o MESMO dano compensado entre os três jogadores informados,
 * ponderando o dano médio real por ataque registrado (excluindo o crédito v1).
 * Não altera o HP global nem emite novos drops, XP ou dinheiro.
 */
export async function rectifyFrozenWeeklyBossShare20261009(){
  const marker='boss-auto-repair-20261009-share-v2'
  const originalMarker='boss-auto-repair-20261009-0019-0245-v1'
  const roles=[
    {jid:'5511948523167@s.whatsapp.net',label:'~LP🍀☘️'},
    {jid:'5511939089695@s.whatsapp.net',label:'Kaique Rodrigues'},
    {jid:'5511987308687@s.whatsapp.net',label:'João Pedro'}
  ]
  return tx(async c=>{
    const prior=(await c.query('SELECT value FROM trevo_settings WHERE key=$1',[marker])).rows[0]?.value
    if(prior) return {status:'already',...prior}
    const previous=(await c.query('SELECT value FROM trevo_settings WHERE key=$1',[originalMarker])).rows[0]?.value
    if(previous?.status!=='applied'||Number(previous.amount)!==574542){
      return {status:'skipped',reason:'crédito original não comprovado'}
    }
    const state=await loadGame(c,GLOBAL_WEEKLY_BOSS_CHAT,'boss')
    if(!state||state.mode!=='weekly'||state.weekendKey!=='2026-10-09'||Number(state.maxHp)!==5681920||Number(state.hp)<=0){
      return {status:'skipped',reason:'Superboss original não está mais ativo; requer auditoria de recompensas'}
    }
    const credited=new Map((previous.allocations||[]).map(p=>[String(p.jid),Number(p.damage||0)]))
    if(credited.size!==2
      ||credited.get('5511939089695@s.whatsapp.net')!==169600
      ||credited.get('5511987308687@s.whatsapp.net')!==404942){
      return {status:'skipped',reason:'repartição anterior difere da auditoria'}
    }
    const candidates=[]
    for(const role of roles){
      const p=state.participants?.[role.jid]
      if(!p||Number(p.attacks||0)<=0) return {status:'skipped',reason:'participante necessário não encontrado: '+role.label}
      const old=Number(credited.get(role.jid)||0)
      const recovered=Number(p.recoveredDamage||0)
      const raw=Number(p.damage||0)-recovered
      if(recovered<old||raw<=0) return {status:'skipped',reason:'histórico de dano inconclusivo: '+role.label}
      candidates.push({...role,averageDamage:raw/Number(p.attacks),old,participant:p})
    }
    const weightTotal=candidates.reduce((sum,p)=>sum+p.averageDamage,0)
    if(!(weightTotal>0)) return {status:'skipped',reason:'média inválida'}
    const budget=574542
    let remainder=budget
    const allocations=candidates.map((p,i)=>{
      const damage=i===candidates.length-1?remainder:Math.floor(budget*p.averageDamage/weightTotal)
      remainder-=damage
      return {...p,damage,delta:damage-p.old}
    })
    if(allocations.reduce((sum,p)=>sum+p.delta,0)!==0) throw new Error('redistribuição não conservou o dano total')
    for(const item of allocations){
      const p=item.participant
      if(Number(p.damage||0)+item.delta<0||Number(p.recoveredDamage||0)+item.delta<0)
        throw new Error('repartição produziria dano negativo')
      p.damage=Number(p.damage||0)+item.delta
      p.recoveredDamage=Number(p.recoveredDamage||0)+item.delta
    }
    const hpPreserved=Number(state.hp)
    const record={
      status:'corrected',bossKey:state.weekendKey,method:'dano médio por ataque de cada participante, sem usar timestamp tardio de claim',
      budget,addedBossDamage:0,hpUnchanged:hpPreserved,correctedAt:Date.now(),
      allocations:allocations.map(p=>({jid:p.jid,name:p.participant.name||p.label,
        before:p.old,after:p.damage,delta:p.delta,averageDamage:Math.round(p.averageDamage*100)/100}))
    }
    await saveGame(c,GLOBAL_WEEKLY_BOSS_CHAT,'boss',state)
    await c.query('INSERT INTO trevo_settings(key,value) VALUES($1,$2::jsonb)',[marker,JSON.stringify(record)])
    console.log('[Boss Reallocation 09/10] confirmado',JSON.stringify({
      budget,hpUnchanged:hpPreserved,
      shares:record.allocations.map(p=>({name:p.name,before:p.before,after:p.after,delta:p.delta}))
    }))
    return record
  })
}


/**
 * Reconstituição proporcional de participantes comprovados do Boss semanal.
 * O intervalo 00:19-02:45 tem HP idêntico em duas capturas; somente jogadores
 * que haviam iniciado o Boss até 00:19 são elegíveis. O primeiro atacante tem
 * adicional documentado das 00:06 às 06:56, pois iniciou às 00:02 (captura WA)
 * e seu loop em RAM perdeu-se nos deploys. Todos os créditos anteriores são
 * abatidos; não atribui ataques artificiais nem muda economia/recompensas.
 */
export async function reconcileAllWeeklyBossOutages20261009(){
  const correctionKey='boss-auto-repair-20261009-all-participants-v4'
  return tx(async c=>{
    const done=(await c.query('SELECT value FROM trevo_settings WHERE key=$1',[correctionKey])).rows[0]?.value
    if(done) return {status:'already',...done}
    const v1=(await c.query('SELECT value FROM trevo_settings WHERE key=$1',
      ['boss-auto-repair-20261009-0019-0245-v1'])).rows[0]?.value
    const v2=(await c.query('SELECT value FROM trevo_settings WHERE key=$1',
      ['boss-auto-repair-20261009-share-v2'])).rows[0]?.value
    if(v1?.status!=='applied'||Number(v1.amount)!==574542||v2?.status!=='corrected'){
      return {status:'skipped',reason:'initial compensation audit not verified'}
    }
    const boss=await loadGame(c,GLOBAL_WEEKLY_BOSS_CHAT,'boss')
    if(boss?.mode!=='weekly'||boss.weekendKey!=='2026-10-09'||Number(boss.maxHp)!==5681920||Number(boss.hp)<=0){
      return {status:'skipped',reason:'original Boss no longer active'}
    }
    const players=Object.entries(boss.participants||{})
    const verified=[
      {name:'~LP🍀☘️',since:'2026-10-09T00:06:00-03:00',until:'2026-10-09T06:56:37-03:00',avgCap:435.79},
      {name:'João Pedro',since:'2026-10-09T00:19:00-03:00',until:'2026-10-09T02:45:00-03:00',avgCap:629.77},
      {name:'Kaique Rodrigues',since:'2026-10-09T00:19:00-03:00',until:'2026-10-09T02:45:00-03:00',avgCap:265.17}
    ]
    const creditedV2=new Map((v2.allocations||[]).map(x=>[String(x.jid),Number(x.after||0)]))
    if(creditedV2.size!==3) return {status:'skipped',reason:'unexpected previous participant count'}
    const existingSum=players.reduce((v,[,p])=>v+Number(p.damage||0),0)
    if(existingSum!==Number(boss.maxHp)-Number(boss.hp)){
      return {status:'skipped',reason:'participant damage does not reconcile with global Boss HP'}
    }
    const allocations=[]
    for(const rule of verified){
      const found=players.filter(([,p])=>String(p.name||'')===rule.name)
      if(found.length!==1) return {status:'skipped',reason:'cannot uniquely match participant '+rule.name}
      const [jid,p]=found[0]
      const oldCredit=Number(p.recoveredDamage||0)
      if(creditedV2.get(jid)!==oldCredit||Number(p.attacks||0)<=0){
        return {status:'skipped',reason:'inconsistent previous credit for '+rule.name}
      }
      const avg=Math.min(rule.avgCap,
        (Number(p.damage||0)-oldCredit)/Number(p.attacks))
      const ticks=Math.floor((Date.parse(rule.until)-Date.parse(rule.since))/10000)
      if(!Number.isFinite(avg)||avg<=0||ticks<=0) return {status:'skipped',reason:'invalid rate for '+rule.name}
      const expectedTotal=Math.floor(ticks*avg)
      const additional=Math.max(0,expectedTotal-oldCredit)
      allocations.push({jid,name:rule.name,average:Math.round(avg*100)/100,
        expectedTicks:ticks,oldCredit,expectedTotal,additional})
    }
    // Os outros jogadores continuam com seus danos reais: sem bônus indevido
    // por períodos anteriores ao início efetivo da participação.
    const additionalTotal=allocations.reduce((n,p)=>n+p.additional,0)
    if(additionalTotal<=0){
      return {status:'skipped',reason:'no additional missing damage'}
    }
    if(Number(boss.hp)<=additionalTotal+100000){
      return {status:'skipped',reason:'Boss too low to safely apply estimate without resolving rewards'}
    }
    for(const item of allocations){
      const p=boss.participants[item.jid]
      p.damage=Number(p.damage||0)+item.additional
      p.recoveredDamage=Number(p.recoveredDamage||0)+item.additional
      p.repair20261009=item.additional
    }
    const hpBefore=Number(boss.hp)
    boss.hp=hpBefore-additionalTotal
    if(players.reduce((n,[,p])=>n+Number(p.damage||0),0)!==Number(boss.maxHp)-Number(boss.hp)){
      throw new Error('Boss damage accounting mismatch after reconciliation')
    }
    const record={status:'applied',weekendKey:boss.weekendKey,method:'observed damage per real attack, capped by 08:06 audit, 10-second cadence and verified gaps; prior credits deducted',
      hpBefore,hpAfter:boss.hp,additionalTotal,allocations,
      unaffected:players.filter(([jid])=>!allocations.some(p=>p.jid===jid))
        .map(([,p])=>({name:p.name,reason:'no verified outage within participation period'})),
      appliedAt:Date.now()}
    await saveGame(c,GLOBAL_WEEKLY_BOSS_CHAT,'boss',boss)
    await c.query('INSERT INTO trevo_settings(key,value) VALUES($1,$2::jsonb)',
      [correctionKey,JSON.stringify(record)])
    console.log('[Boss All Player Repair] confirmed',JSON.stringify({
      hpBefore,hpAfter:boss.hp,additionalTotal,
      allocations:allocations.map(p=>({name:p.name,additional:p.additional,totalOutageCredit:p.oldCredit+p.additional}))
    }))
    return record
  })
}

export async function getAttackableBossTargets(chat){
  const weekend=bossWeekendInfo()
  return tx(async c=>{
    const event=await loadGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event')
    const weekly=weekend.open?await loadWeeklyBoss(c,weekend,{create:true}):null
    const common=await loadGame(c,chat,'boss')
    const now=Date.now()
    const eventAvailable=event&&event.mode==='event'&&event.active!==false
      &&Number(event.hp)>0&&(!event.endsAt||Number(event.endsAt)>now)
      &&specialBossAllowed(event,chat,now)
    const weeklyAvailable=weekend.open&&weekly?.mode==='weekly'
      &&Number(weekly.hp)>0&&Number(weekly.endsAt||0)>now
    const commonAvailable=common?.mode==='common'&&Number(common.hp)>0&&!weeklyAvailable&&!eventAvailable
    const choices=[]
    if(eventAvailable)choices.push({target:'event',name:event.name,hp:event.hp,maxHp:event.maxHp,state:{...event,already:true}})
    if(weeklyAvailable)choices.push({target:'weekly',name:weekly.name,hp:weekly.hp,maxHp:weekly.maxHp,state:{...weekly,already:true,endsLabel:weekend.endsLabel}})
    if(commonAvailable)choices.push({target:'common',name:common.name,hp:common.hp,maxHp:common.maxHp,state:{...common,already:true}})
    return choices
  })
}
// A seleção jamais pode converter silenciosamente um ataque no Eclipse
// em dano ao Golem ou vice-versa.
export async function startBoss(chat){
  const weekend=bossWeekendInfo()
  return tx(async c=>{
    const event=await loadGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event')
    if(specialBossAllowed(event,chat)&&event&&event.active!==false&&Number(event.hp)>0&&(!event.endsAt||Number(event.endsAt)>Date.now())) return {already:true,...event}
    if(weekend.open){
      const weekly=await loadWeeklyBoss(c,weekend,{create:true})
      if(weekly&&(!rebootEconomyEnabled()||(weekly.mode==='weekly'&&Number(weekly.hp)>0&&Number(weekly.endsAt||0)>Date.now()))) return {already:true,...weekly,endsLabel:weekend.endsLabel,finished:weekly.mode==='completed'&&weekly.weeklyCompleted===true&&Array.isArray(weekly.result?.rewards)}
    }
    const current=await loadGame(c,chat,'boss')
    if(current?.mode==='common'&&Number(current.hp)>0) return {already:true,...current}
    const lastCommonEndedAt=Number(current?.lastCommonEndedAt||0)
    if(lastCommonEndedAt&&Date.now()-lastCommonEndedAt<60*60*1000){
      return {cooldown:true,mode:'common',remainingMinutes:Math.ceil((60*60*1000-(Date.now()-lastCommonEndedAt))/60000)}
    }
    const maxHp=9000+Math.floor(Math.random()*3001)
    const state={mode:'common',name:'Golem do Alpha',hp:maxHp,maxHp,atk:11,participants:{},startedAt:Date.now(),lastCommonEndedAt}
    await saveGame(c,chat,'boss',state)
    return state
  })
}
async function loadBossCombatPet(c,jid,slot=1){
  slot=Number(slot)||1
  if(slot===1){
    const p=(await c.query('SELECT p.*,pc.id,pc.collar_id FROM pets p LEFT JOIN pet_collection pc ON pc.jid=p.jid AND pc.active=TRUE AND pc.species=p.species WHERE p.jid=$1 FOR UPDATE OF p',[jid])).rows[0]||null
    return p&&!PECADOS_HERO_IDS.includes(String(p.species||''))?{...p,teamSlot:1,collectionId:Number(p.id||0)||null}:null
  }
  const p=(await c.query(`SELECT p.* FROM pet_team t JOIN pet_collection p ON p.id=t.pet_id
    WHERE t.jid=$1 AND t.slot=$2 FOR UPDATE OF p`,[jid,slot])).rows[0]||null
  return p&&!PECADOS_HERO_IDS.includes(String(p.species||''))?{...p,teamSlot:slot,collectionId:Number(p.id)}:null
}

async function persistBossCombatPet(c,jid,pet){
  return persistIdentifiedCombatPet(c,jid,pet)
}
function healBossCombatPet(c,jid,pet,bossAtk=0){
  return autoHealBossCombatPet({
    client:c,jid,pet,
    maxHp:Number(pet.max_hp||petMaxHp(pet.level,pet.xp,pet.species)),
    choosePotion:raidPetPotion,persistPet:persistBossCombatPet,
    imminentDamage:petCollarEstimate(Math.ceil(Number(bossAtk||0)*.52),classesOnlyRebootEnabled()?pet.collar_id:null)
  })
}
export async function attackBoss(chat,jid,name,usePet=true,options={}){
 const r=await attackBossCore(chat,jid,name,usePet,options)
 if(scaledCombatMissions()&&r?.missionSourceKey){
  const amount=Math.max(0,Math.floor(Number(r.damage||0)+Number(r.missionSupport||0)))
  if(amount>0){
   try{r.missionDaily=await progressDailyMissionV2(jid,'boss_damage',amount,r.missionSourceKey,{skipEnsureUser:true});r.missionDailyHandled=true}
   catch(e){console.warn('[MISSIONS V2 BOSS]',e?.message||e)}
  }
 }
 if(rebootEconomyEnabled()&&String(chat).endsWith('@g.us')&&new Date().toISOString().slice(0,10)>=GROUP_WEEKLY_V2_START&&Number(r?.damage)>0)
  await progressGroupMission(chat,jid,'boss_damage',Math.floor(r.damage)).catch(e=>console.warn('[GROUP MISSION BOSS]',e?.message||e))
 return r
}
async function attackBossCore(chat,jid,name,usePet=true,options={}){
  // O runner já garantiu users/wallets/stats na primeira chamada desta sessão.
  // Chamadas diretas e sessões retomadas mantêm o cadastro inicial obrigatório.
  if(!options.skipEnsureUser) await ensureUser(jid,name||'')
  const weekend=bossWeekendInfo()
  return retryBossDeadlock(()=>tx(async c=>{
    // Serialize the first attack against collar changes, before any boss room locks.
    if(classesOnlyRebootEnabled())await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',['raid-membership:'+jid])
    const now=Math.floor(Date.now()/1000)
    // Uma consulta para os dois impedimentos, preservando a prioridade do sono.
    const blocked=await c.query(`
      SELECT EXISTS(SELECT 1 FROM player_sleep WHERE jid=$1 AND ends_at>$2) AS sleeping,
             EXISTS(SELECT 1 FROM player_carpinar WHERE jid=$1 AND ends_at>$2) AS carpindo
    `,[jid,now])
    if(blocked.rows[0]?.sleeping) throw new Error('Você está dormindo e não pode atacar o Boss agora.')
    if(blocked.rows[0]?.carpindo) throw new Error('Você está carpindo e não pode atacar o Boss agora.')
    // Uma única participação por jogador no Boss semanal, mesmo em grupos diferentes.
    // Trava por jogador antes de carregar a sala para serializar ataques simultâneos.
    if(weekend.open){
      await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[`weekly-boss-player:${weekend.weekendKey}:${jid}`])
    }
    const requestedTarget=String(options.target||'auto').toLowerCase()
    if(!['auto','event','weekly','common'].includes(requestedTarget))throw new Error('Alvo de Boss inválido.')
    const event=await loadGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event')
    const eventAvailable=Boolean(event&&event.mode==='event'&&event.active!==false
      &&Number(event.hp)>0&&(!event.endsAt||Number(event.endsAt)>Date.now())
      &&specialBossAllowed(event,chat))
    const weeklyState=weekend.open&&(rebootEconomyEnabled()||!eventAvailable)?await loadWeeklyBoss(c,weekend,{create:true}):null
    const weeklyAvailable=Boolean(weekend.open&&weeklyState?.mode==='weekly'&&Number(weeklyState.hp)>0&&Number(weeklyState.endsAt||0)>Date.now())
    if(requestedTarget==='event'&&!eventAvailable)
      throw new Error('O Boss de Evento não está disponível. Use !boss para escolher o alvo.')
    if(requestedTarget==='weekly'&&(!weekend.open||(rebootEconomyEnabled()&&!weeklyAvailable)))
      throw new Error('O Superboss semanal não está disponível. Use !boss.')
    if(requestedTarget==='common'&&rebootEconomyEnabled()&&(eventAvailable||weeklyAvailable))
      throw new Error('O Boss comum aguarda o encerramento dos Bosses especiais. Use !boss.')
    if(requestedTarget==='auto'&&rebootEconomyEnabled()&&eventAvailable&&weeklyAvailable)
      throw new Error('Há dois Bosses ativos. Use !boss e escolha !atacar 1 ou !atacar 2.')
    const eventActive=eventAvailable&&(requestedTarget==='event'
      ||(requestedTarget==='auto'&&(!rebootEconomyEnabled()||!weeklyAvailable)))
    const weeklyActive=!eventActive&&(rebootEconomyEnabled()?weeklyAvailable:weekend.open)&&requestedTarget!=='common'
    const gameType=eventActive?'boss_event':'boss'
    const bossChat=weeklyActive?GLOBAL_WEEKLY_BOSS_CHAT:chat
    const s=eventActive?event:(weeklyActive?weeklyState:await loadGame(c,chat,'boss'))
    if(requestedTarget==='common'&&s?.mode!=='common')
      throw new Error('O Boss comum não está disponível. Use !boss.')
    if(requestedTarget==='weekly'&&s?.mode!=='weekly')
      throw new Error('O Superboss semanal não está disponível. Use !boss.')
    if(!s||Number(s.hp)<=0) throw new Error('Não há Boss ativo. Use !boss para iniciar um.')
    if(gameType==='boss'&&!s.mode&&Number(s.maxHp)>=25000&&s.weekendKey===weekend.weekendKey){
      s.mode='weekly'; s.weeklyCompleted=false
    }
    if(gameType==='boss'&&s.mode==='weekly'&&(!weekend.open||s.weekendKey!==weekend.weekendKey||Number(s.endsAt||0)<=Date.now())) throw new Error('O Superboss semanal encerrou. Use !boss para iniciar um Boss comum.')
    // A checagem atômica de grupo abaixo também protege o Superboss semanal;
    // não ler o mesmo vínculo duas vezes antes da validação.
    if((gameType==='boss'&&s.mode==='weekly')||gameType==='boss_event'){
      const globalBossId=gameType==='boss_event'
        ?String(s.scheduleKey||s.eventId||s.startedAt||s.endsAt||'event')
        :weekend.weekendKey
      const claimKey=gameType==='boss_event'?'global_boss_event_group:'+globalBossId+':'+jid:'weekly_boss_group:'+weekend.weekendKey+':'+jid
      await c.query("INSERT INTO trevo_settings(key,value) VALUES($1,$2::jsonb) ON CONFLICT(key) DO NOTHING",
        [claimKey,JSON.stringify({chat,globalBossId})])
      const claim=(await c.query('SELECT value FROM trevo_settings WHERE key=$1',[claimKey])).rows[0]?.value
      if(claim?.chat!==chat){
        throw new Error('⚠️ Você já está participando deste Boss em outro grupo. Continue no grupo original; ataques em grupos diferentes não são autorizados.')
      }
    }
    const st=(await c.query('SELECT s.hp,s.max_hp,s.atk,s.def,s.spd,s.weapon_id,s.armor_id,s.boot_id,s.helmet_id,s.class_id,s.class_applied,s.class_hp_bonus,s.class_atk_bonus,s.class_def_bonus,s.class_spd_bonus,u.level AS player_level,COALESCE((SELECT pcl.level FROM player_class_levels pcl WHERE pcl.jid=s.jid AND pcl.class_id=s.class_id),1)::int AS class_level FROM stats s JOIN users u ON u.jid=s.jid WHERE s.jid=$1 FOR UPDATE OF s',[jid])).rows[0]
    if(Number(st?.hp||0)<=0) return {playerDead:true,hp:Number(s.hp),maxHp:Number(s.maxHp)}
    s.participants=s.participants||{}
    // HP escala quando um NOVO participante causa seu primeiro ataque, inclusive após !go.
    if(((s.eventId==='sete_pecados'&&
      s.scheduleKey!==PECADOS_0111_KEY&&
      !(s.scheduleKey===PECADOS_2510_KEY&&Number(s.phaseIndex)>=5))||
      s.eventId===CALCANHAR_ID)&&!s.participants[jid]){
      const oldCount=Object.keys(s.participants).length
      if(oldCount>=1){
        const hpIncrease=Math.round(Number(s.baseHp||s.maxHp)*(s.eventId===CALCANHAR_ID?.12:.35))
        s.maxHp+=hpIncrease
        s.hp+=hpIncrease
      }
    }
    const existingParticipant=s.participants[jid]||{}
    // Identidade fixada pelo primeiro ataque do Boss; não alterna habilidades
    // ou reinicia cargas em ataques automáticos e reconexões.
    const heroId=eligiblePlayableHero(Object.hasOwn(existingParticipant,'heroId')
      ?existingParticipant.heroId:await getActivePlayableHero(c,jid))
    const heroLevel=heroId?await getPlayableHeroLevel(c,jid,heroId):70
    const heroStats=heroCombatStats(st,heroId,heroLevel)
    const classStats=heroId?null:classCombatStats(st,st.class_id,st.class_level,Boolean(st.class_applied))
    const heroGear=heroCollabGearBonus(heroId,st.weapon_id,st.armor_id,'boss')
    // O HP da luta não é reprojetado a cada ataque; isso evita perder
    // um ponto de vida por arredondamento nos ciclos automáticos.
    const heroSameSourceHp=heroId&&Number(existingParticipant.heroStoredHp)===Number(st.hp);
    let heroCombatHp=heroId&&heroSameSourceHp&&Number.isFinite(Number(existingParticipant.heroLastHp))
      ?Number(existingParticipant.heroLastHp):Number(heroStats?.hp??st.hp);
    const heroHpRemainder=heroSameSourceHp?Number(existingParticipant.heroHpRemainder||0):0;
    const heroMasteryStage=Object.hasOwn(existingParticipant,'heroMasteryStage')
      ?Number(existingParticipant.heroMasteryStage||0)
      :(heroId?await getPlayableHeroMasteryStage(c,jid,heroId):0)
    if(s.eventId===COLLAB_FARM_ID && collabRemainingPersonalDamage(s.maxHp,existingParticipant.damage||0)<=0){
      return {cooldown:true,remainingMs:15000,mode:'event',hp:Number(s.hp),maxHp:Number(s.maxHp),endsAt:s.endsAt}
    }
    const bossCadenceMs=gameType==='boss_event'&&s.eventId!==ECLIPSE.id&&s.eventId!==NATAL_GUARDIAN.id&&s.eventId!==VHARZUN.id?8000:10000
    const bossLastAttackAt=Number(existingParticipant.lastAttackAt||0)
    const bossNow=Date.now()
    if(bossLastAttackAt && bossNow-bossLastAttackAt<bossCadenceMs-250){
      return {cooldown:true,remainingMs:Math.max(250,bossCadenceMs-(bossNow-bossLastAttackAt)),mode:s.mode||'common',hp:Number(s.hp||0),maxHp:Number(s.maxHp||0),...(s.eventId===VHARZUN.id?{eventId:s.eventId,endsAt:Number(s.endsAt)}:{})}
    }
    // O óleo só é consumido no primeiro ataque válido de cada Boss por jogador.
    // Não acumula, não multiplica dano do pet e dura somente até este Boss terminar.
    let oilConsumedNow=false
    if(!existingParticipant.oilChecked){
      const oil=(await c.query(`
        SELECT quantity FROM inventories
        WHERE jid=$1 AND item_id='oleo_sombras' AND quantity>0 FOR UPDATE
      `,[jid])).rows[0]
      existingParticipant.oilChecked=true
      if(oil){
        await c.query("UPDATE inventories SET quantity=quantity-1 WHERE jid=$1 AND item_id='oleo_sombras'",[jid])
        existingParticipant.oilActive=true
        oilConsumedNow=true
      }
    }
    let activePetSlot=Number(existingParticipant.activePetSlot||1)
    let petRow=usePet?await loadBossCombatPet(c,jid,activePetSlot):null
    if(heroId&&petRow?.species===heroId)petRow=null
    if(usePet&&heroId&&!petRow&&activePetSlot===1){
      const reserve=await loadBossCombatPet(c,jid,3)
      if(reserve&&reserve.species!==heroId&&Number(reserve.hp)>0&&Number(reserve.energy)>=2){
        petRow=reserve;activePetSlot=3;
      }
    }
    let petSwitch=null
    if(usePet&&activePetSlot===1&&petRow&&Number(petRow.hp)<=0){
      const reserve=await loadBossCombatPet(c,jid,3)
      if(reserve&&reserve.species!==heroId&&Number(reserve.hp)>0&&Number(reserve.energy)>=2){
        petSwitch={from:petRow.name,to:reserve.name}
        activePetSlot=3
        petRow=reserve
      }
    }
    // Pet do slot de combate já com 0 HP: usa poção antes de considerá-lo indisponível.
    // Se havia Reserva saudável, a troca anterior continua tendo prioridade.
    let autoPetHeal=null
    if(usePet&&petRow&&Number(petRow.hp)<=0){
      const canFight=Number(petRow.energy)>=2||Boolean((await c.query(
        "SELECT 1 FROM inventories WHERE jid=$1 AND item_id='energetico_pet' AND quantity>0",
        [jid]
      )).rows[0])
      if(canFight)autoPetHeal=await healBossCombatPet(c,jid,petRow,Number(s.atk||18))
    }
    // Recarrega o pet automaticamente e consome um energético na mesma transação.
    let autoPetEnergy=null
    if(usePet&&petRow&&Number(petRow.hp)>0&&Number(petRow.energy)<2){
      const inv=(await c.query(`SELECT quantity FROM inventories WHERE jid=$1
        AND item_id='energetico_pet' AND quantity>0 FOR UPDATE`,[jid])).rows[0]
      if(inv){
        const maxEnergy=petMaxEnergy(petRow.level,petRow.species)
        const before=Number(petRow.energy||0)
        await c.query(`UPDATE inventories SET quantity=quantity-1 WHERE jid=$1
          AND item_id='energetico_pet' AND quantity>0`,[jid])
        petRow.energy=maxEnergy
        autoPetEnergy={petName:petRow.name,before,energy:maxEnergy,max:maxEnergy,remaining:Number(inv.quantity)-1}
        await persistBossCombatPet(c,jid,petRow)
      }
    }
    const petNoEnergy=Boolean(usePet&&petRow&&Number(petRow.energy)<2)
    const petNoHp=Boolean(usePet&&petRow&&Number(petRow.hp)<=0)
    const petUnavailable=petNoEnergy||petNoHp||Boolean(usePet&&!petRow)
    let pet=petUnavailable?null:petRow
    if(pet){
      pet.energy=Number(pet.energy)-2
      await persistBossCombatPet(c,jid,pet)
    }
    // Lê composição do time, melhorias e despertar no mesmo round-trip.
    // Sem cache: qualquer troca de equipamento, pet ou evolução é observada
    // no próximo golpe, inclusive após reconexão/redeploy.
    const combatSnapshot=(await c.query(`
      SELECT
        COALESCE((SELECT stage FROM player_awakenings WHERE jid=$1),0) AS awakening_stage,
        COALESCE((SELECT jsonb_agg(jsonb_build_object(
          'slot',t.slot,'species',p.species,'level',p.level,'hp',p.hp,'energy',p.energy
        ) ORDER BY t.slot)
          FROM pet_team t JOIN pet_collection p ON p.id=t.pet_id
          WHERE t.jid=$1),'[]'::jsonb) AS team_pets,
        COALESCE((SELECT jsonb_agg(jsonb_build_object('item_id',u.item_id,'level',u.level))
          FROM equipment_upgrades u
          WHERE u.jid=$1 AND u.item_id=ANY($2::text[])),'[]'::jsonb) AS upgrade_rows,
        COALESCE((SELECT sf.stars FROM equipment_star_forges sf WHERE sf.jid=$1 AND sf.item_id=$3 AND sf.level=COALESCE((SELECT u.level FROM equipment_upgrades u WHERE u.jid=sf.jid AND u.item_id=sf.item_id),1)),1) AS weapon_stars,
        COALESCE((SELECT sf.stars FROM equipment_star_forges sf WHERE sf.jid=$1 AND sf.item_id=$4 AND sf.level=COALESCE((SELECT u.level FROM equipment_upgrades u WHERE u.jid=sf.jid AND u.item_id=sf.item_id),1)),1) AS armor_stars,
        COALESCE((SELECT sf.stars FROM equipment_star_forges sf WHERE sf.jid=$1 AND sf.item_id=$5 AND sf.level=COALESCE((SELECT u.level FROM equipment_upgrades u WHERE u.jid=sf.jid AND u.item_id=sf.item_id),1)),1) AS helmet_stars
    `,[jid,[st.weapon_id,st.armor_id,st.boot_id,st.helmet_id].filter(Boolean),st.weapon_id,st.armor_id,st.helmet_id])).rows[0]
    const awakeningStage=Number(combatSnapshot?.awakening_stage||0)
    const teamPets=excludeActiveHeroPet(combatSnapshot?.team_pets||[],heroId)
    const petBonus=pet?squadCombatBonus(petBossBonus(pet),activePetSlot,teamPets):petBossBonus(null)
    const baseTeamSynergy=petTeamSynergy(activeCombatPetTeam(teamPets,pet?[{...pet,teamSlot:activePetSlot,roundActive:true}]:[],{lastEnergyActive:true}))||{attack:0,defense:0,crit:0}
    const teamSynergy={...baseTeamSynergy,defense:Number(baseTeamSynergy.defense||0)+(rebootEconomyEnabled()?0:halloweenMysticHelmetReduction({helmetId:st.helmet_id,teamStyle:baseTeamSynergy.style,teamCount:teamPets.length}))}
    const upgradeRows=combatSnapshot?.upgrade_rows||[]
    const enchanted=await getEquippedEnchants(c,jid,[st.weapon_id,st.armor_id,st.boot_id,st.helmet_id])
    const itemLevel=itemId=>Number(upgradeRows.find(r=>r.item_id===itemId)?.level||1)
    const weapon=st.weapon_id?equipmentStatsAtLevel(st.weapon_id,itemLevel(st.weapon_id),Number(combatSnapshot?.weapon_stars||1)):{atk:0,def:0,hp:0,crit:0}
    const armor=st.armor_id?equipmentStatsAtLevel(st.armor_id,itemLevel(st.armor_id),Number(combatSnapshot?.armor_stars||1)):{atk:0,def:0,hp:0,crit:0}
    const boots=st.boot_id?equipmentStatsAtLevel(st.boot_id,itemLevel(st.boot_id)):{atk:0,def:0,hp:0,crit:0}
    const helmet=st.helmet_id?equipmentStatsAtLevel(st.helmet_id,itemLevel(st.helmet_id),Number(combatSnapshot?.helmet_stars||1)):{atk:0,def:0,hp:0,crit:0}
    let atk=enchantedAttack(Number(heroStats?.atk??classStats?.atk??st.atk)+Number(weapon?.atk||0)+Number(armor?.atk||0)+Number(boots?.atk||0)+Number(helmet?.atk||0)+enchanted.atk,enchanted.atkPct,enchanted.attackPct)
    let def=enchantedDefense(Number(heroStats?.def??classStats?.def??st.def)+Number(weapon?.def||0)+Number(armor?.def||0)+Number(boots?.def||0)+Number(helmet?.def||0)+enchanted.def,enchanted.defPct)
    const gearHp=Number(weapon?.hp||0)+Number(armor?.hp||0)+Number(boots?.hp||0)+Number(helmet?.hp||0)
    let baseMaxHp=enchantedMaxHp(Number(heroStats?.maxHp??classStats?.maxHp??st.max_hp)+gearHp,heroStats?0:enchanted.hpPct)
    if(!heroId)heroCombatHp=classCombatHp(st.hp,Number(st.max_hp)+gearHp,baseMaxHp)
    const equippedRelic=await activeRelic(c,jid)
    const eclipseAdjusted=eclipseStats({atk,def,hp:heroCombatHp,maxHp:baseMaxHp},equippedRelic)
    ;({atk,def,maxHp:baseMaxHp,hp:heroCombatHp}=eclipseAdjusted)
    const vital=applyVitalCombatHp(heroCombatHp,baseMaxHp,Number(petBonus.hp||0),Number(teamSynergy.hp||0))
    const effectiveMaxHp=vital.maxHp
    // Versão 3: HP percentual temporário incluído na projeção do herói.
    // A fonte persistida continua sem bônus do pet, para evitar duplicação.
    // Versão 2: proporcional ao HP total, incluindo armas, armaduras e elmo.
    // Participantes antigos são reprojetados uma única vez após a atualização.
    if(heroId && (Number(existingParticipant.heroHpProjectionVersion||0)!==3
      || !heroSameSourceHp || Number(existingParticipant.vitalCombatMaxHp)!==effectiveMaxHp
      || !Number.isFinite(Number(existingParticipant.heroLastHp)))){
      heroCombatHp=applyVitalCombatHp(heroEffectiveCombatHp(st,heroStats,gearHp),baseMaxHp,Number(petBonus.hp||0),Number(teamSynergy.hp||0)).hp
    }
    if(!heroId)heroCombatHp=vital.hp
    const petCritChance=Math.max(0,Number(petBonus.crit||0)+Number(teamSynergy.crit||0))
    const gearCritChance=Math.max(0,Number(weapon?.crit||0)+Number(armor?.crit||0)+Number(boots?.crit||0)+Number(helmet?.crit||0))
    const baseCritChance=.10
    const roll=Math.random()
    const totalCritChance=Math.max(0,baseCritChance+gearCritChance+petCritChance+enchanted.crit+classCritBonus(st.class_id,st.class_applied&&!heroId,heroId?0:awakeningStage,'boss')+Number(equippedRelic?.bossCrit||0))
    const innateCrit=classesOnlyRebootEnabled()?classCritBonus(st.class_id,st.class_applied&&!heroId,heroId?0:awakeningStage,'boss'):0
    const effectiveCritChance=effectivePveCritChance(totalCritChance,BOSS_CRIT_RESISTANCE,innateCrit)
    const crit=roll<effectiveCritChance
    const petCrit=crit&&roll>=Math.min(effectiveCritChance,baseCritChance+gearCritChance)
    const gearCrit=crit&&!petCrit
    const petMultiplier=1+petBonus.damage+Number(teamSynergy.attack||0)
    const variance=.85+Math.random()*.45
    const rawBase=Math.max(5,Math.floor(atk*variance))
    const baselineWithGearCrit=Math.max(5,Math.floor(rawBase*(gearCrit?1.5:1)))
    const oilBonus=existingParticipant.oilActive?Math.max(1,Math.floor(baselineWithGearCrit*.06)):0
    const baseDamage=Math.max(5,Math.floor(rawBase*petMultiplier*(crit?1.5:1))+oilBonus)
    const passiveHit=heroId
      ?{...heroAttack({heroId,damage:baseDamage,hp:heroCombatHp,maxHp:effectiveMaxHp,
        attackIndex:Number(existingParticipant.attacks||0)+1,context:'boss',state:existingParticipant.heroState,masteryStage:heroMasteryStage,gear:heroGear}),
        lastProcAttack:existingParticipant.classLastProcAttack,awakeningState:existingParticipant.awakeningState}
      :classAttack({classId:st.class_id,applied:st.class_applied,damage:baseDamage,critical:crit,hp:heroCombatHp,maxHp:effectiveMaxHp,attackIndex:Number(existingParticipant.attacks||0)+1,context:'boss',lastProcAttack:Number(existingParticipant.classLastProcAttack||0),awakeningStage,awakeningState:existingParticipant.awakeningState})
    const ruptura=gameType==='boss_event'&&s.eventId==='ruptura_estelar'
    const faseAnterior=ruptura?Math.max(1,Number(s.phase||1)):1
    const eclipseRelic=equippedRelic
    const relicDamage=eclipseRelic?.boss?Math.max(1,Math.round(passiveHit.damage*eclipseRelic.boss)):0
    let damage=(ruptura&&faseAnterior===3?Math.floor(passiveHit.damage*1.10):passiveHit.damage)+relicDamage+Math.round(rawBase*(crit?1.5:1)*Number(enchanted.damage||0))
    if(s.eventId===COLLAB_FARM_ID){
      // Cada participante pode remover no máximo 60% do HP da fase, sem exceções.
      // O cap vale para ataques manuais e automáticos, incluindo críticos e pets.
      damage=Math.min(Math.max(0,damage),Math.max(0,Number(s.hp||0)),
        collabRemainingPersonalDamage(s.maxHp,existingParticipant.damage||0))
    }else if(rebootEconomyEnabled()||s.eventId==='sete_pecados'||s.eventId===TITAN_EVENT_ID){
      damage=Math.min(Math.max(0,damage),Math.max(0,Number(s.hp||0)))
    }

    const petDamage=pet?Math.max(0,baseDamage-baselineWithGearCrit-oilBonus):0
    if(s.eventId===TEMP_BOSS_ID){const hit=tempBossHit(s.hp,damage);damage=hit.damage;s.hp=hit.hp}
    else s.hp=Math.max(0,Number(s.hp)-damage)
    const eclipseCombat=s.eventId===ECLIPSE.id
    const guardianCombat=s.eventId===NATAL_GUARDIAN.id
    const vharzunCombat=s.eventId===VHARZUN.id
    const previousPhase=vharzunCombat?vharzunPhase(Number(s.hp)+damage).phase:guardianCombat?natalGuardianPhase(Number(s.hp)+damage).phase:eclipseCombat?eclipsePhase(Number(s.hp)+damage,s.maxHp).phase:faseAnterior
    const eclipseStage=eclipseCombat?eclipsePhase(s.hp,s.maxHp):null
    const guardianStage=guardianCombat?natalGuardianPhase(s.hp):null
    const vharzunStage=vharzunCombat?vharzunPhase(s.hp):null
    const nextPhase=vharzunStage?vharzunStage.phase:guardianStage?guardianStage.phase:eclipseStage?eclipseStage.phase:ruptura?(s.hp<=s.maxHp/3?3:(s.hp<=s.maxHp*2/3?2:1)):faseAnterior
    const phaseChanged=(ruptura||eclipseCombat||guardianCombat||vharzunCombat)&&nextPhase>previousPhase?nextPhase:0
    if(ruptura||eclipseCombat||guardianCombat||vharzunCombat)s.phase=nextPhase
    if(eclipseStage)s.atk=eclipseStage.atk
    if(guardianStage)s.atk=guardianStage.atk
    if(vharzunStage)s.atk=vharzunStage.atk
    const old=existingParticipant
    const attackCount=Number(old.attacks||0)+1
    s.participants[jid]={
      ...old,
      damage:Number(old.damage||0)+damage,
      name:old.name||name||'Jogador',
      attacks:attackCount,
      phases:ruptura?[...new Set([...(Array.isArray(old.phases)?old.phases:[]),faseAnterior])]:old.phases,
      petHealing:Number(old.petHealing||0),
      activePetSlot,
      lastAttackAt:bossNow,
      usePet:Boolean(usePet),
      ...(rebootEconomyEnabled()?{petRewardBonus:pet&&usePet?{xp:petBonus.xp,drop:petBonus.drop}:{xp:0,drop:0}}:{}),
      classLastProcAttack:passiveHit.lastProcAttack,
      awakeningState:passiveHit.awakeningState,
      heroId,heroMasteryStage,heroHpProjectionVersion:heroId?3:undefined,vitalCombatMaxHp:effectiveMaxHp,heroState:heroId?passiveHit.state:existingParticipant.heroState
    }
    let php=Math.min(Number(heroCombatHp)+passiveHit.heal,effectiveMaxHp),bossDamage=0,bossCritical=false,autoHeal=null,petSkillHeal=null,vitalPulseEvent=null
    let missionClassHeal=Math.max(0,Math.floor(php-Number(heroCombatHp)))
    const missionSourceKey='boss:'+String(s.mode||'common')+':'+String(s.startedAt||s.endsAt||0)+':'+String(bossNow)+':'+attackCount+':'+jid
    if(s.hp>0){
      const dodged=petBonus.dodge>0&&Math.random()<petBonus.dodge
      bossCritical=!dodged&&Math.random()<.05
      const bossRawDamage=dodged?0:Math.max(1,Math.round((Number(s.atk||18)*(ruptura?(faseAnterior===2?1.15:faseAnterior===3?1.20:1):1)-def*.22)*(.8+Math.random()*.4)*(1-petBonus.defense)*(1-Number(teamSynergy.defense||0))*(bossCritical?1.5:1)))
      const defResult=heroId
        ?{...heroDefense({heroId,damage:bossRawDamage,state:s.participants[jid].heroState,gear:heroGear}),
          awakeningState:s.participants[jid].awakeningState}
        :classDefense({classId:st.class_id,applied:st.class_applied,damage:bossRawDamage,context:'boss',hp:php,maxHp:effectiveMaxHp,awakeningStage,awakeningState:s.participants[jid].awakeningState,equipmentDodge:equippedDodge(st.boot_id,st.armor_id,enchanted.dodge),petDodge:Number(petBonus.dodge||0)})
      if(heroId)s.participants[jid].heroState=defResult.state
      bossDamage=defResult.damage
      s.participants[jid].awakeningState=defResult.awakeningState
      const missionBeforeDefenseHeal=Math.max(0,php-bossDamage)
      php=Math.max(0,php-bossDamage+Number(defResult.healAfter||0))
      missionClassHeal+=Math.max(0,Math.floor(Math.min(php,effectiveMaxHp)-missionBeforeDefenseHeal))
      if(pet){
        const petTaken=petCollarDamage(Math.max(1,Math.round(Number(s.atk||18)*(.30+Math.random()*.22)*(1-Math.min(.75,Number(petBonus.defense||0))))),classesOnlyRebootEnabled()?pet.collar_id:null)
        pet.hp=Math.max(0,Number(pet.hp)-petTaken)
        pet.petDamageTaken=petTaken
        pet.petFainted=pet.hp<=0
        // Boss/eventos seguem a mesma política preventiva da Raid:
        // abaixo de 35% de HP, usa automaticamente a menor poção de pet
        // suficiente. Em 0 HP, preserva a prioridade de troca para o Reserva.
        const maxPetHp=Number(pet.max_hp||petMaxHp(pet.level,pet.xp,pet.species))
        if(!pet.petFainted && !autoPetHeal && maxPetHp>0 && Number(pet.hp)/maxPetHp<.35){
          const healed=await healBossCombatPet(c,jid,pet,Number(s.atk||18))
          if(healed)autoPetHeal=healed
        }
        await persistBossCombatPet(c,jid,pet)
        if(pet.petFainted){
          let switched=false
          if(Number(pet.teamSlot||1)===1){
            const reserve=await loadBossCombatPet(c,jid,3)
            if(reserve&&Number(reserve.hp)>0&&Number(reserve.energy)>=2){
              petSwitch={from:pet.name,to:reserve.name}
              s.participants[jid].activePetSlot=3
              switched=true
            }
          }
          // Mesmo comportamento da Raid: sem Reserva disponível, o pet usa
          // automaticamente a menor poção suficiente quando chegar a 0 HP.
          if(!switched&&!autoPetHeal){
            const healed=await healBossCombatPet(c,jid,pet,Number(s.atk||18))
            if(healed)autoPetHeal=healed
          }
        }
      }
      // Skill de cura do pet principal: ativa por ciclos do próprio jogador.
      // Não ressuscita e ocorre antes da poção automática.
      const healCooldown=Math.max(0,Number(petBonus.healCooldown||0))
      if(
        pet && Number(pet.hp)>0 && php>0 && effectiveMaxHp>0 &&
        Number(petBonus.healPct||0)>0 && healCooldown>0 &&
        attackCount%healCooldown===0 &&
        php/effectiveMaxHp<.70
      ){
        const requested=Math.max(1,Math.round(effectiveMaxHp*Number(petBonus.healPct)))
        const beforeHeal=php
        php=Math.min(effectiveMaxHp,php+requested)
        const healed=Math.max(0,php-beforeHeal)
        if(healed>0){
          s.participants[jid].petHealing=Number(s.participants[jid].petHealing||0)+healed
          petSkillHeal={
            name:pet.name,
            species:pet.species,
            heal:healed,
            hp:php,
            maxHp:effectiveMaxHp,
            cooldown:healCooldown
          }
        }
      }

      if(php<=0){
        const ids=['pocao_p','pocao_m','pocao_m_bolsa_alpha','pocao_g','elixir_supremo']
        const names={pocao_p:'Poção Pequena',pocao_m:'Poção Média',pocao_m_bolsa_alpha:'Poção Média (Bolsa Família Alpha)',pocao_g:'Poção Grande',elixir_supremo:'Elixir Supremo'}
        const inv=(await c.query('SELECT item_id,quantity FROM inventories WHERE jid=$1 AND quantity>0 AND item_id=ANY($2::text[]) FOR UPDATE',[jid,ids])).rows
        const available=inv.map(x=>({...x,heal:playerPotionHealAmount(x.item_id,effectiveMaxHp)})).sort((a,b)=>a.heal-b.heal)
        const chosen=available.find(x=>x.heal>=effectiveMaxHp)||available[available.length-1]
        if(chosen){php=Math.min(effectiveMaxHp,chosen.heal);await c.query('UPDATE inventories SET quantity=quantity-1 WHERE jid=$1 AND item_id=$2',[jid,chosen.item_id]);autoHeal={name:names[chosen.item_id],hp:php}}
      }
      const heart=vitalPulseHeal(php,effectiveMaxHp,Boolean(s.participants[jid].vitalPulseUsed),Number(teamSynergy.vitalPulse||0))
      if(heart.used&&!s.participants[jid].vitalPulseUsed){
        php=heart.hp
        s.participants[jid].vitalPulseUsed=true
        s.participants[jid].petHealing=Number(s.participants[jid].petHealing||0)+heart.heal
        vitalPulseEvent={name:'Coração Eterno',heal:heart.heal,hp:php,maxHp:effectiveMaxHp}
      }
      let recordedHp=restoreVitalPersistentHp(php,effectiveMaxHp,Number(st.max_hp)+gearHp);
      if(heroId){
        const settled=persistHeroHpDelta({
          previousPersistentHp:st.hp,previousCombatHp:heroCombatHp,
          currentCombatHp:php,combatMaxHp:effectiveMaxHp,persistentMaxHp:Number(st.max_hp)+gearHp,
          remainder:heroHpRemainder
        });
        recordedHp=settled.hp;
        s.participants[jid].heroStoredHp=recordedHp;
        s.participants[jid].heroLastHp=php;
        s.participants[jid].heroHpRemainder=settled.remainder;
      }
      await c.query('UPDATE stats SET hp=$1 WHERE jid=$2',[recordedHp,jid])
    }
    await recordPlayerDamage(c,jid,'boss',damage,crit,heroId)
    if(Number(s.hp)<=0){
      // Só creditar maestria em Boss derrotado, para todos os colaboradores.
      // A chave por Boss/fase impede crédito duplicado em retries e replays.
      const contributors=Object.entries(s.participants||{}).map(([playerJid,p])=>({...p,jid:playerJid}))
      const total=contributors.reduce((sum,p)=>sum+Math.max(0,Number(p.damage||0)),0)
      const phase=String(s.phaseIndex??s.phase??0)
      const runKey='boss:'+String(s.eventId||s.mode||'common')+':'+String(s.startedAt||s.endsAt||0)+':'+phase
      if(total>0){
        for(const contributor of contributors){
          const dealt=Math.max(0,Number(contributor.damage||0))
          if(!contributor.jid||!contributor.heroId||dealt<2500||dealt/total<.02)continue
          const awardKey=runKey+':'+contributor.jid
          await awardPlayableHeroLevel(c,{jid:contributor.jid,heroId:contributor.heroId,
            awardKey,xp:115})
          await awardPlayableHeroMastery(c,{jid:contributor.jid,heroId:contributor.heroId,
            awardKey,xp:75})
        }
      }
    }
    if(s.hp<=0&&s.eventId===TITAN_EVENT_ID){
      const result=await defeatTitanPhase(c,s)
      return {dead:true,mode:s.mode,eventId:s.eventId,damage,bossDamage,bossCritical,
        playerHp:php,hp:0,maxHp:s.maxHp,players:result.rewards.length,rewards:result.rewards,
        nextPhase:result.next||null,finalCompleted:result.completed,
        autoHeal,autoPetHeal,petSkillHeal,vitalPulseEvent,petSwitch,autoPetEnergy,petUnavailable,
        petUnavailableReason:petNoHp?'hp':(petNoEnergy?'energy':null),
        petFainted:Boolean(pet?.petFainted&&!petSwitch)}
    }
    if(s.hp<=0&&s.eventId===CALCANHAR_ID){
      const result=await settleCalcanhar(c,s,true)
      return {dead:true,mode:s.mode,damage,bossDamage,bossCritical,
        playerHp:php,hp:0,maxHp:s.maxHp,players:result.rewards.length,rewards:result.rewards,
        autoHeal,autoPetHeal,petSkillHeal,vitalPulseEvent,petSwitch,autoPetEnergy,petUnavailable,
        petUnavailableReason:petNoHp?'hp':(petNoEnergy?'energy':null),
        petFainted:Boolean(pet?.petFainted&&!petSwitch)}
    }
    if(s.hp<=0&&s.eventId===COLLAB_FARM_ID){
      const outcome=await settleCollabFarmPhase(c,s)
      return {dead:true,mode:s.mode,eventId:s.eventId,damage,bossDamage,bossCritical,
        playerHp:php,hp:0,maxHp:s.maxHp,players:outcome.rewards.length,rewards:outcome.rewards,
        nextPhase:outcome.next||null,phaseIndex:outcome.phaseIndex,finalCompleted:outcome.completed,
        autoHeal,autoPetHeal,petSkillHeal,vitalPulseEvent,petSwitch,autoPetEnergy,petUnavailable,
        petUnavailableReason:petNoHp?'hp':(petNoEnergy?'energy':null),
        petFainted:Boolean(pet?.petFainted&&!petSwitch)}
    }
    if(s.hp<=0&&s.eventId==='sete_pecados'){
      const outcome=await settlePecadoPhase(c,s,chat)
      return {dead:true,mode:s.mode,eventId:s.eventId,damage,bossDamage,bossCritical,
        playerHp:php,hp:0,maxHp:s.maxHp,players:outcome.rewards.length,rewards:outcome.rewards,
        nextPhase:outcome.next||null,phaseIndex:outcome.phaseIndex,finalCompleted:outcome.completed,
        autoHeal,autoPetHeal,petSkillHeal,vitalPulseEvent,petSwitch,autoPetEnergy,petUnavailable,
        petUnavailableReason:petNoHp?'hp':(petNoEnergy?'energy':null),
        petFainted:Boolean(pet?.petFainted&&!petSwitch)}
    }
    if(s.hp<=0&&s.eventId===VHARZUN.id){
      const result=await settleVharzunEvent(c,s,true)
      return {dead:true,mode:s.mode,eventId:s.eventId,endsAt:Number(s.endsAt),damage,missionSourceKey,bossDamage,bossCritical,playerHp:php,hp:0,maxHp:s.maxHp,players:result.rewards.length,rewards:result.rewards,autoHeal,autoPetHeal,petSkillHeal,vitalPulseEvent,petSwitch,autoPetEnergy,petUnavailable}
    }
    if(s.hp<=0&&s.eventId===NATAL_GUARDIAN.id){
      const result=await settleGuardian(c,s,true)
      return {dead:true,mode:s.mode,eventId:s.eventId,damage,missionSourceKey,bossDamage,bossCritical,playerHp:php,hp:0,maxHp:s.maxHp,players:result.rewards.length,rewards:result.rewards,autoHeal,autoPetHeal,petSkillHeal,vitalPulseEvent,petSwitch,autoPetEnergy,petUnavailable}
    }
    if(s.hp<=0&&s.eventId===ECLIPSE.id){
      const result=await settleEclipse(c,s,true)
      return {dead:true,mode:s.mode,eventId:s.eventId,damage,missionSourceKey,bossDamage,bossCritical,playerHp:php,hp:0,maxHp:s.maxHp,players:result.rewards.length,rewards:result.rewards,autoHeal,autoPetHeal,petSkillHeal,vitalPulseEvent,petSwitch,autoPetEnergy,petUnavailable}
    }
    if(s.hp<=0&&s.eventId===INICIO_MADRUGADA_ID){
      const result=await settleInicioMadrugada(c,s,true)
      return {dead:true,mode:s.mode,damage,bossDamage,bossCritical,phaseChanged,
        playerHp:php,hp:0,maxHp:s.maxHp,players:result.rewards.length,rewards:result.rewards,
        autoHeal,autoPetHeal,petSkillHeal,vitalPulseEvent,petSwitch,autoPetEnergy,petUnavailable,
        petUnavailableReason:petNoHp?'hp':(petNoEnergy?'energy':null),
        petFainted:Boolean(pet?.petFainted&&!petSwitch)}
    }
    if(s.hp<=0&&s.eventId===CAM_ID){
      const result=await finishCam(c,s,true)
      return {dead:true,mode:s.mode,damage,bossDamage,bossCritical,phaseChanged,playerHp:php,hp:0,maxHp:s.maxHp,players:result.rewards.length,rewards:result.rewards,autoHeal,autoPetHeal,petSkillHeal,vitalPulseEvent,petSwitch,autoPetEnergy,petUnavailable,petUnavailableReason:petNoHp?'hp':(petNoEnergy?'energy':null),petFainted:Boolean(pet?.petFainted&&!petSwitch)}
    }
    if(s.hp<=0&&s.eventId===AURORA_ID){
      const result=await settleAurora(c,s,true)
      return {dead:true,mode:s.mode,damage,bossDamage,bossCritical,phaseChanged,
        playerHp:php,hp:0,maxHp:s.maxHp,players:result.rewards.length,rewards:result.rewards,
        autoHeal,autoPetHeal,petSkillHeal,vitalPulseEvent,petSwitch,autoPetEnergy,petUnavailable,
        petUnavailableReason:petNoHp?'hp':(petNoEnergy?'energy':null),
        petFainted:Boolean(pet?.petFainted&&!petSwitch)}
    }
    if(s.hp<=0&&ruptura){
      const result=await premiarRupturaEstelar(c,s,chat,'defeated')
      return {dead:true,mode:s.mode,damage,bossDamage,bossCritical,phase:nextPhase,phaseChanged,
        playerHp:php,hp:0,maxHp:s.maxHp,players:result.rewards.length,rewards:result.rewards,
        autoHeal,autoPetHeal,petSkillHeal,vitalPulseEvent,petSwitch,autoPetEnergy,petUnavailable,
        petUnavailableReason:petNoHp?'hp':(petNoEnergy?'energy':null),
        petFainted:Boolean(pet?.petFainted&&!petSwitch)}
    }
    if(s.hp<=0){
      const entries=Object.entries(s.participants).map(([pjid,v])=>({
        jid:pjid,
        damage:Number(v.damage||0),
        name:v.name||'Jogador',
        attacks:Number(v.attacks||0),
        petHealing:Number(v.petHealing||0),
        petRewardBonus:v.usePet===false?{xp:0,drop:0}:v.petRewardBonus
      })).sort((a,b)=>b.damage-a.damage)
      const moneyMultiplier=await getDoubleEventMultiplier(c,'money')
      const xpMultiplier=await getDoubleEventMultiplier(c,'xp')
      const total=entries.reduce((n,x)=>n+x.damage,0)||1,rewards=[]
      const weeklyCashShares=s.mode==='weekly'?weeklyBossCashPoolShares(s.weekendKey,entries):null
      for(let i=0;i<entries.length;i++){
        const p=entries[i],position=i+1,share=p.damage/total
        const pp=(await c.query('SELECT species,name,level FROM pets WHERE jid=$1',[p.jid])).rows[0]||null
        const pb=rebootEconomyEnabled()?(p.petRewardBonus||{xp:0,drop:0}):petBossBonus(pp)
        const weekly=s.mode==='weekly'
        const eventMode=s.mode==='event'
        let commonV2=rebootEconomyEnabled()&&!weekly?commonBossRewardV2(p.damage,total):null
        // Recompensa global por jogador: trocar de grupo não reinicia a janela.
        // Cooldown e pagamento são atômicos na mesma transação de liquidação.
        if(commonV2&&commonV2.xp>0&&!eventMode){
          const cd=await claimCooldown(c,`v2:common-boss-reward:${p.jid}`,3600)
          if(!cd.ok) commonV2={cash:0,xp:0,boxChance:0}
        }
        const tier=weekly?((upgradedWeeklyEdition(s.weekendKey)?BOSS_PLACEMENT:OLD_BOSS_PLACEMENT)[i]||{cash:0,xp:0}):{cash:0,xp:0}
        let cash=0,exp=0,petXp=0,petXpTeam=[],drops=[]
        if(eventMode&&!rebootEconomyEnabled()){
          const night=s.eventId==='night_0303'
          const night0404=s.eventId===NIGHT_EVENT_ID
          const siege=s.eventId==='cerco_colosso'
          const positionXp=[900,600,350,200,100][i]||50
          const localMult=night?2:1
          cash=night0404?Math.round(2500+60000*share):siege?Math.round(3000+25000*share):Math.round((5000+Math.floor(80000*share))*moneyMultiplier*localMult)
          exp=night0404?Math.round((450+4500*share)*(1+pb.xp)):siege?Math.round(Math.floor((700+3500*share+positionXp)*(1+pb.xp))):Math.round(Math.floor((900+6000*share+positionXp)*(1+pb.xp))*xpMultiplier*localMult)
          await credit(c,p.jid,cash,siege?'boss_event_cerco':(night?'boss_event_night_0303':night0404?'boss_event_night_0404':'boss_event_eclipse'))
          await grantExpInTransaction(c,p.jid,await halloweenPveXp(c,p.jid,exp),{chatJid:chat})
          if(pp){
            petXp=night0404?Math.round(100+500*share):siege?Math.round(180+700*share+(i===0?180:i===1?90:0)):Math.round(Math.floor(200+1200*share+(i===0?300:i===1?150:0))*xpMultiplier*localMult)
            petXpTeam=await grantTeamPetXp(c,p.jid,petXp)
          }
          if(night0404){
            // Derrota do Boss é condição obrigatória; esta seção roda apenas em HP zero.
            // Qualquer participante com 25 mil ou mais recebe 1 bota, independentemente do ranking.
            if(p.damage>=NIGHT_EVENT_MIN_DAMAGE){
              drops.push(await grantBossItem(c,p.jid,{id:'bota_celestial',name:'Bota Celestial Lendária (+10 VEL)',rarity:'Lendário'}))
              if(i===0){
                const bat=await c.query(`INSERT INTO pet_collection
                  (jid,species,name,level,xp,hunger,hygiene,energy,power,hp,max_hp,active)
                  VALUES($1,'morcego_madrugada','🦇 Morcego da Madrugada',1,0,100,100,100,160,160,160,FALSE)
                  RETURNING id`,[p.jid])
                drops.push({id:'morcego_madrugada',name:'🦇 Morcego da Madrugada — Coringa (+6% CRIT / +5% esquiva) (Pet #'+bat.rows[0].id+')',rarity:'Evento Único'})
              }
            }
          }else if(siege){
            if(p.damage>=1500 && Math.random()<.35){
              drops.push(await grantBossItem(c,p.jid,{id:'colete_vital',name:'Colete Vital (+18 DEF / +60 HP)',rarity:'Raro'}))
            }
            if(i===0){
              drops.push(await grantBossItem(c,p.jid,{id:'armadura_colosso',name:'Armadura do Colosso (+52 DEF / +140 HP / +4% CRIT)',rarity:'Evento'}))
            }else if(i===1 && Math.random()<.65){
              drops.push(await grantBossItem(c,p.jid,{id:'couraca_predador',name:'Couraça do Predador (+38 DEF / +90 HP / +3% CRIT)',rarity:'Épico'}))
            }else if(i===2 && Math.random()<.35){
              drops.push(await grantBossItem(c,p.jid,{id:'couraca_predador',name:'Couraça do Predador (+38 DEF / +90 HP / +3% CRIT)',rarity:'Épico'}))
            }
            if(i<3) drops.push(await grantBossItem(c,p.jid,{id:'caixa_rara',name:'Caixa Rara — Cerco',rarity:'Raro'}))
          }else if(night){
            const groupBonus=entries.filter(x=>x.damage>=500).length>=3
            if(p.damage>=500){
              drops.push(await grantBossItem(c,p.jid,{id:'caixa_epica',name:'Caixa Épica',rarity:'Épico'}))
              const mark=(await c.query('SELECT quantity FROM inventories WHERE jid=$1 AND item_id=$2',[p.jid,'marca_insone'])).rows[0]
              if(Number(mark?.quantity||0)<1) drops.push(await grantBossItem(c,p.jid,{id:'marca_insone',name:'Marca do Insone',rarity:'Evento Único'}))
              await c.query(`INSERT INTO inventories(jid,item_id,quantity) VALUES($1,'nucleo_pedra',2)
                ON CONFLICT(jid,item_id) DO UPDATE SET quantity=inventories.quantity+2`,[p.jid])
              drops.push({id:'nucleo_pedra',name:'Fragmento do Núcleo de Pedra ×2',rarity:'Incomum'})
              if(groupBonus&&Math.random()<.25) drops.push(await grantBossItem(c,p.jid,{id:'caixa_rara',name:'Caixa Rara — bônus coletivo',rarity:'Raro'}))
            }
            if(i===0){
              const crown=(await c.query('SELECT quantity FROM inventories WHERE jid=$1 AND item_id=$2',[p.jid,'coroa_madrugada'])).rows[0]
              if(Number(crown?.quantity||0)<1) drops.push(await grantBossItem(c,p.jid,{id:'coroa_madrugada',name:'Coroa da Madrugada (+20 ATK / +50 DEF)',rarity:'Evento Único'}))
            }
          }else{
            if(i===0) drops.push(await grantBossItem(c,p.jid,{id:'caixa_epica',name:'Caixa Épica',rarity:'Épico'}))
            else if(i<3) drops.push(await grantBossItem(c,p.jid,{id:'caixa_rara',name:'Caixa Rara',rarity:'Raro'}))
            else if(Math.random()<.35) drops.push(await grantBossItem(c,p.jid,{id:'caixa_sorte',name:'Caixa da Sorte',rarity:'Comum'}))
            const uniqueBase=[.25,.18,.12,.08,.06][i]||.05
            const relic=await maybeGrantEventRelic(c,p.jid,Math.min(.35,uniqueBase+Number(pb.drop||0)))
            if(relic) drops.push(relic)
          }
        }else{
          // Boss comum permanece inalterado. No Superboss, usa apenas o dano
          // real já registrado para liberar o bônus extra de dinheiro e XP.
          // Nada é debitado do jogador, e os prêmios só são pagos na vitória.
          const v2Reward=weekly&&rebootEconomyEnabled()?rebootWeeklyBossReward({
            position,damage:p.damage,totalDamage:total,weekendKey:s.weekendKey
          }):null
          const golemBonus=weekly?weeklyGolemPayoutIncrease({
            weekendKey:s.weekendKey,position,damage:p.damage
          }):{cash:0,xp:0}
          // A partir de 20/11, o dinheiro do Superboss soma exatamente R$ 50 mi.
          // Sem multiplicador nem cash fixo por posicao ou por evento.
          cash=v2Reward?(weeklyCashShares?.get(p.jid)||0):weeklyCashShares===null
            ?(weekly?5000+Math.floor(150000*share)+tier.cash+golemBonus.cash:150+Math.floor(2500*share))*moneyMultiplier
              +(weekly?weeklyGolemV2Cash({weekendKey:s.weekendKey,position,damage:p.damage}):0)
            :(weeklyCashShares.get(p.jid)||0)
          const weeklyNov13Xp=weekly&&!rebootEconomyEnabled()?golem20261113Xp(s.weekendKey,position,p.damage):null
          const baseXp=weeklyNov13Xp===null
            ?(weekly?150+1000*share+tier.xp+golemBonus.xp:10+35*share)
            :weeklyNov13Xp
          exp=v2Reward?Math.floor(v2Reward.xp*(1+Number(pb.xp||0))):Math.floor(baseXp*(1+pb.xp))*xpMultiplier
          if(commonV2){cash=commonV2.cash;exp=commonV2.xp}
          if(rebootEconomyEnabled()&&exp>0)exp=await applyV2OwnerEvent(c,p.jid,['xp'],exp)
          if(!commonV2||cash>0) await credit(c,p.jid,cash,weekly?'boss_weekend':(eventMode?'boss_event_eclipse_v2':'boss_common'))
          if(!commonV2||exp>0) await grantExpInTransaction(c,p.jid,v2Reward?exp:await halloweenPveXp(c,p.jid,exp),{chatJid:chat})
          if(pp&&(!commonV2||commonV2.xp>0)){
            petXp=weekly
              ? Math.round(80+260*share+(i===0?80:i===1?40:0))
              : Math.max(5,Math.round(12+35*share))
            petXpTeam=await grantTeamPetXp(c,p.jid,petXp)
          }
          if(commonV2){
            if(commonV2.boxChance>0&&Math.random()<Math.min(.05,commonV2.boxChance+Number(pb.drop||0)*.10))drops.push(await grantBossItem(c,p.jid,{id:'caixa_sorte',name:'Caixa da Sorte',rarity:'Comum'}))
          }else if(v2Reward){
            const boxes={caixa_epica:{name:'Caixa Épica',rarity:'Épico'},caixa_rara:{name:'Caixa Rara',rarity:'Raro'},caixa_sorte:{name:'Caixa da Sorte',rarity:'Comum'}}
            if(v2Reward.box){
              const qty=v2Reward.boxQty??1
              if(qty===1) drops.push(await grantBossItem(c,p.jid,{id:v2Reward.box,...boxes[v2Reward.box]}))
              else if(qty>1){
                await c.query('INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,$3) ON CONFLICT(jid,item_id) DO UPDATE SET quantity=inventories.quantity+EXCLUDED.quantity',[p.jid,v2Reward.box,qty])
                drops.push({id:v2Reward.box,...boxes[v2Reward.box],name:boxes[v2Reward.box].name+' ×'+qty,qty})
              }
            }
            if(v2Reward.exclusiveChance>0&&Math.random()<v2Reward.exclusiveChance+Math.min(.008,Number(pb.drop||0)*.10)){
              const item=Math.random()<.5
                ?{id:'armadura_golem',name:'Armadura do Golem Ancestral',rarity:'Lendário'}
                :{id:'martelo_golem',name:'Martelo do Golem Ancestral',rarity:'Lendário'}
              drops.push(await grantBossItem(c,p.jid,item,'weekly-boss:'+String(s.weekendKey)))
            }
          }else drops=weekly?await giveBossDrops(c,p.jid,position,pb.drop,'weekly-boss:'+String(s.weekendKey||'unknown'),position<=5?tier:null):(Math.random()<.03+Math.min(.02,pb.drop)?[await grantBossItem(c,p.jid,{id:'caixa_sorte',name:'Caixa da Sorte',rarity:'Comum'})]:[])
           if(!rebootEconomyEnabled()&&weeklyGolemV2Choice({weekendKey:s.weekendKey,position,damage:p.damage}))
             drops.push(await grantWeeklyGolemChoice(c,p.jid))
          // Top 3 do Superboss: lendárias garantidas por vitória e dano real.
          // Apenas um UPSERT de inventário por vencedor, sem timers ou consultas extra.
          // A liquidação inteira permanece na transação existente do Boss.
          const legendaryBoxes=weekly&&!rebootEconomyEnabled()?weeklyGolemLegendaryBoxCount({
            weekendKey:s.weekendKey,position,damage:p.damage
          }):0
          if(legendaryBoxes>0){
            await c.query(`INSERT INTO inventories(jid,item_id,quantity)
              VALUES($1,'caixa_lendaria',$2)
              ON CONFLICT(jid,item_id) DO UPDATE SET quantity=inventories.quantity+EXCLUDED.quantity`,
              [p.jid,legendaryBoxes])
            drops.push({id:'caixa_lendaria',name:'Caixa Lendária ×'+legendaryBoxes,rarity:'Lendário'})
          }
        }
        // A partir de 30/10, a insígnia é única POR EDIÇÃO, não um
        // item repetido toda semana. A relíquia é equipável em !reliquias:
        // apenas UMA insígnia equipada por jogador e nunca afeta PvP.
        // Exige 10 mil de dano real para evitar prêmio de ataque único.
        if(weekly&&Number(p.damage||0)>=(upgradedWeeklyEdition(s.weekendKey)?10000:1)){
          if(upgradedWeeklyEdition(s.weekendKey)){
            const insignia=weeklyInsignia(s.weekendKey,position===1)
            if(!insignia)throw Error('Edição semanal inválida para prêmio de insígnia.')
            await c.query(`
              INSERT INTO items(id,name,description,category,price,rarity,sellable,stackable)
              VALUES($1,$2,$3,'special',0,'event',FALSE,FALSE)
              ON CONFLICT(id) DO NOTHING
            `,[insignia.id,insignia.name,
               'Insígnia exclusiva do Superboss da semana '+String(s.weekendKey)+'. '+insignia.effect])
            await c.query(`
              INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,1)
              ON CONFLICT(jid,item_id) DO UPDATE
              SET quantity=GREATEST(inventories.quantity,1)
            `,[p.jid,insignia.id])
            drops.push({id:insignia.id,name:insignia.name+' ('+insignia.effect+')',rarity:insignia.rarity})
          }else{
            // Regra histórica: não altera resultados de semanas anteriores.
            const insignia=position===1
              ?{id:'insignia_tita_ancestral',name:'Insígnia do Titã Ancestral (+3% dano / +1pp CRIT Boss e Raid)',rarity:'Lendário Exclusivo'}
              :{id:'insignia_eco_ancestral',name:'Insígnia do Eco Ancestral (+1% dano Boss e Raid)',rarity:'Evento Único'}
            drops.push(await grantBossItem(c,p.jid,insignia,'weekly-boss:'+String(s.weekendKey||'unknown')))
          }
        }
        // Reclassificação é recompensa de endgame: só entra no sorteio a partir do Nv.100.
        // Boss comum e Boss de evento: 1%. Superboss semanal: 3%.
        const reclassDrop=s.eventId===NIGHT_EVENT_ID||(commonV2&&commonV2.xp===0)?null:await maybeGrantReclassScroll(c,p.jid,weekly?'weekly':(eventMode?'event':'common'))
        if(reclassDrop) drops.push(reclassDrop)
        const natalStars=weekly&&s.weekendKey&&Number(p.damage||0)>=10000?await awardNatalStars(c,p.jid,'weekly:'+s.weekendKey,'weeklyBoss',{completed:true,won:true},{enabled:natalRuntimeEnabled()}):0
        rewards.push({...p,...(natalStars?{natalStars}:{}),position,cash,exp,petXp,petXpTeam,drops,share,pet:pp?{name:pp.name,species:pp.species,bonus:pb.label}:null})
      }
      if(s.mode==='event'){
        const schedule=bossEventFridayInfo()
        const marker={
          ...s,
          mode:'event_completed',
          active:false,
          hp:0,
          participants:{},
          // Snapshot transacional. Reenviar o resultado nunca redistribui premios.
          result:{bossName:s.name,maxHp:Number(s.maxHp||0),
            rewards:rewards.map(p=>({jid:p.jid,name:p.name,position:p.position,
              damage:p.damage,cash:p.cash,exp:p.exp,petXp:p.petXp,
              petXpTeam:p.petXpTeam,drops:p.drops}))},
          scheduleKey:s.scheduleKey||(schedule.due?schedule.fridayKey:null),
          completedAt:Date.now()
        }
        await saveGame(c,GLOBAL_BOSS_EVENT_CHAT,'boss_event',marker)
      }else{
        const marker={mode:'completed',name:s.name,hp:0,maxHp:s.maxHp,participants:{},weekendKey:s.weekendKey,...(s.rebootV2===true?{rebootV2:true}:{}),weeklyCompleted:s.mode==='weekly'||Boolean(s.weeklyCompleted),endsAt:s.endsAt||0,lastCommonEndedAt:s.mode==='common'?Date.now():Number(s.lastCommonEndedAt||0),completedAt:Date.now(),result:bossSettlementSnapshot(s,rewards)}
        await saveGame(c,s.mode==='weekly'?GLOBAL_WEEKLY_BOSS_CHAT:chat,'boss',marker)
      }
      return {dead:true,mode:s.mode,damage,missionSourceKey,missionSupport:missionClassHeal+Number(petSkillHeal?.heal||0)+Number(vitalPulseEvent?.heal||0),bossDamage,bossCritical,oilConsumedNow,oilActive:Boolean(existingParticipant.oilActive),playerHp:php,hp:0,maxHp:s.maxHp,players:entries.length,rewards,autoHeal,autoPetHeal,petSkillHeal,vitalPulseEvent,petSwitch,autoPetEnergy,petUnavailable,petUnavailableReason:petNoHp?'hp':(petNoEnergy?'energy':null),petFainted:Boolean(pet?.petFainted&&!petSwitch)}
    }
    await saveBossAttackProgress(c,eventActive?GLOBAL_BOSS_EVENT_CHAT:bossChat,gameType,s,jid)
    return {dead:false,mode:s.mode||'common',eventId:s.eventId,endsAt:Number(s.endsAt||0),phase:s.phase||0,phaseChanged,damage,missionSourceKey,missionSupport:missionClassHeal+Number(petSkillHeal?.heal||0)+Number(vitalPulseEvent?.heal||0),bossDamage,bossCritical,oilConsumedNow,oilActive:Boolean(existingParticipant.oilActive),playerHp:php,playerMaxHp:effectiveMaxHp,playerDead:php<=0,hp:s.hp,maxHp:s.maxHp,autoHeal,autoPetHeal,petSkillHeal,vitalPulseEvent,petSwitch,autoPetEnergy,petUnavailable,petUnavailableReason:petNoHp?'hp':(petNoEnergy?'energy':null),petFainted:Boolean(pet?.petFainted&&!petSwitch),pet:pet?{name:pet.name,species:pet.species,bonus:petBonus.label,damage:petDamage,crit,energy:pet.energy,hp:Number(pet.hp),maxHp:Number(pet.max_hp||petMaxHp(pet.level,pet.xp,pet.species)),damageTaken:Number(pet.petDamageTaken||0),fainted:Boolean(pet.petFainted)}:null}
  }),{onRetry:({attempt,waitMs})=>console.warn('[Boss] deadlock SQL 40P01; transação revertida, nova tentativa',attempt,'em',waitMs,'ms')})
}
