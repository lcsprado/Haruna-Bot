import {readVharzunWeb} from './vharzun-v2.js'
import {readNatalGuardianWeb,guardianWebAttackOptions} from './natal-guardian-web-v2.js'
import {NATAL_PHASE2_PRODUCTS} from './natal-alpha-phase2-policy.js'
import {natalAction,natalRuntimeEnabled,readNatalStatus,readNatalRanking,NATAL_PRODUCTS} from './natal-alpha.js'
import {classCombatHp,classCombatStats} from './class-combat-balance.js'
import {pvpCritChance} from './pvp-crit.js'
import {listAppliedStoneUpgrades,upgradeAppliedStone,listWebEnchantOptions,applyWebEnchant,removeAppliedStone,listRecoveredStones,STONES} from './enchantments-alpha.js'
import {stoneUpgradeGroupNotice} from './stone-upgrade-policy.js'
import {buildClassSkillGuide} from './class-skill-guide.js'
import {inventoryWithCurrentGearStats} from './equipment-enchant-view.js'
import 'dotenv/config'
import crypto from 'node:crypto'
import {buildOfficialWebLoginUrl} from './web-official-link.js'
import {getWebEventCenter} from './web-event-center.js'
import {relicStatus,selectRelic,relicCatalog} from './relics.js'
import {raceState,raceBuy,raceEquip,racePaint,raceUpgrade,raceRepair,raceSolo,raceChallenge,raceAccept,raceCancel,raceRanking,raceHistory} from './racing-alpha.js'
import {RACING_CARS,RACING_COLORS,RACING_PARTS,RACING_UPGRADES,RACING_TRACKS,RACING_STRATEGIES,RACING_TIERS,RACING_TOTAL_UPGRADE_COST} from './racing-rules.js'
import {ensureWebPasswordTables,getWebCodeMode,registerWebPassword,recoverWebPassword,loginWebPassword} from './web-password-accounts.js'
import {ensureWebActionOutbox,enqueueWebAction} from './web-activity-relay.js'
import {
  db, ensureUser, getProfile, getShop, getInventory, getDailyStreak, getCareer,
  listPets, getPetTeam, getPetExpeditions, getAchievements, getRelationship, getProfileAvatar,
  listMyMarketListings, getGroupLicense, groupLicenseIsActive, LEGENDARY_PET_SUMMONS, PET_HP_PROFILES,
  petStyleLabel, getEquipmentInfo, equipmentStatsAtLevel, getDoubleRewardEvent, getLuckyBoxEvent,
  claimDaily, work, deposit, withdraw, buyItem, sellItem, equipItem, upgradeEquipment, listStarForgeWeapons, forgeWeaponStar,
  usePotion, usePetPotion, usePetEnergyItem, adoptPet, selectPet, renamePet, petAction,
  setPetTeam, summonLegendaryPetWeb, getPetCollarCatalog,buyPetCollar,craftPetCollar,equipPetCollar,getCombatProfile,calculateCombatEquipment, setPlayerClass, getGroupSettings, resolvePlayerSleep, petTeamSynergy,
  transfer, battle, arenaBattle, getArenaOptions, petDuel, dungeon, robPlayer,
  createMarketListing, listMarket, buyMarketListing, cancelMarketListing,
  openLootBoxes, openLuckyBoxes, sellDuplicateEquipment, sellItemsBatch,
  startPlayerSleep, wakePlayerEarly, getCarpinarPlans, startPlayerCarpinar, leavePlayerCarpinarEarly,
  petAdventure, startPetExpedition, startAllPetExpeditions, resolvePetExpeditions,
  claimLevelRewards, getLevelRewardPreview, getClaimedLevelRewards, leaderboard, combatLeaderboard, petLeaderboard,
  weeklyActivityLeaderboard, getPlayerRanks,
  proposeRelationship, getRelationshipProposals, acceptRelationship, rejectRelationship, divorceRelationship
} from './db.js'
import {
  getRaidCatalog, getRaidStatuses, createRaid, joinRaid, cancelRaid, startRaid, raidRound,
  startBoss, attackBoss, bossWeekendInfo,
  coinFlip, roulette, rps, startQuiz, answerQuiz, startNumberGame, guessNumber,
  startHangman, hangmanLetter, hangmanWord, createCoinDuel, acceptCoinDuel,
  createRpsDuel, acceptRpsDuel, createGroupRoulette, joinGroupRoulette, spinGroupRoulette,
  createTournament, joinTournament, startTournament
} from './games.js'
import {
  HOUSES, CARS, MOTORCYCLES, BUSINESSES, CLT_UBER_TYPES,
  getDailyMissions, getHome, getGarage, getMotorcycleGarage,
  getBusinesses, getPatrimony, getCltUberStatus,
  progressDailyMission, progressGroupMission,
  buyHouse, buyCar, sellCar, driveUber, buyMotorcycle, sellMotorcycle, deliverIfood,
  buyBusiness, collectBusinesses, upgradeBusiness, startCltUberShift, collectCltUber,
  claimDailyMissions, createClan, listClans, getClanForUser, inviteToClan, acceptClanInvite,
  leaveClan, donateClan, kickClanMember, transferClanLeadership,
  getGroupMission, claimGroupMission, getGroupMissionLeaderboard, claimGroupEvent,
  patrimonyLeaderboard, hireCltUberDriver,
  getAlphaContractBoard, acceptAlphaContract, claimAlphaContract, changeAlphaReputation
} from './progression.js'
import { getLoanOverview, LOAN_RULES, acceptLoan, rejectLoan, payLoan, createLoanOffer, getLoanCredit } from './loans.js'
import { ADOPTABLE_PETS, PET_STATUS_SPECIALTIES, SELECTABLE_PLAYER_CLASSES } from './game-catalog.js'
import {listPlayableHeroes,setPlayableHeroMode,getPlayableHeroCombatSheet} from './playable-heroes.js'
import {excludeActiveHeroPet} from './playable-heroes-core.js'
import {getAuctionWebStatus as getLegacyAuctionWebStatus,placeAuctionWebBid as placeLegacyAuctionWebBid} from './auction-bonus-20261101.js'
import {bingoV2Status,buyBingoV2Ticket,auctionV2Status,bidAuctionV2} from './reboot-events-service.js'
import {classesOnlyRebootEnabled,isRebootCollabItemId} from './reboot-classes-policy.js'
import {candidateBusinessCatalog} from './reboot-economy-policy.js'
import {rebootWebBossScope} from './reboot-web-boss-scope.js'
import { listNpcShops, getNpcShop, buyNpcShopItem } from './npc-shops.js'

async function getAuctionWebStatus(args){
  return classesOnlyRebootEnabled()?auctionV2Status(db):getLegacyAuctionWebStatus(args)
}
async function placeAuctionWebBid(args){
  return classesOnlyRebootEnabled()?bidAuctionV2(db,args.sender,Number(args.amount)):placeLegacyAuctionWebBid(args)
}

const WEB_RAID_MAX_LEVEL=Math.max(...getRaidCatalog().map(raid=>Number(raid.level)||0))
const CODE_TTL_MS = 30 * 60 * 1000
const PENDING_WEB_GROUP_TTL_MS = 10 * 60 * 1000
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000
let webTablesReady = false
let webTablesPromise = null

const sha256 = value => crypto.createHash('sha256').update(String(value)).digest('hex')
const now = () => Date.now()

function memberRef(scope,jid){
  const secret=String(process.env.WEB_MEMBER_TOKEN_SECRET||process.env.DATABASE_URL||'alpha-web-dev-only')
  return 'mref_'+crypto.createHmac('sha256',secret).update(String(scope||'global')+'\0'+String(jid||'')).digest('base64url').slice(0,22)
}
function isPrivateJid(value){
  const s=String(value||'')
  return s.endsWith('@s.whatsapp.net') || s.endsWith('@lid')
}
function sanitizePrivateRefs(value,session,scope=null){
  const refScope=scope||session?.chatJid||'global'
  if(Array.isArray(value)) return value.map(v=>sanitizePrivateRefs(v,session,refScope))
  if(value && typeof value==='object'){
    const out={}
    for(const [rawKey,rawValue] of Object.entries(value)){
      let key=rawKey
      if(isPrivateJid(rawKey)) key=rawKey===session?.jid?rawKey:memberRef(refScope,rawKey)
      else {
        const m=rawKey.match(/^(coin_duel|rps_duel):(.+)$/)
        if(m && isPrivateJid(m[2]) && m[2]!==session?.jid) key=m[1]+':'+memberRef(refScope,m[2])
      }
      out[key]=sanitizePrivateRefs(rawValue,session,refScope)
    }
    return out
  }
  if(isPrivateJid(value) && String(value)!==String(session?.jid||'')) return memberRef(refScope,value)
  return value
}

async function ensureWebTables(){
  if(webTablesReady) return
  if(webTablesPromise) return webTablesPromise
  webTablesPromise=(async()=>{
    await db.query(`
      CREATE TABLE IF NOT EXISTS web_link_codes(
        code_hash TEXT PRIMARY KEY,
        jid TEXT NOT NULL,
        chat_jid TEXT,
        expires_at BIGINT NOT NULL,
        used_at BIGINT,
        created_at BIGINT NOT NULL DEFAULT (EXTRACT(EPOCH FROM NOW())::BIGINT * 1000)
      );

      CREATE INDEX IF NOT EXISTS web_link_codes_jid_idx
        ON web_link_codes(jid,expires_at DESC);

      CREATE TABLE IF NOT EXISTS web_sessions(
        token_hash TEXT PRIMARY KEY,
        jid TEXT NOT NULL,
        chat_jid TEXT,
        expires_at BIGINT NOT NULL,
        created_at BIGINT NOT NULL,
        last_seen_at BIGINT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS web_sessions_jid_idx
        ON web_sessions(jid,expires_at DESC);

      -- Tokens minted by the former code-only Web login are NOT password proof.
      ALTER TABLE web_sessions ADD COLUMN IF NOT EXISTS auth_method TEXT NOT NULL DEFAULT 'legacy';

      CREATE TABLE IF NOT EXISTS web_pending_group_links(
        jid TEXT PRIMARY KEY,
        chat_jid TEXT NOT NULL,
        expires_at BIGINT NOT NULL,
        created_at BIGINT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS web_pending_group_links_expiry_idx
        ON web_pending_group_links(expires_at);
    `)
    await ensureWebPasswordTables(db)
    webTablesReady=true
  })().finally(()=>{ webTablesPromise=null })
  return webTablesPromise
}

function cleanChatJid(chatJid){
  const value=String(chatJid||'').trim()
  return value.endsWith('@g.us') ? value : null
}

function makeLinkCode(){
  const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const bytes=crypto.randomBytes(8)
  let code=''
  for(let i=0;i<8;i++) code+=alphabet[bytes[i]%alphabet.length]
  return code
}

// !web no grupo somente armazena um contexto temporário. A credencial Web
// é criada exclusivamente em resposta a uma mensagem recebida no privado,
// evitando o envio proativo que alguns aparelhos exibem como "Aguardando".
export async function prepareWebGroupLink(jid,chatJid){
  const player=String(jid||'').trim()
  const group=cleanChatJid(chatJid)
  if(!player.endsWith('@s.whatsapp.net') || !group) throw new Error('Não foi possível confirmar o vínculo privado com o grupo.')
  await ensureWebTables()
  const issuedAt=now()
  await db.query(`
    INSERT INTO web_pending_group_links(jid,chat_jid,expires_at,created_at)
    VALUES($1,$2,$3,$4)
    ON CONFLICT(jid) DO UPDATE
      SET chat_jid=EXCLUDED.chat_jid,
          expires_at=EXCLUDED.expires_at,
          created_at=EXCLUDED.created_at
  `,[player,group,issuedAt+PENDING_WEB_GROUP_TTL_MS,issuedAt])
  return {expiresAt:issuedAt+PENDING_WEB_GROUP_TTL_MS}
}

export async function consumePendingWebGroupLink(jid){
  const player=String(jid||'').trim()
  if(!player.endsWith('@s.whatsapp.net')) return null
  await ensureWebTables()
  const result=await db.query(
    'DELETE FROM web_pending_group_links WHERE jid=$1 AND expires_at>$2 RETURNING chat_jid',
    [player,now()]
  )
  return cleanChatJid(result.rows[0]?.chat_jid)
}

export async function createWebLinkCode(jid,chatJid=null){
  if(!jid) throw new Error('Jogador inválido.')
  await ensureUser(jid)
  await ensureWebTables()
  const group=cleanChatJid(chatJid)
  // Se !web foi gerado dentro de um grupo, promova imediatamente TODAS as sessões
  // Web válidas do jogador para esse grupo. Assim uma sessão antiga criada no privado
  // deixa de bloquear Boss/Raid mesmo antes de o usuário reabrir o link.
  if(group){
    const t=now()
    await db.query(
      'UPDATE web_sessions SET chat_jid=$1,last_seen_at=$2 WHERE jid=$3 AND expires_at>$2',
      [group,t,jid]
    ).catch(()=>{})
    // Logins permanentes preservam o contexto de grupo ao reemitir !web.
    await db.query('UPDATE web_password_accounts SET chat_jid=$1 WHERE jid=$2',[group,jid]).catch(()=>{})
  }
  // Mantém até 3 códigos recentes por jogador para não invalidar o link anterior
  // quando !web é enviado novamente no grupo. Todos continuam sendo uso único.
  await db.query('DELETE FROM web_link_codes WHERE expires_at<$1',[now()])

  for(let attempt=0;attempt<5;attempt++){
    const code=makeLinkCode()
    const codeHash=sha256(code)
    try{
      const expiresAt=now()+CODE_TTL_MS
      await db.query(
        'INSERT INTO web_link_codes(code_hash,jid,chat_jid,expires_at,created_at) VALUES($1,$2,$3,$4,$5)',
        [codeHash,jid,group,expiresAt,now()]
      )
      await db.query(`
        DELETE FROM web_link_codes
        WHERE code_hash IN (
          SELECT code_hash FROM web_link_codes
          WHERE jid=$1 AND used_at IS NULL
          ORDER BY created_at DESC
          OFFSET 3
        )
      `,[jid]).catch(()=>{})
      return {
        code,
        expiresAt,
        chatJid:group,
        url:buildOfficialWebLoginUrl(code)
      }
    }catch(err){
      if(err?.code!=='23505') throw err
    }
  }
  throw new Error('Não foi possível gerar o código Web. Tente novamente.')
}

async function exchangeWebLinkCode(code){
  await ensureWebTables()
  const normalized=String(code||'').trim().toUpperCase().replace(/[^A-Z0-9]/g,'')
  if(normalized.length<6) throw new Error('Código inválido.')
  const codeHash=sha256(normalized)
  const client=await db.connect()
  try{
    await client.query('BEGIN')
    const row=(await client.query(
      'SELECT * FROM web_link_codes WHERE code_hash=$1 FOR UPDATE',
      [codeHash]
    )).rows[0]
    if(!row || row.used_at || Number(row.expires_at)<now()) throw new Error('Código inválido ou expirado.')

    const token=crypto.randomBytes(32).toString('base64url')
    const tokenHash=sha256(token)
    const expiresAt=now()+SESSION_TTL_MS
    await client.query('UPDATE web_link_codes SET used_at=$1 WHERE code_hash=$2',[now(),codeHash])
    await client.query(
      'INSERT INTO web_sessions(token_hash,jid,chat_jid,expires_at,created_at,last_seen_at) VALUES($1,$2,$3,$4,$5,$5)',
      [tokenHash,row.jid,row.chat_jid||null,expiresAt,now()]
    )
    if(row.chat_jid){
      // Vincular pelo grupo atualiza também tokens antigos do mesmo jogador/aparelho.
      // Isso elimina o estado "entrei pelo link do grupo, mas Boss/Raid continuam privados".
      await client.query(
        'UPDATE web_sessions SET chat_jid=$1,last_seen_at=$2 WHERE jid=$3 AND expires_at>$2',
        [row.chat_jid,now(),row.jid]
      )
    }
    await client.query('COMMIT')
    return {token,expiresAt,groupLinked:Boolean(row.chat_jid)}
  }catch(err){
    await client.query('ROLLBACK')
    throw err
  }finally{
    client.release()
  }
}


async function webAuthSelfTest(){
  await ensureWebTables()
  const code=makeLinkCode()
  const codeHash=sha256(code)
  const jid='__alpha_web_health__'
  const group='120363000000000000@g.us'
  const created=now()
  await db.query(
    'INSERT INTO web_link_codes(code_hash,jid,chat_jid,expires_at,created_at) VALUES($1,$2,$3,$4,$5)',
    [codeHash,jid,group,created+60000,created]
  )
  let tokenHash=''
  try{
    const state=await getWebCodeMode(db,code,{skipPhoneVerification:true})
    if(state.mode!=='register')throw new Error('Código de teste não retornou primeiro acesso.')
    return {ok:true,codeValidated:true,sessionAuthMode:'password'}
  }finally{
    if(tokenHash) await db.query('DELETE FROM web_sessions WHERE token_hash=$1',[tokenHash]).catch(()=>{})
    await db.query('DELETE FROM web_link_codes WHERE code_hash=$1',[codeHash]).catch(()=>{})
  }
}

async function authSession(req){
  await ensureWebTables()
  const auth=String(req.headers.authorization||'')
  const match=auth.match(/^Bearer\s+(.+)$/i)
  if(!match) return null
  const tokenHash=sha256(match[1])
  const row=(await db.query(
    'SELECT s.jid,s.chat_jid,s.expires_at FROM web_sessions s JOIN web_password_accounts a ON a.jid=s.jid WHERE s.token_hash=$1 AND s.auth_method=\'password\'',
    [tokenHash]
  )).rows[0]
  if(!row || Number(row.expires_at)<now()){
    if(row) await db.query('DELETE FROM web_sessions WHERE token_hash=$1',[tokenHash]).catch(()=>{})
    return null
  }
  await db.query('UPDATE web_sessions SET last_seen_at=$1 WHERE token_hash=$2',[now(),tokenHash]).catch(()=>{})
  return {tokenHash,jid:row.jid,chatJid:row.chat_jid||null,expiresAt:Number(row.expires_at)}
}

async function logoutSession(session){
  if(!session) return
  await db.query('DELETE FROM web_sessions WHERE token_hash=$1',[session.tokenHash])
}

function allowedOrigin(req){
  const configured=String(process.env.WEB_ALLOWED_ORIGINS||'*').trim()
  const origin=String(req.headers.origin||'')
  // Same-origin/browser GETs and server-to-server health checks may legitimately omit Origin.
  if(!origin) return null
  if(configured==='*') return '*'
  const allowed=configured.split(',').map(x=>x.trim()).filter(Boolean)
  return allowed.includes(origin) ? origin : (allowed.includes('null')&&origin==='null'?'null':'')
}

function setCors(req,res){
  const requestOrigin=String(req.headers.origin||'')
  const origin=allowedOrigin(req)
  if(requestOrigin && !origin) return false
  if(origin){
    res.setHeader('Access-Control-Allow-Origin',origin)
    res.setHeader('Vary','Origin')
  }
  res.setHeader('Access-Control-Allow-Headers','authorization, content-type')
  res.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS')
  res.setHeader('Access-Control-Max-Age','600')
  return true
}

function json(res,status,payload){
  res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'})
  res.end(JSON.stringify(payload,(_,value)=>typeof value==='bigint'?value.toString():value))
}

async function readJson(req,maxBytes=16384){
  let total=0
  const chunks=[]
  for await (const chunk of req){
    total+=chunk.length
    if(total>maxBytes) throw new Error('Payload muito grande.')
    chunks.push(chunk)
  }
  if(!chunks.length) return {}
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

function petCatalog(){
  const legendary=LEGENDARY_PET_SUMMONS.flatMap(altar=>
    altar.pets.map(p=>({
      ...p,
      raidLevel:Number(altar.raidLevel),
      materialId:altar.materialId,
      materialName:altar.materialName,
      summonCost:Number(altar.summonCost||100),
      source:'raid'
    }))
  )
  const adoptable=classesOnlyRebootEnabled()?[]:ADOPTABLE_PETS.map(p=>({...p,source:'adoption'}))
  const all=[...adoptable,...legendary]
  return all.map(p=>({
    ...p,
    style:petStyleLabel(p.species),
    specialty:PET_STATUS_SPECIALTIES[p.species]||null,
    hpProfile:PET_HP_PROFILES[p.species]||null
  }))
}

function hangmanMask(word,letters=[]){
  const guessed=new Set((letters||[]).map(x=>String(x).toLowerCase()))
  return [...String(word||'')].map(ch=>guessed.has(ch.toLowerCase())?ch:'_').join(' ')
}

function sanitizeGameState(gameType,state){
  if(!state || typeof state!=='object') return state
  const safe=structuredClone(state)
  const type=String(gameType||'')

  if(type==='quiz'){
    delete safe.c
    delete safe.correctAnswer
    delete safe.correctText
    delete safe.quotaStarter
  }

  if(type==='numero'){
    delete safe.number
  }

  if(type==='forca'){
    if(!safe.finished) safe.masked=hangmanMask(safe.word,safe.letters)
    if(!safe.finished) delete safe.word
  }

  if(type.startsWith('rps_duel:') || type.startsWith('coin_duel:')){
    delete safe.choice
    delete safe.targetChoice
  }

  return safe
}

function sanitizeActionResult(actionName,result){
  if(result==null || typeof result!=='object') return result
  const name=String(actionName||'')
  if(name==='game.quiz.start') return sanitizeGameState('quiz',result)
  if(name==='game.number.start') return sanitizeGameState('numero',result)
  if(name==='game.hangman.start' || name==='game.hangman.letter' || name==='game.hangman.word'){
    const copy=sanitizeGameState('forca',result)
    if(copy?.won || copy?.lost || copy?.finished) return result
    return copy
  }
  if(name==='game.rpsDuel.create') return sanitizeGameState('rps_duel',result)
  if(name==='game.coinDuel.create') return sanitizeGameState('coin_duel',result)
  return result
}

async function groupSnapshot(chatJid){
  if(!chatJid) return null
  const scope=classesOnlyRebootEnabled()?rebootWebBossScope(chatJid,bossWeekendInfo()):null
  const [raids,license,gameRows,baseRoster,guardian]=await Promise.all([
    getRaidStatuses(chatJid),
    getGroupLicense(chatJid),
    scope?db.query("SELECT game_type,state,updated_at FROM trevo_games WHERE (chat_jid=$1 AND game_type NOT IN ('boss','boss_event')) OR (chat_jid=$2 AND game_type='boss' AND ($3::text IS NULL OR (state->>'weekendKey'=$3 AND state->>'rebootV2'='true'))) ORDER BY game_type",[chatJid,scope.chat,scope.weekendKey]):db.query('SELECT game_type,state,updated_at FROM trevo_games WHERE chat_jid=$1 ORDER BY game_type',[chatJid]),
    weeklyActivityLeaderboard(chatJid,20),
    scope?readVharzunWeb(db).then(v=>v||readNatalGuardianWeb(db)):null
  ])
  const rosterJids=(baseRoster||[]).map(x=>x.jid).filter(Boolean)
  let roster=baseRoster||[]
  if(rosterJids.length){
    const reboot=classesOnlyRebootEnabled()
    const [detailRows,upgradeRows,forgeRows,enchantRows]=await Promise.all([
      db.query(`
        SELECT u.jid,u.level,
               s.class_id,s.class_applied,s.hp,s.max_hp,s.atk,s.def,s.spd,
               s.weapon_id,s.armor_id,s.boot_id,s.helmet_id,s.shield_id,
               COALESCE(cl.level,1)::int AS class_level,
               COALESCE(pa.stage,0)::int AS awakening_stage,
               p.name AS pet_name,p.species AS pet_species,p.level AS pet_level,
               p.hp AS pet_hp,p.max_hp AS pet_max_hp
        FROM users u
        LEFT JOIN stats s ON s.jid=u.jid
        LEFT JOIN player_class_levels cl ON cl.jid=s.jid AND cl.class_id=s.class_id
        LEFT JOIN pets p ON p.jid=u.jid
        LEFT JOIN player_awakenings pa ON pa.jid=u.jid
        WHERE u.jid=ANY($1::text[])
      `,[rosterJids]),
      db.query(
        'SELECT jid,item_id,level FROM equipment_upgrades WHERE jid=ANY($1::text[])',
        [rosterJids]
      ),
      db.query('SELECT jid,item_id,stars,level FROM equipment_star_forges WHERE jid=ANY($1::text[])',[rosterJids]),
      reboot?db.query(`SELECT e.jid,e.item_id,e.stone_id,e.quantity,COALESCE(to_jsonb(e)->'upgrade_levels','[]'::jsonb) AS upgrade_levels FROM equipment_enchantments e WHERE e.jid=ANY($1::text[]) AND EXISTS (SELECT 1 FROM inventories v WHERE v.jid=e.jid AND v.item_id=e.item_id AND v.quantity>0)
        UNION ALL SELECT jid,NULL::text,'selo_poder_5pct_alpha_20261019'::text,1::integer,'[]'::jsonb FROM inventories WHERE jid=ANY($1::text[]) AND item_id='selo_poder_5pct_alpha_20261019' AND quantity>0`,[rosterJids]):Promise.resolve({rows:[]})
    ])
    const levelFor=(jid,itemId)=>Number(
      upgradeRows.rows.find(r=>r.jid===jid&&r.item_id===itemId)?.level||1
    )
    const starFor=(jid,itemId)=>{const r=forgeRows.rows.find(r=>r.jid===jid&&r.item_id===itemId);return r&&Number(r.level)===levelFor(jid,itemId)?Number(r.stars):1}
    const details=detailRows.rows.map(row=>{
      if(reboot){
        const ids=[row.weapon_id,row.armor_id,row.boot_id,row.helmet_id,row.shield_id].filter(Boolean)
        const enchantedIds=[row.weapon_id,row.armor_id,row.boot_id,row.helmet_id].filter(Boolean)
        const levels=Object.fromEntries(ids.map(id=>[id,levelFor(row.jid,id)]))
        const stars=Object.fromEntries(ids.map(id=>[id,starFor(row.jid,id)]))
        const enchants=enchantRows.rows.filter(e=>e.jid===row.jid&&(enchantedIds.includes(e.item_id)||e.stone_id==='selo_poder_5pct_alpha_20261019'&&e.item_id===null))
        const combat=calculateCombatEquipment(row,levels,stars,enchants)
        const {class_info,class_passive,...display}=combat
        const pvpCrit=pvpCritChance({equipmentCrit:combat.equipment_crit,classId:row.class_id,classApplied:row.class_applied,awakeningStage:row.awakening_stage})
        return {...row,...display,pvp_crit:pvpCrit}
      }
      const zero={atk:0,def:0,hp:0,spd:0,crit:0}
      const weapon=row.weapon_id?equipmentStatsAtLevel(row.weapon_id,levelFor(row.jid,row.weapon_id),starFor(row.jid,row.weapon_id)):zero
      const armor=row.armor_id?equipmentStatsAtLevel(row.armor_id,levelFor(row.jid,row.armor_id),starFor(row.jid,row.armor_id)):zero
      const boots=row.boot_id?equipmentStatsAtLevel(row.boot_id,levelFor(row.jid,row.boot_id)):zero
      const helmet=row.helmet_id?equipmentStatsAtLevel(row.helmet_id,levelFor(row.jid,row.helmet_id),starFor(row.jid,row.helmet_id)):zero
      const gearHp=Number(weapon?.hp||0)+Number(armor?.hp||0)+(reboot?Number(boots?.hp||0)+Number(helmet?.hp||0):0)
      const persistentMaxHp=Number(row.max_hp||0)+gearHp
      const effectiveMaxHp=reboot?classCombatStats(row,row.class_id,row.class_level,Boolean(row.class_applied)).maxHp+gearHp:persistentMaxHp
      return {
        ...row,
        effective_hp:reboot?classCombatHp(row.hp,persistentMaxHp,effectiveMaxHp):Math.min(Number(row.hp||0),effectiveMaxHp),
        effective_max_hp:effectiveMaxHp,
        effective_atk:Number(row.atk||0)+Number(weapon?.atk||0)+Number(armor?.atk||0),
        effective_def:Number(row.def||0)+Number(weapon?.def||0)+Number(armor?.def||0),
        effective_spd:Number(row.spd||0)+Number(boots?.spd||0),
        effective_crit:Math.min(.40,.10+Number(weapon?.crit||0)+Number(armor?.crit||0)),
        weapon_name:weapon?.name||null,
        armor_name:armor?.name||null,
        boot_name:boots?.name||null,
        weapon_level:Number(weapon?.level||1),
        weapon_stars:Number(weapon?.stars||1),
        armor_level:Number(armor?.level||1),
        armor_stars:Number(armor?.stars||1),
        boot_level:Number(boots?.level||1)
      }
    })
    const byJid=new Map(details.map(x=>[x.jid,x]))
    roster=roster.map(x=>({...x,...(byJid.get(x.jid)||{})}))
  }
  const games=Object.fromEntries(gameRows.rows.map(r=>[
    r.game_type,
    {...(sanitizeGameState(r.game_type,r.state)||{}),updatedAt:Number(r.updated_at||0)}
  ]))
  return {
    chatJid,license,raids,roster,
    boss:games.boss||null,
    bossEvent:classesOnlyRebootEnabled()?guardian:games.boss_event||null,
    games
  }
}
async function playerBootstrap(session){
  const jid=session.jid
  const [
    profile,combatProfile,inventory,appliedStoneUpgrades,recoveredStones,pets,petTeam,petExpeditions,dailyMissions,streak,career,
    home,cars,motorcycles,businesses,patrimony,cltUber,loans,market,achievements,relationship,relationshipProposals,group,
    doubleRewardEvent,luckyBoxEvent,cooldowns,sleep,carpinar,recentTransactions,heroes
  ]=await Promise.all([
    getProfile(jid),
    getCombatProfile(jid),
    getInventory(jid),
    listAppliedStoneUpgrades(jid),
    listRecoveredStones(jid),
    listPets(jid),
    getPetTeam(jid),
    getPetExpeditions(jid),
    getDailyMissions(jid),
    getDailyStreak(jid),
    getCareer(jid),
    getHome(jid),
    getGarage(jid),
    getMotorcycleGarage(jid),
    getBusinesses(jid),
    getPatrimony(jid),
    getCltUberStatus(jid),
    getLoanOverview(jid),
    listMyMarketListings(jid),
    getAchievements(jid),
    getRelationship(jid),
    getRelationshipProposals(jid),
    groupSnapshot(session.chatJid),
    classesOnlyRebootEnabled()?Promise.resolve(null):getDoubleRewardEvent(),
    classesOnlyRebootEnabled()?Promise.resolve(null):getLuckyBoxEvent(),
    db.query('SELECT key,expires_at FROM cooldowns WHERE key LIKE $1 AND expires_at>$2 ORDER BY expires_at',[`%${jid}%`,Math.floor(Date.now()/1000)]),
    db.query('SELECT * FROM player_sleep WHERE jid=$1',[jid]),
    db.query('SELECT * FROM player_carpinar WHERE jid=$1',[jid]),
    db.query(`SELECT t.id,t.amount,t.type,t.note,t.created_at,
                     CASE WHEN t.from_jid=$1 AND t.to_jid<>$1 THEN 'out'
                          WHEN t.to_jid=$1 AND t.from_jid<>$1 THEN 'in'
                          ELSE 'self' END AS direction,
                     CASE WHEN t.from_jid=$1
                          THEN COALESCE(tu.push_name,CASE WHEN t.to_jid IN ('system','shop','raid_shop','upgrade') THEN 'Sistema' ELSE 'Jogador' END)
                          ELSE COALESCE(fu.push_name,CASE WHEN t.from_jid IN ('system','shop','raid_shop','upgrade') THEN 'Sistema' ELSE 'Jogador' END)
                     END AS counterparty
              FROM transactions t
              LEFT JOIN users fu ON fu.jid=t.from_jid
              LEFT JOIN users tu ON tu.jid=t.to_jid
              WHERE t.from_jid=$1 OR t.to_jid=$1
              ORDER BY t.created_at DESC,t.id DESC
              LIMIT 20`,[jid]),
    listPlayableHeroes(jid)
  ])
  // O herói equipado substitui a classe SOMENTE na apresentação/combate.
  // A classe tradicional e o Despertar permanecem intactos no banco.
  const activeHeroCombat=heroes.some(hero=>hero.active)
    ?await getPlayableHeroCombatSheet(jid,combatProfile):null
  return {
    syncedAt:now(),
    rebootV2:classesOnlyRebootEnabled(),
    petCollars:getPetCollarCatalog(),
    identity:{jid,groupLinked:Boolean(session.chatJid),sessionExpiresAt:session.expiresAt},
    profile,combatProfile,activeHeroCombat,inventory:inventoryWithCurrentGearStats(inventory,appliedStoneUpgrades,STONES),classSkillGuide:buildClassSkillGuide(profile,{heroActive:Boolean(activeHeroCombat)}),appliedStoneUpgrades,recoveredStones,pets,petTeam,petTeamSynergy:petTeamSynergy(excludeActiveHeroPet(petTeam,heroes.find(h=>h.active)?.id)),heroes,petExpeditions,dailyMissions,streak,career,
    home,cars,motorcycles,businesses,patrimony,cltUber,loans,market,achievements,relationship,relationshipProposals,group,
    events:{doubleReward:doubleRewardEvent,luckyBox:luckyBoxEvent},
    cooldowns:cooldowns.rows||[],
    recentTransactions:recentTransactions.rows||[],
    activities:{sleep:sleep.rows?.[0]||null,carpinar:carpinar.rows?.[0]||null}
  }
}async function playerExtras(session){
  const jid=session.jid
  const chatJid=session.chatJid||null
  const [
    market,clan,clans,ranks,economyRank,combatRank,petRank,patrimonyRank,
    loanCredit,carpinarPlans,groupMission,groupMissionLeaderboard,groupEvent,claimedLevelRewards
  ]=await Promise.all([
    listMarket(30),
    getClanForUser(jid),
    listClans(20),
    getPlayerRanks(jid),
    leaderboard(10),
    combatLeaderboard(10),
    petLeaderboard(10),
    patrimonyLeaderboard(10),
    getLoanCredit(jid),
    Promise.resolve(getCarpinarPlans()),
    chatJid?getGroupMission(chatJid):Promise.resolve(null),
    chatJid?getGroupMissionLeaderboard(chatJid):Promise.resolve([]),
    chatJid?db.query(`SELECT ge.event_type,ge.reward_cash,ge.spawned_at,ge.expires_at,
                              (ge.claimed_by IS NOT NULL) AS claimed,
                              u.push_name AS claimed_by_name
                       FROM group_events ge
                       LEFT JOIN users u ON u.jid=ge.claimed_by
                       WHERE ge.chat_jid=$1`,[chatJid]).then(r=>r.rows?.[0]||null):Promise.resolve(null),
    getClaimedLevelRewards(jid)
  ])
  // A interface do clã precisa de membros reais, nunca um placeholder vazio.
  // O clã foi localizado pela sessão autenticada do próprio jogador.
  const clanMembers=clan?(await db.query(
    "SELECT cm.jid,cm.role,COALESCE(NULLIF(TRIM(u.push_name),''),'Jogador') AS push_name "+
    "FROM clan_members cm LEFT JOIN users u ON u.jid=cm.jid "+
    "WHERE cm.clan_id=$1 "+
    "ORDER BY CASE WHEN cm.role='leader' THEN 0 ELSE 1 END,cm.joined_at,cm.jid LIMIT 100",
    [clan.id]
  )).rows:[]
  const groupCandidates=clan?.role==='leader'&&chatJid
    ?await weeklyActivityLeaderboard(chatJid,20):[]
  const candidateJids=[...new Set(groupCandidates.map(row=>String(row.jid||'')).filter(value=>
    value&&value!==jid&&(value.endsWith('@s.whatsapp.net')||value.endsWith('@lid'))
  ))]
  const assigned=candidateJids.length
    ?(await db.query('SELECT jid FROM clan_members WHERE jid=ANY($1::text[])',[candidateJids])).rows
    :[]
  const occupied=new Set(assigned.map(row=>String(row.jid)))
  const clanInvitable=groupCandidates.filter(row=>
    candidateJids.includes(String(row.jid))&&!occupied.has(String(row.jid))
  ).map(row=>({jid:row.jid,push_name:row.push_name||'Jogador'}))
  return {
    syncedAt:now(),
    market,clan,clans,clanMembers,clanInvitable,ranks,loanCredit,carpinarPlans,
    leaderboards:{
      economy:economyRank,
      combat:combatRank,
      pets:petRank,
      patrimony:patrimonyRank,
      activity:chatJid?await weeklyActivityLeaderboard(chatJid,10):[]
    },
    groupMission,
    groupMissionLeaderboard,
    groupEvent,
    claimedLevelRewards,
    levelRewards:Array.from({length:20},(_,i)=>(i+1)*5).map(getLevelRewardPreview).filter(Boolean)
  }
}

async function publicCatalog(){
  const [shopRows,allItemRows]=await Promise.all([
    getShop(),
    db.query('SELECT id,name,description,category,price,sellable,stackable,rarity,data FROM items ORDER BY category,price,name')
  ])
  // Catálogo antigo deixou armas/armaduras duplicadas em inglês sem suporte ao sistema atual de equipamento.
  // Mantemos somente os itens canônicos quando existe versão real equipada no Alpha RPG.
  const shop=(shopRows||[]).filter(item=>{
    if(!['weapon','armor','boots'].includes(item.category)) return true
    return Boolean(getEquipmentInfo(item.id))
  })
  const allItems=(allItemRows.rows||[]).filter(item=>!classesOnlyRebootEnabled()||!isRebootCollabItemId(item.id)).map(item=>({
    ...item,
    equipment:['weapon','armor','boots'].includes(item.category)?getEquipmentInfo(item.id):null
  }))
  return {
    generatedAt:now(),
    pets:petCatalog(),
    raids:getRaidCatalog(),
    relics:classesOnlyRebootEnabled()
      ?Object.fromEntries(Object.entries(relicCatalog).filter(([id])=>!isRebootCollabItemId(id)))
      :relicCatalog,
    shop,
    allItems,
    houses:HOUSES,
    cars:CARS,
    motorcycles:MOTORCYCLES,
    businesses:BUSINESSES.map(b=>candidateBusinessCatalog(b)),
    classes:Object.values(SELECTABLE_PLAYER_CLASSES),
    cltUberTypes:CLT_UBER_TYPES,
    loanRules:LOAN_RULES
  }
}
function requireGroup(session){
  if(!session?.chatJid) throw new Error('Esta ação exige vínculo com um grupo. Use !web dentro do grupo do Alpha Bot e conecte novamente.')
  return session.chatJid
}

function positiveInt(value,label='Valor',max=999999999){
  const n=Number(value)
  if(!Number.isInteger(n)||n<1||n>max) throw new Error(label+' inválido.')
  return n
}

async function groupTarget(session,targetJid){
  const chatJid=requireGroup(session)
  const target=String(targetJid||'')
  if(!target || target===session.jid) throw new Error('Escolha outro membro do grupo.')
  const roster=await weeklyActivityLeaderboard(chatJid,20)
  const member=roster.find(x=>x.jid===target || memberRef(chatJid,x.jid)===target)
  if(!member || member.jid===session.jid) throw new Error('Esse jogador não está entre os membros recentes do grupo vinculado.')
  return member
}

async function relationshipProposalTarget(session,targetRef){
  const ref=String(targetRef||'')
  if(!ref) throw new Error('Pedido de casamento inválido.')
  const proposals=await getRelationshipProposals(session.jid)
  const scope=session.chatJid||'global'
  const row=(proposals.incoming||[]).find(p=>
    p.from_jid===ref || memberRef(scope,p.from_jid)===ref
  )
  if(!row) throw new Error('Esse pedido de casamento não está mais pendente.')
  return {
    jid:row.from_jid,
    push_name:String(row.from_name||'Jogador'),
    created_at:Number(row.created_at||0)
  }
}

function withTargetMeta(result,member){
  const targetJid=member?.jid||null
  const targetName=String(member?.push_name||member?.name||'Jogador')
  if(result && typeof result==='object' && !Array.isArray(result)){
    return {...result,targetJid,targetName}
  }
  return {ok:result!==false,value:result,targetJid,targetName}
}

async function runAllActivities(session){
  const jid=session.jid
  const results=[]
  let grossTotal=0,taxTotal=0,netTotal=0
  const add=async(label,fn)=>{
    try{
      const r=await fn()
      if(!r?.ok){
        results.push({label,ok:false,cooldown:true,remaining:Number(r?.remaining||0)})
        return
      }
      grossTotal+=Number(r.gross||0)
      taxTotal+=Number(r.tax||0)
      netTotal+=Number(r.amount??r.total??0)
      await progressDailyMission(jid,'work').catch(()=>{})
      if(session.chatJid) await progressGroupMission(session.chatJid,jid,'work').catch(()=>{})
      results.push({label,ok:true,...r})
    }catch(err){
      results.push({label,ok:false,error:String(err?.message||'indisponível')})
    }
  }
  await add('Trabalho',()=>work(jid,3))
  await add('Uber',()=>driveUber(jid,3))
  await add('iFood',()=>deliverIfood(jid,3))
  return {results,grossTotal,taxTotal,netTotal}
}

const WEB_SLEEP_ALLOWED_ACTIONS=new Set([
  'sleep.start','sleep.wake','loan.accept','loan.reject','loan.pay'
])

function webActionModule(name){
  const action=String(name||'')
  if(action.startsWith('game.')||action.startsWith('boss.')) return 'games_enabled'
  if(action.startsWith('clan.')||action.startsWith('groupMission.')||action.startsWith('groupEvent.')||
     action.startsWith('house.')||action.startsWith('car.')||action.startsWith('racing.')||action.startsWith('motorcycle.')||
     action.startsWith('business.')||action.startsWith('cltUber.')||action.startsWith('sleep.')||
     action.startsWith('carpinar.')||action.startsWith('missions.')||action.startsWith('level.')||action.startsWith('natal.')) return 'progression_enabled'
  if(action==='daily'||action==='work'||action==='all'||action==='deposit'||action==='withdraw'||
     action==='transfer'||action==='uber'||action==='ifood'||action.startsWith('market.')||
     action.startsWith('loan.')||action.startsWith('item.buy')||action.startsWith('item.sell')) return 'economy_enabled'
  return 'rpg_enabled'
}

async function enforceWebActionPolicy(session,name){
  const jid=session.jid
  const sleep=await resolvePlayerSleep(jid)
  if(sleep?.active && !WEB_SLEEP_ALLOWED_ACTIONS.has(name)){
    throw new Error('Você está dormindo. Acorde antes de executar esta ação.')
  }
  if(session.chatJid){
    const settings=await getGroupSettings(session.chatJid)
    const key=webActionModule(name)
    if(settings?.[key]===false){
      const labels={economy_enabled:'Economia',rpg_enabled:'RPG',games_enabled:'Minigames',progression_enabled:'Progressão'}
      throw new Error((labels[key]||'Módulo')+' está desativado neste grupo.')
    }
  }
}

async function playerDisplayName(jid){
  if(!jid) return 'Jogador'
  const row=(await db.query('SELECT push_name FROM users WHERE jid=$1',[jid])).rows[0]
  return String(row?.push_name||'Jogador').trim()||'Jogador'
}
const brl=n=>'R$ '+Math.abs(Math.round(Number(n)||0)).toLocaleString('pt-BR')
async function webItemName(id,fallback='item'){
  const itemId=String(id||'')
  if(!itemId) return fallback
  const row=(await db.query('SELECT name FROM items WHERE id=$1',[itemId])).rows[0]
  return String(row?.name||itemId.replaceAll('_',' '))
}

async function sendWebGroupActivity(session,actionName,body,result){
  if(!session?.chatJid || !result || (actionName==='battle'&&result.staleHp)) return
  // Web API runs in a separate Render process: persist the group notice for
  // the single WhatsApp worker instead of silently discarding successful actions.
  const send=typeof globalThis.__alphaWebGroupLog==='function'
    ?globalThis.__alphaWebGroupLog
    :(chat,text,mentions)=>enqueueWebAction(db,{chat,kind:'message',payload:{text,mentions}})

  const me=session.jid
  const meName=await playerDisplayName(me)
  let text='',mentions=[]

  if(actionName==='battle'){
    if(result.ok===false){
      // Cooldown não é uma nova batalha e não deve poluir o grupo com "executou battle".
      text=null
    }else if(result.winner && result.loser){
      const winnerName=String(result.winner.name||'Jogador')
      const loserName=String(result.loser.name||'Jogador')
      const targetName=String(result.targetName||((String(result.winner.jid)===String(me))?loserName:winnerName)||'Jogador')
      const hits=Array.isArray(result.log)?result.log.length:0
      const crits=Array.isArray(result.log)?result.log.filter(x=>x&&x.crit).length:0
      text='⚔️ *DUELO RPG*\n*'+meName+'* enfrentou *'+targetName+'*.'+
        '\n🏆 Vencedor: *'+winnerName+'*'+
        '\n💀 Derrotado: *'+loserName+'*'+
        (hits?'\n💥 Combate: *'+hits+' golpes* • *'+crits+' crítico'+(crits===1?'':'s')+'*':'')+
        (Number(result.reward||0)>0?'\n💰 Prêmio: *'+brl(result.reward)+'*':'')+
        (Number(result.winXpGain||0)>0?'\n✨ XP: *+'+Number(result.winXpGain)+'* vencedor • *+'+Number(result.loseXpGain||0)+'* derrotado':'')
      mentions=[me,result.targetJid,result.winner.jid,result.loser.jid].filter(Boolean)
    }else{
      text='⚔️ *DUELO RPG*\n*'+meName+'* enfrentou *'+String(result.targetName||'outro jogador')+'*.'
      mentions=[me,result.targetJid].filter(Boolean)
    }
  }else if(actionName==='petduel' && result.winner && result.loser){
    const targetName=String(result.targetName||'outro jogador')
    const won=String(result.winnerJid||result.winner.jid)===String(me)
    text='🐾⚔️ *DUELO DE PETS*\n*'+meName+'* enfrentou *'+targetName+'*.'+
      '\n🐾 '+String(result.winner.name||result.winner.species||'Pet')+' vs '+String(result.loser.name||result.loser.species||'Pet')+
      '\n🏆 Pet vencedor: *'+String(result.winner.name||result.winner.species||'Pet')+'*'+
      '\n📌 Resultado de '+meName+': *'+(won?'VITÓRIA':'DERROTA')+'*'+
      '\n⏱️ *'+Number(result.rounds||0)+' rodada(s)*.'
    mentions=[me,result.targetJid,result.winnerJid,result.loserJid].filter(Boolean)
  }else if(actionName==='game.roulette'){
    const amount=Number(result.amount||body.amount||0),profit=Number(result.profit||0)
    text='🎰 *ROULETA — '+meName+'*\nApostou *'+brl(amount)+'* em *'+String(result.choice||body.choice||'')+'* e '+
      (profit>0?'ganhou *'+brl(profit)+' de lucro* 🎉':'perdeu *'+brl(amount)+'* 💸')+
      '.\n🎯 Saiu '+String(result.number??'?')+' • '+String(result.color||'')
    mentions=[me]
  }else if(actionName==='game.coinflip'){
    const amount=Number(result.amount||body.amount||0),profit=Number(result.profit||0)
    text='🪙 *CARA OU COROA — '+meName+'*\nApostou *'+brl(amount)+'* em *'+String(result.choice||body.choice||'')+'* e '+
      (profit>0?'ganhou *'+brl(profit)+' de lucro* 🎉':'perdeu *'+brl(amount)+'* 💸')+'.'
    mentions=[me]
  }else if(actionName==='game.coinDuel.accept' && result.winner){
    const winnerName=await playerDisplayName(result.winner)
    const loserJid=String(result.winner)===String(result.challenger)?result.target:result.challenger
    const loserName=await playerDisplayName(loserJid)
    text='🪙⚔️ *DUELO CARA OU COROA*\n*'+winnerName+'* venceu *'+loserName+'* e levou o pote de *'+brl(result.pot)+'*.'
    mentions=[result.winner,loserJid].filter(Boolean)
  }else if(actionName==='game.rpsDuel.accept'){
    if(result.winner){
      const winnerName=await playerDisplayName(result.winner)
      const loserJid=String(result.winner)===String(result.challenger)?result.target:result.challenger
      const loserName=await playerDisplayName(loserJid)
      text='✊✋✌️ *DUELO PPT*\n*'+winnerName+'* venceu *'+loserName+'* valendo *'+brl(result.pot)+'*.'
      mentions=[result.winner,loserJid].filter(Boolean)
    }else{
      text='✊✋✌️ *DUELO PPT*\n'+meName+' terminou um duelo em *EMPATE*. O valor foi devolvido.'
      mentions=[me,result.challenger].filter(Boolean)
    }
  }else if(actionName==='game.coinDuel.create'){
    text='🪙⚔️ *DESAFIO CARA OU COROA*\n*'+meName+'* desafiou *'+String(result.targetName||'outro jogador')+'* por *'+brl(body.amount||0)+'*.'
    mentions=[me,result.targetJid].filter(Boolean)
  }else if(actionName==='game.rpsDuel.create'){
    text='✊✋✌️ *DESAFIO PPT*\n*'+meName+'* desafiou *'+String(result.targetName||'outro jogador')+'* por *'+brl(body.amount||0)+'*.'
    mentions=[me,result.targetJid].filter(Boolean)
  }else if(actionName==='pet.adopt'){
    text='🐾 *NOVA ADOÇÃO*\n'+meName+' adotou *'+String(result.name||body.name||'um novo pet')+'* — '+String(result.species||body.species||'pet')+'.'
    mentions=[me]
  }else if(actionName==='daily'){
    const gained=Number(result.totalCash||result.amount||result.cash||0)
    text='🔥 *DAILY ALPHA*\n'+meName+' resgatou o Daily'+(gained>0?' e recebeu *'+brl(gained)+'*':'')+'.'
    mentions=[me]
  }else if(actionName==='work'){
    const gained=Number(result.amount||result.net||result.cash||0)
    text='💼 *TRABALHO*\n'+meName+' trabalhou'+(gained>0?' e lucrou *'+brl(gained)+'*':'')+'.'
    mentions=[me]
  }else if(actionName==='all'){
    const rows=Array.isArray(result.results)?result.results:[]
    const done=rows.filter(x=>x?.ok)
    const skipped=rows.filter(x=>!x?.ok)
    text='⚡ *ROTINA COMPLETA — '+meName+'*'+
      (done.length?'\n✅ Concluídas: *'+done.map(x=>String(x.label||'Ação')).join(' • ')+'*':'')+
      (skipped.length?'\n⏳ Indisponíveis/cooldown: *'+skipped.map(x=>String(x.label||'Ação')).join(' • ')+'*':'')+
      '\n💰 Bruto: *'+brl(result.grossTotal||0)+'*'+
      (Number(result.taxTotal||0)>0?'\n🧾 TAXADE: *-'+brl(result.taxTotal)+'*':'')+
      '\n💵 Líquido recebido: *'+brl(result.netTotal||0)+'*'
    mentions=[me]
  }else if(actionName==='deposit'){
    const amount=Number(result?.amount||0)
    const cash=Number(result?.cash||0)
    const bank=Number(result?.bank||0)
    text='🏦 *BANCO*\n'+meName+' depositou *'+brl(amount)+'*.'+
      '\n💵 Carteira: *'+brl(cash)+'*'+
      '\n🏦 Saldo no banco: *'+brl(bank)+'*'
    mentions=[me]
  }else if(actionName==='withdraw'){
    const amount=Number(body.amount||0)
    const cash=Number(result?.cash||0)
    const bank=Number(result?.bank||0)
    text='💵 *BANCO*\n'+meName+' sacou *'+brl(amount)+'*.'+
      '\n💵 Carteira: *'+brl(cash)+'*'+
      '\n🏦 Saldo no banco: *'+brl(bank)+'*'
    mentions=[me]
  }else if(actionName==='transfer'){
    text='💸 *TRANSFERÊNCIA*\n*'+meName+'* transferiu *'+brl(body.amount||0)+'* para *'+String(result.targetName||'outro jogador')+'*.'
    mentions=[me,result.targetJid].filter(Boolean)
  }else if(actionName==='rob'){
    const success=Boolean(result.success||result.ok)
    const amount=Number(result.amount||result.stolen||0)
    const fine=Number(result.fine||0)
    const targetJid=String(result.targetJid||result.target||'')
    const targetName=String(result.targetName||'Jogador')
    text='🥷 *ROUBO*\n🥷 *'+meName+'* tentou roubar *'+targetName+'* e '+(success
      ?'*CONSEGUIU*'+(amount>0?'\n💰 Valor roubado: *'+brl(amount)+'*':'')
      :'*FALHOU*'+(fine>0?'\n💸 Multa: *'+brl(fine)+'*':''))
    mentions=[me,targetJid].filter(Boolean)
  }else if(actionName==='dungeon'){
    if(result.ok===false){
      text=null
    }else{
      text='🏰 *DUNGEON — '+meName+'*'+
        '\n👹 Inimigo: *'+String(result.monster||'Desconhecido')+'*'+
        '\n📌 Resultado: *'+(result.won?'VITÓRIA':'DERROTA')+'*'+
        '\n❤️ HP final: *'+Number(result.hp||0).toLocaleString('pt-BR')+'/'+Number(result.maxHp||0).toLocaleString('pt-BR')+'*'+
        (Number(result.cash||0)>0?'\n💰 Dinheiro: *+'+brl(result.cash)+'*':'')+
        (Number(result.exp||0)>0?'\n✨ EXP: *+'+Number(result.exp).toLocaleString('pt-BR')+'*':'')
    }
    mentions=[me]
  }else if(actionName==='missions.claim'){
    if(Number(result.claimed||0)<1){
      text=null
    }else{
      text='📋 *MISSÕES DIÁRIAS — '+meName+'*'+
        '\n✅ Recompensas resgatadas: *'+Number(result.claimed)+'*'+
        (Number(result.cash||0)>0?'\n💰 Dinheiro: *+'+brl(result.cash)+'*':'')+
        (Number(result.boxes||0)>0?'\n🎁 Caixa da Sorte: *×'+Number(result.boxes)+'*':'')
    }
    mentions=[me]
  }else if(actionName==='level.claim'){
    const claimed=Array.isArray(result.claimed)?result.claimed:[]
    if(!claimed.length){
      text=null
    }else{
      text='⭐ *RECOMPENSAS DE NÍVEL — '+meName+'*'
      for(const reward of claimed){
        const items=Array.isArray(reward.items)?reward.items:[]
        text+='\n\n🎖️ *Lv.'+Number(reward.milestone||0)+'*'+
          (Number(reward.cash||0)>0?' • *+'+brl(reward.cash)+'*':'')
        if(items.length) text+='\n🎁 '+items.map(i=>String(i.name||i.id||'Item')+' ×'+Number(i.qty||1)).join(' • ')
      }
    }
    mentions=[me]
  }else if(actionName==='character.select'){
    text='🧙 *CLASSE*\n'+meName+' escolheu/trocou sua classe para *'+String(result.name||result.className||body.classId||'nova classe')+'*.'
    mentions=[me]
  }else if(actionName==='item.buy'){
    const itemName=String(result?.item?.name||await webItemName(body.itemId,'item'))
    text='🏪 *LOJA — '+meName+'*\nComprou *'+Number(result.qty||body.qty||1)+'× '+itemName+'*'+
      (Number(result.total||0)>0?'\n💸 Total pago: *'+brl(result.total)+'*':'')
    mentions=[me]
  }else if(actionName==='item.sell'){
    const itemName=String(result?.item?.name||await webItemName(body.itemId,'item'))
    text='💰 *VENDA — '+meName+'*\nVendeu *'+Number(result.qty||body.qty||1)+'× '+itemName+'*'+
      (Number(result.total||0)>0?'\n💵 Recebeu: *'+brl(result.total)+'*':'')+
      (Number(result.upgradeRefund||0)>0?'\n⬆️ Reembolso de upgrades: *'+brl(result.upgradeRefund)+'*':'')
    mentions=[me]
  }else if(actionName==='item.equip'){
    const itemName=String(result?.name||await webItemName(result?.itemId||body.itemId,'equipamento'))
    const kind={weapon:'Arma',armor:'Armadura',boots:'Botas'}[String(result?.category||'')]||'Equipamento'
    text='🗡️ *EQUIPAMENTO — '+meName+'*\n'+kind+' equipado: *'+itemName+'*.'
    mentions=[me]
  }else if(actionName==='stone.upgrade'){
    text=stoneUpgradeGroupNotice(result,STONES[result.stoneId],await webItemName(result.itemId,'Equipamento'),meName)
    mentions=[me]
  }else if(actionName==='item.upgrade'){
    text='⬆️ *UPGRADE — '+meName+'*\n*'+String(result.name||await webItemName(result.itemId||body.itemId,'Equipamento'))+'*'+
      '\n📈 Lv.'+Number(result.fromLevel||0)+' → *Lv.'+Number(result.level||0)+'*'+
      (Number(result.cost||0)>0?'\n💸 Custo: *'+brl(result.cost)+'*':'')
    mentions=[me]
  }else if(actionName==='item.box.open'||actionName==='item.lucky.open'){
    const items=Array.isArray(result.items)?result.items:[]
    text='🎁 *'+String(result.boxName||'CAIXA ABERTA').toUpperCase()+' — '+meName+'*'+
      '\n📦 Abertas: *'+Number(result.opened||body.qty||1)+'*'+
      (Number(result.cash||0)>0?'\n💰 Dinheiro: *+'+brl(result.cash)+'*':'')+
      (Number(result.exp||0)>0?'\n✨ EXP: *+'+Number(result.exp).toLocaleString('pt-BR')+'*':'')
    if(items.length) text+='\n🎁 Itens: '+items.slice(0,8).map(i=>' *'+String(i.name||i.itemId)+' ×'+Number(i.qty||1)+'*').join(' •')
    mentions=[me]
  }else if(actionName.startsWith('market.')){
    const itemId=String(result?.item_id||body.itemId||'')
    const itemName=String(result?.name||await webItemName(itemId,'item'))
    if(actionName==='market.create'){
      text='📣 *MERCADO — NOVO ANÚNCIO*\n*'+meName+'* anunciou *'+Number(result.quantity||body.qty||1)+'× '+itemName+'* por *'+brl(result.price||body.price||0)+'*.'
    }else if(actionName==='market.buy'){
      text='🛒 *MERCADO — COMPRA*\n*'+meName+'* comprou *'+Number(result.quantity||1)+'× '+itemName+'* por *'+brl(result.price||0)+'*.'
    }else{
      text='❌ *MERCADO — ANÚNCIO CANCELADO*\n*'+meName+'* retirou *'+Number(result.quantity||1)+'× '+itemName+'* do mercado.'
    }
    mentions=[me]
  }else if(actionName==='player.heal'||actionName==='item.use'){
    text='❤️ *CURA — '+meName+'*\nUsou *'+String(result.name||await webItemName(result.itemId||body.itemId,'poção'))+'*'+
      '\n💚 Recuperou: *+'+Number(result.healed||0).toLocaleString('pt-BR')+' HP*'+
      '\n❤️ HP: *'+Number(result.hp||0).toLocaleString('pt-BR')+'/'+Number(result.maxHp||0).toLocaleString('pt-BR')+'*'
    mentions=[me]
  }else if(actionName==='groupMission.claim'){
    text='🤝 *MISSÃO COLETIVA — '+meName+'*\nContribuição: *'+Number(result.contribution||0).toLocaleString('pt-BR')+'/'+Number(result.total||0).toLocaleString('pt-BR')+'*'+
      '\n💰 Recompensa proporcional: *+'+brl(result.share||0)+'*'
    mentions=[me]
  }else if(actionName==='groupEvent.claim'){
    text='🎯 *EVENTO DO GRUPO — '+meName+'*\nResgatou *'+String(result.event_type||'evento')+'* por *+'+brl(result.reward_cash||0)+'*.'
    mentions=[me]
  }else if(actionName==='sleep.start'){
    text='😴 *DESCANSO*\n'+meName+' foi dormir e está protegido durante o descanso.'
    mentions=[me]
  }else if(actionName==='sleep.wake'){
    text='🌅 *ACORDOU*\n'+meName+' encerrou o descanso e voltou para o jogo.'
    mentions=[me]
  }else if(actionName==='carpinar.start'){
    text='🌿 *CARPINAR*\n'+meName+' começou a carpinar por *'+Number(body.hours||0)+'h*.'
    mentions=[me]
  }else if(actionName==='carpinar.leave'){
    text='🌿 *CARPINAR*\n'+meName+' encerrou o Carpinar antes do fim.'
    mentions=[me]
  }else if(actionName==='pet.select'){
    text='🐾 *PET ATIVO — '+meName+'*\nPrincipal agora: *'+String(result.name||result.species||'Pet')+'* • Lv.'+Number(result.level||1)+'.'
    mentions=[me]
  }else if(actionName==='pet.rename'){
    text='✏️🐾 *PET RENOMEADO — '+meName+'*\n*'+String(result.oldName||'Pet')+'* → *'+String(result.name||body.name||'novo nome')+'*'+
      (Number(result.fee||0)>0?'\n💸 Custo: *'+brl(result.fee)+'*':'')
    mentions=[me]
  }else if(actionName==='pet.heal'){
    text='🧪🐾 *CURA DE PET — '+meName+'*\n*'+String(result.petName||'Pet')+'* recuperou *'+Number(result.healed||0).toLocaleString('pt-BR')+' HP*.'+
      '\n❤️ HP: *'+Number(result.hp||0).toLocaleString('pt-BR')+'/'+Number(result.maxHp||0).toLocaleString('pt-BR')+'*'+
      (result.name?'\n🧪 Item: *'+String(result.name)+'*':'')
    mentions=[me]
  }else if(actionName==='pet.action'){
    const labels={descansar:'descansou',alimentar:'foi alimentado',banho:'tomou banho',passear:'foi passear',treinar:'treinou',aventura:'foi para uma aventura'}
    text='🐾 *PET — '+meName+'*\n*'+String(result.name||'Pet')+'* '+String(labels[body.action]||body.action||'realizou uma ação')+'.'+
      '\n❤️ HP: *'+Number(result.hp||0).toLocaleString('pt-BR')+'/'+Number(result.max_hp||0).toLocaleString('pt-BR')+'*'+
      '\n⚡ Energia: *'+Number(result.energy||0).toLocaleString('pt-BR')+'* • ⭐ Lv.'+Number(result.level||1)+
      (Number(result.hpRecovered||0)>0?'\n💚 Recuperou: *+'+Number(result.hpRecovered).toLocaleString('pt-BR')+' HP*':'')
    mentions=[me]
  }else if(actionName==='pet.team'){
    const team=Array.isArray(result)?result:[]
    const slots=['Principal','Suporte','Reserva']
    text='🧬 *TIME PET — '+meName+'*'
    if(team.length) for(const pet of team) text+='\n'+String(slots[Number(pet.slot||1)-1]||('Slot '+pet.slot))+': *'+String(pet.name||pet.species||'Pet')+'* • Lv.'+Number(pet.level||1)
    mentions=[me]
  }else if(actionName==='pet.summon'){
    const pet=result?.pet||{}
    if(result.duplicate){
      text='✨🐾 *INVOCAÇÃO — '+meName+'*\nSaiu pet repetido: *'+String(pet.name||pet.species||'Pet')+'*.'+
        (Number(result.cashRefund||0)>0?'\n💰 Conversão: *+'+brl(result.cashRefund)+'*':'')+
        (Number(result.fragmentRefund||0)>0?'\n🧩 Fragmentos devolvidos: *+'+Number(result.fragmentRefund)+'*':'')
    }else{
      text='✨🐾 *NOVA INVOCAÇÃO — '+meName+'*\nInvocou *'+String(pet.name||pet.species||'Pet')+'*'+
        (Number(pet.power||0)>0?' • Poder *'+Number(pet.power)+'*':'')+'.'
    }
    mentions=[me]
  }else if(actionName.startsWith('raid.')){
    if(actionName==='raid.round'){
      const round=Number(result?.round||0)
      if(round>0 && round%10===0){
        const hp=Number(result?.hp||0), maxHp=Number(result?.maxHp||0)
        text='⚔️ *RAID — RODADA '+round+'*\n👤 '+meName+' avançou a Raid Lv.*'+Number(body.level||result?.level||0)+'*.'+(maxHp>0?'\n❤️ Boss: *'+hp.toLocaleString('pt-BR')+'/'+maxHp.toLocaleString('pt-BR')+'*':'')
        mentions=[me]
      }else{
        text=null
      }
    }else{
      const labels={'raid.create':'abriu uma Raid','raid.join':'entrou em uma Raid','raid.start':'iniciou uma Raid com combate automático no servidor','raid.auto':'reativou o combate automático da Raid','raid.cancel':'cancelou uma Raid'}
      text='⚔️ *RAID*\n'+meName+' '+(labels[actionName]||'agiu em uma Raid')+(body.level?' Lv.*'+Number(body.level)+'*':'')+'.'
      mentions=[me]
    }
  }else if(actionName.startsWith('boss.')){
    if(actionName==='boss.start'){
      if(result.cooldown){
        text=null
      }else{
        text='👹 *BOSS INICIADO*\n*'+meName+'* '+(result.already?'entrou no Boss ativo':'iniciou *'+String(result.name||'Boss')+'*')+
          (Number(result.maxHp||0)>0?'\n❤️ HP: *'+Number(result.hp||result.maxHp).toLocaleString('pt-BR')+'/'+Number(result.maxHp).toLocaleString('pt-BR')+'*':'')
      }
    }else if(result.cooldown){
      text=null
    }else{
      text='👹 *ATAQUE AO BOSS — '+meName+'*'+
        (Number(result.damage||0)>0?'\n💥 Dano causado: *'+Number(result.damage).toLocaleString('pt-BR')+'*'+(result.pet?.crit?' • *CRÍTICO*':''):'')+
        (Number(result.bossDamage||0)>0?'\n🩸 Dano recebido: *'+Number(result.bossDamage).toLocaleString('pt-BR')+'*':'')+
        (Number(result.hp||0)>=0&&Number(result.maxHp||0)>0?'\n❤️ Boss: *'+Number(result.hp||0).toLocaleString('pt-BR')+'/'+Number(result.maxHp).toLocaleString('pt-BR')+'*':'')+
        (Number(result.playerHp||0)>0?'\n🧍 HP jogador: *'+Number(result.playerHp).toLocaleString('pt-BR')+'/'+Number(result.playerMaxHp||0).toLocaleString('pt-BR')+'*':'')+
        (result.pet?.name?'\n🐾 Pet: *'+String(result.pet.name)+'* • ⚡ '+Number(result.pet.energy||0):'')+
        (result.dead?'\n🏆 *BOSS DERROTADO!*':'')
    }
    mentions=[me]
  }else if(['uber','ifood'].includes(actionName)){
    const amount=Number(result.amount||result.net||result.cash||0)
    text=(actionName==='uber'?'🚕 *UBER*':'🍔 *IFOOD*')+'\n'+meName+' fez uma corrida/entrega'+(amount>0?' e recebeu *'+brl(amount)+'*':'')+'.'
    mentions=[me]
  }else if(actionName.startsWith('business.')){
    if(actionName==='business.collect'){
      const gross=Number(result?.gross||0)
      const tax=Number(result?.tax||0)
      const net=Number(result?.total||result?.net||0)
      const taxRate=Number(result?.taxRate||0)
      const details=Array.isArray(result?.details)?result.details.filter(x=>Number(x?.earned||0)>0):[]
      text='🏢 *NEGÓCIOS*\n'+meName+' coletou os ganhos dos negócios.'+
        '\n💰 Bruto: *'+brl(gross)+'*'+
        (tax>0?'\n🧾 TAXADE ('+taxRate+'%): *-'+brl(tax)+'*':'')+
        '\n💵 Líquido recebido: *'+brl(net)+'*'
      if(details.length){
        text+='\n\n📊 *Produção*'
        for(const item of details.slice(0,8)) text+='\n• '+String(item.name||'Negócio')+': *'+brl(item.earned)+'*'
      }
    }else if(actionName==='business.buy'){
      text='🏢 *NEGÓCIOS*\n'+meName+' comprou *'+String(result?.name||body.id||'um negócio')+'*'+
        (Number(result?.price||0)>0?' por *'+brl(result.price)+'*':'')+'.'
    }else{
      text='🏢 *NEGÓCIOS*\n'+meName+' melhorou *'+String(result?.name||body.id||'um negócio')+'*'+
        (Number(result?.cost||0)>0?' por *'+brl(result.cost)+'*':'')+
        (Number(result?.level||0)>0?' para o nível *'+Number(result.level)+'*':'')+'.'
    }
    mentions=[me]
  }else if(actionName.startsWith('car.')||actionName.startsWith('motorcycle.')||actionName==='house.buy'){
    if(actionName==='house.buy'){
      const house=result.house||{}
      text='🏠 *IMÓVEL — '+meName+'*\nComprou *'+String(house.name||house.id||'uma casa')+'* por *'+brl(result.cost||house.price||0)+'*'+
        (Number(result.tradeIn||0)>0?'\n♻️ Casa anterior entrou por *'+brl(result.tradeIn)+'*':'')
    }else{
      const sold=actionName.endsWith('.sell')
      const vehicleName=String(result.name||result.id||'Veículo')
      text=(actionName.startsWith('car.')?'🚗':'🏍️')+' *'+(sold?'VENDA':'COMPRA')+' — '+meName+'*\n*'+vehicleName+'*'+
        (sold?' vendido por *'+brl(result.resale||0)+'*':' comprado por *'+brl(result.price||0)+'*')+
        (sold&&Number(result.depreciation||0)>0?'\n📉 Desvalorização: *'+brl(result.depreciation)+'*':'')
    }
    mentions=[me]
  }else if(actionName.startsWith('clan.')){
    const labels={
      'clan.create':'criou um clã','clan.accept':'entrou em um clã','clan.leave':'saiu do clã',
      'clan.donate':'fez uma doação ao clã','clan.invite':'convidou um jogador para o clã',
      'clan.kick':'expulsou um jogador do clã','clan.transfer':'transferiu a liderança do clã'
    }
    text='🛡️ *CLÃ*\n*'+meName+'* '+String(labels[actionName]||'realizou uma ação no clã')+
      (result.targetName?' *'+String(result.targetName)+'*':'')+
      (Number(body.amount||0)>0?'\n💰 Valor: *'+brl(body.amount)+'*':'')+'.'
    mentions=[me,result.targetJid].filter(Boolean)
  }else if(actionName.startsWith('loan.')){
    const labels={'loan.offer':'ofereceu um empréstimo para','loan.accept':'aceitou um empréstimo','loan.reject':'recusou um empréstimo','loan.pay':'pagou um empréstimo'}
    text='💳 *EMPRÉSTIMO*\n*'+meName+'* '+String(labels[actionName]||'realizou uma ação de empréstimo')+
      (result.targetName?' *'+String(result.targetName)+'*':'')+
      (Number(body.amount||result.amount||0)>0?'\n💰 Valor: *'+brl(body.amount||result.amount)+'*':'')+'.'
    mentions=[me,result.targetJid].filter(Boolean)
  }else if(actionName.startsWith('relationship.')){
    const labels={'relationship.propose':'fez um pedido de casamento para','relationship.accept':'aceitou o pedido de casamento de','relationship.reject':'recusou o pedido de casamento de','relationship.divorce':'encerrou o relacionamento'}
    text='💞 *RELACIONAMENTO*\n*'+meName+'* '+String(labels[actionName]||'realizou uma ação social')+
      (result.targetName?' *'+String(result.targetName)+'*':'')+'.'
    mentions=[me,result.targetJid].filter(Boolean)
  }else{
    const actionLabels={
      'game.rps':'Pedra, Papel e Tesoura','game.quiz.start':'Quiz','game.quiz.answer':'Resposta do Quiz',
      'game.number.start':'Jogo do Número','game.number.guess':'Palpite do Número',
      'game.hangman.start':'Forca','game.hangman.letter':'Letra na Forca','game.hangman.word':'Palpite na Forca',
      'game.coinDuel.create':'Desafio Cara ou Coroa','game.rpsDuel.create':'Desafio PPT',
      'game.groupRoulette.create':'Roleta coletiva','game.groupRoulette.join':'Entrada na roleta coletiva',
      'game.groupRoulette.spin':'Giro da roleta coletiva','game.tournament.create':'Torneio criado',
      'game.tournament.join':'Entrada no torneio','game.tournament.start':'Torneio iniciado',
      'pet.adventure':'Aventura de Pet','pet.expedition.start':'Expedição de Pet','pet.expedition.resolve':'Retorno de Expedição',
      'pet.energy':'Energia de Pet','player.heal':'Cura do personagem','item.use':'Uso de item',
      'item.sellDuplicates':'Venda de repetidos','groupMission.claim':'Missão coletiva',
      'groupEvent.claim':'Evento coletivo','cltUber.start':'Turno CLT Uber','cltUber.collect':'Coleta CLT Uber',
      'cltUber.hire':'Contratação CLT Uber'
    }
    const label=String(actionLabels[actionName]||'Ação no Alpha RPG')
    text='🎮 *ATIVIDADE ALPHA*\n*'+meName+'* realizou *'+label+'*'+
      (result.targetName?' com *'+String(result.targetName)+'*':'')+
      (Number(body.amount||0)>0?' valendo *'+brl(body.amount)+'*':'')+'.'
    mentions=[me,result.targetJid].filter(Boolean)
  }

  if(text) await send(session.chatJid,text,[...new Set(mentions)])
}

async function startRaidServerRun(session,level){
  const starter=globalThis.__alphaStartRaidRun
  if(typeof starter!=='function'){
    // The WhatsApp process owns the automatic raid loop. Never start a second
    // socket or runner in this isolated Web API.
    await enqueueWebAction(db,{chat:requireGroup(session),kind:'raid_auto',payload:{level:Number(level)}})
    return {ok:true,serverAuto:true,queued:true,level:Number(level)}
  }
  const started=await starter(requireGroup(session),Number(level))
  return {ok:true,serverAuto:true,started:Boolean(started),level:Number(level)}
}

async function runAction(session,name,body={}){
  const jid=session.jid
  // Esta ação passa pela mesma política que o comando WhatsApp da V2.
  if(name==='bingoV2.buy'){
    await enforceWebActionPolicy(session,name)
    const group=requireGroup(session)
    if(!groupLicenseIsActive(await getGroupLicense(group)))throw Error('Grupo sem licença ativa')
    return buyBingoV2Ticket(db,jid)
  }
  if(name==='auctionV2.bid'){
    await enforceWebActionPolicy(session,name)
    const group=requireGroup(session)
    if(!groupLicenseIsActive(await getGroupLicense(group)))throw Error('Grupo sem licença ativa')
    return bidAuctionV2(db,jid,Number(body.amount))
  }
  if(name==='auction.bid'&&classesOnlyRebootEnabled()){
    await enforceWebActionPolicy(session,name)
    const group=requireGroup(session)
    if(!groupLicenseIsActive(await getGroupLicense(group)))throw Error('Grupo sem licença ativa')
  }
  if(name==='auction.bid')return placeAuctionWebBid({
    chat:requireGroup(session),sender:jid,name:await playerDisplayName(jid),amount:body.amount
  })
  await enforceWebActionPolicy(session,name)
  switch(name){
    case 'racing.buy': return raceBuy(jid,String(body.modelId||''))
    case 'racing.equip': return raceEquip(jid,String(body.carId||''))
    case 'racing.paint': return racePaint(jid,String(body.carId||''),String(body.colorId||''))
    case 'racing.upgrade': return raceUpgrade(jid,String(body.partId||''))
    case 'racing.repair': return raceRepair(jid)
    case 'racing.solo': return raceSolo(jid,[String(body.tier||'rua'),String(body.track||'cidade'),String(body.strategy||'equilibrada')])
    case 'racing.challenge': {
      const member=await groupTarget(session,body.targetJid)
      return withTargetMeta(await raceChallenge(jid,member.jid,requireGroup(session),[String(body.track||'cidade'),String(body.strategy||'equilibrada')],await playerDisplayName(jid)),member)
    }
    case 'racing.accept': return raceAccept(jid,requireGroup(session),String(body.strategy||'equilibrada'))
    case 'racing.cancel': return raceCancel(jid)
    case 'daily': return claimDaily(jid)
    case 'missions.claim': return claimDailyMissions(jid)
    case 'level.claim': return claimLevelRewards(jid)
    case 'work': {
      const r=await work(jid)
      if(r?.ok){await progressDailyMission(jid,'work').catch(()=>{});if(session.chatJid)await progressGroupMission(session.chatJid,jid,'work').catch(()=>{})}
      return r
    }
    case 'all': return runAllActivities(session)
    case 'deposit': return deposit(jid,body.amount)
    case 'withdraw': return withdraw(jid,positiveInt(body.amount,'Valor'))
    case 'transfer': {
      const member=await groupTarget(session,body.targetJid)
      return withTargetMeta(await transfer(jid,member.jid,positiveInt(body.amount,'Valor')),member)
    }
    case 'arena.battle': {
      if(session.chatJid&&!groupLicenseIsActive(await getGroupLicense(session.chatJid)))throw Error('Grupo sem licença ativa.')
      return arenaBattle(jid,String(body.difficulty||''))
    }
    case 'battle': {
      const member=await groupTarget(session,body.targetJid)
      const r=await battle(jid,member.jid,{expectedHp:body.expectedHp,useLiveHp:body.useLiveHp===true})
      if(r?.ok){if(r.winner?.jid===jid)await progressDailyMission(jid,'battle').catch(()=>{});if(session.chatJid)await progressGroupMission(session.chatJid,jid,'battle').catch(()=>{})}
      return withTargetMeta(r,member)
    }
    case 'petduel': {
      const member=await groupTarget(session,body.targetJid)
      return withTargetMeta(await petDuel(jid,member.jid),member)
    }
    case 'rob': {
      const member=await groupTarget(session,body.targetJid)
      return withTargetMeta(await robPlayer(jid,member.jid),member)
    }
    case 'dungeon': {
      const r=await dungeon(jid)
      if(r?.ok&&r.won){await progressDailyMission(jid,'dungeon').catch(()=>{});if(session.chatJid)await progressGroupMission(session.chatJid,jid,'dungeon').catch(()=>{})}
      return r
    }
    case 'relationship.propose': {
      const member=await groupTarget(session,body.targetJid)
      return withTargetMeta(await proposeRelationship(jid,member.jid),member)
    }
    case 'relationship.accept': {
      const member=await relationshipProposalTarget(session,body.targetJid)
      return withTargetMeta(await acceptRelationship(jid,member.jid),member)
    }
    case 'relationship.reject': {
      const member=await relationshipProposalTarget(session,body.targetJid)
      return withTargetMeta(await rejectRelationship(jid,member.jid),member)
    }
    case 'relationship.divorce': return divorceRelationship(jid)
    case 'loan.offer': {
      const member=await groupTarget(session,body.targetJid)
      return withTargetMeta(await createLoanOffer(jid,member.jid,positiveInt(body.amount,'Valor')),member)
    }
    case 'character.select': return setPlayerClass(jid,String(body.classId||''))
    case 'hero.select': return setPlayableHeroMode(jid,String(body.heroId||''))
    case 'hero.class': return setPlayableHeroMode(jid,null)
    case 'npc.buy': return buyNpcShopItem(jid,String(body.npcId||''),positiveInt(body.number,'Oferta',99))
    case 'item.sellBatch': {
      const selections=body.selections
      if(!Array.isArray(selections)||selections.length<1||selections.length>50)throw new Error('Lote de venda inválido.')
      if(new Set(selections.map(x=>String(x?.itemId||''))).size!==selections.length)throw new Error('Não repita um item no mesmo lote.')
      const itemIds=selections.map(x=>String(x?.itemId||''))
      const {rows}=await db.query('SELECT id,rarity,sellable FROM items WHERE id=ANY($1::text[])',[itemIds])
      if(rows.length!==itemIds.length || rows.some(item=>item.sellable===false || item.rarity==='legendary' || item.rarity==='event'))throw new Error('A venda em lote só aceita itens não lendários e vendáveis.')
      return sellItemsBatch(jid,selections)
    }
    case 'relic.equip': return selectRelic(jid,String(body.itemId||''))
    case 'relic.unequip': return selectRelic(jid,'nenhuma')
    case 'item.buy': return buyItem(jid,String(body.itemId||''),positiveInt(body.qty||1,'Quantidade',99))
    case 'item.sell': return sellItem(jid,String(body.itemId||''),positiveInt(body.qty||1,'Quantidade',9999))
    case 'item.equip': return equipItem(jid,String(body.itemId||''))
    case 'stone.apply': return applyWebEnchant(jid,body)
    case 'stone.remove': return removeAppliedStone(jid,body)
    case 'stone.upgrade': return upgradeAppliedStone(jid,body)
    case 'item.upgrade': return upgradeEquipment(jid,String(body.itemId||''),body.targetLevel==null?null:positiveInt(body.targetLevel,'Nível',10),body.sourceLevel==null?null:positiveInt(body.sourceLevel,'Nível de origem',9),body.sourceKind==='star'?'star':'normal')
    case 'item.forge.list': return listStarForgeWeapons(jid)
    case 'item.forge': return forgeWeaponStar(jid,String(body.itemId||''),positiveInt(body.expectedStars,'Estrelas esperadas',4))
    case 'player.heal': return usePotion(jid,body.itemId?String(body.itemId):null)
    case 'item.use': return usePotion(jid,String(body.itemId||''))

    case 'item.box.open': {
      if(body.all===true){
        if(typeof body.requestKey!=='string'||!body.requestKey)throw new Error('Confirmação de abertura inválida.')
        return openLootBoxes(jid,String(body.boxId||'caixa_sorte'),positiveInt(body.qty,'Quantidade',2147483647),{allRequestKey:body.requestKey})
      }
      return openLootBoxes(jid,String(body.boxId||'caixa_sorte'),positiveInt(body.qty||1,'Quantidade',50))
    }
    case 'item.lucky.open': return openLuckyBoxes(jid,positiveInt(body.qty||1,'Quantidade',50))
    case 'item.sellDuplicates': return sellDuplicateEquipment(jid)
    case 'market.create': return createMarketListing(jid,String(body.itemId||''),positiveInt(body.qty??1,'Quantidade',2147483647),positiveInt(body.price,'Preço'))
    case 'market.buy': return buyMarketListing(jid,positiveInt(body.listingId,'Anúncio'))
    case 'market.cancel': return cancelMarketListing(jid,positiveInt(body.listingId,'Anúncio'))
    case 'sleep.start': return startPlayerSleep(jid)
    case 'sleep.wake': return wakePlayerEarly(jid)
    case 'carpinar.start': return startPlayerCarpinar(jid,positiveInt(body.hours,'Horas',24))
    case 'carpinar.leave': return leavePlayerCarpinarEarly(jid)
    case 'pet.adventure': return petAdventure(jid)
    case 'pet.expedition.all': return startAllPetExpeditions(jid,positiveInt(body.hours||4,'Horas',8))
    case 'pet.expedition.start': return startPetExpedition(jid,positiveInt(body.petId,'Pet'),positiveInt(body.hours||4,'Horas',24))
    case 'pet.expedition.resolve': return resolvePetExpeditions(jid)

    case 'pet.heal': return usePetPotion(jid,body.itemId?String(body.itemId):null,body.petId==null?null:positiveInt(body.petId,'Pet'))
    case 'pet.energy': return usePetEnergyItem(jid,String(body.itemId||'energetico_pet'))
    case 'pet.adopt': return adoptPet(jid,String(body.species||''),String(body.name||'Alpha'))
    case 'pet.select': return selectPet(jid,positiveInt(body.petId,'Pet'))
    case 'pet.rename': return renamePet(jid,String(body.name||''),body.petId==null?null:positiveInt(body.petId,'Pet'))
    case 'pet.action': {
      const action=String(body.action||''),r=await petAction(jid,action)
      if(action==='treinar'&&r?.last_action){const key='pet_train:'+r.last_action;await progressDailyMission(jid,'pet_train',1,key).catch(()=>{});if(session.chatJid)await progressGroupMission(session.chatJid,jid,'pet_train',1,{sourceKey:'pet_train:'+jid+':'+r.last_action}).catch(()=>{})}
      return r
    }
    case 'pet.collar.buy': return buyPetCollar(jid,String(body.itemId||''))
    case 'pet.collar.craft': return craftPetCollar(jid)
    case 'pet.collar.equip': return equipPetCollar(jid,positiveInt(body.petId,'Pet'),String(body.itemId||''))
    case 'pet.collar.remove': return equipPetCollar(jid,positiveInt(body.petId,'Pet'),null)
    case 'pet.team': return setPetTeam(jid,Array.isArray(body.petIds)?body.petIds:[],body.replaceAll!==false)
    case 'pet.summon': return summonLegendaryPetWeb(jid,String(body.materialId||''))

    case 'raid.create': return createRaid(requireGroup(session),jid,String(body.name||'Jogador'),positiveInt(body.level,'Nível',WEB_RAID_MAX_LEVEL))
    case 'raid.join': return joinRaid(requireGroup(session),jid,String(body.name||'Jogador'),body.level==null?null:positiveInt(body.level,'Nível',WEB_RAID_MAX_LEVEL))
    case 'raid.cancel': return cancelRaid(requireGroup(session),jid,body.level==null?null:positiveInt(body.level,'Nível',WEB_RAID_MAX_LEVEL))
    case 'raid.start': {
      const level=body.level==null?null:positiveInt(body.level,'Nível',WEB_RAID_MAX_LEVEL)
      // Prepare durable handoff before the transaction consumes raid keys.
      await ensureWebActionOutbox(db)
      const started=await startRaid(requireGroup(session),jid,level)
      const auto=await startRaidServerRun(session,started.level)
      return {...started,serverAuto:true,serverAutoQueued:Boolean(auto.queued)}
    }
    case 'raid.auto': return startRaidServerRun(session,body.level==null?null:positiveInt(body.level,'Nível',WEB_RAID_MAX_LEVEL))
    case 'raid.round': return raidRound(requireGroup(session),body.level==null?null:positiveInt(body.level,'Nível',WEB_RAID_MAX_LEVEL))
    case 'boss.start': return startBoss(requireGroup(session))
    case 'boss.attack': return attackBoss(requireGroup(session),jid,String(body.name||'Jogador'),body.usePet!==false,guardianWebAttackOptions(body,classesOnlyRebootEnabled()))

    case 'house.buy': return buyHouse(jid,String(body.id||body.input||''))
    case 'car.buy': return buyCar(jid,String(body.id||body.input||''))
    case 'car.sell': return sellCar(jid,String(body.id||body.input||''))
    case 'uber': {
      const r=await driveUber(jid)
      if(r?.ok){await progressDailyMission(jid,'work').catch(()=>{});if(session.chatJid)await progressGroupMission(session.chatJid,jid,'work').catch(()=>{})}
      return r
    }
    case 'motorcycle.buy': return buyMotorcycle(jid,String(body.id||body.input||''))
    case 'motorcycle.sell': return sellMotorcycle(jid,String(body.id||body.input||''))
    case 'ifood': {
      const r=await deliverIfood(jid)
      if(r?.ok){await progressDailyMission(jid,'work').catch(()=>{});if(session.chatJid)await progressGroupMission(session.chatJid,jid,'work').catch(()=>{})}
      return r
    }
    case 'business.buy': return buyBusiness(jid,String(body.id||body.input||''))
    case 'business.collect': return collectBusinesses(jid)
    case 'business.upgrade': return upgradeBusiness(jid,String(body.id||body.input||''),body.targetLevel)
    case 'cltUber.start': return startCltUberShift(jid,positiveInt(body.driverSlot,'Motorista',100),positiveInt(body.carSlot,'Carro',100))
    case 'cltUber.collect': return collectCltUber(jid)

    case 'cltUber.hire': return hireCltUberDriver(jid,String(body.input||body.id||''))
    case 'clan.create': return createClan(jid,String(body.name||''))
    case 'clan.accept': return acceptClanInvite(jid)
    case 'clan.leave': return leaveClan(jid,{confirmedClanId:typeof body.confirmedClanId==='string'?body.confirmedClanId:null})
    case 'clan.donate': return donateClan(jid,positiveInt(body.amount,'Valor'))
    case 'clan.invite': {
      const member=await groupTarget(session,body.targetJid)
      return withTargetMeta(await inviteToClan(jid,member.jid),member)
    }
    case 'clan.kick': {
      const member=await groupTarget(session,body.targetJid)
      return withTargetMeta(await kickClanMember(jid,member.jid),member)
    }
    case 'clan.transfer': {
      const member=await groupTarget(session,body.targetJid)
      return withTargetMeta(await transferClanLeadership(jid,member.jid),member)
    }
    case 'groupMission.claim': return claimGroupMission(requireGroup(session),jid)
    case 'groupEvent.claim': return claimGroupEvent(requireGroup(session),jid)

    case 'game.coinflip': return coinFlip(jid,positiveInt(body.amount,'Aposta'),String(body.choice||''))
    case 'game.roulette': return roulette(jid,positiveInt(body.amount,'Aposta'),String(body.choice||''))
    case 'game.rps': return rps(String(body.choice||''))
    case 'game.quiz.start': return startQuiz(requireGroup(session),jid)
    case 'game.quiz.answer': return answerQuiz(requireGroup(session),jid,String(body.answer||''))
    case 'game.number.start': return startNumberGame(requireGroup(session))
    case 'game.number.guess': return guessNumber(requireGroup(session),jid,positiveInt(body.guess,'Número',999999))
    case 'game.hangman.start': return startHangman(requireGroup(session))
    case 'game.hangman.letter': return hangmanLetter(requireGroup(session),String(body.letter||''))
    case 'game.hangman.word': return hangmanWord(requireGroup(session),String(body.word||''))
    case 'game.coinDuel.create': {
      const member=await groupTarget(session,body.targetJid)
      return withTargetMeta(await createCoinDuel(requireGroup(session),jid,member.jid,positiveInt(body.amount,'Aposta'),String(body.choice||'')),member)
    }
    case 'game.coinDuel.accept': return acceptCoinDuel(requireGroup(session),jid)
    case 'game.rpsDuel.create': {
      const member=await groupTarget(session,body.targetJid)
      return withTargetMeta(await createRpsDuel(requireGroup(session),jid,member.jid,positiveInt(body.amount,'Aposta'),String(body.choice||'')),member)
    }
    case 'game.rpsDuel.accept': return acceptRpsDuel(requireGroup(session),jid,String(body.choice||''))
    case 'game.groupRoulette.create': return createGroupRoulette(requireGroup(session),jid,positiveInt(body.amount,'Aposta'),String(body.choice||''))
    case 'game.groupRoulette.join': return joinGroupRoulette(requireGroup(session),jid,positiveInt(body.amount,'Aposta'),String(body.choice||''))
    case 'game.groupRoulette.spin': return spinGroupRoulette(requireGroup(session),jid)
    case 'game.tournament.create': return createTournament(requireGroup(session),jid,positiveInt(body.amount,'Entrada'))
    case 'game.tournament.join': return joinTournament(requireGroup(session),jid)
    case 'game.tournament.start': return startTournament(requireGroup(session),jid)

    case 'contract.accept': return acceptAlphaContract(jid,positiveInt(body.number,'Contrato',5))
    case 'contract.claim': {
      const result=await claimAlphaContract(jid)
      const darkContract=result.task==='robbery'
      const heroicContract=['raid20','raid30','raid40','boss','dungeon'].includes(result.task)
      if(darkContract||heroicContract){
        await changeAlphaReputation(jid,darkContract?'villain_contract':'hero_contract',darkContract?-2:2)
      }
      return result
    }
    case 'loan.accept': return acceptLoan(jid,body.id==null?null:positiveInt(body.id,'Empréstimo'))
    case 'loan.reject': return rejectLoan(jid,body.id==null?null:positiveInt(body.id,'Empréstimo'))
    case 'loan.pay': return payLoan(jid,body.amount==null?'total':body.amount)
    default: throw new Error('Ação Web não suportada.')
  }
}
export async function handleWebApi(req,res){
  const url=new URL(req.url||'/', 'http://localhost')
  if(!url.pathname.startsWith('/api/v1/')) return false

  if(!setCors(req,res)){
    json(res,403,{ok:false,error:'Origem não autorizada.'})
    return true
  }
  if(req.method==='OPTIONS'){
    res.writeHead(204)
    res.end()
    return true
  }

  try{
    if(req.method==='GET' && url.pathname==='/api/v1/health'){
      json(res,200,{ok:true,service:'alpha-web-api',version:2})
      return true
    }

    if(req.method==='GET' && url.pathname==='/api/v1/health/auth'){
      try{
        const check=await webAuthSelfTest()
        json(res,200,{ok:true,...check})
      }catch(err){
        console.error('[Web Auth] self-test failed',err)
        json(res,503,{ok:false,error:'Falha no fluxo de autenticação Web.'})
      }
      return true
    }

    if(req.method==='GET' && url.pathname==='/api/v1/catalog'){
      json(res,200,{ok:true,data:await publicCatalog()})
      return true
    }

    if(req.method==='GET' && url.pathname==='/api/v1/auth/link'){
      const code=String(url.searchParams.get('code')||'').trim().toUpperCase().replace(/[^A-Z0-9]/g,'')
      // GET nunca consome código: crawlers/preview do WhatsApp podem abrir links automaticamente.
      // O código vai no fragmento, que só o navegador entrega ao app; a troca real continua sendo POST.
      res.writeHead(302,{
        location:'/rpg#code='+encodeURIComponent(code),
        'cache-control':'no-store, no-cache, must-revalidate',
        'referrer-policy':'no-referrer'
      })
      res.end()
      return true
    }

    if(req.method==='POST' && url.pathname==='/api/v1/auth/code/status'){
      const body=await readJson(req)
      const state=await getWebCodeMode(db,body.code)
      json(res,200,{ok:true,...state})
      return true
    }

    if(req.method==='POST' && url.pathname==='/api/v1/auth/register'){
      const body=await readJson(req)
      const session=await registerWebPassword(db,body)
      console.info('[Web Auth] first access registered',session.groupLinked?'group':'private')
      json(res,200,{ok:true,...session})
      return true
    }

    if(req.method==='POST' && url.pathname==='/api/v1/auth/recover'){
      const body=await readJson(req)
      const session=await recoverWebPassword(db,body)
      console.info('[Web Auth] account recovered',session.groupLinked?'group':'private')
      json(res,200,{ok:true,...session})
      return true
    }

    if(req.method==='POST' && url.pathname==='/api/v1/auth/login'){
      await ensureWebTables()
      const body=await readJson(req)
      const session=await loginWebPassword(db,{...body,ip:req.socket?.remoteAddress||'unknown'})
      json(res,200,{ok:true,...session})
      return true
    }

    // Bloqueia o fluxo antigo que permitia entrar apenas com codigo, sem cadastrar senha.
    if(req.method==='POST' && url.pathname==='/api/v1/auth/exchange'){
      json(res,410,{ok:false,error:'Atualize o aplicativo e use Primeiro acesso para criar sua senha.'})
      return true
    }

    const session=await authSession(req)
    if(!session){
      json(res,401,{ok:false,error:'Sessão Web inválida ou expirada.'})
      return true
    }

    if(req.method==='POST' && url.pathname==='/api/v1/auth/logout'){
      await logoutSession(session)
      json(res,200,{ok:true})
      return true
    }

    if(req.method==='GET' && url.pathname==='/api/v1/me/event-center'){
      const center=await getWebEventCenter(db,session.jid)
      let natal=null
      if(natalRuntimeEnabled()){
        try{natal=await natalAction(db,session.jid,'status');natal.ranking=await readNatalRanking(db).catch(()=>null)}
        catch(err){if(!/Escolha uma classe/.test(String(err?.message)))console.error('[Natal status]',err?.code||'unavailable')}
      }
      res.setHeader('cache-control','no-store')
      json(res,200,{ok:true,data:{...center,natal}})
      return true
    }

    if(req.method==='POST' && url.pathname==='/api/v1/me/natal'){
      res.setHeader('cache-control','no-store')
      if(!natalRuntimeEnabled()){json(res,404,{ok:false,error:'Natal Alpha ainda não está disponível.'});return true}
      await enforceWebActionPolicy(session,'natal.purchase')
      const body=await readJson(req)
      if(!body||!['buy','activate'].includes(body.action)||typeof body.id!=='string'||(!Object.hasOwn(NATAL_PRODUCTS,body.id)&&!Object.hasOwn(NATAL_PHASE2_PRODUCTS,body.id))||(body.action==='activate'&&!NATAL_PRODUCTS[body.id]?.effects)||typeof body.requestKey!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(body.requestKey)){
        json(res,400,{ok:false,error:'Operação de Natal inválida.'});return true
      }
      // A sessão autenticada é a única fonte de identidade. Sem relay de grupo.
      const result=await natalAction(db,session.jid,body.action,body.id,'web:'+body.requestKey.toLowerCase())
      // Leitura pós-commit autoritativa; retry com a mesma chave recupera o recibo se a leitura falhar.
      const natal=await readNatalStatus(db,session.jid)
      natal.ranking=await readNatalRanking(db).catch(()=>null)
      json(res,200,{ok:true,result,natal})
      return true
    }

    if(req.method==='GET' && url.pathname==='/api/v1/me/avatar'){
      const avatar=await getProfileAvatar(session.jid)
      if(!avatar){
        res.writeHead(404,{'cache-control':'no-store'})
        res.end()
        return true
      }
      res.writeHead(200,{
        'content-type':avatar.mimeType||'image/jpeg',
        'cache-control':'private, no-store',
        'content-length':String(avatar.buffer.length)
      })
      res.end(avatar.buffer)
      return true
    }

    if(req.method==='GET' && url.pathname==='/api/v1/me/boss-live'){
      // One small indexed group-state query: never loads wallets, inventory, pets or rankings.
      if(!session.chatJid){
        json(res,200,{ok:true,data:{changed:false,version:'none'}})
        return true
      }
      const scope=classesOnlyRebootEnabled()?rebootWebBossScope(session.chatJid,bossWeekendInfo()):null
      const {rows}=scope?await db.query("SELECT game_type,state->>'hp' AS hp,state->>'maxHp' AS max_hp,state->>'status' AS status,state->>'mode' AS mode,state->>'weekendKey' AS weekend_key,updated_at FROM trevo_games WHERE chat_jid=$1 AND game_type='boss' AND ($2::text IS NULL OR (state->>'weekendKey'=$2 AND state->>'rebootV2'='true'))",[scope.chat,scope.weekendKey]):await db.query(
        "SELECT game_type,state->>'hp' AS hp,state->>'maxHp' AS max_hp,state->>'status' AS status,updated_at FROM trevo_games WHERE chat_jid=$1 AND game_type IN ('boss','boss_event') ORDER BY game_type",
        [session.chatJid]
      )
      const states={}
      for(const r of rows){
        states[r.game_type]={
          hp:Number(r.hp||0),maxHp:Number(r.max_hp||0),
          status:String(r.status||''),updatedAt:Number(r.updated_at||0),...(scope?{mode:r.mode||null,weekendKey:r.weekend_key||null}:{})
        }
      }
      if(scope){const guardian=await readVharzunWeb(db)||await readNatalGuardianWeb(db);if(guardian)states.boss_event={...guardian,participants:undefined}}
      const version=sha256(JSON.stringify(states)).slice(0,20)
      const unchanged=String(url.searchParams.get('v')||'')===version
      json(res,200,{ok:true,data:unchanged?{changed:false,version}:{changed:true,version,boss:states.boss||null,bossEvent:states.boss_event||null}})
      return true
    }

    if(req.method==='GET' && url.pathname==='/api/v1/me/bingo-v2'){
      requireGroup(session)
      const data=await bingoV2Status(db,session.jid)
      json(res,200,{ok:true,data:sanitizePrivateRefs(data,session)})
      return true
    }

    if(req.method==='GET' && url.pathname==='/api/v1/me/auction-v2'){
      requireGroup(session)
      const data=await auctionV2Status(db)
      json(res,200,{ok:true,data})
      return true
    }

    if(req.method==='GET' && url.pathname==='/api/v1/me/auction'){
      const data=await getAuctionWebStatus({chat:requireGroup(session),sender:session.jid})
      json(res,200,{ok:true,data})
      return true
    }

    if(req.method==='GET' && url.pathname==='/api/v1/me/bootstrap'){
      const data=await playerBootstrap(session)
      json(res,200,{ok:true,data:sanitizePrivateRefs(data,session)})
      return true
    }

    if(req.method==='GET' && url.pathname==='/api/v1/me/pet-team-preview'){
      // Read-only preview: no equipment, pet state, inventory or wallets changed.
      const raw=String(url.searchParams.get('ids')||'')
      const ids=raw?raw.split(',').map(Number):[]
      if(ids.length>3||ids.some(id=>!Number.isSafeInteger(id)||id<=0)||new Set(ids).size!==ids.length){
        json(res,400,{ok:false,error:'Seleção de pets inválida.'})
        return true
      }
      if(!ids.length){
        json(res,200,{ok:true,data:{synergy:null,styles:[],selected:0}})
        return true
      }
      const {rows}=await db.query(
        'SELECT id,species FROM pet_collection WHERE jid=$1 AND id=ANY($2::bigint[])',
        [session.jid,ids]
      )
      if(rows.length!==ids.length){
        json(res,400,{ok:false,error:'Um dos pets não está na sua coleção.'})
        return true
      }
      const ordered=ids.map(id=>rows.find(p=>Number(p.id)===id))
      if(new Set(ordered.map(p=>String(p.species))).size!==ordered.length){
        json(res,400,{ok:false,error:'Selecione espécies diferentes para a sinergia.'})
        return true
      }
      json(res,200,{ok:true,data:{
        synergy:petTeamSynergy(ordered),
        styles:ordered.map(p=>petStyleLabel(p.species)),
        selected:ordered.length
      }})
      return true
    }

    if(req.method==='GET' && url.pathname==='/api/v1/me/enchantments'){
      res.setHeader('cache-control','private, no-store')
      json(res,200,{ok:true,data:await listWebEnchantOptions(session.jid,String(url.searchParams.get('itemId')||''))})
      return true
    }
    if(req.method==='GET' && url.pathname==='/api/v1/me/forge'){
      res.setHeader('cache-control','private, no-store')
      json(res,200,{ok:true,data:await listStarForgeWeapons(session.jid)})
      return true
    }
    if(req.method==='GET' && url.pathname==='/api/v1/me/relics'){
      json(res,200,{ok:true,data:await relicStatus(session.jid)})
      return true
    }
    if(req.method==='GET' && url.pathname==='/api/v1/me/contracts'){
      json(res,200,{ok:true,data:await getAlphaContractBoard(session.jid)})
      return true
    }

    if(req.method==='GET' && url.pathname==='/api/v1/me/npcs'){
      const listing=await listNpcShops(session.jid)
      const shops=await Promise.all(listing.merchants.map(n=>getNpcShop(session.jid,n.id)))
      json(res,200,{ok:true,data:{karma:listing.karma,title:listing.title,shops}})
      return true
    }

    if(req.method==='GET' && url.pathname==='/api/v1/me/racing'){
      // Endpoint sob demanda (apenas página de corridas): sem polling e sem imagens pesadas.
      const [garage,ranking,history,challenges]=await Promise.all([
        raceState(session.jid),raceRanking(),raceHistory(session.jid),
        session.chatJid?db.query("SELECT c.id,c.challenger,c.challenged,c.track_id,c.strategy_id,c.created_at,c.expires_at, u.push_name AS challenger_name FROM racing_challenges_alpha c LEFT JOIN users u ON u.jid=c.challenger WHERE c.chat=$1 AND c.status='pending' AND c.expires_at>$2 AND (c.challenger=$3 OR c.challenged=$3) ORDER BY c.id DESC LIMIT 5",[session.chatJid,Math.floor(Date.now()/1000),session.jid]):Promise.resolve({rows:[]})
      ])
      res.setHeader('cache-control','private, no-store')
      json(res,200,{ok:true,data:sanitizePrivateRefs({garage,ranking,history,challenges:challenges.rows,
        catalog:{cars:RACING_CARS,colors:RACING_COLORS,parts:RACING_PARTS,levels:RACING_UPGRADES,tracks:RACING_TRACKS,strategies:RACING_STRATEGIES,tiers:RACING_TIERS,totalUpgradeCost:RACING_TOTAL_UPGRADE_COST},serverTime:Date.now()},session)})
      return true
    }

    // Cerco V5/V6 e fortaleza permanente atendidos pela mesma sessao
    // autenticada do WhatsApp/Web; nao utilizar o Render beta suspenso.
    if(req.method==='GET' && url.pathname==='/api/v1/me/clan-siege'){
      const {clanSiegeStatus}=await import('./clan-siege.js')
      const result=await clanSiegeStatus(session)
      res.setHeader('cache-control','private, no-store')
      json(res,200,{ok:true,data:sanitizePrivateRefs({...result,requiredWebVersion:'alpha-siege-v5-20261108'},session)})
      return true
    }
    if(req.method==='POST' && url.pathname.startsWith('/api/v1/me/clan-siege/')){
      const command=url.pathname.slice('/api/v1/me/clan-siege/'.length)
      const commands=new Set(['move','fortress-upgrade','challenge','accept','cancel'])
      if(!commands.has(command)){
        json(res,404,{ok:false,error:'Comando de guerra inexistente.'})
        return true
      }
      if(command==='move'&&req.headers['x-alpha-web-version']!=='alpha-siege-v5-20261108'){
        json(res,409,{ok:false,error:'Atualizacao obrigatoria do Alpha Web antes de jogar uma rodada.'})
        return true
      }
      const body=await readJson(req,1024)
      const siege=await import('./clan-siege.js')
      const handlers={
        move:()=>siege.clanSiegeMove(session,String(body.action||''),String(body.target||'castle')),
        'fortress-upgrade':()=>siege.clanSiegeFortressUpgrade(session,String(body.stat||'')),
        challenge:()=>siege.clanSiegeChallenge(session),
        accept:()=>siege.clanSiegeAccept(session),
        cancel:()=>siege.clanSiegeCancel(session)
      }
      const result=await handlers[command]()
      res.setHeader('cache-control','private, no-store')
      json(res,result.ok===false?409:200,{ok:result.ok!==false,...sanitizePrivateRefs(result,session)})
      return true
    }

    if(req.method==='GET' && url.pathname==='/api/v1/me/arena'){
      if(session.chatJid&&!groupLicenseIsActive(await getGroupLicense(session.chatJid)))throw Error('Grupo sem licença ativa.')
      const data=await getArenaOptions(session.jid)
      json(res,200,{ok:true,data:sanitizePrivateRefs(data,session)})
      return true
    }
    if(req.method==='GET' && url.pathname==='/api/v1/me/extras'){
      const data=await playerExtras(session)
      json(res,200,{ok:true,data:sanitizePrivateRefs(data,session)})
      return true
    }

    if(req.method==='POST' && url.pathname.startsWith('/api/v1/action/')){
      const actionName=decodeURIComponent(url.pathname.slice('/api/v1/action/'.length))
      const body=await readJson(req)
      const rawResult=await runAction(session,actionName,body)
      // Auction broadcasts are already queued for both groups by auction-alpha.
      if(!['auction.bid','auctionV2.bid','bingoV2.buy','stone.apply','stone.remove','arena.battle'].includes(actionName))await sendWebGroupActivity(session,actionName,body,rawResult).catch(err=>console.error('[Web Activity]',err?.message||err))
      const result=sanitizePrivateRefs(sanitizeActionResult(actionName,rawResult),session)
      json(res,200,{ok:true,result})
      return true
    }

    json(res,404,{ok:false,error:'Endpoint não encontrado.'})
    return true
  }catch(err){
    const message=String(err?.message||'Erro interno.')
    const status=/muitas tentativas/i.test(message)?429:/inválid|expirad|não autorizad|senha|usuário|telefone|número|código|conta|indisponível|primeiro acesso/i.test(message)?400:500
    if(status>=500)console.error('[Web API]',req.method,url.pathname,err)
    // Mensagens SQL, exceções de runtime e nomes internos nunca chegam à interface.
    const technical=/invalid input syntax|syntax error|stack trace|TypeError|ReferenceError|Cannot read properties|column .* does not exist|relation .* does not exist|constraint|ECONN|ETIMEDOUT|SELECT |INSERT INTO |UPDATE |DELETE FROM |\\bNaN\\b|undefined is not/i.test(message)
    json(res,status,{ok:false,error:technical?'Não foi possível concluir a ação. Tente novamente.':message})
    return true
  }
}
