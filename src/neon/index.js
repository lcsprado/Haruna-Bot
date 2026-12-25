import {isArenaBotMention,ARENA_MIN_LEVEL,ARENA_DAILY_LIMIT} from './v2-arena-policy.js'
import {arenaBattle,getArenaOptions,getPvpComparisonSheet} from './db.js'
import {formatPvpComparison} from './pvp-compare.js'
import {readPlayerAdmission,setPlayerAdmissionLimit} from './v2-player-admission.js'
import {VHARZUN,VHARZUN_PHASES,vharzunSchedule,vharzunAvailable,vharzunBulletinDue,vharzunPrivateNotice} from './vharzun-v2.js'
import {handleNatalCommand} from './natal-alpha-menu.js'
import {potionHpReceipt} from './potion-hp-receipt.js'
import {sellQuantityOptions} from './inventory-sell-menu-copy.js'
import {V2_MARKET_MAX_PRICE} from './reboot-assets-policy.js'
import {petCollar} from './pet-collars.js'
import {collarMenu} from './pet-collar-menu.js'
import {profilePvpHp,profileHpLines} from './profile-pvp-hp.js'
import {classesOnlyRebootEnabled,REBOOT_HERO_MESSAGE,assertRebootWhatsappPermission} from './reboot-classes-policy.js'
import {candidateBusinessCatalog,rebootEconomyEnabled,V2_BUSINESS_ECONOMY,businessV3Enabled,businessV4Enabled} from './reboot-economy-policy.js'
import {BUSINESS_V3_LEVEL_GROWTH_PERCENT} from './business-rebalance-v3.js'
import {claimBolsaFamiliaAlpha,activeBolsaFamiliaAlphaCandidates} from './bolsa-familia-alpha.js'
import {createBolsaFamiliaAlphaAutoRunner} from './bolsa-familia-alpha-auto.js'
import {v2CareerRoleFactor} from './reboot-career-policy.js'
import {formatRaidSkillLine} from './raid-skill-summary.js'
import {formatRaidPlayerHealing} from './raid-healing-summary.js'
import {formatBusinessCollectionElapsed} from './business-profit.js'
import {FIRST_500_TITLE,isFirst500TitleHolder} from './first-level-500-title.js'
import 'dotenv/config'
import {createHash} from 'node:crypto'
import {createV2AdminPets} from './admin-v2-pets.js'
import {createAdminV2Menu} from './admin-v2-menu.js'
import {tempSelfAdminMode,tempSelfAdminAuthorized,tempSelfAdminFlowAllowed} from './temp-self-admin.js'
import {TEMP_BOSS_ID,tempBossAvailable,tempBossRanking,tempBossNotice} from './temp-invincible-boss.js'
import {createV2AdminGrantMenu} from './admin-v2-grant-menu.js'
import {petSummonStartLevel as adminPetSummonStartLevel} from './reboot-pet-economy.js'
import {PECADOS_HERO_IDS as ADMIN_HERO_IDS} from './sete-pecados-catalog.js'
import makeWASocket, {
Browsers,
DisconnectReason,
downloadMediaMessage,
fetchLatestBaileysVersion,
fetchLatestWaWebVersion,
getContentType,
makeCacheableSignalKeyStore
} from 'baileys'
import pino from 'pino'
import NodeCache from 'node-cache'
import {createTtlCache,createByteBudget,createMessageDeduplicator,declaredMediaBytes,downloadBoundedMedia,scheduleUntil} from './resource-guards.js'
import {trackBandwidthStream,countBandwidth} from './bandwidth.js'
import {createKeyedAsyncQueue} from './chat-queue.js'
import {groupFlashPolicy} from './group-flash-policy.js'
import {startWebActionConsumer} from './web-activity-relay.js'
import {groupIncomingByPlayer,createBoundedOutboundScheduler} from './whatsapp-concurrency.js'
import {createOutboundRetryStore} from './whatsapp-outbound-retry-store.js'
import {createWhatsAppOfflineRecovery} from './whatsapp-offline-recovery.js'
import {inboundRejection} from './whatsapp-inbound-freshness.js'
import {createDurableOutboundRetry} from './whatsapp-outbound-durable-retry.js'
import {lookupOutboundWithGrace} from './whatsapp-retry-lookup-grace.js'
import {createGroupRetryStormGuard} from './whatsapp-retry-storm-guard.js'
import {createVerifiedPrivateLidRouter} from './whatsapp-private-lid-router.js'
import {routePrivateReply} from './private-reply-routing.js'
import {createVerifiedLidDirectory,canonicalLid,canonicalPhone,pairFromGroupMember} from './verified-lid-directory.js'
import {shouldRouteQuizContinuation} from './menu-routing.js'
import {isAlphaBotGroupSubject,isSupportBlockedGroupJid,SUPPORT_ONLY_PAGANTES_MESSAGE} from './support-group-id.js'
import {
db, initDatabase, ensureUser, consolidateUserIdentity, getProfile, getDailyStreak, claimDaily, work, getCareer,
deposit, withdraw, transfer, getShop, buyItem, buyRaidFragmentBoxes, purchaseService, getInventory, sellItem, sellItemsBatch, discardItemsBatch, leaderboard, getPlayerRanks, getProfileAvatar, setProfileAvatar, removeProfileAvatar,
equipItem, getEquipmentInfo, equipmentStatsAtLevel, sellDuplicateEquipment, listUpgradeableEquipment, listUpgradeableCopies, upgradeEquipment, listStarForgeEquipment, forgeEquipmentStar, listAutoForgeInventoryOptions, getAutoForgeInventoryQuote, executeAutoForgeInventory, listShopForge5Equipment, getShopForge5Quote, completeShopForge5, usePotion, usePetPotion, usePetEnergyItem, useXpConsumable, getXpBuffStatus, getCombatProfile, setPlayerClass, battle, combatLeaderboard, claimLevelRewards,
acquireRuntimeLock, ownerAddBalance, ownerRemoveBalance, ownerAddExp,
ownerSetBalance, ownerResetBalance, ownerResetExp, ownerResetInventory, ownerResetTotal,
ownerSetLevel, ownerHeal, ownerGrantItem, getV2AdminGrantCatalog, ownerGrantV2Item,
getGroupLicense, ensureGroupTrial, activateGroupLicense, blockGroupLicense,
listGroupLicenses, groupLicenseIsActive, getGroupSettings, setGroupSetting,
getLaunchPrice, setLaunchPrice, getDoubleRewardEvent, startDoubleRewardEvent, stopDoubleRewardEvent, getLuckyBoxEvent,
getPaymentLink, setPaymentLink,
createSubscriptionOrder, getSubscriptionOrder, listPendingSubscriptionOrders,
approveSubscriptionOrder, cancelSubscriptionOrder,
createSupportTicket, getSupportTicket, listOpenSupportTickets, answerSupportTicket, getSupportBlockedGroupJid, registerSupportBlockedGroupJid,
saveQuickFlow, getStoredQuickFlow, deleteQuickFlow, cleanupQuickFlows,
saveSnipeMessage, markSnipeDeleted, getLastDeletedSnipe, cleanupSnipeMessages,
openLuckyBox, openLuckyBoxes, openLootBoxes, dungeon, robPlayer,
initCommunityPack, getCommunitySettings, setCommunitySetting, setGroupRules,
addGroupWarning, getGroupWarnings, clearGroupWarnings,
resolvePlayerSleep, startPlayerSleep, wakePlayerEarly, getSleepOptions, resolvePlayerCarpinar, startPlayerCarpinar, leavePlayerCarpinarEarly, petMaxEnergy, petMaxHp, petHpType, petSpeedBonus,
adoptPet, getPet, listPets, selectPet, sacrificePet, getPetTeam, setPetTeam, petTeamSynergy, petStyleLabel, renamePet, petAction, petAdventure, petLeaderboard, LEGENDARY_PET_SUMMONS, summonLegendaryPet, summonLegendaryPetsBulk, LEGENDARY_PET_BULK_LIMIT, raid50DragonGuaranteeStatus, petExpeditionTrait, getPetExpeditions, startPetExpedition, startAllPetExpeditions, cancelPetExpedition, cancelAllPetExpeditions, PET_EXPEDITION_MAX_CONCURRENT, resolvePetExpeditions,
proposeRelationship, acceptRelationship, divorceRelationship, getRelationship,
createMarketListing, listMarket, listMyMarketListings, buyMarketListing, cancelMarketListing,
getPetCollarCatalog,buyPetCollar,craftPetCollar,equipPetCollar,
listTradeableItems, createItemTradeOffer, getLatestPendingTradeOffer, acceptItemTradeOffer, rejectItemTradeOffer,
recordGroupActivity, weeklyActivityLeaderboard, getAchievements, petDuel, setPlayerGroupContext
} from './db.js'
import {initNpcShops} from './npc-shops.js'
import {initCity} from './city.js'
import { useNeonAuthState } from './auth.js'
import {
initGames, roulette, createGroupRoulette, joinGroupRoulette, spinGroupRoulette, coinFlip, createCoinDuel, acceptCoinDuel, createRpsDuel, acceptRpsDuel, createTournament, joinTournament, startTournament, rps,
startHangman, hangmanLetter, hangmanWord,
startQuiz, answerQuiz, expireQuiz,
startNumberGame, guessNumber,
startBoss, attackBoss, getAttackableBossTargets, settleExpiredWeeklyBoss,getWeeklyGolemChoiceStatus,claimWeeklyGolemChoice, compensateFrozenWeeklyBoss20261009, rectifyFrozenWeeklyBossShare20261009, activateBossEvent, deactivateBossEvent, getBossEventStatus, autoStartBossEvent, iniciarRupturaEstelar, encerrarRupturaEstelar, autoStartNightBossEvent, autoStartInicioMadrugada, autoStartSiegeBossEvent, autoStartAuroraBossEvent, autoStartCamEvent,
tickSetePecados, tickCalcanharBoss, tickTitanInvasion, getPlayerDamageStats, getRaidCatalog, getRaidStatus, getRaidStatuses, createRaid, joinRaid, cancelRaid, withdrawRaid, startRaid, raidRound, profileCombatPetBonuses
} from './games.js'
import {
initProgression, HOUSES, CARS, MOTORCYCLES, BUSINESSES, CLT_UBER_TYPES, CLT_IFOOD_TYPES,
getDailyMissions, progressDailyMission, claimDailyMissions,
getClanForUser, createClan, inviteToClan, acceptClanInvite, transferClanLeadership,
kickClanMember, leaveClan, donateClan, listClans, listClanDonors,
getHome, buyHouse, getHomeActivities, trainAtHome, restTeamPetsAtHome, getGarage, carCatalogText, buyCar, tradeCar, carTradeInCredit, driveUber, getMotorcycleGarage, buyMotorcycle, deliverIfood,
hireCltUberDriver, getCltUberStatus, sellCltUberDriver, tradeCltUberDriver, startCltUberShift, startCltUberShiftsAuto, collectCltUber,
hireCltIfoodDriver, getCltIfoodStatus, startCltIfoodShifts, collectCltIfood,
getPatrimony, patrimonyLeaderboard, getBusinesses, buyBusiness, collectBusinesses, upgradeBusiness, businessUpgradeQuote, sellCar, sellMotorcycle,
getGroupMission, getGroupMissionLeaderboard, progressGroupMission, claimGroupMission, maybeSpawnGroupEvent, claimGroupEvent,
getAlphaContractBoard, acceptAlphaContract, progressAlphaContract, claimAlphaContract
} from './progression.js'
import {
initLoans, startLoanCollector, createLoanOffer, acceptLoan, rejectLoan, payLoan,
getLoanCredit, getLoanOverview, collectOverdueLoansForBorrower
} from './loans.js'
import { toStickerBuffer } from './sticker.js'
import {formatPvpBattleReport,formatCompactPvpBattleReport} from './pvp-report.js'
import {formatClanDonors,formatClanDonationTotals,formatClanDonationOverview,formatOwnClanDonations} from './clan-donation-ranking.js'
import {pvpCritChance} from './pvp-crit.js'
import {BOSS_CRIT_RESISTANCE,raidBossCritResistance,critResistancePercent} from './boss-crit-resistance.js'
import {isNaturalBossEndError,weeklyBossResultMessages} from './boss-final-results.js'
import {parseBossAttackSelection,formatBossTargetMenu} from './boss-target-selection.js'
import {bossFinalNoticeIsRecent,bossFinalNoticeFailureState,BOSS_FINAL_NOTICE_MAX_ATTEMPTS} from './boss-final-outbox-policy.js'
import {isUnarchivedWeeklyBoss20261030,loadBossArchive20261030} from './boss-archive-20261030.js'
import { footballToday, brazilStandings, teamSummary, formatFixtures, formatTeamFixture } from './football.js'
import { ADOPTABLE_PETS, PET_STATUS_SPECIALTIES, SELECTABLE_PLAYER_CLASSES, getClassPassive, classCritBonus, getAwakeningSkillDescriptions, petPvpSpecialty, petSacrificeReward } from './game-catalog.js'
import {petAdoptionCategory,petAdoptionCategoryPets,petAdoptionMenuText,petAdoptionListText,petAdoptionDetailText} from './pet-adoption-menu.js'
import {petCollectionCategory,petCollectionCategoryPets,petCollectionMenuText,petCollectionListText,petCollectionDetailText,petCollectionSacrificeText} from './pet-collection-menu.js'
import {RAID_PET_VOUCHER_ID} from './raid-pet-voucher.js'
import {startRaidPetVoucherFlow,handleRaidPetVoucherFlow} from './raid-pet-voucher-flow.js'
import { createWebLinkCode, prepareWebGroupLink, consumePendingWebGroupLink } from './web-api.js'
import { initAwakening, getAwakeningStatus, awakenCharacter } from './awakening.js'
import {initRelics,relicStatus,selectRelic,relicCatalog} from './relics.js'
import {ECLIPSE,ECLIPSE_NOTICE,eclipseScheduled,eclipseScheduleLabel,ECLIPSE_PHASES} from './eclipse-noturno-rules.js'
import {seedEclipseItems,openEclipseBox} from './eclipse-noturno.js'
import {tickEclipseNoturno,tickNatalGuardian,tickVharzun} from './games.js'
import {NATAL_GUARDIAN,NATAL_GUARDIAN_PHASES,natalGuardianRuntimeEnabled} from './natal-guardian-policy-v2.js'
import {homeCatalogText,homeBenefitsText,homeRestDescription} from './home-menu.js'
import {startLabirintoScheduler,handleLabirintoCommand} from './labirinto-alpha.js'
import {handlePocoCommand,startPocoPreviewScheduler} from './poco-abismo-preview.js'
import {pocoBetaGroupAllowed} from './poco-abismo-beta-group.js'
import {pocoNumericRoute} from './poco-abismo-numeric-choice.js'
import {handlePocoLiveCommand,startPocoLiveScheduler} from './poco-abismo-live.js'
import {startBingoRebootScheduler,handleBingoRebootCommand} from './bingo-reboot.js'
import {startBingoNov15Scheduler,handleBingoNov15Command} from './bingo-20261115.js'
import {startBingoNov16Scheduler,handleBingoNov16Command} from './bingo-20261116.js'
import {handleRebootEventsCommand} from './reboot-events-whatsapp.js'
import {startRebootEventsScheduler} from './reboot-events-scheduler.js'
import {handleBauGolpeCommand,announceBauGolpeEvent} from './bau-golpe-alpha.js'
import {handleSetePecadosCollabCommand} from './sete-pecados-collab.js'
import {initPlayableHeroes,handlePlayableHeroCommand,getPlayableHeroCombatSheet,formatPlayableHeroCombatSheet,getActivePlayableHero} from './playable-heroes.js'
import {DAMAGE_SAMPLE_LIMIT,combineDamageStats,damageReportBreakdown} from './damage-hero-stats.js'
import {formatProfileCombatBonuses,profileInteger,profilePercent} from './profile-combat-summary.js'
import {formatProfileShieldStars} from './profile-shield-stars.js'
import {applyVitalCombatHp} from './vital-pets.js'
import {gearStatsWithEnchants,equipmentEnchantmentsByItem} from './equipment-enchant-view.js'
import {formatSetePecados25Correction} from './sete-pecados-correction-20261025.js'
import {PECADOS_EDITIONS,PECADOS_ESSENCES_PER_PHASE,pecadosEditionCompletionBonus} from './sete-pecados-catalog.js'
import {startAuctionAlphaScheduler,handleAuctionAlphaCommand} from './auction-bonus-20261101.js'
import {startAuctionAlphaScheduler as startAuctionAlphaScheduler1500,handleAuctionAlphaCommand as handleAuctionAlphaCommand1500} from './auction-bonus-20261101-1500.js'
import {handleAuction15RewardCommand,isNextRaidLotePassPackage} from './auction-20261115-rewards.js'
import {COLLAB_FARM_ID,COLLAB_FRAGMENTS_PER_PHASE,COLLAB_RAID_FRAGMENTS_PER_WIN,COLLAB_RAID_DAILY_CAP} from './collab-fragment-rules.js'
// O nome público da Raid é "Sete Pecados"; 75 é apenas seu identificador interno.
const collabRaidNumber=value=>/^(?:pecados|7pecados|setepecados|collab)$/i.test(String(value||'').trim())?75:Number(value||0)
// No modo V2, o consumidor real só inicia após aprovação explícita do cutover.
assertRebootWhatsappPermission()

import {RAID_LOTE_V1,raidLoteQuote,raidLoteRelativePolicy,raidLoteRelativeText,raidLoteDurationPlan,raidLoteScheduleText,RAID_LOTE_NUMERIC_CONFIRM_STAGE,RAID_LOTE_NUMERIC_CONFIRM_TTL_MS,raidLoteNumericDecision} from './raid-lote-policy.js'
import {shopForge5ServiceFee} from './shop-forge5-plan.js'
import {effectiveExpeditionPlans} from './reboot-pet-economy.js'
import {initRaidLoteStore,purchaseRaidLote,getRaidLoteJob,getRaidLoteHistory,getRaidLoteAttemptReports,cancelRaidLote,endExpiredRaidLoteNow,startTimedRaidLoteSession} from './raid-lote-store.js'
import {createRaidLoteWorker} from './raid-lote-worker.js'
import {getRaidLotePublicBoard,getRaidLoteCurrentProgress,formatRaidLoteProgress,formatRaidLotePublicBoard} from './raid-lote-public.js'
import {formatRaidLoteMaterials} from './raid-lote-material-summary.js'
import {summarizeRaidLoteXp} from './raid-lote-xp-summary.js'
import {formatRaidLotePrivateReceipt,createRaidLoteNoticeWorker} from './raid-lote-notice-outbox.js'
const raidLoteV1Enabled=process.env.RAID_LOTE_V1_ENABLED==='true'
import {startAuctionNotificationPilot,handleAuctionNotificationPilotCommand} from './auction-notification-pilot.js'
import {startCofreEvent,handleCofreCommand} from './cofre-sombras.js'
import {startCofreDestinoScheduler,handleCofreDestinoCommand} from './cofre-destino-20261111.js'
import {scheduleSaturdayRaidHunt} from './raid-saturday-hunt.js'
import {scheduleMimics,handleMimicCommand} from './mimic-hunt.js'
import {
  OWNER_EVENT_TYPES,getOwnerEvent,setOwnerEvent,stopOwnerEvent,listOwnerEvents,
  parseOwnerEventBrazilDate,ownerEventsStatusText,announceOwnerEventTransitions,ownerEventNextTransitions,ownerEventAvailable
} from './owner-event-center.js'
import {refreshGatheringEvent} from './gathering-event-v2.js'
import {initHalloweenAlpha,scheduleHalloweenAlpha,handleHalloweenCommand} from './halloween-alpha.js'
import {initMadrugada,scheduleMadrugada,handleMadrugadaCommand} from './madrugada-amaldicoada.js'
import {initRacingAlpha} from './racing-alpha.js'
import {handleRacingAlphaCommand} from './racing-commands.js'
import {startGtAlphaScheduler,handleGtAlphaCommand} from './gt-alpha-event.js'
import {gtSponsorChoose,gtSponsorConfirmedText} from './gt-alpha-sponsors.js'
import {startGuerraAlmasScheduler,handleGuerraAlmasCommand} from './guerra-almas-v2.js'
import {createPokemonQuizEngine,getPokemonQuotedMessageId} from './pokemon-quiz.js'
import {createApostaEngine,APOSTA_GROUPS} from './aposto-consegue.js'
import {createRoubaRoubaEngine,ROUBA_GROUP_JID} from './rouba-rouba-alpha.js'
import {createGlobalCommandAntispam,commandAntispamNotice} from './command-antispam.js'
import {stoneLevels,stoneLevelLabel} from './stone-upgrade-policy.js'
import {STONES,initEnchantments,handleEnchantCommand,handleEnchantFlow} from './enchantments-alpha.js'
import {isSaleStone,freeStoneSales} from './stone-sale-v2.js'
import {miningRuntimeEnabled} from './torre-mineracao-activity.js'
import {initMiningStore,getMiningStatus} from './torre-mineracao-store.js'
import {handleMiningCommand,handleMiningDurationFlow} from './torre-mineracao-whatsapp.js'
import {ascensionStatusText,ascensionTerritoryOpen,chooseAscensionTerritoryAction,recordAscensionVeteranActivity} from './ascension-week-20261102.js'
const logger=pino({level:process.env.LOG_LEVEL || 'info'})
const prefix=process.env.PREFIX || '!'
function sleepOptionMessage(options){
const fmtXp=x=>Math.floor(Number(x)||0).toLocaleString('pt-BR')
const labels={1:'💤 Cochilo',4:'🌙 Descanso',8:'🛏️ Sono completo'}
let msg='😴 *ESCOLHA QUANTO TEMPO DORMIR*\n\n🏠 '+options.place+
'\n✨ Bônus da moradia: '+options.pct+'% do XP necessário para o próximo nível em 8h\n\n'
for(const row of options.options){
msg+=row.hours===1?'1️⃣ ':row.hours===4?'2️⃣ ':'3️⃣ '
msg+=labels[row.hours]+' — '+row.hours+'h • +'+fmtXp(row.exp)+' XP\n'
}
msg+='\n❤️ +1 HP/min • 🐾 +1 HP e energia/min'
msg+='\n🛡️ Proteção de roubo/ataque durante o sono'
if(options.fee) msg+='\n💰 Quarto alugado: R$ '+fmtXp(options.fee)+' por descanso'
if(options.availableSeconds<(options.quotaSeconds||16*3600)){
const hours=Math.floor(options.availableSeconds/3600)
const minutes=Math.floor((options.availableSeconds%3600)/60)
msg+='\n⚖️ Sono com XP disponível: '+hours+'h'+(minutes?' '+minutes+'min':'')+' nesta janela de 24h.'
if(options.availableSeconds===0&&options.resetInSeconds>0){
const waitHours=Math.floor(options.resetInSeconds/3600)
const waitMinutes=Math.ceil((options.resetInSeconds%3600)/60)
msg+='\n⏳ XP do sono será liberado em '+waitHours+'h'+(waitMinutes?' '+waitMinutes+'min':'')+'.'
}
}
msg+='\n\n👉 Responda *1, 2 ou 3* para iniciar.\n0️⃣ Cancelar'
return msg
}
function sleepStartedMessage(r){
return '😴 *BOA NOITE!*\n\n🏠 Local: *'+r.place+
'*\n⏳ Duração: *'+(r.hours||Math.round(Number(r.remaining||0)/3600))+'h*'+
'\n✨ Ao acordar: *+'+Math.floor(Number(r.xp_reward||0)).toLocaleString('pt-BR')+' XP*'+
'\n❤️ Você: *+1 HP por minuto dormido*'+
'\n🐾 Pet: *+1 HP e +1 energia por minuto dormido*'+
(r.fee?'\n💰 Aluguel pago: *R$ '+Number(r.fee).toLocaleString('pt-BR')+'*':'')+
'\n\n🛡️ Durante o sono você não pode ser roubado nem atacado.'
}
const temporaryRecoveryMode=String(process.env.ALPHA_DATASET_MODE||'').startsWith('TEMPORARY_')
const neonEcoMode=temporaryRecoveryMode||process.env.ALPHA_DB_ECO_MODE==='1'
let lastAlphaGameActionAt=0
let bossProgressKnownActiveUntil=0
const pairingNumber=(process.env.PAIRING_NUMBER || '').replace(/\D/g,'')
const sessionId=(process.env.SESSION_ID || 'alpha-primary').trim()
const ownerNumber=(process.env.OWNER_NUMBER || '').replace(/\D/g,'')
const ownerJid=(process.env.OWNER_JID || (ownerNumber ? ownerNumber+'@s.whatsapp.net' : '')).trim()
const ownerLid=String(process.env.OWNER_LID||'').trim()
for(const level of ['warn','info','error']){
const original=console[level].bind(console)
console[level]=(...args)=>{
const first=typeof args[0]==='string'?args[0]:''
if(first.startsWith('Closing session:') || first.startsWith('Closing stale open session'))return
original(...args)
}
}
const trevoHealth=globalThis.__trevoHealth || (globalThis.__trevoHealth={
whatsapp:'starting',
lastChange:Date.now(),
lastOpen:0,
everConnected:false,
lastUpsertAt:0,
lastInboundAt:0,
messagesSeen:0
})
let connectionWatchdog=null
let pokemonQuizEngine=null
let apostaEngine=null
let roubaEngine=null
const pokemonQuizReplyThrottle=new Map()
let bossEventScheduler=null
let setePecadosBroadcaster=null
let bossProgressScheduler=null
// O runner vive fora de start(); o anuncio depende do socket inicializado dentro de start().
let announceCompletedWeeklyBossFromSession=null
let reconnectTimer=null
let reconnecting=false
let reconnectAttempts=0
const acceptIncomingMessage=createMessageDeduplicator()
const globalCommandAntispam=createGlobalCommandAntispam()
function scheduleReconnect(){
if(reconnectTimer || reconnecting) return
const base=Math.min(30000,3000*2**Math.min(reconnectAttempts,4))
const delayMs=Math.round(base*(0.8+Math.random()*0.4))
reconnectAttempts++
countBandwidth('reconnections')
console.log('[WhatsApp] nova tentativa em',delayMs,'ms; tentativa',reconnectAttempts)
reconnectTimer=setTimeout(async()=>{
reconnectTimer=null
reconnecting=true
let failed=false
try{ await start() }
catch(err){
failed=true
console.error('[WhatsApp] falha na reconexão',err)
}finally{
reconnecting=false
}
// start() retorna antes do pareamento QR; liberar a trava para que um
// timeout posterior (408) possa solicitar o próximo QR automaticamente.
if(failed || trevoHealth.whatsapp==='closed')scheduleReconnect()
},delayMs)
reconnectTimer.unref?.()
}
function setWhatsAppHealth(state){
trevoHealth.whatsapp=state
trevoHealth.lastChange=Date.now()
if(state==='open'){
trevoHealth.lastOpen=Date.now()
trevoHealth.everConnected=true
}
}
if(!connectionWatchdog){
connectionWatchdog=setInterval(()=>{
const awaitingPairing=Boolean(process.env.ALPHA_QR_SECRET) && !trevoHealth.everConnected
const grace=awaitingPairing ? 15*60*1000 : 120000
if(trevoHealth.whatsapp!=='open' && Date.now()-trevoHealth.lastChange>grace){
console.error('[Watchdog] WhatsApp não recuperou a conexão; reiniciando processo')
process.exit(1)
}
},10000)
connectionWatchdog.unref?.()
}
async function tryBossAutomaticRescue(jid){
try{
const potion=await usePotion(jid)
console.log('[Boss Auto Heal] HP recuperado',JSON.stringify({
item:potion.itemId,healed:potion.healed,hp:potion.hp,remaining:potion.remaining
}))
return {ok:true,potion}
}catch(err){
const hp=Number((await db.query('SELECT hp FROM stats WHERE jid=$1',[jid])).rows[0]?.hp||0)
if(hp>0) return {ok:true,alreadyRecovered:true}
const msg=String(err?.message||err)
if(!/não possui|sem poção|sem cura/i.test(msg)){
console.error('[Boss Auto Heal] não foi possível recuperar HP',msg)
}
return {ok:false,reason:msg}
}
}
const bossSessions=new Map()
async function runBossSession(chat,jid,name,sendReply,usePet=true,target='auto'){
const key=jid
const existing=bossSessions.get(key)
if(existing){
if(existing.chat!==chat) throw new Error('⚠️ Você já está atacando em outro grupo. Volte ao grupo original do Boss.')
return false
}
const runner={chat,active:true,lastProgressAt:Date.now()}
bossSessions.set(key,runner)
let first,bossId,quietVharzun=false
try{
first=await attackBoss(chat,jid,name,usePet,{target})
if(first?.playerDead){
const previous=(await db.query("SELECT status FROM boss_auto_sessions WHERE jid=$1",[jid])).rows[0]
if(previous?.status==='active'){
const rescue=await tryBossAutomaticRescue(jid)
if(rescue.ok) first=await attackBoss(chat,jid,name,usePet,{target})
}
if(first?.playerDead) throw new Error('Você está sem HP. Use !curar e depois !atacar no grupo original.')
}
quietVharzun=first?.eventId===VHARZUN.id
if(quietVharzun)target='event'
if(first?.mode==='weekly'||first?.mode==='event')bossProgressKnownActiveUntil=Math.max(bossProgressKnownActiveUntil,Number(first?.endsAt||0))
bossId=String(first?.mode||'common')+':'+String(first?.endsAt||0)
await db.query(`
INSERT INTO boss_auto_sessions(jid,chat_jid,name,use_pet,status,boss_id,ends_at,last_attack_at)
VALUES($1,$2,$3,$4,'active',$5,$6,$7)
ON CONFLICT(jid) DO UPDATE SET
chat_jid=EXCLUDED.chat_jid,name=EXCLUDED.name,use_pet=EXCLUDED.use_pet,
status='active',boss_id=EXCLUDED.boss_id,ends_at=EXCLUDED.ends_at,
last_attack_at=EXCLUDED.last_attack_at,updated_at=EXTRACT(EPOCH FROM NOW())::BIGINT
`,[jid,chat,name||'Jogador',Boolean(usePet),bossId,Number(first?.endsAt||0),Date.now()])
}catch(err){
if(bossSessions.get(key)===runner) bossSessions.delete(key)
throw err
}
const reply=async message=>{
if(quietVharzun){
 if(vharzunPrivateNotice(message)&&typeof bossAutoReply==='function'){
  try{await Promise.race([Promise.resolve().then(()=>bossAutoReply(jid,message)),new Promise(resolve=>{const timer=setTimeout(resolve,2500);timer.unref?.()})])}
  catch(err){console.warn('[Vharzun] aviso privado falhou',err?.message||err)}
 }
 return
}
try{
await Promise.race([
Promise.resolve().then(()=>sendReply(message)),
new Promise(resolve=>{const timer=setTimeout(resolve,2500);timer.unref?.()})
])
}catch(err){console.warn('[Boss Auto] aviso falhou, combate continua',err?.message||err)}
}
;(async()=>{
let completed=false
let pendingFirst=first
let totalDamage=0,petDamage=0,petSkillHealing=0,petSkillUses=0,vitalHealing=0,vitalUses=0,bossCrits=0,attacks=0,heals=[],petHeals=[],petName=null,petBonus=null,petExitWarned=false,petFaintWarned=false,petReportSent=false,petEnergyUses=0
let sessionMode=null,sessionEndsAt=0
const petHealTally=new Map()
const petEnergyTally=new Map()
const petHealSummary=()=>[...petHealTally].map(([pet,v])=>`\n🐾 *${pet}*: autocuras: *${v.count}* • ${[...v.potions].map(([p,n])=>`${p} ×${n}`).join(', ')}`).join('')
const petCareReport=()=>{
if(petReportSent||(!petHeals.length&&!petEnergyUses))return ''
petReportSent=true
return '\n\n🐾🧪 *BOLETIM FINAL DOS PETS — '+String(name||'Jogador')+'*'+
(petHeals.length?'\n🧪 Poções usadas: *'+petHeals.length+'*'+petHealSummary():'')+
(petEnergyUses?'\n⚡ Energéticos usados: *'+petEnergyUses+'*'+[...petEnergyTally].map(([pet,count])=>'\n🐾 '+pet+': '+count+' energético(s)').join(''):'')
}

try{
for(let i=0;;i++){
if(!runner.active||bossSessions.get(key)!==runner){completed=true;return}
let r
try{
r=pendingFirst?(pendingFirst=null,first):await attackBoss(chat,jid,name,usePet,{skipEnsureUser:true,target})
}catch(err){
if(err?.code!=='40P01') throw err
// A deadlocked transaction was rolled back; keep the persisted session active.
runner.lastProgressAt=Date.now()
if(sessionEndsAt && Date.now()>=sessionEndsAt){completed=true;return}
i--
console.warn('[Boss Auto] deadlock persistente após retries; mantendo sessão ativa',jid)
await new Promise(resolve=>setTimeout(resolve,1800))
continue
}
runner.lastProgressAt=Date.now()
if(r?.eventId===VHARZUN.id){quietVharzun=true;target='event'}
if(r?.cooldown){
i--
await new Promise(resolve=>setTimeout(resolve,Math.max(250,Number(r.remainingMs||1000))))
continue
}
if(!sessionMode){
sessionMode=r.mode||'common'
sessionEndsAt=Number(r.endsAt||0)
}else if((sessionMode==='event'||sessionMode==='weekly')&&Number(r.endsAt||0)>sessionEndsAt){
  // Prazo do Boss prorrogado durante a sessão: atualiza o runner e sua
  // persistência sem reiniciar ataques, alterar danos ou duplicar recompensas.
  const newEndsAt=Number(r.endsAt)
  const newBossId=String(sessionMode)+':'+String(newEndsAt)
  await db.query("UPDATE boss_auto_sessions SET ends_at=$1,boss_id=$2,updated_at=EXTRACT(EPOCH FROM NOW())::BIGINT WHERE jid=$3 AND status='active' AND boss_id=$4",
    [newEndsAt,newBossId,jid,bossId])
  sessionEndsAt=newEndsAt
  bossId=newBossId
  console.log('[Boss Auto] prazo atualizado sem interromper sessão',JSON.stringify({jid,endsAt:sessionEndsAt}))
}
if(r.petSwitch){
await reply(`🔄 *TROCA AUTOMÁTICA DE PET!*\n\n💔 *${r.petSwitch.from}* caiu.\n🐾 O Reserva *${r.petSwitch.to}* entrou no combate automaticamente.`)
}
if(r.autoPetHeal){
petHeals.push(r.autoPetHeal.name)
const pet=String(r.autoPetHeal.petName||r.pet?.name||'Pet')
const potion=String(r.autoPetHeal.name||'Poção')
const tally=petHealTally.get(pet)||{count:0,potions:new Map()}
tally.count++
tally.potions.set(potion,(tally.potions.get(potion)||0)+1)
petHealTally.set(pet,tally)
petFaintWarned=false
// Autocuras preventivas são silenciosas. Só uma queda real com retorno merece aviso.
if(Number(r.autoPetHeal.before)===0){
await reply('💔 *'+pet+' caiu no Boss!*\n🧪 Foi recuperado automaticamente e voltou ao combate.')
}
}
if(r.autoPetEnergy){
petExitWarned=false
petEnergyUses++
const energyPet=String(r.autoPetEnergy.petName||r.pet?.name||'Pet')
petEnergyTally.set(energyPet,(petEnergyTally.get(energyPet)||0)+1)
}
if(r.petUnavailableReason==='energy'&&!petExitWarned){
petExitWarned=true
await reply('⚡ Seu pet ficou sem energia e saiu do combate. Você continuará atacando sozinho, sem o bônus dele.')
}
if((r.petUnavailableReason==='hp'||r.petFainted)&&!r.autoPetHeal&&!r.petSwitch&&!petFaintWarned){
petFaintWarned=true
await reply('💔 Seu pet ficou sem HP e saiu do combate. Você continuará atacando sozinho. Use *!descansar* depois para recuperar a vida dele.')
}
if(r.playerDead){
const rescue=await tryBossAutomaticRescue(jid)
if(rescue.ok){
if(rescue.potion){
await reply(`🧪 *AUTOCURA NO SUPERBOSS!*\n\nVocê chegou a 0 HP entre rodadas, mas o bot usou *${rescue.potion.name}* do inventário.\n❤️ HP: *${rescue.potion.hp}/${rescue.potion.maxHp}*\n⚔️ Combate automático continua!`)
}
i--
await new Promise(resolve=>setTimeout(resolve,1000))
continue
}
completed=true
await reply(`💀 *VOCÊ CAIU NO BOSS!*\n\n🧪 Nenhuma cura pôde ser usada.\n⛔ Seus ataques foram interrompidos.\n💥 Dano nesta sessão: *${totalDamage}*\n\nUse *!curar* e depois *!atacar* para voltar.`)
return
}
if(r.phaseChanged&&!quietVharzun){
const eclipseStage=r.eventId===ECLIPSE.id?ECLIPSE_PHASES[r.phaseChanged-1]:r.eventId===NATAL_GUARDIAN.id?NATAL_GUARDIAN_PHASES[r.phaseChanged-1]:null
const text=eclipseStage?'🌑 *FASE '+eclipseStage.phase+' — '+eclipseStage.name.toUpperCase()+'!* ATK '+eclipseStage.atk:{2:'🔥 *FASE 2 — FÚRIA ESTELAR!* Nharok ganhou +15% ATK.',
3:'💀 *FASE 3 — COLAPSO!* Nharok ganhou +20% ATK e recebe +10% dano.'}[r.phaseChanged]
if(text) await reply(text)
}
if(r.missionDailyHandled){await notifyDailyActivity(r.missionDaily,reply)}
else if(Number(r.damage||0)>0||Number(r.missionSupport||0)>0){
await creditDailyActivity(jid,'boss_damage',Number(r.damage||0)+(r.missionSourceKey&&rebootEconomyEnabled()&&String(new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()))>='2026-11-28'?Number(r.missionSupport||0):0),
r.missionSourceKey||('boss:'+String(sessionMode||'common')+':'+String(sessionEndsAt||0)+':'+jid+':'+Date.now()),reply,{skipEnsureUser:true})
.catch(err=>console.error('[MISSIONS V2 BOSS]',err?.message||err))
}
attacks++; totalDamage+=Number(r.damage||0); petDamage+=Number(r.pet?.damage||0); if(r.bossCritical) bossCrits++; if(r.pet){petName=r.pet.name;petBonus=r.pet.bonus}
if(r.oilConsumedNow) await reply('🗡️ *ÓLEO DAS SOMBRAS ATIVADO!* +6% de dano do jogador neste Boss (consumido 1 Óleo; pet não recebe bônus).')
if(r.autoHeal) heals.push(r.autoHeal.name)
if(r.petSkillHeal){petSkillUses++;petSkillHealing+=Number(r.petSkillHeal.heal||0)}
if(r.vitalPulseEvent){vitalUses++;vitalHealing+=Number(r.vitalPulseEvent.heal||0)}
if(r.dead){
const nextPecado= (r.eventId==='sete_pecados'||r.eventId==='invasao_titas_20261017'||r.eventId===COLLAB_FARM_ID) && Boolean(r.nextPhase)
completed=!nextPecado;
for(const player of r.rewards||[]){
if(Number(player.share||0)>=0.02&&(!classesOnlyRebootEnabled()||r.mode!=='common'||Number(player.exp||0)>0)){
await progressAlphaContract(player.jid,'boss').catch(err=>console.error('[Contratos] boss',err?.message||err))
await recordAscensionVeteranActivity(db,player.jid,'boss')
  .catch(err=>console.error('[ASCENSAO] prova Boss',err?.message||err))
}
}
const bossTitle=r.mode==='event'?'BOSS DE EVENTO':(r.mode==='weekly'?'SUPERBOSS SEMANAL':'BOSS COMUM')
let text=`💥 *${bossTitle} DERROTADO!*\n\n👹 ${r.maxHp.toLocaleString('pt-BR')} HP eliminados!\n\n🏆 *RANKING E RECOMPENSAS*\n`
r.rewards.forEach((x,n)=>{
const items=x.drops?.length?`\n🎁 ${x.drops.map(d=>`${d.name} (${d.rarity})`).join(' + ')}`:''
const teamXp=Array.isArray(x.petXpTeam)&&x.petXpTeam.length
? '\n🐾 '+x.petXpTeam.map(p=>`${p.slot===1?'Principal':p.slot===2?'Suporte':'Reserva'}: *${p.name}* +${p.xp} XP`).join(' • ')
: (x.petXp?` • 🐾 +${x.petXp} XP pet`:'')
text+=`\n${n+1}º *${x.name}* — ${x.damage.toLocaleString('pt-BR')} dano\n💰 R$ ${fmt(x.cash)} • ✨ +${x.exp} XP${teamXp}${items}`
})
if(r.eventId==='invasao_titas_20261017'){
if(r.nextPhase){
if(sessionEndsAt&&Date.now()>=sessionEndsAt){completed=true;return}
await reply('⚔️ *TITÃ DERROTADO! FASE '+(Number(r.nextPhase.phaseIndex)+1)+'/3*\n'+
'👹 Próximo: *'+r.nextPhase.name+'*\n'+
'✅ Sua sessão de ataque continua automaticamente.\n'+
'🏆 A premiação será paga apenas no encerramento do evento.')
await new Promise(resolve=>setTimeout(resolve,8000))
continue
}
return
}
if(r.eventId===COLLAB_FARM_ID){
 const participants=(r.rewards||[]).filter(x=>x.eligible)
 const rank=participants.slice(0,3).map(x=>'🏅 '+x.name+' • '+Number(x.damage).toLocaleString('pt-BR')+' dano').join('\n')
 await (setePecadosBroadcaster||reply)(
   '🧩👹 *GUARDIÃO DOS SELOS DERROTADO!*\n\n'+(rank||'Ninguém alcançou o dano mínimo.')+
   '\n🎁 *'+COLLAB_FRAGMENTS_PER_PHASE+' Fragmentos da Ascensão* para cada participante elegível.'+
   (r.nextPhase?'\n\n⚔️ Próxima fase: *'+r.nextPhase.name+'* — '+Number(r.nextPhase.hp).toLocaleString('pt-BR')+' HP.':
     '\n\n🏁 *AS QUATRO FASES FORAM CONCLUÍDAS!*'))
 await reply(text)
 if(nextPecado){
   if(sessionEndsAt&&Date.now()>=sessionEndsAt){completed=true;return}
   await reply('🧩 *Próxima fase ativa.* Seu combate automático continua; use *!pararatacar* para parar.')
   await new Promise(resolve=>setTimeout(resolve,8000))
   continue
 }
 return
}
if(r.eventId==='sete_pecados'){
const faseNames=['Preguiça','Gula','Ganância','Inveja','Luxúria','Ira','Soberba','Azazel']
const faseIndex=Number(r.phaseIndex||0)
const players=(r.rewards||[]).filter(x=>Number(x.damage||0)>0)
const totalPhaseDamage=players.reduce((sum,x)=>sum+Number(x.damage||0),0)
const rank=players.map(x=>
(x.position===1?'🥇':x.position===2?'🥈':x.position===3?'🥉':'🏅')+
' '+Number(x.position)+'º '+x.name+' — '+Number(x.damage).toLocaleString('pt-BR')+
' dano'+(x.eligible?' ✅':' (abaixo de 10.000)')).join('\n')
await (setePecadosBroadcaster||reply)(
'🌑 *PECADO DERROTADO — '+(faseIndex+1)+'/8: '+(faseNames[faseIndex]||'Boss')+'!*\n\n'+
'💥 Dano registrado: *'+totalPhaseDamage.toLocaleString('pt-BR')+'*\n'+
(rank||'Nenhum jogador causou dano.')+
'\n\n🎁 Elegíveis receberam as recompensas da fase. *Todos os participantes estão listados.*'+
(r.nextPhase?'\n🔔 O próximo pecado já está ativo.':
'\n\n👑 *AZAZEL DERROTADO! EVENTO CONCLUÍDO!*\n⚜️ Insígnia e título segundo a conclusão das oito fases. As essências extras dependem da edição.'))
await reply(text)
if(nextPecado){
if(sessionEndsAt && Date.now()>=sessionEndsAt){
completed=true
return
}
await reply('⚔️ *COMBATE AUTOMÁTICO MANTIDO!*\n\n'+
'🌑 Próximo Boss: *'+r.nextPhase.name+'*\n'+
'✅ Você continua atacando sem precisar enviar *!atacar* novamente.\n'+
'🛑 Use *!pararatacar* se quiser interromper.')
console.log('[SETE PECADOS] runner continua na próxima fase',JSON.stringify({phase:r.nextPhase.phaseIndex,jid}))
await new Promise(resolve=>setTimeout(resolve,8000))
continue
}
return
}
if(r.eventId===VHARZUN.id)return
if(r.mode==='weekly'){
  if(announceCompletedWeeklyBossFromSession)await announceCompletedWeeklyBossFromSession()
  return
}
await reply(text); return
}
const eventSession=sessionMode==='event'
if(sessionMode==='common' && i>=29) break
const delayMs=eventSession&&r.eventId!==ECLIPSE.id&&r.eventId!==NATAL_GUARDIAN.id&&r.eventId!==VHARZUN.id?8000:10000
if((eventSession||sessionMode==='weekly')&&sessionEndsAt&&Date.now()+delayMs>=sessionEndsAt){completed=true;
await reply(`⏰ *BOSS ENCERRADO!*\n\n🥊 Ataques automáticos: *${attacks}*\n💥 Dano causado nesta sessão: *${totalDamage.toLocaleString('pt-BR')}*\n\nO combate automático parou porque o horário do evento terminou.`)
return
}
await new Promise(resolve=>setTimeout(resolve,delayMs))
}
completed=true
await reply(`⚔️ *SESSÃO DE BOSS CONCLUÍDA!*\n\n🥊 Ataques: *${attacks}*\n💥 Dano causado: *${totalDamage.toLocaleString('pt-BR')}*${petName?`\n🐾 Bônus de ${petName}: *(+${petDamage.toLocaleString('pt-BR')} bônus pet)* — ${petBonus}`:''}${petExitWarned?'\n⚡ O pet saiu ao ficar sem energia; o combate continuou sem bônus.':''}${petFaintWarned?'\n💔 O pet ficou sem HP; o combate continuou sem ele.':''}${petSkillUses?`\n💚 Skill de cura do pet: *${petSkillUses}x* • *+${petSkillHealing.toLocaleString('pt-BR')} HP*`:''}${vitalUses?`\n🧬 Coração Eterno: *${vitalUses}x* • *+${vitalHealing.toLocaleString('pt-BR')} HP*`:''}${bossCrits?`\n💢 Críticos recebidos do Boss: *${bossCrits}*`:''}${heals.length?`\n🧪 Curas automáticas usadas: *${heals.length}*`:''}${petCareReport()}\n\nUse *!boss* para ver a situação atual.`)
}catch(err){
  // Outro jogador pode ter derrotado o Boss entre dois ataques automáticos.
  // O resultado é lido do snapshot liquidado; nunca pagamos novamente aqui.
  if((isNaturalBossEndError(err)||(quietVharzun&&/Boss de Evento não está disponível/.test(String(err?.message||err))))&&sessionMode){
    try{
      const stateChat=sessionMode==='weekly'?'__alpha_global_weekly_boss__':
        sessionMode==='event'?'__alpha_global_boss_event__':chat
      const stateType=sessionMode==='event'?'boss_event':'boss'
      const state=(await db.query(
        'SELECT state FROM trevo_games WHERE chat_jid=$1 AND game_type=$2',
        [stateChat,stateType]
      )).rows[0]?.state
      if(sessionMode==='weekly'&&state?.mode==='completed'&&Number(state.hp)<=0){
        completed=true
        if(announceCompletedWeeklyBossFromSession)await announceCompletedWeeklyBossFromSession()
        return
      }
      if(sessionMode==='common'&&state?.mode==='completed'&&Number(state.hp)<=0){
        completed=true
        return
      }
      if(sessionMode==='event'&&(state?.mode==='event_completed'||state?.mode==='event_stopped')){
        completed=true
        return
      }
      if(sessionEndsAt&&Date.now()>=sessionEndsAt){
        completed=true
        await reply('⏰ *BOSS ENCERRADO PELO PRAZO!*\n\nSua sessão automática terminou normalmente. O ranking com os prêmios só é publicado quando houver uma vitória e uma liquidação confirmada.')
        return
      }
    }catch(readErr){
      console.error('[Boss Auto] falha ao consultar conclusão',readErr?.message||readErr)
    }
  }
  console.error('[BossSession]',err)
  await reply('⚠️ Sua sessão de Boss foi interrompida: '+String(err?.message||err))
}
finally{
// All normal exits, manual stop, victory by another player, deadline and interruption.
// A watchdog replacement is not a completed player session.
if(!runner.replaced){const report=petCareReport();if(report)await reply(report.trimStart())}
if(completed&&bossSessions.get(key)===runner){
await db.query("UPDATE boss_auto_sessions SET status='stopped',updated_at=EXTRACT(EPOCH FROM NOW())::BIGINT WHERE jid=$1 AND boss_id=$2",[jid,bossId])
.catch(err=>console.error('[Boss Auto] falha ao encerrar sessão persistida',err?.message||err))
}
if(bossSessions.get(key)===runner) bossSessions.delete(key)
}
})()
return true
}
let bossAutoWatchdog=null
let bossAutoWatchdogBusy=false
let bossAutoReply=null
let legacyWeeklyBossRecoveredId=null
async function recoverPecadosParticipantsStoppedByOldPhase(){
if(classesOnlyRebootEnabled())return;
const now=Date.now()
if(now<Date.parse('2026-10-11T18:40:00-03:00')||
now>=Date.parse('2026-10-11T20:40:00-03:00')) return
const event=(await db.query(
"SELECT state FROM trevo_games WHERE chat_jid='__alpha_global_boss_event__' AND game_type='boss_event'"
)).rows[0]?.state
if(event?.eventId!=='sete_pecados'||event.active===false||
Number(event.phaseIndex||0)<1||Number(event.endsAt||0)<=now) return
const jids=Object.keys(event.ledger||{})
if(!jids.length) return
const endsAt=Number(event.endsAt)
const bossId='event:'+String(endsAt)
const stopped=(await db.query(`
SELECT s.jid,s.chat_jid
FROM boss_auto_sessions s JOIN stats st ON st.jid=s.jid
WHERE s.status='stopped' AND s.boss_id=$1 AND s.ends_at=$2
AND st.hp>0 AND s.jid=ANY($3::text[])
`,[bossId,endsAt,jids])).rows
for(const row of stopped){
if(!String(row.chat_jid||'').endsWith('@g.us')) continue
const marker='sete_pecados_resume_once:'+String(event.scheduleKey)+':'+row.jid
const restored=await db.query(`
WITH one_time_marker AS (
INSERT INTO trevo_settings(key,value,updated_at)
VALUES($4,$5::jsonb,EXTRACT(EPOCH FROM NOW())::BIGINT)
ON CONFLICT(key) DO NOTHING RETURNING key
)
UPDATE boss_auto_sessions
SET status='active',updated_at=EXTRACT(EPOCH FROM NOW())::BIGINT
WHERE jid=$1 AND status='stopped' AND boss_id=$2 AND ends_at=$3
AND EXISTS(SELECT 1 FROM one_time_marker)
RETURNING jid
`,[row.jid,bossId,endsAt,marker,JSON.stringify({recovered:true,at:now})])
if(restored.rowCount){
console.log('[SETE PECADOS] sessão anterior retomada automaticamente',JSON.stringify({jid:row.jid,phase:event.phaseIndex,chat:row.chat_jid}))
}
}
}
async function recoverLegacyWeeklyBossSessions(){
const row=(await db.query(`
SELECT state FROM trevo_games
WHERE chat_jid='__alpha_global_weekly_boss__' AND game_type='boss'
AND state->>'mode'='weekly'
AND COALESCE((state->>'hp')::numeric,0)>0
AND COALESCE((state->>'endsAt')::numeric,0)>$1
`,[Date.now()])).rows[0]
const state=row?.state
if(!state) return
const bossId='weekly:'+String(state.endsAt||0)
if(legacyWeeklyBossRecoveredId===bossId) return
for(const [jid,participant] of Object.entries(state.participants||{})){
if(!Number(participant.lastAttackAt||0)) continue
const claimKey='weekly_boss_group:'+String(state.weekendKey||'')+':'+jid
const claim=(await db.query('SELECT value FROM trevo_settings WHERE key=$1',[claimKey])).rows[0]?.value
const chat=String(claim?.chat||'')
if(!chat.endsWith('@g.us')) continue
await db.query(`
INSERT INTO boss_auto_sessions(jid,chat_jid,name,use_pet,status,boss_id,ends_at,last_attack_at)
VALUES($1,$2,$3,$4,'active',$5,$6,$7)
ON CONFLICT(jid) DO UPDATE SET
chat_jid=EXCLUDED.chat_jid,name=EXCLUDED.name,use_pet=EXCLUDED.use_pet,
status='active',boss_id=EXCLUDED.boss_id,ends_at=EXCLUDED.ends_at,
last_attack_at=EXCLUDED.last_attack_at,updated_at=EXTRACT(EPOCH FROM NOW())::BIGINT
WHERE boss_auto_sessions.boss_id<>EXCLUDED.boss_id
AND (boss_auto_sessions.status='stopped'
OR (boss_auto_sessions.ends_at>0 AND boss_auto_sessions.ends_at<=$8))
`,[jid,chat,participant.name||'Jogador',participant.usePet!==false,bossId,Number(state.endsAt||0),Number(participant.lastAttackAt||0),Date.now()])
}
legacyWeeklyBossRecoveredId=bossId
}
async function ensureActiveBossRuns(sendToChat){
if(trevoHealth.whatsapp!=='open'||bossAutoWatchdogBusy) return
bossAutoWatchdogBusy=true
try{
await db.query(`
UPDATE boss_auto_sessions
SET status='stopped',updated_at=EXTRACT(EPOCH FROM NOW())::BIGINT
WHERE status='active' AND ends_at>0 AND ends_at<=$1
`,[Date.now()])
const downPlayers=(await db.query(`
SELECT s.jid,s.chat_jid
FROM boss_auto_sessions s JOIN stats st ON st.jid=s.jid
WHERE s.status='active' AND st.hp<=0 AND (s.ends_at=0 OR s.ends_at>$1)
`,[Date.now()])).rows
for(const entry of downPlayers){
const rescue=await tryBossAutomaticRescue(entry.jid)
if(!rescue.ok){
await db.query(
"UPDATE boss_auto_sessions SET status='stopped',updated_at=EXTRACT(EPOCH FROM NOW())::BIGINT WHERE jid=$1 AND chat_jid=$2 AND status='active'",
[entry.jid,entry.chat_jid]
)
}
}
await recoverLegacyWeeklyBossSessions()
await recoverPecadosParticipantsStoppedByOldPhase()
const rows=(await db.query(`
SELECT s.jid,s.chat_jid,s.name,s.use_pet,s.last_attack_at,s.boss_id
FROM boss_auto_sessions s JOIN stats st ON st.jid=s.jid
WHERE s.status='active' AND st.hp>0
AND (s.ends_at=0 OR s.ends_at>$1)
`,[Date.now()])).rows
for(const s of rows){
const jid=String(s.jid), chat=String(s.chat_jid)
if(!chat.endsWith('@g.us')) continue
const current=bossSessions.get(jid)
if(current && current.chat===chat && Date.now()-current.lastProgressAt<60000) continue
if(current){
current.replaced=true
current.active=false
bossSessions.delete(jid)
console.warn('[Boss Auto] runner travado/substituído',jid)
}
try{
const started=await runBossSession(chat,jid,s.name||'Jogador',
text=>sendToChat(chat,text),Boolean(s.use_pet),String(s.boss_id||'').startsWith('event:')?'event':String(s.boss_id||'').startsWith('weekly:')?'weekly':String(s.boss_id||'').startsWith('common:')?'common':'auto')
if(started) console.log('[Boss Auto] runner recuperado',jid,'no grupo',chat)
}catch(err){
const message=String(err?.message||err)
console.error('[Boss Auto] falha ao recuperar runner',jid,message)
if(/outro grupo|sem HP|não há Boss ativo|encerrou|não está disponível/i.test(message)){
await db.query("UPDATE boss_auto_sessions SET status='stopped' WHERE jid=$1 AND chat_jid=$2",[jid,chat])
}
}
}
}catch(err){console.error('[Boss Auto] watchdog falhou',err?.message||err)}
finally{bossAutoWatchdogBusy=false}
}
const raidRuns=new Map()
let raidAutoWatchdog=null
let raidAutoReply=null
const raidAutoRetryAt=new Map()
const raidAutoLastErrorNotice=new Map()
const RAID_RUN_STALE_MS=25000
const RAID_NOTIFY_TIMEOUT_MS=2500
// Somente avisos finais aguardam a confirmação de rede sem falso timeout
// de 2,5s; avisos de rodadas continuam rápidos e sem bloquear a Raid.
const RAID_FINAL_NOTIFY_TIMEOUT_MS=12000
function raidRunCurrent(runKey,token){
return raidRuns.get(runKey)?.token===token
}
function touchRaidRun(runKey,token){
const run=raidRuns.get(runKey)
if(run?.token===token) run.lastProgressAt=Date.now()
}
async function safeRaidNotify(reply,text,timeoutMs=RAID_NOTIFY_TIMEOUT_MS){
if(!text || typeof reply!=='function') return false
let timer
try{
return await Promise.race([
Promise.resolve().then(()=>reply(text)).then(result=>result!==false).catch(err=>{
console.error('[Raid Auto] aviso falhou; combate continua',err?.message||err)
return false
}),
new Promise(resolve=>{timer=setTimeout(()=>{
console.warn('[Raid Auto] aviso excedeu '+timeoutMs+'ms; combate continua')
resolve(false)
},timeoutMs);timer.unref?.()})
])
}catch(err){
console.error('[Raid Auto] aviso falhou; combate continua',err?.message||err)
return false
}finally{clearTimeout(timer)}
}
const raidFinalNoticePrefix='raid_final_notice_v2:'
let raidFinalFlushBusy=false
async function flushRaidFinalNotices(){
if(raidFinalFlushBusy || typeof raidAutoReply!=='function' || trevoHealth.whatsapp!=='open') return
raidFinalFlushBusy=true
try{
const {rows}=await db.query(
"SELECT key,value FROM trevo_settings WHERE key LIKE $1 AND COALESCE(value->>'deliveryAttempted','false')='false' AND value->>'chat' LIKE '%@g.us' ORDER BY updated_at ASC LIMIT 20",
[raidFinalNoticePrefix+'%']
)
for(const row of rows){
const msg=row.value||{}
if(!String(msg.chat||'').endsWith('@g.us') || !msg.text) continue
const claimed=await db.query(
"UPDATE trevo_settings SET value=jsonb_set(value,'{deliveryAttempted}','true'::jsonb),updated_at=EXTRACT(EPOCH FROM NOW())::BIGINT WHERE key=$1 AND value=$2::jsonb AND COALESCE(value->>'deliveryAttempted','false')='false' RETURNING key",
[row.key,JSON.stringify(msg)]
)
if(!claimed.rowCount) continue
const delivered=await safeRaidNotify(text=>raidAutoReply(msg.chat,text),msg.text,RAID_FINAL_NOTIFY_TIMEOUT_MS)
if(delivered){
await db.query(
"DELETE FROM trevo_settings WHERE key=$1 AND value->>'deliveryAttempted'='true'",
[row.key]
)
}else{
console.warn('[Raid Final Notice] envio sem confirmação; reenvio automático bloqueado para evitar duplicação',row.key)
}
}
}catch(err){console.error('[Raid Final Notice] fila pendente',err?.message||err)}
finally{raidFinalFlushBusy=false}
}
async function persistRaidFinalNotice(chat,level,raidId,reply,text){
// Salas internas do Raidlote nao sao destinos WhatsApp: elas recebem um recibo
// privado somente quando o pacote termina, por outra fila dedicada.
if(!String(chat||'').endsWith('@g.us'))return false
const sessionId=Number(raidId)
if(!Number.isSafeInteger(sessionId)||sessionId<=0){
 console.error('[Raid Final Notice] identificador da batalha invalido; aviso manual nao persistido')
 return false
}
// Chave por batalha, nao por chat+nivel: uma nova Raid jamais sobrescreve
// o resultado da anterior caso a rede esteja fora do ar.
const key=raidFinalNoticePrefix+chat+':'+Number(level)+':'+sessionId
const value={chat,text,createdAt:Date.now(),raidId:sessionId}
try{
await db.query(
"INSERT INTO trevo_settings(key,value) VALUES($1,$2::jsonb) ON CONFLICT(key) DO NOTHING",
[key,JSON.stringify(value)]
)
await flushRaidFinalNotices()
}catch(err){
console.error('[Raid Final Notice] persistência falhou',err?.message||err)
await safeRaidNotify(reply,text,RAID_FINAL_NOTIFY_TIMEOUT_MS)
}
}
let raidAutoWatchdogBusy=false
async function ensureActiveRaidRuns(){
if(raidAutoWatchdogBusy)return
raidAutoWatchdogBusy=true
try{
const {rows}=await db.query(`
SELECT chat_jid,game_type,
jsonb_build_object('level',state->'level','lastRoundAt',state->'lastRoundAt') AS state
FROM trevo_games
WHERE (game_type='raid' OR game_type LIKE 'raid:%')
AND state->>'status'='active'
`)
const activeKeys=new Set()
for(const row of rows){
const chat=String(row.chat_jid||'')
const level=Number(row.state?.level||String(row.game_type||'').split(':')[1]||0)
if(!chat.endsWith('@g.us')||!level) continue
const runKey=`${chat}|${level}`
activeKeys.add(runKey)
const existing=raidRuns.get(runKey)
if(existing){
const heartbeatAge=Date.now()-Number(existing.lastProgressAt||existing.startedAt||0)
const persistedRoundAge=Date.now()-Number(row.state?.lastRoundAt||0)
if(heartbeatAge<=RAID_RUN_STALE_MS || (Number(row.state?.lastRoundAt||0)>0 && persistedRoundAge<=RAID_RUN_STALE_MS)) continue
console.warn('[Raid Auto] runner travado detectado; substituindo',chat,'Lv.'+level,'heartbeat '+heartbeatAge+'ms')
raidRuns.delete(runKey)
}
const retryAt=Number(raidAutoRetryAt.get(runKey)||0)
if(retryAt>Date.now()) continue
const started=await runRaidCombat(chat,level,text=>raidAutoReply?raidAutoReply(chat,text):false)
if(started) console.log('[Raid Auto] runner iniciado/recuperado',chat,'Lv.'+level)
}
for(const key of raidAutoRetryAt.keys()){
if(!activeKeys.has(key)) raidAutoRetryAt.delete(key)
}
}catch(err){
console.error('[Raid Auto] falha no watchdog',err?.message||err)
}finally{raidAutoWatchdogBusy=false}
}
async function announceStartedRaid(chat,sender,r,catalog,reply){
const raidNo=catalog.findIndex(x=>Number(x.level)===Number(r.level))+1
await reply(`🚨 *RAID ${raidNo} INICIADA!*\n\n👹 *${r.name} — Lv.${r.level}*\n❤️ HP: *${r.maxHp.toLocaleString('pt-BR')}*\n⚔️ ATK: *${r.atk}*\n👥 Jogadores: *${Object.keys(r.players||{}).length}*\n⏱️ Tempo máximo: *${Number(r.durationMinutes||10)} min*\n\n🔑 Chaves consumidas desta sala.\n⚔️ Combate automático iniciado.\n🛡️ Selo e 🗡️ Óleo são consumidos automaticamente se possuídos.\n✨ Ressurreição ativa sem cura normal (1 uso por Raid).\n🐾 Pets e curas automáticas funcionam para quem participa com pets.${r.players?.[sender]?.usePet===false?'\n🛡️ Você está sem pets nesta Raid.':''}\n🏆 Recompensas serão proporcionais à colaboração.`)
runRaidCombat(chat,Number(r.level),text=>raidAutoReply?raidAutoReply(chat,text):false)
}
async function runRaidCombat(chat,level,reply){
const runKey=`${chat}|${Number(level)}`
if(raidRuns.has(runKey)) return false
const token=crypto.randomUUID()
raidRuns.set(runKey,{token,startedAt:Date.now(),lastProgressAt:Date.now()})
;(async()=>{
const raidPetHealTally=new Map()
const tallyRaidPetHeals=()=>[...raidPetHealTally].map(([player,pets])=>[...pets].map(([pet,v])=>`\n🐾 ${player} — *${pet}*: autocuras: *${v.count}* • ${[...v.potions].map(([p,n])=>`${p} ×${n}`).join(', ')}`).join('')).join('')
try{
for(let i=0;;i++){
if(!raidRunCurrent(runKey,token)) return
touchRaidRun(runKey,token)
let r
for(let deadlockAttempt=0;;deadlockAttempt++){
if(!raidRunCurrent(runKey,token)) return
try{
r=await raidRound(chat,level)
touchRaidRun(runKey,token)
break
}catch(err){
const isDeadlock=err?.code==='40P01' || /deadlock detected/i.test(String(err?.message||err))
if(!isDeadlock || deadlockAttempt>=4) throw err
console.warn('[Raid] deadlock detectado; repetindo rodada',deadlockAttempt+1)
await new Promise(resolve=>setTimeout(resolve,350*(deadlockAttempt+1)))
}
}
if(!raidRunCurrent(runKey,token)) return
if(r.reason==='inactive') return
if(r.reason==='cooldown'){
i--
await new Promise(resolve=>setTimeout(resolve,Math.max(250,Number(r.remainingMs||1000))))
continue
}
for(const e of (r.events||[])){
if(e.type!=='boss'||!e.autoPetHeal)continue
const player=String(e.name||'Jogador'),pet=String(e.autoPetHeal.petName||e.petName||'Pet'),potion=String(e.autoPetHeal.name||'Poção')
const pets=raidPetHealTally.get(player)||new Map()
const v=pets.get(pet)||{count:0,potions:new Map()}
v.count++
v.potions.set(potion,(v.potions.get(potion)||0)+1)
pets.set(pet,v);raidPetHealTally.set(player,pets)
}
if(!r.missionDailyHandled)for(const hit of (r.events||[])){
if(hit.type==='hit'&&Number(hit.actualDamage??hit.damage)>0){
await creditDailyActivity(hit.jid,'raid_damage',Number(hit.actualDamage??hit.damage),
'raid:'+chat+':'+Number(r.config?.level||level)+':'+Number(r.raidId||0)+':'+Number(r.round)+':'+hit.jid)
.catch(err=>console.error('[MISSIONS V2 RAID]',err?.message||err))
}
}
if(r.victory){
for(const player of r.rewards||[]){
if(Number(player.share||0)>=0.02){
await progressAlphaContract(player.jid,'raid',{raidLevel:Number(r.config.level||level)}).catch(err=>console.error('[Contratos] raid',err?.message||err))
await recordAscensionVeteranActivity(db,player.jid,'raid',{raidLevel:Number(r.config.level||level)})
  .catch(err=>console.error('[ASCENSAO] prova Raid',err?.message||err))
}
}
let text=`🏆 *RAID CONCLUÍDA — ${r.config.name}!*
❤️ Boss derrotado em *${r.round} rodadas*.
📊 *RECOMPENSAS POR COLABORAÇÃO*
`
const raidXpEventMultiplier=Math.max(1,...(r.rewards||[]).map(x=>Number(x.ownerRaidMultiplier||1)))
if(raidXpEventMultiplier>1){
text+='\n🎪 *EVENTO ATIVO — '+raidXpEventMultiplier+'× XP DE RAID E PETS*\n✅ Bônus considerado no cálculo das recompensas. Pets Nv.100 não acumulam XP. Dinheiro e fragmentos inalterados.\n'
}
if(r.rewards.some(x=>x.saturdayHuntActive))text+='\n⚡ *CAÇADA DE SÁBADO: +50% XP DO JOGADOR* (já incluído abaixo).\n'
r.rewards.forEach((x,n)=>{
const pct=(x.share*100).toLocaleString('pt-BR',{maximumFractionDigits:1})
text+=`
${n+1}º *${x.name}* — ${x.damage.toLocaleString('pt-BR')} dano (${pct}%)${Number(x.petBonusDamage||0)>0?` *(+${Number(x.petBonusDamage).toLocaleString('pt-BR')} bônus pet)*`:''}
💰 R$ ${fmt(x.cash)} • ✨ +${fmt(x.awardedExp??x.exp)} XP`
if(x.petXp){
 const mainPet=(x.petXpTeam||[]).find(p=>Number(p.slot)===1)
 const actualPetXp=mainPet&&Number.isFinite(Number(mainPet.creditedXp))?Number(mainPet.creditedXp):Number(x.petXp)
 text+=` • 🐾 +${fmt(actualPetXp)} XP pet`
 if(mainPet&&actualPetXp===0)text+=' (Nv.100 — XP não acumulado)'
}
if(x.masteryReport){
 const mr=x.masteryReport
 const heroName=String(mr.heroId||'').replace(/^pecado_/,'').toUpperCase()
 text+='\n🌈 Maestria '+heroName+': *+'+fmt(mr.earned||0)+' XP*'
 if(mr.reason==='participacao_insuficiente')text+=' • participação insuficiente (mín. 2% e 2.500 dano)'
 else if(mr.reason==='duplicado')text+=' • recompensa já processada'
 else {
  if(mr.limit===null)text+=' • hoje *'+fmt(mr.today||0)+' XP* • sem limite diário até 15/11'
  else text+=' • hoje *'+fmt(mr.today||0)+'/'+fmt(mr.limit||400)+' XP*'
  if(mr.limit!==null&&(mr.reason==='limite_diario'||Number(mr.today)>=Number(mr.limit))){
   text+='\n🔒 Limite de maestria atingido nesta categoria • reinicia à 00h (Brasília)'
  }
 }
}
if(Number(x.ownerRaidMultiplier||1)>1&&Number(x.xpMultiplier||1)===Number(x.ownerRaidMultiplier||1)&&Number.isFinite(Number(x.baseRaidExp))){
 text+='\n🎪 XP jogador: '+fmt(x.baseRaidExp)+' base + '+fmt(x.exp-x.baseRaidExp)+' bônus evento = '+fmt(x.exp)+' XP'
}
if(Number(x.ownerRaidMultiplier||1)>1&&Number(x.baseRaidPetXp||0)>0&&Number(x.petXp)===Number(x.baseRaidPetXp)*Number(x.ownerRaidMultiplier)){
 text+='\n🐾 XP pet calculado: '+fmt(x.baseRaidPetXp)+' base ×'+Number(x.ownerRaidMultiplier)+' = '+fmt(x.petXp)+' XP (antes do teto Nv.100)'
}
if(Number(x.xpBoostBonus||0)>0){
const boostName=Number(x.xpBoostPercent||0)===100?'⏳ *BÔNUS AMPULHETA XP 2×*':'⚡ *BÔNUS DE XP*'
text+=`\n${boostName}: +${fmt(x.xpBoostBonus)} XP (já incluído no total)`
}
text+=formatRaidPlayerHealing(x,fmt)
if(classesOnlyRebootEnabled()&&Number(x.alliedProtection||0)>0)text+='\n🛡️ Proteção de aliados: '+fmt(x.alliedProtection)+' HP'
if(classesOnlyRebootEnabled()&&Number(x.curseTeamDamage||0)>0)text+='\n💀 Maldição: +'+fmt(x.curseTeamDamage)+' dano de aliados (já incluído no dano total)'
text+=formatRaidSkillLine(x,fmt)
const petPotionHealing=Math.max(0,Number(x.petPotionHealing||0))
if(petPotionHealing>0)text+='\n🐾🧪 Cura do pet combatente: +'+fmt(petPotionHealing)+' HP ('+Number(x.petPotionUses||0)+' poção(ões))'
if(x.autoPetEnergy) text+='\n⚡ Energético Pet automático: '+x.autoPetEnergy.petName+' • energia '+x.autoPetEnergy.before+' → '+x.autoPetEnergy.max+' • restantes: '+x.autoPetEnergy.remaining
if(x.material) text+=`
🧩 ${x.material.name} ×${x.material.qty}`
if(x.drop) text+=`
🎁 DROP: *${x.drop.name}* (${x.drop.rarity})`
if(x.gearDrop) text+=x.gearDrop.rarity==='Lendário'&&!x.gearDrop.normalPresentation?`
🌟🌟 *LENDÁRIO ENCONTRADO!* ×1
🎒 *Itens recebidos:*
• 🟠 Lendário — *${x.gearDrop.name}* ×1`:`
⚔️ *DROP DE RAID:* ${x.gearDrop.name} (${x.gearDrop.rarity})`
})
if(raidPetHealTally.size)text+='\n\n🐾🧪 *BOLETIM DE AUTOCURA DOS PETS*'+tallyRaidPetHeals()
void persistRaidFinalNotice(chat,level,r.raidId,reply,text)
return
}
if(r.failed){
const why=r.reason==='party_wipe'?'todos os jogadores caíram':'o tempo acabou'
void persistRaidFinalNotice(chat,level,r.raidId,reply,`💀 *RAID FRACASSADA — ${r.config.name}*
❤️ Boss restante: *${Number(r.hp||0).toLocaleString('pt-BR')}/${Number(r.maxHp||0).toLocaleString('pt-BR')}*
⚠️ Motivo: *${why}*.
🔑 A chave foi consumida. Não há recompensa em caso de derrota.${raidPetHealTally.size?'\n\n🐾🧪 *BOLETIM DE AUTOCURA DOS PETS*'+tallyRaidPetHeals():''}`)
return
}
const bossEvents=(r.events||[]).filter(e=>e.type==='boss')
const hitEvents=(r.events||[]).filter(e=>e.type==='hit')
const bossCrits=bossEvents.filter(e=>e.critical).length
const heals=bossEvents.filter(e=>e.autoHeal)
const revives=bossEvents.filter(e=>e.autoRevive)
const petHeals=bossEvents.filter(e=>e.autoPetHeal)
const petSkillHeals=bossEvents.filter(e=>e.petSkillHeal)
const vitalHeals=(r.events||[]).filter(e=>e.type==='vital_pulse')
const petSwitches=bossEvents.filter(e=>e.petSwitch)
const deaths=bossEvents.filter(e=>!e.alive)
const petFalls=bossEvents.filter(e=>e.petFainted)
if(r.round===1 || r.round%10===0 || deaths.length || revives.length || petSwitches.length || petFalls.length || vitalHeals.length){
const groupDamage=hitEvents.reduce((a,e)=>a+Number(e.damage||0),0)
const bossDamage=bossEvents.reduce((a,e)=>a+Number(e.damage||0),0)
let text=`⚔️ *RAID — RODADA ${r.round}*
👹 *${r.config.name}*
❤️ HP: *${Number(r.hp).toLocaleString('pt-BR')}/${Number(r.maxHp).toLocaleString('pt-BR')}*
💥 Grupo causou: *${groupDamage.toLocaleString('pt-BR')}*
`
if(r.special) text+=`
🔥 *${r.specialName}!* O Boss usou um ataque especial.
`
if(bossCrits) text+=`
💢 Crítico do Boss: *${bossCrits} jogador${bossCrits>1?'es':''} atingido${bossCrits>1?'s':''}*.
`
const survivorNames=bossEvents.filter(e=>e.alive).map(e=>String(e.name||'Jogador')).filter(Boolean)
text+=`👹 Dano total do Boss na rodada: *${bossDamage.toLocaleString('pt-BR')}*
👥 Sobreviventes (${r.survivors}): *${survivorNames.join(' • ')||'nenhum'}*`
for(const e of heals) text+=`
🧪 ${e.name} caiu e usou *${e.autoHeal.name}* automaticamente.`
for(const e of revives) text+=`
✨ ${e.name} foi *RESSUSCITADO* pela Poção da Ressurreição com *${e.autoRevive.hp}/${e.autoRevive.maxHp} HP*! (1 uso por Raid)`
for(const e of petSkillHeals) text+=`
💚 *${e.petSkillHeal.name}* ativou a skill de cura em ${e.name}: *+${Number(e.petSkillHeal.heal||0).toLocaleString('pt-BR')} HP* (${Number(e.petSkillHeal.hp||0).toLocaleString('pt-BR')}/${Number(e.petSkillHeal.maxHp||0).toLocaleString('pt-BR')}).`
for(const e of vitalHeals) text+=`\n🧬 *Coração Eterno* ativou em ${e.name}: *+${Number(e.heal||0).toLocaleString('pt-BR')} HP* (uma vez por Raid).`
for(const e of petSwitches) text+=`
🔄 *${e.petSwitch.from}* caiu! O Reserva *${e.petSwitch.to}* entrou automaticamente.`
for(const e of deaths) text+=`
💀 *${e.name}* caiu sem cura e saiu da Raid.`
for(const e of petFalls) text+=`
💔 *${e.petName}* ficou sem HP e saiu da Raid.`
void safeRaidNotify(reply,text)
}
await new Promise(resolve=>setTimeout(resolve,8000))
}
}catch(err){
console.error('[Raid]',err)
raidAutoRetryAt.set(runKey,Date.now()+5000)
const lastNotice=raidAutoLastErrorNotice.get(runKey)||0
if(Date.now()-lastNotice>=10*60*1000){
raidAutoLastErrorNotice.set(runKey,Date.now())
void safeRaidNotify(reply,'⚠️ A Raid teve uma falha temporária. O servidor vai tentar retomar automaticamente.')
}
}finally{
if(raidRunCurrent(runKey,token)) raidRuns.delete(runKey)
}
})()
return true
}
const floodTracker=new Map()
const eventActionLastByUser=new Map()
const eventGroupNextActionAt=new Map()
const EVENT_ACTION_COOLDOWN_MS=3000
const EVENT_GROUP_STAGGER_MS=700
const EVENT_TRAFFIC_START_AT=1791072000000 // 03/10/2026 21:00 BRT
const EVENT_TRAFFIC_END_AT=1791074400000   // 03/10/2026 21:40 BRT
function eventTrafficActiveNow(){
const now=Date.now()
return now>=EVENT_TRAFFIC_START_AT && now<EVENT_TRAFFIC_END_AT
}
async function staggerEventGroupAction(chat){
if(!chat?.endsWith('@g.us') || !eventTrafficActiveNow()) return
const now=Date.now()
const scheduledAt=Math.max(now,Number(eventGroupNextActionAt.get(chat)||0))
eventGroupNextActionAt.set(chat,scheduledAt+EVENT_GROUP_STAGGER_MS)
const wait=scheduledAt-now
if(wait>0) await new Promise(resolve=>setTimeout(resolve,wait))
}
async function allowEventPlayerAction(chat,sender,isOwner=false){
if(isOwner || !chat?.endsWith('@g.us') || !eventTrafficActiveNow()) return true
const key=chat+'|'+sender
const now=Date.now()
const last=Number(eventActionLastByUser.get(key)||0)
if(now-last<EVENT_ACTION_COOLDOWN_MS) return false
eventActionLastByUser.set(key,now)
await staggerEventGroupAction(chat)
return true
}
const SNIPE_MEDIA_LIMIT_BYTES=512*1024
const SNIPE_MEDIA_BUDGET_PER_HOUR_BYTES=8*1024*1024
const commandMediaDownloads=createByteBudget(8*1024*1024)
const commandMediaUploads=createByteBudget(2*1024*1024)
const COMMAND_MEDIA_OUTPUT_LIMIT=512*1024
let stickerCommandBusy=false
let snipeMediaHourStartedAt=Date.now()
let snipeMediaReservedBytes=0
function reserveSnipeMediaBudget(declaredSize){
const now=Date.now()
if(now-snipeMediaHourStartedAt>=60*60*1000){
snipeMediaHourStartedAt=now
snipeMediaReservedBytes=0
}
if(!Number.isSafeInteger(declaredSize)||declaredSize<=0||declaredSize>SNIPE_MEDIA_LIMIT_BYTES)return false
if(snipeMediaReservedBytes+declaredSize>SNIPE_MEDIA_BUDGET_PER_HOUR_BYTES)return false
snipeMediaReservedBytes+=declaredSize
return true
}
const deletedMessageCache=new Map()
const lastDeletedByChat=new Map()
const SNIPE_TTL_MS=30*60*1000
function messageCacheKey(key={}){
return [key.remoteJid||'',key.participant||'',key.id||''].join('|')
}
async function cacheIncomingMessage(sock,msg){
const chat=msg?.key?.remoteJid
if(!chat?.endsWith('@g.us') || !msg?.key?.id || msg?.key?.fromMe) return
const content=unwrapMessageContent(msg.message)
const type=content ? getContentType(content) : null
const text=textOf({...msg,message:content}).trim()
const mediaLabel=type==='imageMessage'?'📷 Foto':type==='videoMessage'?'🎥 Vídeo':type==='audioMessage'?'🎵 Áudio':type==='stickerMessage'?'🖼️ Figurinha':type==='documentMessage'?'📄 Documento':''
if(!text && !mediaLabel) return
const supportedMedia=['imageMessage','videoMessage','audioMessage','stickerMessage'].includes(type)
const mediaNode=type ? content?.[type] : null
const mimeType=mediaNode?.mimetype || (type==='stickerMessage'?'image/webp':null)
const rawLength=mediaNode?.fileLength
const declaredSize=Number(rawLength?.toString?.() || rawLength || 0)
let mediaBuffer=null
if(supportedMedia && reserveSnipeMediaBudget(declaredSize)){
try{
const downloaded=await downloadBoundedMedia(signal=>downloadMediaMessage(
msg,
'stream',
{options:{timeout:30000,signal}},
{logger,reuploadRequest:sock.updateMediaMessage}
),Math.min(declaredSize,SNIPE_MEDIA_LIMIT_BYTES),{
onBytes:bytes=>countBandwidth('mediaDownloaded',bytes)
})
if(downloaded?.length && downloaded.length<=SNIPE_MEDIA_LIMIT_BYTES){
mediaBuffer=Buffer.from(downloaded)
}
}catch(err){
console.log('[Snipe] não foi possível armazenar mídia:',err?.message||err)
}
}
const entry={
chat,
messageId:msg.key.id,
sender:msg.key.participant||chat,
pushName:msg.pushName||'',
text,
mediaLabel,
mediaType:supportedMedia?type:null,
mimeType,
mediaBuffer,
createdAt:Date.now(),
expiresAt:Date.now()+SNIPE_TTL_MS
}
const key=messageCacheKey(msg.key)
deletedMessageCache.set(key,entry)
setTimeout(()=>deletedMessageCache.delete(key),SNIPE_TTL_MS).unref?.()
try{
await saveSnipeMessage({...entry,mediaBuffer:null})
}catch(err){
console.error('[Snipe] falha ao persistir mensagem:',err?.message||err)
}
}
async function rememberDeletedMessage(key,source='unknown'){
const exact=deletedMessageCache.get(messageCacheKey(key))
let hit=exact
if(!hit && key?.id && key?.remoteJid){
for(const [cacheKey,value] of deletedMessageCache){
if(cacheKey.endsWith('|'+key.id) && value.chat===key.remoteJid){ hit=value; break }
}
}
try{
const persisted=await markSnipeDeleted(key?.remoteJid,key?.id)
if(!hit && persisted) hit=persisted
}catch(err){
console.error('[Snipe] falha ao marcar exclusão:',err?.message||err)
}
if(!hit){
console.log('[Snipe] exclusão recebida sem mensagem no cache ('+source+')')
return false
}
const deletedAt=Date.now()
lastDeletedByChat.set(hit.chat,{...hit,deletedAt})
console.log('[Snipe] mensagem apagada capturada ('+source+')'+(hit.mediaBuffer?' com mídia':''))
setTimeout(()=>{
if(lastDeletedByChat.get(hit.chat)?.deletedAt===deletedAt) lastDeletedByChat.delete(hit.chat)
},SNIPE_TTL_MS).unref?.()
return true
}
const alphaIdentityMergeChecked=new Map()
const quickGameFlows=new Map()
const alphaNoQuickFlowUntil=new Map()
const quickFlowWrites=new Map()
const quickFlowKey=(chat,sender)=>`${chat}|${sender}`
function queueQuickFlowWrite(key,write){
const pending=(quickFlowWrites.get(key)||Promise.resolve()).catch(()=>{}).then(write)
quickFlowWrites.set(key,pending)
pending.catch(err=>console.error('[flow] falha ao persistir menu',err?.message||err))
.finally(()=>{ if(quickFlowWrites.get(key)===pending) quickFlowWrites.delete(key) })
return pending
}
function setQuickFlow(chat,sender,stage,data={},ttlMs=90000){
const key=quickFlowKey(chat,sender)
const flow={stage,data,expiresAt:Date.now()+ttlMs}
quickGameFlows.set(key,flow)
alphaNoQuickFlowUntil.delete(key)
queueQuickFlowWrite(key,()=>saveQuickFlow(key,chat,sender,stage,data,flow.expiresAt))
}
function getQuickFlow(chat,sender){
const key=quickFlowKey(chat,sender)
const flow=quickGameFlows.get(key)
if(!flow) return null
if(flow.expiresAt<=Date.now()){
quickGameFlows.delete(key)
queueQuickFlowWrite(key,()=>deleteQuickFlow(key))
return null
}
return flow
}
async function recoverQuickFlow(chat,sender){
const key=quickFlowKey(chat,sender)
if(neonEcoMode && Number(alphaNoQuickFlowUntil.get(key)||0)>Date.now())return null
await quickFlowWrites.get(key)?.catch(()=>{})
const stored=await getStoredQuickFlow(key)
if(!stored){
if(neonEcoMode){
if(alphaNoQuickFlowUntil.size>3000)alphaNoQuickFlowUntil.clear()
alphaNoQuickFlowUntil.set(key,Date.now()+30*60*1000)
}
return null
}
alphaNoQuickFlowUntil.delete(key)
quickGameFlows.set(key,stored)
return stored
}
function clearQuickFlow(chat,sender){
const key=quickFlowKey(chat,sender)
quickGameFlows.delete(key)
alphaNoQuickFlowUntil.set(key,Date.now()+30*60*1000)
queueQuickFlowWrite(key,()=>deleteQuickFlow(key))
}
async function showAdminMainMenu(chat,sender,reply){
setQuickFlow(chat,sender,'admin_main',{},5*60*1000)
await reply(
`👑 *ADMIN ALPHA BOT*
1️⃣ 👤 Jogadores
2️⃣ 💚 Grupos / assinaturas
3️⃣ 🧾 Pedidos pendentes
4️⃣ ⚙️ Configurações comerciais
5️⃣ 🩺 Diagnóstico
6️⃣ 🆘 Chamados de suporte
7️⃣ 🎪 Central de Eventos (Owner)
${classesOnlyRebootEnabled()&&!chat.endsWith('@g.us')?'8️⃣ 👥 Controle de vagas\n':''}
🌘 Boss de Evento: automático toda *sexta às 19:00* • controles: *!eventoboss desativar* / *status*
🔥 Evento 2x: *!eventodobro* (20 min) • *!eventodobro 30* • *!eventodobro off*
0️⃣ Sair
_Responda apenas com o número._`
)
}
const ownerEventKeys=Object.keys(OWNER_EVENT_TYPES)
const ownerEventAliases=Object.freeze({
  eventoxp:'xp',eventopet:'pet',eventodinheiro:'dinheiro',eventocorre:'corre',
  eventosorte:'sorte',eventoraid:'raid',eventodrop:'drop',eventofragmentos:'fragmentos'
})
async function showOwnerEventsMenu(chat,sender,reply){
  setQuickFlow(chat,sender,'admin_events',{},5*60*1000)
  await reply('🎪 *ADMIN — CENTRAL DE EVENTOS*\n\n'+
    ownerEventKeys.map((type,i)=>String(i+1)+'. '+OWNER_EVENT_TYPES[type].label+(ownerEventAvailable(type)?'':' — indisponível na V2')).join('\n')+
    '\n\n📅 Agende também pelo menu, escolhendo o evento e a opção 5.'+
    '\n📊 Todos: *!eventoadm status*'+
    (classesOnlyRebootEnabled()?'\n9️⃣ Outros eventos V2 (consulta)':'\n9️⃣ Outros: Boss Global / 2x Geral / Mimics')+
    '\n\n0️⃣ Sair')
}

async function runOwnerEventAction({type,minutes,multiplier=2,startsAt=Date.now(),sender,reply,refreshOwnerEventTimers}){
  const event=await setOwnerEvent(type,{minutes,multiplier,startsAt,owner:sender})
  await refreshOwnerEventTimers()
  await reply('✅ *EVENTO '+(event.scheduled?'AGENDADO':'ATIVADO')+'*\n\n'+
    event.label+' • *'+event.multiplier+'x*\n⏱️ '+minutes+' minuto(s)\n'+(event.budgetPerPlayer?'Até '+event.budgetPerPlayer+' '+event.budgetUnit+' por jogador • '+event.eligiblePlayers+' participantes elegíveis.\n':'')+
    (event.scheduled?'📅 Início: '+new Date(event.startsAt).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}):'🌐 Bônus global para os grupos habilitados.')+
    '\n🛑 Para cancelar: *!eventoadm off '+type+'*')
}
async function stopOwnerEventAction({type,sender,reply,refreshOwnerEventTimers}){
  const result=await stopOwnerEvent(type,sender)
  await refreshOwnerEventTimers()
  await reply(result.stopped?'🛑 *Evento cancelado:* '+OWNER_EVENT_TYPES[type].label:'⚪ Nenhum evento ativo/agendado deste tipo.')
}

async function alphaContractBoardMessage(jid){
const board=await getAlphaContractBoard(jid)
const remaining=Math.max(1,Math.ceil((board.nextAt-Date.now())/60000))
let text='📜 *QUADRO DE CONTRATOS ALPHA*\n\n'
text+=`⭐ Seu nível: *${board.level}* • 🔄 Renova em *${remaining} min*\n🕒 Um contrato por ciclo de 4 horas.\n\n`
for(const c of board.contracts){
const eligible=board.level>=c.level
const selected=board.active?.contract_id===c.id
const status=selected?(board.active.claimed?'✅ RESGATADO':`📌 ACEITO • ${board.active.progress}/${board.active.target}`):(eligible?'🟢 Disponível':'🔒 Bloqueado')
text+=`${c.number}️⃣ *${c.title}* — Nv. ${c.level}+\n🎯 ${c.description}\n💰 R$ ${fmt(c.cash)} • ✨ ${fmt(c.xp)} XP${c.item?' • 🎁 '+(c.item==='caixa_rara'?'Caixa Rara':'Caixa Épica'):''}\n${status}\n\n`
}
text+=board.active?(`📌 *Sua missão:* ${board.active.progress}/${board.active.target}\n${Number(board.active.progress)>=Number(board.active.target)&&!board.active.claimed?'🎁 Use *!resgatarcontrato* para receber.':'📊 Use !contratos para acompanhar.'}`):'👉 Aceite usando *!aceitarcontrato 1* (1 a 5).'
return text.trim()
}
async function showMainMenu(chat,sender,reply){
setQuickFlow(chat,sender,'nav_main',{},90000)
await reply(
`🤖 *ALPHA BOT — CENTRAL DO GRUPO*
Um bot completo para o grupo — não só RPG.
🚀 *NOVIDADES ${classesOnlyRebootEnabled()?'2.0':'3.0'}*
🌐 *!web* — RPG visual no navegador, conectado ao mesmo personagem
💎 *!encantamentos* / *!encantar*${classesOnlyRebootEnabled()?' / *!uparencanto*':''} — pedras e aprimoramento
📜 *!contratos* — missões rotativas de 4 em 4 horas
⛏️ *!minerar* • ⚔️ *!raidlote* — expedições de 4h e Raids automáticas
🏎️ *!gt* • 🏁 *!corridas* — corridas diárias e garagem
💰 *Economia & patrimônio*
Trabalho, banco, PIX, Uber, iFood, negócios, veículos e ranking.
⚔️ *RPG & progressão*
Personagem, itens, pets, Dungeon, Raids, Boss, clãs e missões.
🎮 *Diversão & competição*
Minigames, duelos, eventos e rankings.
🛡️ *Grupo & utilidades*
Moderação, futebol, ferramentas, assinatura e suporte.
━━━━━━━━━━━━━━
📍 *MENU PRINCIPAL*
1️⃣ 👤 Perfil & conta
2️⃣ 💰 Economia & banco
3️⃣ 🛒 Loja, itens & inventário
4️⃣ ⚔️ RPG, Raids & Pets
5️⃣ 🎮 Minigames, corridas & Boss
6️⃣ 📜 Contratos & Progressão
7️⃣ 🏴 Clãs
8️⃣ 💚 Grupo & assinatura
9️⃣ 🧰 Futebol, utilidades & suporte
💡 *ATALHOS*
*!perfil* • *!saldo* • *!trabalhar* • *!uber* • *!ifood*
🏛️ *!bolsafamilia* — kit emergencial para quem tem até R$ 500
*!rpg* • *!pet* • *!raid* • *!minigames*
📜 *!contratos*
📚 Todos os recursos: *!comandos*
🌐 RPG Web lançado: *!web*
🎁 Grupos novos podem testar o Alpha Bot por *3 dias grátis*.
👉 Responda apenas com o número.
0️⃣ Sair`
)
}
async function showCommandsMainMenu(chat,sender,reply){
setQuickFlow(chat,sender,'commands_main',{},5*60*1000)
await reply(
`📚 *ALPHA BOT — CENTRAL DE COMANDOS*
━━━━━━━━━━━━━━━━
🚀 *ALPHA BOT ${classesOnlyRebootEnabled()?'2.0':'3.0'}*

💎 *ENCANTAMENTOS*
*!encantamentos* — consultar pedras e bônus
*!encantar* — aplicar pedra ao equipamento
${classesOnlyRebootEnabled()?'*!uparencanto* — aprimorar pedras até Lv.10\n':''}
⚡ *ATALHOS*
🌐 *!web* — RPG no navegador
📜 *!contratos* — missões de 4 em 4 horas
⛏️ *!minerar* / *!picaretas* — mineração da Torre${miningRuntimeEnabled()?'':' (indisponível neste ambiente)'}
⚔️ *!raidlote* — Raids automáticas (4h, 8h e 12h)
🏁 *!corridas* / *!gt* — garagem e corridas
🎟️ *!bingo* / 🔨 *!leilao* — eventos

📂 *CATEGORIAS*
1️⃣ 👤 Perfil & social
2️⃣ 💰 Economia, trabalho & banco
3️⃣ 💎 Equipamentos, encantamentos & loja
4️⃣ ⚔️ RPG, Raids & pets
5️⃣ 🎮 Jogos, Boss, corridas & eventos
6️⃣ 📜 Missões, mineração & progressão
7️⃣ 🏴 Clãs
8️⃣ 🛡️ Grupo, moderação & assinatura
9️⃣ 🧰 Futebol, utilidades & suporte

👉 Responda só com o número.
0️⃣ Fechar`
)
}
function textOf(msg) {
const m=msg?.message
return m?.conversation
|| m?.extendedTextMessage?.text
|| m?.imageMessage?.caption
|| m?.videoMessage?.caption
|| ''
}
function mentionsOf(msg) {
const m=unwrapMessageContent(msg?.message)
return m?.extendedTextMessage?.contextInfo?.mentionedJid
|| m?.imageMessage?.contextInfo?.mentionedJid
|| m?.videoMessage?.contextInfo?.mentionedJid
|| m?.conversation?.contextInfo?.mentionedJid
|| []
}
function canonicalPlayerJid(jid){
if(!jid) return jid
if(jid.endsWith('@s.whatsapp.net')) return jid.replace(/:\\d+(?=@)/,'')
return jid
}
// V2: compare full identities, never just digits across phone and LID namespaces.
function verifiedRebootOwner({sender,rawSender,ownerJid,ownerNumber,ownerLid,pairingNumber}){
  const normalize=value=>String(value||'').replace(/:\d+(?=@)/,'')
  const configured=normalize(ownerJid|| (ownerNumber?ownerNumber+'@s.whatsapp.net':''))
  const expected=configured || (!ownerLid&&pairingNumber?pairingNumber+'@s.whatsapp.net':'')
  const phone=/^\d{10,15}@s\.whatsapp\.net$/
  const lid=/^\d+@lid$/
  const resolved=normalize(sender),raw=normalize(rawSender)
  if(phone.test(expected)) return resolved===expected && (phone.test(raw)?raw===expected:lid.test(raw))
  if(lid.test(expected)) return raw===expected && (resolved===expected||phone.test(resolved))
  return false
}
function normalizedAddressJid(jid){
return String(jid||'').replace(/:\d+(?=@)/,'')
}
const verifiedLidDirectory=createVerifiedLidDirectory(db)
async function resolvePlayerIdentity(sock,chat,jid,msg=null) {
if(!jid) return {jid,aliases:[]}
const aliases=new Set([jid])
let phoneJid=jid.endsWith('@s.whatsapp.net') ? canonicalPlayerJid(jid) : null
let identityConflict=false
const key=msg?.key||{}
const jidIsMessageSender=jid===key.participant || jid===key.remoteJid
if(jidIsMessageSender){
const altCandidates=[key.participantAlt,key.remoteJidAlt]
for(const alt of altCandidates){
if(!alt) continue
aliases.add(alt)
if(alt.endsWith('@s.whatsapp.net')) phoneJid=canonicalPlayerJid(alt)
}
}
try{
if(chat?.endsWith('@g.us')){
const meta=await sock.groupMetadata(chat)
const wanted=normalizedAddressJid(jid)
const part=(meta?.participants||[]).find(p=>
[p?.id,p?.lid,p?.phoneNumber,p?.pn,p?.jid]
.some(value=>normalizedAddressJid(value)===wanted)
)
const pair=pairFromGroupMember(part)
if(pair && (pair.lid===canonicalLid(jid) || pair.phone===canonicalPhone(jid))){
  if(await verifiedLidDirectory.record(pair.lid,pair.phone,'group-member-metadata')){
    aliases.add(pair.lid)
    aliases.add(pair.phone)
    phoneJid=pair.phone
  }else identityConflict=true
}
}
}catch{}
if(!phoneJid){
for(const alias of aliases){
if(!alias?.endsWith('@lid')) continue
try{
const pn=await sock.signalRepository?.lidMapping?.getPNForLID?.(alias)
if(pn?.endsWith('@s.whatsapp.net')){
aliases.add(pn)
phoneJid=canonicalPlayerJid(pn)
break
}
}catch{}
}
}
if(phoneJid){
  for(const alias of aliases){
    if(!canonicalLid(alias))continue
    try {
      const accepted=await verifiedLidDirectory.record(alias,phoneJid,'baileys-lid-mapping')
      if(!accepted){identityConflict=true;if(canonicalLid(jid)===canonicalLid(alias))phoneJid=null}
    }catch(err){
      console.warn('[Identity] trusted alias persistence unavailable',String(err?.message||err).slice(0,100))
      if(canonicalLid(jid)===canonicalLid(alias))phoneJid=null
    }
  }
}
if(!phoneJid && canonicalLid(jid) && !identityConflict){
try{phoneJid=await verifiedLidDirectory.lookup(jid) || await verifiedLidDirectory.recoverFromActiveGroups(jid,sock);if(phoneJid)aliases.add(phoneJid)}catch(err){console.warn('[Identity] verified lookup unavailable',String(err?.message||err).slice(0,100))}
}
if(identityConflict){for(const alias of [...aliases])if(canonicalLid(alias))aliases.delete(alias);if(canonicalLid(jid))phoneJid=null}
if(ownerLid && ownerNumber && (!classesOnlyRebootEnabled()||(!identityConflict&&normalizedAddressJid(jid)===ownerLid&&(!phoneJid||phoneJid===ownerNumber+'@s.whatsapp.net'))) && [...aliases].some(a=>normalizedAddressJid(a)===ownerLid)){
const canonicalOwner=ownerNumber+'@s.whatsapp.net'
aliases.add(ownerLid)
aliases.add(canonicalOwner)
return {jid:canonicalOwner,aliases:[...aliases]}
}
return {jid:phoneJid || canonicalPlayerJid(jid),aliases:[...aliases]}
}
// Identify our own registered WhatsApp identity, never an arbitrary nickname.
function arenaOwnMention(sock,mention,aliases=[]){
 if(!classesOnlyRebootEnabled())return false
 const own=[sock.user?.id,sock.user?.lid,sock.user?.phoneNumber]
 return [mention,...aliases].some(id=>isArenaBotMention(id,own))
}
async function showAlphaArenaMenu(chat,sender,reply){
 const state=await getArenaOptions(sender)
 if(Number(state.opponents[0]?.playerLevel)<ARENA_MIN_LEVEL)throw Error('A Arena Alpha libera no Lv.21.')
 const lines=['⚔️ *ARENA ALPHA — TRÊS GUARDIÕES*','Tentativas disponíveis hoje: *'+state.remaining+'/'+state.limit+'*','']
 for(const [i,npc] of state.opponents.entries()){
  const w=npc.equipment.weapon,a=npc.equipment.armor
  lines.push((i+1)+'. *'+npc.name+'* — '+npc.label+' | Lv.'+npc.level,
    '🗡️ '+w.name+' Lv.'+w.level+' • '+w.stars+'★',
    '🥋 '+a.name+' Lv.'+a.level+' • '+a.stars+'★',
    '💰 R$ '+fmt(npc.cash)+' • XP '+fmt(npc.xp)+' • 🐾 XP '+fmt(npc.petXp)+' • 💎 '+npc.fragments+' fragmentos universais','')
 }
 lines.push('Vença para avançar a missão diária. HP e energia reais; sem ranking PvP.','Recarga de 10 minutos compartilhada com o PvP.','0. Sair')
 if(state.remaining>0)setQuickFlow(chat,sender,'arena_select',{},90000)
 else clearQuickFlow(chat,sender)
 await reply(lines.join('\n'))
}
async function resolvePlayerJid(sock,chat,jid,msg=null) {
return (await resolvePlayerIdentity(sock,chat,jid,msg)).jid
}
// Owner menus and direct commands MUST resolve @lid mentions through the same
// verified mapping used by !saldo, PIX and combat before touching player data.
async function resolveVerifiedAdminTarget(sock,chat,mention,msg){
  const identity=await resolvePlayerIdentity(sock,chat,mention,msg)
  const jid=String(identity?.jid||'')
  if(!/^\d{10,15}@s\.whatsapp\.net$/.test(jid))return null
  await consolidateUserIdentity(jid,identity.aliases)
  return jid
}
async function resolveClanInviteTarget(sock,chat,mention,msg){
const identity=await resolvePlayerIdentity(sock,chat,mention,msg)
if(!String(identity?.jid||'').endsWith('@s.whatsapp.net')){
throw new Error('Não consegui identificar a conta da pessoa marcada. Peça que ela envie !perfil no grupo e tente novamente.')
}
return identity.jid
}
async function resolvePixRecipient(sock,chat,mention,msg){
const identity=await resolvePlayerIdentity(sock,chat,mention,msg)
// Never create a wallet under an opaque LID. A missing phone mapping must fail closed.
return String(identity?.jid||'').endsWith('@s.whatsapp.net')?identity.jid:null
}
function unwrapMessageContent(message){
let current=message
for(let i=0;i<6;i++){
const next=current?.ephemeralMessage?.message
|| current?.viewOnceMessage?.message
|| current?.viewOnceMessageV2?.message
|| current?.viewOnceMessageV2Extension?.message
|| current?.documentWithCaptionMessage?.message
|| current?.editedMessage?.message
|| current?.associatedChildMessage?.message
if(!next) break
current=next
}
return current
}
function stickerMediaOf(msg){
const supported=new Set(['imageMessage','videoMessage','stickerMessage'])
const directMessage=unwrapMessageContent(msg?.message)
const directType=directMessage ? getContentType(directMessage) : null
if(directType && supported.has(directType)){
return {
type:directType,
raw:{key:msg.key,message:directMessage}
}
}
const directContent=directType ? directMessage?.[directType] : null
const ctx=directContent?.contextInfo
const quotedMessage=unwrapMessageContent(ctx?.quotedMessage)
const quotedType=quotedMessage ? getContentType(quotedMessage) : null
if(quotedType && supported.has(quotedType)){
return {
type:quotedType,
raw:{
key:{
remoteJid:msg?.key?.remoteJid,
id:ctx?.stanzaId,
participant:ctx?.participant
},
message:quotedMessage
}
}
}
return null
}
function fmt(n){ return Number(n||0).toLocaleString('pt-BR') }
function lootDispositionPrompt(item,index,total){
const sellTotal=Number(item.sellUnit||0)*Number(item.qty||0)
return `🎒 *O QUE FAZER COM O DROP?*\n\n${rarityLabel(item.rarity)} — *${item.name}* ×${item.qty}\n💰 Venda imediata: *R$ ${fmt(sellTotal)}*\n\n1️⃣ Guardar no inventário\n2️⃣ Vender agora\n\n📦 Item ${index+1}/${total}`
}
function lootDispositionBulkPrompt(items){
const counts={common:0,uncommon:0,rare:0,epic:0,legendary:0}
for(const item of items){
const rarity=String(item?.rarity||'common')
counts[rarity]=(counts[rarity]||0)+Number(item?.qty||0)
}
return `🎒 *O QUE QUER FAZER COM OS ITENS?*\n\n⚪ Comuns: *${fmt(counts.common)}*\n🟢 Incomuns: *${fmt(counts.uncommon)}*\n🔵 Raros: *${fmt(counts.rare)}*\n🟣 Épicos: *${fmt(counts.epic)}*\n🟠 Lendários: *${fmt(counts.legendary)}*\n\n1️⃣ Guardar tudo\n2️⃣ Vender tudo, menos Lendário\n3️⃣ Vender todos os Comuns\n4️⃣ Vender todos os Incomuns\n5️⃣ Vender todos os Raros\n6️⃣ Vender todos os Épicos\n7️⃣ Vender Raros + Épicos\n8️⃣ Escolher item por item\n\n🛡️ *Lendário nunca entra na venda em massa.*`
}
async function sellLootBatch(sender,items,predicate){
let soldTotal=0
let soldQty=0
const failures=[]
for(const item of items){
if(String(item?.rarity||'common')==='legendary') continue
if(!predicate(item)) continue
const qty=Math.max(0,Number(item?.qty||0))
if(!qty) continue
try{
const sold=await sellItem(sender,item.itemId,qty)
soldTotal+=Number(sold.total||0)
soldQty+=qty
}catch(err){
failures.push(item.name||item.itemId)
}
}
return {soldTotal,soldQty,failures}
}
async function beginLootDisposition(chat,sender,result,reply){
const items=Array.isArray(result?.items)?result.items.filter(i=>Number(i.qty||0)>0):[]
if(!items.length) return false
setQuickFlow(chat,sender,'loot_disposition_bulk',{items},5*60*1000)
await reply(lootDispositionBulkPrompt(items))
return true
}
function luckyBoxSummary(r){
let text=`🎁 *CAIXAS — RESULTADO*\n\n📦 Caixa: *${r.boxName||r.boxId||'Caixa'}*\n📦 Caixas abertas: *${r.opened}*\n`
if(Number(r.luckyMultiplier||1)>1) text+=`🍀 *DOUBLE LUCKY x${Number(r.luckyMultiplier).toLocaleString('pt-BR')} ATIVO — chances de raridade multiplicadas*\n`
if(r.cash>0) text+=`💰 Dinheiro: *R$ ${fmt(r.cash)}*\n`
if(r.exp>0) text+=`✨ EXP: *+${fmt(r.exp)}*\n`
const rc=r.rarityCounts||{}
if(Number(rc.legendary||0)>0) text+=`\n🌟🌟 *LENDÁRIO ENCONTRADO!* ×${rc.legendary}\n`
if(r.items?.length){
text+='\n🎒 *Itens recebidos:*\n'
const order={legendary:5,epic:4,rare:3,uncommon:2,common:1}
const sorted=[...r.items].sort((a,b)=>(order[b.rarity]||0)-(order[a.rarity]||0))
for(const item of sorted){
text+=`   • ${rarityLabel(item.rarity)} — *${item.name}* ×${item.qty}\n`
}
}
text+=`\n📦 Caixas restantes: *${r.remaining}*\n💵 Carteira: *R$ ${fmt(r.balance)}*`
return text
}
function fmtDate(epoch){
if(!epoch) return '—'
return new Date(Number(epoch)*1000).toLocaleString('pt-BR',{
timeZone:'America/Sao_Paulo',
day:'2-digit',month:'2-digit',year:'numeric',
hour:'2-digit',minute:'2-digit'
})
}
function groupLicenseStatusText(license,title='🍀 *STATUS DO GRUPO*'){
if(!license){
return `${title}\n\nStatus: *AINDA NÃO INICIADO*\nPlano: *Teste grátis*\nValidade: *3 dias após o primeiro comando*`
}
const permanent=String(license.plan||'').toLowerCase()==='permanent'
const plan=permanent?'Permanente':String(license.plan||'—')
const validity=permanent?'Sem expiração':fmtDate(license.paid_until)
return `${title}\n\nStatus: *${groupLicenseIsActive(license)?'ATIVO ✅':'INATIVO ❌'}*\nPlano: *${plan}*\nValidade: *${validity}*${permanent?'\n♾️ Acesso vitalício ativo.':''}`
}
function duration(sec){
const h=Math.floor(sec/3600),m=Math.floor((sec%3600)/60)
return h ? `${h}h ${m}min` : `${m}min`
}
function alphaTitle(p,patrimony){
const wins=Number(p?.win||0), level=Number(p?.level||1), total=Number(patrimony||0)
if(wins>=100) return '👑 Lenda da Arena'
if(total>=1_000_000) return '💎 Magnata'
if(level>=100) return '🌌 Lenda Alpha'
if(wins>=25) return '⚔️ Gladiador'
if(level>=50) return '🔥 Veterano'
if(total>=250_000) return '💰 Investidor'
if(wins>=5) return '🥊 Lutador'
return '🌱 Novato'
}
function founderBadge(p){
return Number(p?.created_at||0)>0 && Number(p.created_at)<=1790748000 ? '🍀 FUNDADOR ALPHA' : ''
}
function xpBar(exp,level){
const needed=Math.max(100,Number(level||1)*100)
const current=Math.max(0,Math.min(needed,Number(exp||0)))
const filled=Math.max(0,Math.min(10,Math.floor((current/needed)*10)))
return {bar:'█'.repeat(filled)+'░'.repeat(10-filled),current,needed,
  remaining:Math.max(0,needed-current),percentage:(current/needed*100).toLocaleString('pt-BR',{maximumFractionDigits:1})}
}
// A mesma fonte de bônus de vitalidade usada pelo !perfil: pet principal
// apto + sinergia da equipe. Nada é persistido ou curado a mais aqui.
async function potionReceiptForPlayer(jid,potion,heroSheet=null){
  // A poção altera HP persistido; o recibo deve usar a escala de combate
  // da classe ativa, assim como !perfil e !batalhar. Preserve a escala
  // do herói quando existir (collab/V1).
  const [pet,team,classProfile]=await Promise.all([
    getPet(jid),
    getPetTeam(jid),
    heroSheet?Promise.resolve(null):getCombatProfile(jid)
  ])
  const synergy=petTeamSynergy(team||[])||{}
  const pvpPet=pet&&Number(pet.hp)>0&&Number(pet.energy)>0
    ?petPvpSpecialty(pet.species,pet.level):null
  const displaySheet=heroSheet??(classProfile?{maxHp:classProfile.effective_max_hp}:null)
  return potionHpReceipt(potion,displaySheet,{
    petHpRate:Number(pvpPet?.hp||0),
    teamHpRate:Number(synergy.hp||0)
  })
}
async function sendAlphaProfile(sock,chat,jid,msg,identityAliases=[]){
const [p,clan,home,cars,motorcycles,businesses,career,pet,pat,streak,ranks,relics,combatContext,isFirst500Champion]=await Promise.all([
getCombatProfile(jid),getClanForUser(jid),getHome(jid),getGarage(jid),
getMotorcycleGarage(jid),getBusinesses(jid),getCareer(jid),getPet(jid),
getPatrimony(jid),getDailyStreak(jid),getPlayerRanks(jid),relicStatus(jid),
db.query(`SELECT COALESCE(a.stage,0)::int AS awakening_stage,
COALESCE((SELECT json_agg(json_build_object('slot',pt.slot,'species',pc.species,
'level',pc.level,'hp',pc.hp,'energy',pc.energy) ORDER BY pt.slot)
FROM pet_team pt JOIN pet_collection pc ON pc.id=pt.pet_id
WHERE pt.jid=$1),'[]'::json) AS team
FROM (SELECT $1::text AS jid) u LEFT JOIN player_awakenings a ON a.jid=u.jid`,[jid]),
isFirst500TitleHolder(db,jid)
])
if(!p) throw new Error('Perfil não encontrado.')
const heroSheet=await getPlayableHeroCombatSheet(jid,p)
const wins=Number(p.win||0),loss=Number(p.loss||0)
const title=alphaTitle(p,pat.total)
const mimicTitleRows=await db.query(
  "SELECT i.name FROM inventories inv JOIN items i ON i.id=inv.item_id WHERE inv.jid=$1 AND inv.quantity>0 AND inv.item_id=ANY($2::text[]) ORDER BY array_position($2::text[],inv.item_id) LIMIT 1",
  [jid,['titulo_mimic_campiao_20261024','titulo_mimic_vice_20261024','titulo_mimic_terceiro_20261024','titulo_cacador_mimics_20261024']]
)
const mimicTitle=mimicTitleRows.rows[0]?.name||''
const halloweenTitleRows=await db.query(
  "SELECT it.name FROM inventories inv JOIN items it ON it.id=inv.item_id WHERE inv.jid=$1 AND inv.item_id=$2 AND inv.quantity>0 LIMIT 1",
  [jid,'titulo_soberano_almas_halloween_20261031']
)
const halloweenTitle=halloweenTitleRows.rows[0]?.name||''
const badge=founderBadge(p)
const xp=xpBar(p.exp,p.level)
const achievements=[
badge,
wins>=5?'⚔️ LUTADOR':null,
wins>=25?'🏆 GLADIADOR':null,
Number(p.level)>=50?'🔥 VETERANO':null,
Number(pat.total)>=250000?'💰 INVESTIDOR':null,
Number(pat.total)>=1000000?'💎 MAGNATA':null,
Number(streak.bestStreak)>=7?'🔥 7 DIAS':null,
Number(streak.bestStreak)>=30?'🌟 30 DIAS':null
].filter(Boolean)
const petLine=pet
? `🐾 Pet: *${pet.name}* (${pet.species}, Nv.${pet.level}) • ❤️ ${pet.hp}/${petMaxHp(pet.level,pet.xp,pet.species)} • ⚡ ${pet.energy}/${petMaxEnergy(pet.level,pet.species)}`
: '🐾 Pet: *Nenhum*'
const context=combatContext.rows[0]||{}
const awakeningStage=Boolean(p.class_applied)?Math.min(5,Math.max(0,Number(context.awakening_stage||0))):0
const synergy=petTeamSynergy(context.team||[])||{}
const combatPets=profileCombatPetBonuses(pet,context.team||[])
const petDamage=Number(combatPets.active.damage||0)
const petCrit=Number(combatPets.active.crit||0)
const baseAtk=Math.max(0,Number(p.base_atk||0))
const gearAtk=Math.max(0,Number(p.equipment_atk||0))
const sealAtk=Number(p.attack_pct_bonus||0)>0?`\n🔥 Selo de Potência Alpha: *+${Math.round(Number(p.attack_pct_bonus)*100)}% ATK*`:''
const stonePctText=[Number(p.stone_atk_pct||0)>0?'⚔️ +'+profilePercent(Number(p.stone_atk_pct)*100)+'% ATK':null,Number(p.stone_def_pct||0)>0?'🛡️ +'+profilePercent(Number(p.stone_def_pct)*100)+'% DEF':null,Number(p.stone_hp_pct||0)>0?'❤️ +'+profilePercent(Number(p.stone_hp_pct)*100)+'% HP':null].filter(Boolean).join(' • ')
const stonePctLine=stonePctText?'\n💎 Encantos: '+stonePctText:''
const passive=heroSheet?{}:(getClassPassive(p.class_id,p.class_applied)||{})
const classId=String(p.class_id||'').toLowerCase()
const fixedClassMult=(1+Number(passive.damage||0))*
(1+(classId==='archer'&&!heroSheet&&awakeningStage>=1?.05:Number(passive.bossDamage||0)))*
(classId==='warrior'&&!heroSheet&&awakeningStage>=1?1.02:1)
const fixedDamagePct=(relicRate,petRate=petDamage)=>
((1+petRate+Number(synergy.attack||0))*fixedClassMult*(1+Number(relicRate||0))-1)*100+Number(p.enchant_damage||0)*100
const raidDamagePct=fixedDamagePct(relics.active?.raidAttack)
const bossDamagePct=fixedDamagePct(relics.active?.boss)
const recoveredRaidDamagePct=fixedDamagePct(relics.active?.raidAttack,Number(combatPets.recovered.damage||0))
const recoveredBossDamagePct=fixedDamagePct(relics.active?.boss,Number(combatPets.recovered.damage||0))
const baseCrit=.10+Number(p.equipment_crit||0)
const raidClassCrit=classCritBonus(p.class_id,p.class_applied&&!heroSheet,heroSheet?0:awakeningStage,'raid')
const bossClassCrit=classCritBonus(p.class_id,p.class_applied&&!heroSheet,heroSheet?0:awakeningStage,'boss')
const raidCritPct=Math.max(0,baseCrit+raidClassCrit+Number(relics.active?.raidCrit||0)+petCrit+Number(synergy.crit||0))*100
const bossCritPct=Math.max(0,baseCrit+bossClassCrit+Number(relics.active?.bossCrit||0)+petCrit+Number(synergy.crit||0))*100
const pct=profilePercent
const primaryPetReady=Boolean(pet&&Number(pet.hp)>0&&Number(pet.energy)>0)
const petStatus=pet&&!primaryPetReady
?(Number(pet.hp)<=0?'sem HP':Number(pet.energy)<=0?'sem energia':'indisponível')
:null
const pvpPet=primaryPetReady?petPvpSpecialty(pet.species,pet.level):null
const baseCombatMaxHp=Math.max(1,Number((heroSheet?.maxHp??p.effective_max_hp)||1))
const vitalPve=applyVitalCombatHp(baseCombatMaxHp,baseCombatMaxHp,Number(combatPets.active.hp||0),Number(synergy.hp||0))
const vitalPvp=applyVitalCombatHp(baseCombatMaxHp,baseCombatMaxHp,Number(pvpPet?.hp||0),Number(synergy.hp||0),{pvp:true})
const hpForPvpProfile=profilePvpHp({hp:Number(heroSheet?.hp??p.effective_hp??0),maxHp:baseCombatMaxHp,petHpRate:Number(pvpPet?.hp||0),teamHpRate:Number(synergy.hp||0)})
// Mesma regra de critico do duelo; heroi ativo desativa a passiva da classe.
const pvpCritWithPet=pvpCritChance({equipmentCrit:p.equipment_crit,
 classId:p.class_id,classApplied:p.class_applied,awakeningStage,
 heroActive:Boolean(heroSheet),collabCrit:synergy.collabCrit,petCrit:pvpPet?.crit})
const en=p.enchant_breakdown||{}
const enchantParts=[
Number(en.damage||0)?'💥 +'+pct(en.damage*100)+' p.p. dano':null,
Number(en.atk||0)?'⚔️ +'+profileInteger(en.atk)+' ATK':null,
Number(en.def||0)?'🛡️ +'+profileInteger(en.def)+' DEF':null,
Number(en.spd||0)?'👢 +'+profileInteger(en.spd)+' VEL':null,
Number(en.crit||0)?'🎯 +'+pct(en.crit*100)+' p.p. CRIT':null,
Number(en.dodge||0)?'🌀 +'+pct(en.dodge*100)+' p.p. esquiva':null
].filter(Boolean)
const bonusSummary=formatProfileCombatBonuses({
raidDamagePct,bossDamagePct,raidCritPct,bossCritPct,pvpCritPct:pvpCritWithPet*100,
petDamagePct:petDamage*100,petPvp:pvpPet,
petHpPvePct:vitalPve.rate*100,petHpPvpPct:vitalPvp.rate*100,
combatMaxHpPve:vitalPve.maxHp,combatMaxHpPvp:vitalPvp.maxHp,vitalSynergy:Number(synergy.vitalPulse||0)>0,
petSpeed:primaryPetReady?Number(petSpeedBonus(pet.species,pet.level)||0):0,
teamSpeed:Number(synergy.speed||0),
enchantParts,hasEnchantedDamage:Number(en.damage||0)>0,equipmentDodgePct:Number(p.equipment_dodge||0)*100,
reserveActive:combatPets.usingReserve,petStatus,
recoveredRaidDamagePct,recoveredBossDamagePct,
classEffect:!heroSheet&&classId==='paladin'&&awakeningStage>=2
?'⚜️ Julgamento Divino: +20% de dano a cada 8 ataques (efeito condicional)':''
})
const text=
`👤 *PERFIL — ${p.push_name||'Jogador'}*
${title}${isFirst500Champion?' • '+FIRST_500_TITLE:''}${mimicTitle?' • '+mimicTitle:''}${halloweenTitle?' • '+halloweenTitle:''}${badge?' • '+badge:''}
⭐ Nível: *${Number(p.level||1)}*
${heroSheet?formatPlayableHeroCombatSheet(heroSheet,{compact:true,pvpHp:hpForPvpProfile}):`🧙 Classe: *${p.class_info?.name||'Sem classe'}*${p.class_info?.role?' — '+p.class_info.role:''}
⚜️ Passiva: *${p.class_passive?.name||'Ainda não selecionada'}*${p.class_passive?' — '+p.class_passive.description:''}`}
✨ EXP: *${xp.current}/${xp.needed}* • faltam *${xp.remaining} XP* (${xp.percentage}%)
[${xp.bar}]${p.daily_xp?'\n📊 XP hoje: *'+fmt(p.daily_xp.used)+'* • sem teto diário\n🕓 Ganho atual: *'+Math.round(p.daily_xp.rate*100)+'%* • 00h–05h59: 80% • 06h–23h59: 100%\n_RaidLote: 60%, sem redução adicional • contador reinicia à meia-noite (Brasília)._':''}
${heroSheet?'':`${profileHpLines({normalHp:Number(p.effective_hp||0),normalMaxHp:Number(p.effective_max_hp||0),pvpHp:hpForPvpProfile.hp,pvpMaxHp:hpForPvpProfile.maxHp})}\n⚔️ ATK: *${profileInteger(Number(p.effective_atk||0))}* (${profileInteger(baseAtk)} base + ${profileInteger(gearAtk)} equipamento)${sealAtk}\n🛡️ DEF: *${profileInteger(Number(p.effective_def||0))}*${stonePctLine}\n👢 VEL: *${profileInteger(Number(p.effective_spd||p.spd||0))}*${Number(p.equipment_spd||0)?` (${profileInteger(Number(p.spd||0))} base + ${profileInteger(Number(p.equipment_spd||0))} equipamento)`:''}`}
${bonusSummary}
🏆 Vitórias: *${wins}*
💀 Derrotas: *${loss}*
🥊 Ranking RPG: *#${Number(ranks.combatRank||0)||'-'}*
💰 Ranking Economia: *#${Number(ranks.economyRank||0)||'-'}*
🪙 Saldo total: *R$ ${fmt(Number(p.cash||0)+Number(p.bank||0))}*
💎 Patrimônio: *R$ ${fmt(Number(pat.total||0))}*
🔥 Daily: *${Number(streak.streak||0)} dia(s)* • Recorde: *${Number(streak.bestStreak||0)}*
🗡️ Arma: *${p.weapon_name||'Sem arma'} Lv.${Number(p.weapon_level||1)}${Number(p.weapon_stars||1)>1?' • 🌟 '+Number(p.weapon_stars)+'/5':''}*
🥋 Armadura: *${p.armor_name||'Sem armadura'} Lv.${Number(p.armor_level||1)}${Number(p.armor_stars||1)>1?' • 🌟 '+Number(p.armor_stars)+'/5':''}*
👢 Botas: *${p.boot_name||'Sem botas'}*${p.boot_id?' Lv.'+Number(p.boot_level||1)+(Number(p.boot_stars||1)>1?' • 🌟 '+Number(p.boot_stars)+'/5':''):''}
🪖 Elmo: *${p.helmet_name||'Nenhum'}*${p.helmet_id?' Lv.'+Number(p.helmet_level||1)+(Number(p.helmet_stars||1)>1?' • 🌟 '+Number(p.helmet_stars)+'/5':''):''}
🛡️ Escudo: *${p.shield_name||'Nenhum'}*${p.shield_id?' Lv.'+p.shield_level+' • 🌟 '+formatProfileShieldStars(p.shield_stars||1)+' • -'+pct(p.shield_crit_resist*100)+' p.p. chance CRIT inimigo • -'+pct(p.shield_crit_guard*100)+'% bônus dano CRIT':''}
⚜️ Insígnia: *${relics.active?.name||'Nenhuma ativa'}*
${relics.active?'✨ Efeito: '+relics.active.effect+'\n':''}${petLine}
💼 Carreira: *${career?.rank?.name||'Ajudante'}*
🏴 Clã: *${clan?.name||'Sem clã'}*
🏠 Casa: *${home?.name||'Nenhuma'}*
🚗 Carros: *${Array.isArray(cars)?cars.length:0}*
🏍️ Motos/Bikes: *${Array.isArray(motorcycles)?motorcycles.length:0}*
🏢 Negócios: *${Array.isArray(businesses)?businesses.length:0}*${achievements.length?'\n\n🏅 '+achievements.join(' • '):''}`
await sock.sendMessage(chat,{text},{quoted:msg})
}
function workResultText(r){
const eventLine=Number(r.eventMultiplier||1)>1?`🔥 *EVENTO x${Number(r.eventMultiplier).toLocaleString('pt-BR',{maximumFractionDigits:2})} APLICADO${classesOnlyRebootEnabled()?" — bônus de dinheiro":" — dinheiro e XP profissional multiplicados"}*\n\n`:''
let text=`💼 *TRABALHO — ${r.rank.name.toUpperCase()}*\n\n${eventLine}${Number(r.levelIncomeBonus||0)>0?`📈 Bônus de nível: *+R$ ${fmt(r.levelIncomeBonus)}*\n`:''}💵 Bruto: *R$ ${fmt(r.gross)}*\n🧾 *TAXADE te pegou* (${r.taxRate}%): *-R$ ${fmt(r.tax)}*\n💰 Líquido recebido: *R$ ${fmt(r.amount)}*\n📈 XP profissional: *+${r.xpGain}* (${r.careerXp})\n🧾 Expedientes: *${r.totalShifts}*`
if(r.event) text+=`\n\n${r.event}`
if(r.promoted) text+=`\n\n🎉 *PROMOÇÃO!*\n${r.oldRank} → *${r.rank.name}*`
if(r.next) text+=`\n🎯 Próximo cargo: *${r.next.name}* — faltam ${Math.max(0,r.next.xp-r.careerXp)} XP profissional.`
else text+='\n🏆 Você chegou ao topo da carreira!'
return text
}
function dailyMissionsText(board,prefix='!'){
const money=v=>Number(v||0).toLocaleString('pt-BR')
const rotating=String(board.day||'')>='2026-11-14'
let out='📋 *MISSÕES DIÁRIAS*\n'+(rotating?'🔄 *Quadro rotativo do dia — 5 desafios entre 8 atividades*\n':'')+'\n'
for(const m of board.missions||[]){
const done=Number(m.progress)>=Number(m.target)
const xp=Number(m.reward_xp||0),petXp=Number(m.reward_pet_xp||0)
const extras=(xp?' + '+money(xp)+' EXP':'')+(petXp?' + '+money(petXp)+' EXP de pet':'')
const special=m.mission_type==='legend_raid'
if(special)out+='\n🌟 *MISSÃO ESPECIAL — '+(rotating?'DESAFIO DO DIA':'CAÇADOR DE LENDAS')+'*\n'
out+=(done?'✅ ':'⬜ ')+m.title+' — *'+money(m.progress)+'/'+money(m.target)+'*\n'
out+='🎁 R$ '+money(m.reward_cash)+extras+(special?' + 1 Caixa Épica':'')+(m.claimed?' _(resgatada)_':'')+'\n\n'
}
if(board.bonusAllSix)out+='🏆 *BÔNUS DO QUADRO COMPLETO:* R$ '+money(board.bonusCash)+' + '+money(board.bonusXp)+' EXP + '+money(board.bonusQty)+' Fragmentos Universais de Raid'+(board.bonusBoxQty?' + '+money(board.bonusBoxQty)+'x '+(board.bonusBoxId==='caixa_rara'?'Caixa Rara':'Caixa Épica'):'')+(board.bonusClaimed?' ✅ Resgatado':'')+'\n'
else out+='🎁 *BÔNUS DAS 5 MISSÕES:* '+Number(board.bonusQty||0)+' '+(board.bonusItem==='caixa_rara'?'Caixa(s) Rara(s)':'Caixa(s) Épica(s)')+(board.bonusClaimed?' ✅ Resgatado':'')+'\n'
out+='🔥 *Sequência Daily:* '+Number(board.streak||0)+' dia(s)\n\n'
out+='Use *'+prefix+'resgatarmissoes* para coletar as recompensas concluídas.'
return out
}
async function creditDailyActivity(jid,type,amount=1,sourceKey=null,notify=null,options={}){
const out=await progressDailyMission(jid,type,amount,sourceKey,options)
await notifyDailyActivity(out,notify)
return out
}
async function notifyDailyActivity(out,notify){
if(out?.daily?.ok&&typeof notify==='function'){
const d=out.daily
const msg='🔥 *DAILY AUTOMÁTICO!*\n💰 +R$ '+fmt(d.totalCash)+' • ✨ +'+Number(d.exp||0)+' EXP\n🔥 Sequência: '+d.streak+' dia(s)'
+(d.protectedGap?'\n🛡️ Sua proteção de sequência foi utilizada por um único dia perdido.':'')
try{await notify(msg)}catch(err){console.warn('[DAILY V2] aviso WhatsApp falhou',err?.message||err)}
}
}
function dailyResultText(r){
const eventLine=Number(r.eventMultiplier||1)>1?`🔥 *EVENTO x${Number(r.eventMultiplier).toLocaleString('pt-BR',{maximumFractionDigits:2})} APLICADO*\n`:''
let text=`🔥 *DAILY ALPHA*\n\n${eventLine}💰 +R$ ${fmt(r.totalCash)}\n🔥 Sequência: *${r.streak} dia${r.streak===1?'':'s'}*\n🏅 Recorde: *${r.bestStreak} dia${r.bestStreak===1?'':'s'}*`
if(Number(r.exp||0)>0)text+='\n✨ EXP: *+'+r.exp+'*'
if(r.protectedGap)text+='\n🛡️ *Proteção de sequência utilizada:* um único dia perdido foi preservado.'
if(r.reward){
text+=`\n\n🎉 *RECOMPENSA DE SEQUÊNCIA!*\n${r.reward.label}`
}
if(r.next){
text+=`\n\n🎯 Próxima recompensa: *Dia ${r.next.day} — ${r.next.label}*`
if(r.next.days>0) text+=`\n⏳ Faltam *${r.next.days} dia${r.next.days===1?'':'s'}* mantendo a sequência.`
}
return text
}
function parseAmount(s){
if(!s) return 0
const clean=String(s).replace(/\./g,'').replace(',','.')
const n=Number(clean)
return Number.isFinite(n) ? Math.floor(n) : 0
}
function normalizeItemText(value){
return String(value||'')
.normalize('NFD').replace(/[\u0300-\u036f]/g,'')
.toLowerCase()
.replace(/[_-]+/g,' ')
.replace(/\s+/g,' ')
.trim()
}
function resolveOwnedItem(items,input,categories=null){
const allowed=categories ? items.filter(i=>categories.includes(i.category)) : items
const raw=normalizeItemText(input)
if(/^\d+$/.test(raw)) return allowed[Number(raw)-1] || null
return allowed.find(i=>
normalizeItemText(i.item_id)===raw ||
normalizeItemText(i.name)===raw
) || null
}
const XP_SPECIAL_ITEM_IDS=new Set(['elixir_disciplina','elixir_sombras','pergaminho_experiencia','pergaminho_virtude','tomo_proibido','elixir_leilao_30m','elixir_leilao_2h','elixir_leilao_1h_20261024','pergaminho_leilao_10k'])
function xpItemReceipt(r){
if(r.type==='boost') return `🧪 *${r.name.toUpperCase()} ATIVADO!*\n✨ +${r.percent}% de XP pelos próximos *${r.durationMinutes} minutos*.\n🛡️ Limite de *${r.cap} XP extra*; elixires não acumulam.\n📊 Use *!buffxp* para acompanhar.`
return `📜 *${r.name.toUpperCase()} UTILIZADO!*\n✨ +${r.xp.toLocaleString('pt-BR')} XP instantâneos\n⭐ Nível atual: *${r.level}*${r.levelUps?` • ${r.levelUps} nível(is) conquistado(s)!`:''}\n⏳ Limite: 1 tomo por dia.`
}
const SHOP_IDS=[
'pocao_p','pocao_m','pocao_g','elixir_supremo','pocao_pet_comum','pocao_pet_rara','pocao_pet_epica','pocao_pet_suprema','pocao_pet_full','energetico_pet',
'espada_madeira','espada_ferro','espada_aco','machado_guerra','katana_sombria',
'sabre_runico','espada_flamas','lamina_cacador','tridente_tempestade','espada_guardiao','lamina_abissal',
'armadura_couro','armadura_ferro','armadura_aco','armadura_samurai','armadura_cavaleiro',
'armadura_bastiao','armadura_dragao','manto_runico','armadura_abissal','couraca_guardiao','armadura_celestial',
'bota_leve','bota_vento','bota_cacador','bota_relampago',
'escudo_madeira','escudo_ferro','escudo_runico',
'caixa_sorte','caixa_rara','caixa_epica'
]
const BOX_IDS=['caixa_sorte','caixa_rara','caixa_epica','caixa_lendaria']
const POTION_SELL_IDS=[
'pocao_p','pocao_m','pocao_g','elixir_supremo',
'pocao_pet_comum','pocao_pet_rara','pocao_pet_epica','pocao_pet_suprema','pocao_pet_full','energetico_pet'
]
const RAID_SELL_IDS=[
'chave_raid_10','chave_raid_15','chave_raid_20','chave_raid_25','chave_raid_30','chave_raid_40','chave_raid_50',
'nucleo_pedra','escama_vulcanica','olho_abissal','nucleo_titan',
'essencia_rei_abissal','fragmento_celestial','nucleo_alpha_corrompido',
'fragmento_caos','coroa_abissal','essencia_eclipse'
]
const CARPINAR_MENU=[
{option:1,hours:1,xp:140,cash:300,boxChance:1},
{option:2,hours:2,xp:300,cash:650,boxChance:2},
{option:3,hours:4,xp:650,cash:1400,boxChance:4},
{option:4,hours:6,xp:1000,cash:2200,boxChance:6},
{option:5,hours:8,xp:1450,cash:3200,boxChance:8},
{option:6,hours:12,xp:2200,cash:5000,boxChance:12}
]
const RARITY_META={
common:['⚪','Comum'],
uncommon:['🟢','Incomum'],
rare:['🔵','Raro'],
epic:['🟣','Épico'],
legendary:['🟠','Lendário'],
event:['🌘','Evento Único']
}
function rarityLabel(rarity){
const [icon,label]=RARITY_META[rarity]||['⚪',String(rarity||'Comum')]
return `${icon} ${label}`
}
function shopCategoryLabel(category){
if(category==='consumable') return '🧪 CONSUMÍVEIS'
if(category==='weapon') return '⚔️ ARMAS'
if(category==='armor') return '🛡️ ARMADURAS'
if(category==='boots') return '👢 BOTAS'
if(category==='shield') return '🛡️ ESCUDOS ANTI-CRÍTICO'
return '🎁 CAIXAS'
}
function shopCategoryItems(items,choice){
const category={1:'consumable',2:'weapon',3:'armor',4:'boots',5:'special',12:'shield'}[choice]
if(!category) return []
return items.filter(i=>i.category===category && SHOP_IDS.includes(i.id))
}
function resolveShopItem(input){
const raw=String(input||'').toLowerCase().trim()
if(/^\d+$/.test(raw)){
const idx=Number(raw)-1
return SHOP_IDS[idx] || null
}
return SHOP_IDS.includes(raw) ? raw : null
}
const FUN_PRICES={
joke:250,
horoscope:500
}
const JOKES=[
'Por que o computador foi ao médico? Porque ele estava com um vírus. 🤧💻',
'Qual é o café mais perigoso? O ex-presso. ☕😂',
'O que o zero disse para o oito? Belo cinto! 😄',
'Por que a matemática ficou triste? Porque tinha muitos problemas. 📚😂',
'Qual é o animal mais antigo? A zebra, porque ainda é preto e branco. 🦓',
'O que uma impressora falou para a outra? Essa folha é sua ou é impressão minha? 🖨️😂',
'Por que o livro de história terminou o namoro? Porque vivia preso ao passado. 📖',
'O que o tomate foi fazer no banco? Tirar extrato. 🍅💰',
'Por que o celular foi para a escola? Para melhorar a recepção. 📱😂',
'Qual é o contrário de volátil? Vem cá, sobrinho. 😅',
'O que o pato falou para a pata? Vem quá! 🦆',
'Por que o relógio foi expulso da sala? Porque ficava fazendo hora. ⌚',
'O que o Wi-Fi disse para o roteador? Sinto uma conexão entre nós. 📶❤️',
'Por que a moeda foi ao psicólogo? Porque estava sem valor. 🪙😂',
'Qual é a tecla preferida do astronauta? Espaço. 🚀⌨️',
'O que o chão falou para a mesa? Você tem quatro pernas e eu que aguento tudo. 😂',
'Por que o programador levou shampoo para o trabalho? Porque o código tinha muitos bugs. 🐛',
'Como o elétron atende o telefone? Próton? ⚛️😂',
'O que a parede falou para a outra? A gente se encontra na esquina. 🧱',
'Por que o banco de dados terminou o namoro? Faltava relacionamento. 🗄️😂'
]
const SIGNS=[
['aries','Áries'],['touro','Touro'],['gemeos','Gêmeos'],['cancer','Câncer'],
['leao','Leão'],['virgem','Virgem'],['libra','Libra'],['escorpiao','Escorpião'],
['sagitario','Sagitário'],['capricornio','Capricórnio'],['aquario','Aquário'],['peixes','Peixes']
]
const HOROSCOPE_MOODS=[
'Dia bom para organizar ideias e terminar algo que ficou pela metade.',
'Uma conversa leve pode trazer uma surpresa positiva.',
'Vale desacelerar antes de tomar decisões por impulso.',
'Sua energia favorece criatividade, humor e novos planos.',
'O dia pede equilíbrio entre diversão e responsabilidade.',
'Pode surgir uma oportunidade pequena que vale atenção.',
'Evite gastar energia discutindo por coisas que não importam tanto.',
'Bom momento para retomar contato com alguém ou um projeto esquecido.',
'Seu foco tende a melhorar quando você resolve primeiro as tarefas menores.',
'Hoje a sorte está mais ligada a iniciativa do que a esperar acontecer.'
]
const HOROSCOPE_LUCK=[
'🍀 Sorte: boa',
'🍀 Sorte: moderada',
'🍀 Sorte: aparecendo nos detalhes',
'🍀 Sorte: melhor no fim do dia',
'🍀 Sorte: favorece quem arrisca com calma'
]
function dayKeySaoPaulo(){
return new Intl.DateTimeFormat('en-CA',{
timeZone:'America/Sao_Paulo',
year:'numeric',month:'2-digit',day:'2-digit'
}).format(new Date())
}
function hashText(text){
let h=2166136261
for(const ch of String(text)){
h^=ch.charCodeAt(0)
h=Math.imul(h,16777619)
}
return h>>>0
}
function jokeText(){
return JOKES[Math.floor(Math.random()*JOKES.length)]
}
function horoscopeText(signId,signName){
const seed=hashText(signId+'|'+dayKeySaoPaulo())
const mood=HOROSCOPE_MOODS[seed%HOROSCOPE_MOODS.length]
const luck=HOROSCOPE_LUCK[Math.floor(seed/17)%HOROSCOPE_LUCK.length]
return '🔮 *HORÓSCOPO DO DIA — '+signName.toUpperCase()+'*\n\n'+
mood+'\n\n'+luck+
'\n\n_Leitura criada só por diversão/entretenimento._'
}
function petAbilityBaseText(species){
const spec=PET_STATUS_SPECIALTIES[String(species||'').toLowerCase()]
if(!spec) return 'Sem habilidade especial'
const labels={
damage:'dano',
bossDamage:'dano contra Boss',
defense:'defesa',
crit:'crítico',
dodge:'🌀 esquiva',
speed:'👢 VEL',
xp:'XP',
drop:'Lucky/drop'
}
const stats=spec.stats||{[spec.stat]:spec.base}
const parts=Object.entries(stats)
.filter(([,value])=>Number(value)>0)
.map(([stat,value])=>stat==='speed'?`+${Number(value).toLocaleString('pt-BR',{maximumFractionDigits:1})} ${labels[stat]||stat}`:`+${Number(value).toLocaleString('pt-BR',{maximumFractionDigits:1})}% ${labels[stat]||stat}`)
if(Number(spec.healPct||0)>0 && Number(spec.healCooldown||0)>0){
parts.push(`💚 cura ${Number(spec.healPct).toLocaleString('pt-BR',{maximumFractionDigits:1})}% do HP do jogador a cada ${Number(spec.healCooldown)} rodadas (abaixo de 70%)`)
}
return parts.join(' • ')
}
function petRoleTags(species){
const spec=PET_STATUS_SPECIALTIES[String(species||'').toLowerCase()]
if(!spec) return '🐾 Geral'
const stats=spec.stats||{[spec.stat]:spec.base}
const defs={
damage:['⚔️','Dano'],
bossDamage:['👹','Boss'],
defense:['🛡️','Defesa'],
crit:['⚡','Crítico'],
dodge:['🌀','Esquiva'],
speed:['👢','VEL'],
xp:['✨','XP'],
drop:['🍀','Drop']
}
const ranked=Object.entries(stats)
.filter(([stat,value])=>defs[stat]&&Number(value)>0)
.sort((a,b)=>Number(b[1])-Number(a[1]))
.slice(0,2)
.map(([stat])=>defs[stat][0]+' '+defs[stat][1])
if(Number(spec.healPct||0)>0) ranked.push('💚 Cura')
return ranked.slice(0,2).join(' / ')||'🐾 Geral'
}
function petIdentityTag(species){
return petStyleLabel(species)+' • '+petRoleTags(species)
}
const COLLECTION_LEGENDARY_SPECIES=new Set(
LEGENDARY_PET_SUMMONS.flatMap(a=>a.pets.map(p=>String(p.species||'')))
)
const isCollectionLegendary=species=>COLLECTION_LEGENDARY_SPECIES.has(String(species||''))
async function getPetCollectionState(jid){
const [pets,team,expeditions]=await Promise.all([
listPets(jid),getPetTeam(jid),getPetExpeditions(jid)
])
return {
pets,
teamIds:new Set(team.map(p=>Number(p.id))),
expeditionIds:new Set(expeditions.map(e=>Number(e.pet_id)))
}
}
const petCollectionOptions=(state,mode='manage')=>({
mode,isLegendary:isCollectionLegendary,
style:petStyleLabel,identity:petIdentityTag,bonus:petStatusBonus,
teamIds:state.teamIds,expeditionIds:state.expeditionIds,
maxHp:petMaxHp,maxEnergy:petMaxEnergy,money:fmt
})
function petCollectionListMessage(state,category,mode='manage'){
return petCollectionListText(state.pets,category,petCollectionOptions(state,mode))
}
function petCollectionDetailMessage(state,id,mode='manage'){
const pet=state.pets.find(p=>Number(p.id)===Number(id))
return pet?petCollectionDetailText(pet,petCollectionOptions(state,mode))+(getPetCollarCatalog().length&&mode==='manage'?'\n\n🛡️ Coleira: '+(petCollar(pet.collar_id)?.name||'Sem coleira')+'\n3️⃣ Gerenciar coleira':''):null
}
function adoptablePetCatalogText(title='🐾 *ADOÇÃO DE PETS*'){
let text=title+'\n\n'
for(const p of ADOPTABLE_PETS){
text+=`${p.label} — ${petIdentityTag(p.species)}\n   ⭐ Nv.${p.level} • 💰 R$ ${fmt(p.price)}\n`
text+=`   ✨ ${petAbilityBaseText(p.species)}\n`
}
text+='\n📈 As habilidades aumentam com o nível do pet.\n'
return text
}
function petStatusBonus(p){
const spec=PET_STATUS_SPECIALTIES[String(p?.species||'').toLowerCase()]
if(!spec) return {label:'🐾 Companheiro',text:'Sem especialidade cadastrada',critPct:0}
const maxGrowth=spec.raid?.25:.50
const scale=1+Math.min(maxGrowth,Math.max(0,Number(p.level||1)-1)*(maxGrowth/99))
const cap=spec.raid?15:10
const rawPct=n=>Math.min(cap,Number(n||0)*scale)
const pct=n=>rawPct(n).toLocaleString('pt-BR',{maximumFractionDigits:1})
const labels={
damage:'dano',
bossDamage:'dano contra Boss',
defense:'defesa',
crit:'chance de crítico',
dodge:'🌀 esquiva',
hp:'❤️ HP máximo',
speed:'👢 VEL',
xp:'XP recebido',
drop:'Lucky/drop'
}
const stats=spec.stats||{[spec.stat]:spec.base}
const parts=Object.entries(stats)
.filter(([,value])=>Number(value)>0)
.map(([stat,value])=>stat==='speed'?`+${petSpeedBonus(p.species,p.level)} ${labels[stat]||stat}`:`+${pct(value)}% ${labels[stat]||stat}`)
if(Number(spec.healPct||0)>0 && Number(spec.healCooldown||0)>0){
parts.push(`💚 cura ${pct(spec.healPct)}% HP a cada ${Number(spec.healCooldown)} rodadas se o jogador estiver abaixo de 70%`)
}
return {
label:spec.label,
text:parts.join(' • ')+' no Boss/Raid',
critPct:rawPct(Number(stats.crit||0))
}
}
async function start() {
await acquireRuntimeLock(sessionId)
await initDatabase()
// Both features are used by the authenticated Web API but were omitted from
// the bot bootstrap; without their tables /api/v1/me/npcs returned HTTP 500.
// CREATE TABLE/INDEX IF NOT EXISTS makes this safe on every restart.
await initCity()
await initNpcShops()
await initPlayableHeroes()
await initAwakening()
await initRelics()
await initEnchantments()
await initHalloweenAlpha()
await initMadrugada()
await initRacingAlpha()
if(!classesOnlyRebootEnabled()){
const key='raid_fragment_double_20261012_30min_v1'
const startAt=Date.now()
const event={
oneOffId:key,startsAt:startAt,endsAt:startAt+30*60*1000,
multiplier:2,scope:'raid_materials',label:'FRAGMENTOS DE RAID 2X'
}
const claimed=await db.query(
`INSERT INTO trevo_settings(key,value,updated_at)
VALUES($1,$2::jsonb,EXTRACT(EPOCH FROM NOW())::BIGINT)
ON CONFLICT(key) DO NOTHING RETURNING key`,
[key,JSON.stringify(event)]
)
if(claimed.rowCount) console.log('[RAID FRAG 2X] evento iniciado',JSON.stringify(event))
}
const adminXpEventToken=String(process.env.ADMIN_XP_EVENT_TOKEN||'').trim()
const adminXpEventMinutes=Number(process.env.ADMIN_XP_EVENT_MINUTES||0)
const adminXpEventMultiplier=Number(process.env.ADMIN_XP_EVENT_MULTIPLIER||0)
const adminXpEventLabel=String(process.env.ADMIN_XP_EVENT_LABEL||'EVENTO 2X XP').trim()||'EVENTO 2X XP'
if(!classesOnlyRebootEnabled()&&adminXpEventToken&&Number.isInteger(adminXpEventMinutes)&&adminXpEventMinutes>=1&&adminXpEventMinutes<=180&&Number.isFinite(adminXpEventMultiplier)&&adminXpEventMultiplier>=1&&adminXpEventMultiplier<=10){
const markerKey='admin_xp_event:'+adminXpEventToken
const already=(await db.query('SELECT 1 FROM trevo_settings WHERE key=$1',[markerKey])).rowCount>0
if(!already){
const now=Date.now()
const state={
active:true,
startsAt:now,
startedAt:now,
endsAt:now+(adminXpEventMinutes*60*1000),
moneyMultiplier:1,
xpMultiplier:adminXpEventMultiplier,
activatedBy:'admin:'+adminXpEventToken,
oneOffId:adminXpEventToken,
eventLabel:adminXpEventLabel
}
await db.query('BEGIN')
try{
await db.query(`
INSERT INTO trevo_settings(key,value,updated_at)
VALUES('double_reward_event',$1::jsonb,EXTRACT(EPOCH FROM NOW())::BIGINT)
ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value,updated_at=EXCLUDED.updated_at
`,[JSON.stringify(state)])
await db.query(`
INSERT INTO trevo_settings(key,value,updated_at)
VALUES($1,$2::jsonb,EXTRACT(EPOCH FROM NOW())::BIGINT)
`,[markerKey,JSON.stringify({startsAt:now,endsAt:state.endsAt,xpMultiplier:adminXpEventMultiplier,moneyMultiplier:1,label:adminXpEventLabel})])
await db.query('COMMIT')
console.log('[Eventos] XP-only ativado:',adminXpEventMultiplier+'x por '+adminXpEventMinutes+' min')
}catch(err){
await db.query('ROLLBACK')
throw err
}
}
}
{
const marker='private_exchange:11948523167:divina_titanica_to_machado_tita:20261012'
const client=await db.connect()
try{
await client.query('BEGIN')
const claim=await client.query(
"INSERT INTO trevo_settings(key,value,updated_at) VALUES($1,$2::jsonb,EXTRACT(EPOCH FROM NOW())::BIGINT) ON CONFLICT(key) DO NOTHING RETURNING key",
[marker,JSON.stringify({status:'processing'})]
)
if(claim.rowCount){
const jid='5511948523167@s.whatsapp.net'
const user=await client.query('SELECT jid FROM users WHERE jid=$1',[jid])
if(user.rowCount!==1) throw new Error('[PrivateExchange] jogador não encontrado')
const inv=await client.query(
"SELECT item_id,quantity FROM inventories WHERE jid=$1 AND item_id=ANY($2::text[]) FOR UPDATE",
[jid,['armadura_divina','armadura_tita_ancestral','machado_tita']]
)
const owned=Object.fromEntries(inv.rows.map(x=>[x.item_id,Number(x.quantity)]))
if((owned.armadura_divina||0)<1||(owned.armadura_tita_ancestral||0)<1){
throw new Error('[PrivateExchange] armaduras indisponíveis; nenhuma troca efetuada')
}
const equipment=await client.query('SELECT armor_id FROM stats WHERE jid=$1 FOR UPDATE',[jid])
if(['armadura_divina','armadura_tita_ancestral'].includes(equipment.rows[0]?.armor_id)){
throw new Error('[PrivateExchange] uma das armaduras está equipada; troca não efetuada')
}
const bound=await client.query(
"SELECT item_id,COALESCE(SUM(quantity),0)::int AS qty FROM bound_inventory_items WHERE jid=$1 AND item_id=ANY($2::text[]) GROUP BY item_id",
[jid,['armadura_divina','armadura_tita_ancestral']]
)
const protectedQty=Object.fromEntries(bound.rows.map(x=>[x.item_id,Number(x.qty)]))
for(const id of ['armadura_divina','armadura_tita_ancestral']){
if((owned[id]||0)-(protectedQty[id]||0)<1)throw new Error('[PrivateExchange] item vinculado; troca não efetuada')
}
const item=await client.query("SELECT id FROM items WHERE id='machado_tita'")
if(item.rowCount!==1)throw new Error('[PrivateExchange] machado indisponível')
for(const id of ['armadura_divina','armadura_tita_ancestral']){
await client.query('UPDATE inventories SET quantity=quantity-1 WHERE jid=$1 AND item_id=$2',[jid,id])
}
await client.query(
"INSERT INTO inventories(jid,item_id,quantity) VALUES($1,'machado_tita',1) ON CONFLICT(jid,item_id) DO UPDATE SET quantity=inventories.quantity+1",
[jid]
)
await client.query(
"UPDATE trevo_settings SET value=$2::jsonb,updated_at=EXTRACT(EPOCH FROM NOW())::BIGINT WHERE key=$1",
[marker,JSON.stringify({status:'completed',jid,removed:['armadura_divina','armadura_tita_ancestral'],added:'machado_tita',at:Date.now()})]
)
console.log('[PrivateExchange] troca individual concluída')
}
await client.query('COMMIT')
}catch(err){
await client.query('ROLLBACK')
console.error('[PrivateExchange] falha sem alterações',err?.message||err)
}finally{client.release()}
}
const adminPatchToken=String(process.env.ADMIN_INVENTORY_PATCH_TOKEN||'').trim()
const adminPatchPhone=String(process.env.ADMIN_INVENTORY_PATCH_PHONE||'').replace(/\D/g,'')
const adminPatchItem=String(process.env.ADMIN_INVENTORY_PATCH_ITEM||'').trim()
const adminPatchQty=Number(process.env.ADMIN_INVENTORY_PATCH_QTY)
if(adminPatchToken&&adminPatchPhone&&adminPatchItem&&Number.isInteger(adminPatchQty)&&adminPatchQty>=0){
const markerKey='admin_inventory_patch:'+adminPatchToken
const already=(await db.query('SELECT 1 FROM trevo_settings WHERE key=$1',[markerKey])).rowCount>0
if(!already){
const user=(await db.query(`
SELECT jid FROM users
WHERE RIGHT(regexp_replace(COALESCE(pn,''),'\\D','','g'),$1)=$2
OR RIGHT(regexp_replace(COALESCE(jid,''),'\\D','','g'),$1)=$2
ORDER BY updated_at DESC
LIMIT 1
`,[adminPatchPhone.length,adminPatchPhone])).rows[0]
if(!user) throw new Error('[AdminPatch] jogador não encontrado para correção de inventário')
await db.query('BEGIN')
try{
await db.query(`
INSERT INTO inventories(jid,item_id,quantity)
VALUES($1,$2,$3)
ON CONFLICT(jid,item_id) DO UPDATE SET quantity=EXCLUDED.quantity
`,[user.jid,adminPatchItem,adminPatchQty])
await db.query(`
INSERT INTO trevo_settings(key,value,updated_at)
VALUES($1,$2::jsonb,EXTRACT(EPOCH FROM NOW())::BIGINT)
`,[markerKey,JSON.stringify({itemId:adminPatchItem,quantity:adminPatchQty,appliedAt:Date.now()})])
await db.query('COMMIT')
console.log('[AdminPatch] inventário corrigido:',adminPatchItem,'=',adminPatchQty)
}catch(err){
await db.query('ROLLBACK')
throw err
}
}
}
{
const markerKey='admin_material_grant:11987308687:2026-10-05'
const already=(await db.query('SELECT 1 FROM trevo_settings WHERE key=$1',[markerKey])).rowCount>0
if(!already){
const grantPhone='5511987308687'
const user=(await db.query(`
SELECT jid FROM users
WHERE RIGHT(regexp_replace(COALESCE(pn,''),'\\D','','g'),11)=RIGHT($1,11)
OR RIGHT(regexp_replace(COALESCE(jid,''),'\\D','','g'),11)=RIGHT($1,11)
ORDER BY updated_at DESC
LIMIT 1
`,[grantPhone])).rows[0]
if(!user) throw new Error('[AdminGrant] jogador 11987308687 não encontrado')
await db.query('BEGIN')
try{
await db.query(`
INSERT INTO inventories(jid,item_id,quantity) VALUES
($1,'olho_abissal',45),
($1,'nucleo_pedra',20)
ON CONFLICT(jid,item_id) DO UPDATE
SET quantity=inventories.quantity+EXCLUDED.quantity
`,[user.jid])
await db.query(`
INSERT INTO trevo_settings(key,value,updated_at)
VALUES($1,$2::jsonb,EXTRACT(EPOCH FROM NOW())::BIGINT)
`,[markerKey,JSON.stringify({olho_abissal:45,nucleo_pedra:20,appliedAt:Date.now()})])
await db.query('COMMIT')
console.log('[AdminGrant] materiais creditados: olho_abissal +45; nucleo_pedra +20')
}catch(err){
await db.query('ROLLBACK')
throw err
}
}
}
const summonPatchToken=String(process.env.ADMIN_SUMMON_PATCH_TOKEN||'').trim()
const summonPatchPhone=String(process.env.ADMIN_SUMMON_PATCH_PHONE||'').replace(/\D/g,'')
const summonPatchMaterial=String(process.env.ADMIN_SUMMON_PATCH_MATERIAL||'').trim()
const summonPatchSpecies=String(process.env.ADMIN_SUMMON_PATCH_SPECIES||'').trim()
if(summonPatchToken&&summonPatchPhone&&summonPatchMaterial&&summonPatchSpecies){
const appliedKey='admin_summon_patch:'+summonPatchToken
const applied=(await db.query('SELECT 1 FROM trevo_settings WHERE key=$1',[appliedKey])).rowCount>0
if(!applied){
const user=(await db.query(`
SELECT jid FROM users
WHERE RIGHT(regexp_replace(COALESCE(pn,''),'\\D','','g'),$1)=$2
OR RIGHT(regexp_replace(COALESCE(jid,''),'\\D','','g'),$1)=$2
ORDER BY updated_at DESC
LIMIT 1
`,[summonPatchPhone.length,summonPatchPhone])).rows[0]
if(!user) throw new Error('[AdminSummonPatch] jogador não encontrado')
const forcedKey='forced_summon:'+user.jid+':'+summonPatchMaterial
await db.query('BEGIN')
try{
await db.query(`
INSERT INTO trevo_settings(key,value,updated_at)
VALUES($1,$2::jsonb,EXTRACT(EPOCH FROM NOW())::BIGINT)
ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value,updated_at=EXCLUDED.updated_at
`,[forcedKey,JSON.stringify({species:summonPatchSpecies,token:summonPatchToken,createdAt:Date.now()})])
await db.query(`
INSERT INTO trevo_settings(key,value,updated_at)
VALUES($1,$2::jsonb,EXTRACT(EPOCH FROM NOW())::BIGINT)
`,[appliedKey,JSON.stringify({materialId:summonPatchMaterial,species:summonPatchSpecies,appliedAt:Date.now()})])
await db.query('COMMIT')
console.log('[AdminSummonPatch] garantia configurada:',summonPatchMaterial,'=>',summonPatchSpecies)
}catch(err){
await db.query('ROLLBACK')
throw err
}
}
}
await initCommunityPack()
await cleanupQuickFlows().catch(err=>console.error('[flow] limpeza inicial falhou',err?.message||err))
await initGames()
// A mineração habilitada precisa das estruturas do Raidlote para verificar conflito.
if(raidLoteV1Enabled||miningRuntimeEnabled())await initRaidLoteStore(db)
if(miningRuntimeEnabled())await initMiningStore(db)
if(classesOnlyRebootEnabled())await seedEclipseItems(db)
// Correção idempotente de 30/10: apenas o pet do leilão antigo, sem mexer em dinheiro.
{
  const {removeKaiqueGuaxinimId77}=await import('./auction-kaique-pet-only-20261030.js')
  const result=await removeKaiqueGuaxinimId77({apply:true})
  console.log('[AUCTION KAIQUE PET 30/10]',JSON.stringify(result))
}
const bossCompensation=await compensateFrozenWeeklyBoss20261009().catch(err=>({status:'error',reason:String(err?.message||err)}))
console.log('[Boss Compensation] resultado',JSON.stringify(bossCompensation))
const shareCorrection=await rectifyFrozenWeeklyBossShare20261009()
.catch(err=>({status:'error',reason:String(err?.message||err)}))
console.log('[Boss Share Correction] resultado',JSON.stringify(shareCorrection))
if(Date.now()<Date.parse('2026-10-10T23:59:00-03:00')){
try{
const boss=(await db.query(
"SELECT state FROM trevo_games WHERE chat_jid='__alpha_global_weekly_boss__' AND game_type='boss'"
)).rows[0]?.state
if(boss?.weekendKey==='2026-10-09'){
const entries=Object.entries(boss.participants||{})
const audit=[]
for(const [jid,p] of entries){
const st=(await db.query('SELECT atk,def,hp,max_hp,class_id,class_applied,weapon_id,armor_id FROM stats WHERE jid=$1',[jid])).rows[0]
const claim=(await db.query('SELECT updated_at FROM trevo_settings WHERE key=$1',['weekly_boss_group:2026-10-09:'+jid])).rows[0]
const run=(await db.query('SELECT status,last_attack_at,ends_at,use_pet FROM boss_auto_sessions WHERE jid=$1',[jid])).rows[0]
const attacks=Number(p.attacks||0),estimated=Number(p.recoveredDamage||0),real=Number(p.damage||0)-estimated
audit.push({name:p.name,attacks,realDamage:real,creditedEstimated:estimated,
avgRealDamage:attacks?Math.round(100*real/attacks)/100:0,
atk:st?.atk,def:st?.def,hp:st?.hp,maxHp:st?.max_hp,classId:st?.class_id,
claimAt:claim?.updated_at?new Date(Number(claim.updated_at)*1000).toISOString():null,
lastHit:p.lastAttackAt?new Date(Number(p.lastAttackAt)).toISOString():null,
auto:run?.status||'absent',autoLast:run?.last_attack_at?new Date(Number(run.last_attack_at)).toISOString():null})
}
console.log('[Boss Fairness Audit]',JSON.stringify({capturedAt:new Date().toISOString(),
hp:boss.hp,maxHp:boss.maxHp,startedAt:boss.startedAt,players:audit}))
}
}catch(err){console.warn('[Boss Fairness Audit] unavailable',err?.message||err)}
}
await initProgression()
await initLoans()
startLoanCollector()
{
 const {natalRuntimeEnabled,reconcileNatalBalances,reconcileNatalMiningDays}=await import('./natal-alpha.js')
 if(natalRuntimeEnabled()){
  const result=await reconcileNatalBalances(db)
  console.log('[Natal] revisão diária v3',result)
   const mining=await reconcileNatalMiningDays(db)
   console.log('[Natal] mineração por dia v4',mining)
 }
}
if(process.env.ALPHA_RESTORE_20261019==='yes') {
const {restoreTemporaryPlayers20261019}=await import('./temporary-recovery-20261019.js')
await restoreTemporaryPlayers20261019()
}
if(temporaryRecoveryMode && process.env.ALPHA_INVENTORY_RECOVERY_20261019==='yes') {
const {restoreLostInventories20261019}=await import('./inventory-recovery-20261019.js')
await restoreLostInventories20261019()
}
try{
const audited=[
{label:'João Pedro (campeão)',key:'elmo_soberano_golem',jid:'5511987308687@s.whatsapp.net'},
{label:'Augusto (3º)',key:'armadura_titan',jid:'5511982964423@s.whatsapp.net'}
]
for(const entry of audited){
const check=await db.query(`
SELECT COALESCE(inv.quantity,0)::int AS quantity,
it.name,it.category,it.rarity,
COALESCE(st.helmet_id=it.id OR st.armor_id=it.id,FALSE) AS equipped
FROM items it
LEFT JOIN inventories inv ON inv.item_id=it.id AND inv.jid=$1
LEFT JOIN stats st ON st.jid=$1
WHERE it.id=$2
`,[entry.jid,entry.key])
console.log('[Superboss Prize Audit]',JSON.stringify({
player:entry.label,itemId:entry.key,record:check.rows[0]||null
}))
}
}catch(err){console.error('[Superboss Prize Audit] consulta falhou',err?.message||err)}
try{
const offender='5511948523167@s.whatsapp.net'
const [sessionR,bossR,healthR]=await Promise.all([
db.query("SELECT status,chat_jid,updated_at FROM boss_auto_sessions WHERE jid=$1",[offender]),
db.query("SELECT state FROM trevo_games WHERE chat_jid='__alpha_global_weekly_boss__' AND game_type='boss'"),
db.query('SELECT hp FROM stats WHERE jid=$1',[offender])
])
const session=sessionR.rows[0], boss=bossR.rows[0]?.state
const player=boss?.participants?.[offender]
const stoppedAt=Number(session?.updated_at||0)*1000
const expectedStop=Date.parse('2026-10-09T09:51:42-03:00')
const hitAt=Number(player?.lastAttackAt||0)
if(session?.status==='stopped'&&session.chat_jid?.endsWith('@g.us')
&&boss?.mode==='weekly'&&Number(boss.hp)>0
&&Number(healthR.rows[0]?.hp||0)<=0
&&Math.abs(stoppedAt-expectedStop)<90000
&&Math.abs(hitAt-Date.parse('2026-10-09T09:51:39-03:00'))<90000){
const rescue=await tryBossAutomaticRescue(offender)
if(rescue.ok){
const recovered=await db.query(`
UPDATE boss_auto_sessions SET status='active',
last_attack_at=$3,updated_at=EXTRACT(EPOCH FROM NOW())::BIGINT
WHERE jid=$1 AND status='stopped' AND updated_at=$2 RETURNING jid
`,[offender,session.updated_at,hitAt])
if(recovered.rowCount) console.log('[Boss Auto Heal] sessão interrompida indevidamente reativada; sem compensação de dano')
}
}
}catch(err){console.error('[Boss Auto Heal] reativação pontual falhou',err?.message||err)}
const raidCompensationOneOffId='raid-disconnect-comp-2026-10-04-v2'
const existingRaidComp=(await db.query("SELECT value FROM trevo_settings WHERE key='raid_compensation_event'")).rows[0]?.value||{}
if(String(existingRaidComp.oneOffId||'')!==raidCompensationOneOffId){
const startsAt=Date.now()
const endsAt=startsAt+10*60*1000
await db.query(`
INSERT INTO trevo_settings(key,value,updated_at)
VALUES('raid_compensation_event',$1::jsonb,EXTRACT(EPOCH FROM NOW())::BIGINT)
ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value,updated_at=EXCLUDED.updated_at
`,[JSON.stringify({
oneOffId:raidCompensationOneOffId,
startsAt,
endsAt,
eventLabel:'COMPENSAÇÃO POR DESCONEXÕES',
xpMultiplier:1.5,
petXpMultiplier:1.5,
gearBonus:.015,
materialMultiplier:3
})])
console.log('[Eventos] compensação de Raid ativada por 10 minutos completos')
}
const petCareStartsAt=Date.parse('2026-10-04T20:00:00-03:00')
const petCareEndsAt=Date.parse('2026-10-04T20:30:00-03:00')
if(Date.now()<petCareEndsAt){
await db.query(`
INSERT INTO trevo_settings(key,value,updated_at)
VALUES('pet_care_event',$1::jsonb,EXTRACT(EPOCH FROM NOW())::BIGINT)
ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value,updated_at=EXCLUDED.updated_at
`,[JSON.stringify({
oneOffId:'pet-care-2026-10-04-2000',
eventLabel:'CUIDANDO DOS PETS',
startsAt:petCareStartsAt,
endsAt:petCareEndsAt,
multiplier:2
})])
}
const scheduledEventsId='alpha-events-2026-10-03-v3'
const rewardStartsAt=1791072000000 // 03/10 21:00 BRT
const rewardEndsAt=1791075000000   // 03/10 21:50 BRT (+20 min compensação)
const luckyStartsAt=1791073800000  // 03/10 21:30 BRT
const luckyEndsAt=1791074400000    // 03/10 21:40 BRT
if(Date.now()<luckyEndsAt){
const existingReward=(await db.query("SELECT value FROM trevo_settings WHERE key='double_reward_event'")).rows[0]?.value||{}
if(String(existingReward.scheduleId||'')!==scheduledEventsId){
await db.query(
`INSERT INTO trevo_settings(key,value,updated_at)
VALUES('double_reward_event',$1::jsonb,EXTRACT(EPOCH FROM NOW())::BIGINT)
ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value,updated_at=EXCLUDED.updated_at`,
[JSON.stringify({
scheduleId:scheduledEventsId,
active:false,
startsAt:rewardStartsAt,
startedAt:rewardStartsAt,
endsAt:rewardEndsAt,
moneyMultiplier:2,
xpMultiplier:2,
activatedBy:'scheduled:2026-10-03'
})]
)
console.log('[Eventos] 2x agendado para 03/10 21:00–21:50 BRT (compensação +20 min)')
}
const existingLucky=(await db.query("SELECT value FROM trevo_settings WHERE key='lucky_box_event'")).rows[0]?.value||{}
if(String(existingLucky.scheduleId||'')!==scheduledEventsId){
await db.query(
`INSERT INTO trevo_settings(key,value,updated_at)
VALUES('lucky_box_event',$1::jsonb,EXTRACT(EPOCH FROM NOW())::BIGINT)
ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value,updated_at=EXCLUDED.updated_at`,
[JSON.stringify({
scheduleId:scheduledEventsId,
active:false,
startsAt:luckyStartsAt,
endsAt:luckyEndsAt,
multiplier:2,
activatedBy:'scheduled:2026-10-03'
})]
)
console.log('[Eventos] Double Lucky agendado para 03/10 21:30–21:40 BRT')
}
}
const { state, saveCreds }=await useNeonAuthState(sessionId)
// Baileys 6.7.24 entrega account + me no pareamento, mas pode manter
// creds.registered=false. Pareamento exige conta validada e identidade;
// /ready exige ainda o socket confirmado pelo servidor.
const hasPairedAuth=()=>Boolean(state.creds.account&&state.creds.me?.id)
trevoHealth.authRegistered=hasPairedAuth()
// Consultar a versão publicada pelo próprio WhatsApp, preservando a versão
// de fallback do Baileys se a consulta oficial estiver indisponível.
const liveWaVersion=await fetchLatestWaWebVersion({timeout:8000})
const validWaVersion=v=>Array.isArray(v)&&v.length===3&&v.every(n=>Number.isSafeInteger(n)&&n>0)
const waVersionResult=liveWaVersion.isLatest&&validWaVersion(liveWaVersion.version)
 ? liveWaVersion : await fetchLatestBaileysVersion({timeout:8000})
const {version}=waVersionResult
console.log('[WhatsApp] versão Web',version.join('.'),'fonte',waVersionResult===liveWaVersion?'whatsapp-web':'baileys-fallback')
const groupMetadataCache=createTtlCache({ttlMs:5*60*1000,maxEntries:128})
const whatsappMediaCache=new NodeCache({stdTTL:3600,checkperiod:600,useClones:false,maxKeys:2048})
const outboundRetryStore=createOutboundRetryStore()
const durableOutboundRetry=createDurableOutboundRetry({
  db,memory:outboundRetryStore,
  log:(action,code)=>console.warn('[WhatsApp Retry] durable '+action,code)
})
try{await durableOutboundRetry.init()}
catch(err){console.error('[WhatsApp Retry] banco de reenvio indisponível; cache local mantido',err?.code||'init_failed')}
const msgRetryCounterCache=new NodeCache({stdTTL:3600,checkperiod:600,useClones:false})
const groupRetryStormGuard=createGroupRetryStormGuard()
let loadGroupMetadata
let tempOwnerDmRepairStarted=false
const sock=makeWASocket({
version,
auth:{
creds:state.creds,
keys:makeCacheableSignalKeyStore(state.keys,logger.child({level:'silent'}))
},
logger:logger.child({level:'silent'}),
browser:Browsers.ubuntu('Chrome'),
printQRInTerminal:!pairingNumber,
markOnlineOnConnect:false,
syncFullHistory:false,
// RPG nao depende de historico; preservar Signal, notificacoes e mensagens novas.
shouldSyncHistoryMessage:()=>false,
cachedGroupMetadata:jid=>groupMetadataCache.get(jid,()=>loadGroupMetadata(jid)),
mediaCache:whatsappMediaCache,
// Baileys usa o conteúdo ORIGINAL para refazer a criptografia quando o
// destinatário recebe "Aguardando mensagem". Nunca retornar texto vazio.
getMessage:async key=>{
  const limit=groupRetryStormGuard.inspect(key)
  if(!limit.allowed){
    // Mensagens antigas de grupo nao podem ocupar indefinidamente o Signal.
    // Preserva retries iniciais e nao limita chats privados.
    if(limit.blockedCount===1||limit.blockedCount%100===0)
      console.warn('[WhatsApp Retry] storm guard',JSON.stringify({reason:limit.reason,blocked:limit.blockedCount}))
    return undefined
  }
  const recovered=await lookupOutboundWithGrace(k=>durableOutboundRetry.lookup(k),key)
  // Diagnostico agregado; nunca imprimir mensagens, IDs, tickets ou codigos.
  console.warn('[WhatsApp Retry] lookup',JSON.stringify({
    found:Boolean(recovered.message),
    source:recovered.source,
    channel:String(key?.remoteJid||'').endsWith('@lid')?'lid':
      String(key?.remoteJid||'').endsWith('@g.us')?'group':'phone'
  }))
  return recovered.message
},
msgRetryCounterCache,
connectTimeoutMs:60000,
defaultQueryTimeoutMs:60000,
keepAliveIntervalMs:25000,
retryRequestDelayMs:500,
fireInitQueries:true,
emitOwnEvents:true,
generateHighQualityLinkPreview:false,
enableAutoSessionRecreation:true,
transactionOpts:{
maxCommitRetries:3,
delayBetweenTriesMs:500
}
})
// O runner V1 so nasce com flag explicita; desativado por padrao.
if(raidLoteV1Enabled){
  const raidLoteWorker=createRaidLoteWorker({
    db,startRaid,raidRound,getCatalog:getRaidCatalog,
    // Relatorios privados saem pela fila persistente, gravada na mesma
    // transacao da recompensa. Nao tentar enviar durante o settle: se a
    // conexao cair, o recibo deve continuar pendente no banco.
    onError:(jobId,error)=>console.error('[RAIDLOTE V1]',jobId,error?.message||error)
  })
  raidLoteWorker.start({enabled:true,intervalMs:8000})
  const raidLoteNoticeWorker=createRaidLoteNoticeWorker({
    db,
    sendMessage:async(jid,text)=>sock.sendMessage(jid,{text}),
    isConnected:()=>trevoHealth.whatsapp==='open'
  })
  raidLoteNoticeWorker.start({intervalMs:8000})
}
// A criptografia Signal dos grupos usa chaves mutáveis compartilhadas.
// Serializar TODO envio por grupo (inclusive eventos automáticos) impede
// disputas de sender-key que produzem mensagens impossíveis de ler.
const sendWithoutQueue=sock.sendMessage.bind(sock)
const privateLidRouter=createVerifiedPrivateLidRouter({
  db,log:(step,code)=>console.warn('[WhatsApp Private Route]',step,code)
})
const scheduleOutbound=createBoundedOutboundScheduler({
  maxConcurrentPerChat:1,
  onTiming:({queueMs,transportMs,kind})=>{
    if(queueMs>=350||transportMs>=1250)
      console.warn('[OutboundLatency]',JSON.stringify({queueMs,transportMs,kind}))
  }
})
sock.sendMessage=(chat,content,options)=>scheduleOutbound(chat,options,async()=>{
  // Piloto para diagnosticar sessões PN x LID: só para o telefone autorizado
  // em trevo_settings e validado contra o mapeamento WhatsApp verificado.
  // Outras conversas e todos os grupos seguem rota original, sem exceções.
  const route=typeof content?.text==='string'
    ?await privateLidRouter.resolve(chat)
    :{chat,mode:'unchanged'}
  const sent=await sendWithoutQueue(route.chat,content,options)
  if(route.mode==='verified-lid')
    console.warn('[WhatsApp Private Route] verified-lid sent')
  await durableOutboundRetry.remember(sent,{chat:route.chat,content})
  return sent
},content?.text?'text':'other')
const privateQrState=globalThis.__alphaPairingQr||(globalThis.__alphaPairingQr={value:null,updatedAt:0})
if(!state.creds.registered){
sock.ev.on('connection.update',update=>{
if(!update?.qr)return
privateQrState.value=update.qr
privateQrState.updatedAt=Date.now()
console.log('[WhatsApp] QR de pareamento pronto na página privada')
})
}
const datedEventStops=[]
loadGroupMetadata=sock.groupMetadata.bind(sock)
sock.groupMetadata=jid=>groupMetadataCache.get(jid,()=>loadGroupMetadata(jid))
sock.ev.on('groups.update',updates=>{
for(const update of updates||[])groupMetadataCache.delete(update.id)
})
sock.ev.on('group-participants.update',event=>groupMetadataCache.delete(event.id))
sock.ws?.on?.('open',()=>trackBandwidthStream('whatsapp',sock.ws?.socket?._socket))
let whatsappDeafRecoveryTriggered=false
trevoHealth.pendingNotificationsReceived=false
trevoHealth.offlinePreviewCount=0
trevoHealth.offlineCompletionCount=0
const offlineRecovery=createWhatsAppOfflineRecovery({
  socket:sock,
  isOpen:()=>trevoHealth.whatsapp==='open',
  onAction:(action,count)=>{
    if(action==='flush'||action==='flush-complete'){
      trevoHealth.forceFlushCount=Number(trevoHealth.forceFlushCount||0)+1
      console.warn('[WhatsApp Sync]',action==='flush-complete'?'buffer liberado apos fim do lote offline':'buffer local liberado por timeout seguro')
    }else if(action==='batch'){
      trevoHealth.offlineBatchRetryCount=Number(count)||0
      if(count<=2||count%10===0)console.warn('[WhatsApp Sync] lote offline solicitado',count)
    }else if(action==='cap'){
      console.error('[WhatsApp Sync] fila offline nao encerrou apos limite de pedidos; reinicio controlado sem apagar auth',count)
      setTimeout(()=>process.exit(1),1000).unref?.()
    }else console.warn('[WhatsApp Sync] recuperacao indisponivel',action)
  }
})
sock.ws?.on?.('CB:ib,,offline_preview',node=>{
trevoHealth.offlinePreviewCount++
trevoHealth.lastOfflinePreviewAt=Date.now()
const child=Array.isArray(node?.content)?node.content.find(x=>x?.tag==='offline_preview'):null
const advertised=Number(child?.attrs?.count??node?.attrs?.count)
const pendingCount=Number.isSafeInteger(advertised)&&advertised>0?advertised:null
offlineRecovery.onPreview(pendingCount)
console.warn('[WhatsApp Sync] preview offline recebido',JSON.stringify({pendingCount,batchLimit:offlineRecovery.snapshot().batchLimit}))
})
sock.ws?.on?.('CB:ib,,offline',()=>{
trevoHealth.offlineCompletionCount++
offlineRecovery.onComplete()
console.warn('[WhatsApp Sync] lote offline encerrado pelo servidor')
})
sock.ev.on('connection.update',update=>{
if(update.receivedPendingNotifications!==undefined){
trevoHealth.pendingNotificationsReceived=Boolean(update.receivedPendingNotifications)
if(trevoHealth.pendingNotificationsReceived)offlineRecovery.onComplete()
console.log('[WhatsApp Sync] notificações pendentes sincronizadas:',trevoHealth.pendingNotificationsReceived)
}
})
// Alguns servidores enviam offline="0": nunca tratar esse valor como offline.
// O patch de postinstall reforça essa regra dentro do Baileys 6.7.24.
for(const eventName of ['CB:message','CB:notification','CB:receipt']){
sock.ws?.prependListener?.(eventName,node=>{
if(node?.attrs?.offline==='0'){
delete node.attrs.offline
trevoHealth.offlineZeroCorrected=Number(trevoHealth.offlineZeroCorrected||0)+1
}
})
}
sock.ws?.on?.('CB:receipt',node=>{
  if(String(node?.attrs?.type||'')==='retry')
    console.warn('[WhatsApp Retry] retry receipt received')
})
sock.ws?.on?.('CB:message',()=>{
trevoHealth.lastRawMessageAt=Date.now()
trevoHealth.rawMessagesSeen=Number(trevoHealth.rawMessagesSeen||0)+1
})
const deafWatchdog=setInterval(()=>{
if(whatsappDeafRecoveryTriggered || trevoHealth.whatsapp!=='open')return
const lastHandled=Math.max(Number(trevoHealth.lastUpsertAt||0),Number(trevoHealth.lastOpen||0))
const unhandled=Number(trevoHealth.rawMessagesSeen||0)-Number(trevoHealth.rawMessagesAtLastUpsert||0)
if(Date.now()-lastHandled>5*60*1000 && unhandled>=20){
whatsappDeafRecoveryTriggered=true
console.error('[WhatsApp] recuperação de sessão surda: pacotes recebidos sem messages.upsert',{
unhandledPackets:unhandled,lastProcessedAt:lastHandled
})
process.exit(1)
}
},60*1000)
deafWatchdog.unref?.()
sock.ev.on('creds.update',update=>{
  trevoHealth.authRegistered=hasPairedAuth()||Boolean(update?.account&&update?.me?.id)
  void saveCreds().catch(err=>console.error('[WhatsApp] falha ao persistir credenciais',err?.message||err))
})
const botGroupIntroKey=chat=>'bot_group_intro:'+chat
const botGroupIntroSentCache=new Map()
const BOT_GROUP_INTRO_CACHE_MS=2*60*1000
const botGroupIntroText=groupName=>`😈🤖 *OLÁ, BETAS!*
Eu sou o *Alpha Bot* — cheguei no *${groupName||'grupo'}* para transformar conversa em jogo.
⚔️ Monte seu personagem, evolua atributos e equipamentos
🐾 Adote pets e forme seu time
👹 Enfrente Bosses e Raids com a galera
💰 Trabalhe, faça Uber/iFood, abra negócios e aumente seu patrimônio
🎮 Jogue minigames, duelos e eventos com seus amigos
🚀 *Pra começar agora:*
*!perfil* — cria/mostra seu perfil
*!rpg* — abre o RPG
*!pet* — conhece os pets
*!raid* — vê as Raids
*!minigames* — jogos rápidos
*!comandos* — lista completa
🧪 Testem o RPG, chamem os amigos e tentem descobrir quem realmente é Alpha aqui.
_Boa sorte, Betas. Vocês vão precisar._ 😎`
async function getBotGroupIntroState(chat){
const cachedUntil=botGroupIntroSentCache.get(chat)||0
if(cachedUntil>Date.now())return {sent:true}
const row=(await db.query('SELECT value FROM trevo_settings WHERE key=$1',[botGroupIntroKey(chat)])).rows[0]
const state=row?.value||{}
if(state.sent){
  if(botGroupIntroSentCache.size>500)botGroupIntroSentCache.clear()
  botGroupIntroSentCache.set(chat,Date.now()+BOT_GROUP_INTRO_CACHE_MS)
}
return state
}
async function setBotGroupIntroState(chat,value){
await db.query(
`INSERT INTO trevo_settings(key,value,updated_at)
VALUES($1,$2::jsonb,EXTRACT(EPOCH FROM NOW())::BIGINT)
ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value,updated_at=EXCLUDED.updated_at`,
[botGroupIntroKey(chat),JSON.stringify(value)]
)
if(value?.sent)botGroupIntroSentCache.set(chat,Date.now()+BOT_GROUP_INTRO_CACHE_MS)
else botGroupIntroSentCache.delete(chat)
}
async function sendBotGroupIntro(chat,{force=false,reason='participant-add'}={}){
if(temporaryRecoveryMode)return false
if(!chat?.endsWith('@g.us')) return false
const current=await getBotGroupIntroState(chat)
if(!force && current?.sent) return false
const meta=await sock.groupMetadata(chat).catch(()=>null)
if(!meta) return false
try{
await sock.sendMessage(chat,{text:botGroupIntroText(meta.subject||'grupo')})
await setBotGroupIntroState(chat,{sent:true,sentAt:Date.now(),reason})
return true
}catch(err){
console.error('[boas-vindas-bot]',reason,chat,err?.message||err)
return false
}
}
globalThis.__alphaWebGroupLog=async(chat,text,mentions=[])=>{
if(!chat?.endsWith('@g.us') || !text || trevoHealth.whatsapp!=='open') return false
try{
await sock.sendMessage(chat,{text,mentions:Array.isArray(mentions)?mentions:[]})
return true
}catch(err){
console.error('[Web Activity] falha ao publicar no grupo',chat,err?.message||err)
return false
}
}
raidAutoReply=async(chat,text)=>{
if(!text || trevoHealth.whatsapp!=='open') return false
try{
await sock.sendMessage(chat,{text})
return true
}catch(err){
console.error('[Raid Auto] falha ao publicar aviso; combate continua',chat,err?.message||err)
return false
}
}
globalThis.__alphaStartRaidRun=async(chat,level)=>{
if(!chat?.endsWith('@g.us')) return false
return runRaidCombat(chat,Number(level),text=>raidAutoReply?raidAutoReply(chat,text):false)
}
// One WhatsApp process consumes durable Web notifications and Raid start jobs.
// The Web API never opens another WhatsApp session.
void startWebActionConsumer(db,{
  sendMessage:(chat,text,mentions)=>globalThis.__alphaWebGroupLog(chat,text,mentions),
  startRaidRun:(chat,level)=>globalThis.__alphaStartRaidRun(chat,level),
  isConnected:()=>trevoHealth.whatsapp==='open'
}).then(()=>console.info('[Web Relay] consumer ativo')).catch(err=>console.error('[Web Relay] inicialização falhou',err?.message||err))
void ensureActiveRaidRuns()
void flushRaidFinalNotices()
bossAutoReply=(chat,text)=>sock.sendMessage(chat,{text})
if(!bossAutoWatchdog){
bossAutoWatchdog=setInterval(()=>{
if(neonEcoMode && bossSessions.size===0)return
void ensureActiveBossRuns((chat,text)=>bossAutoReply?.(chat,text))
},20000)
bossAutoWatchdog.unref?.()
}
setTimeout(()=>{void ensureActiveBossRuns((chat,text)=>bossAutoReply?.(chat,text))},1500).unref?.()
if(!raidAutoWatchdog){
raidAutoWatchdog=setInterval(()=>{
if(neonEcoMode && raidRuns.size===0 && raidAutoRetryAt.size===0)return
void ensureActiveRaidRuns()
},4000)
// Mesmo no modo Eco, a fila final precisa ser consultada apos reconexoes.
setInterval(()=>{void flushRaidFinalNotices()},neonEcoMode?60000:20000).unref?.()
raidAutoWatchdog.unref?.()
}
function formatEventNotice(text){
return String(text??'').replace(/\\r\\n/g,'\n').replace(/\\n/g,'\n')
}
const knownScheduledNotices=new Set()
async function sendScheduledGroupNotice(chat,key,text){
const settingKey='scheduled_notice:'+key+':'+chat
if(knownScheduledNotices.has(settingKey))return
const inserted=await db.query(
"INSERT INTO trevo_settings(key,value,updated_at) VALUES($1,$2::jsonb,EXTRACT(EPOCH FROM NOW())::BIGINT) ON CONFLICT(key) DO NOTHING RETURNING key",
[settingKey,JSON.stringify({sentAt:Date.now()})]
)
if(knownScheduledNotices.size>=2048)knownScheduledNotices.delete(knownScheduledNotices.values().next().value)
knownScheduledNotices.add(settingKey)
if(inserted.rowCount) await sock.sendMessage(chat,{text:formatEventNotice(text)}).catch(err=>console.error('[Eventos] aviso',chat,err?.message||err))
}

// O pagamento ja ocorreu transacionalmente em games.js. Aqui apenas enviamos
// o resultado. Erros permanentes de grupo nao devem ser repetidos indefinidamente.
let completedWeeklyBossNoticeBusy=false
async function announceCompletedWeeklyBoss(){
  if(trevoHealth.whatsapp!=='open'||completedWeeklyBossNoticeBusy)return
  completedWeeklyBossNoticeBusy=true
  try{
    const state=(await db.query(
      "SELECT state FROM trevo_games WHERE chat_jid='__alpha_global_weekly_boss__' AND game_type='boss'"
    )).rows[0]?.state
    if(state?.mode!=='completed'||!state.weeklyCompleted||!state.weekendKey)return
    const archived=isUnarchivedWeeklyBoss20261030(state)
    if(archived){
      if(Date.now()>Date.parse('2026-11-02T12:37:32-03:00'))return
    }else{
      // Nao anunciar resultados de eventos encerrados ha dias.
      if(!Array.isArray(state.result?.rewards)||!state.result.rewards.length||
         !bossFinalNoticeIsRecent(state.completedAt))return
    }
    const notices=archived
      ?await loadBossArchive20261030(db,state)
      :weeklyBossResultMessages(state)
    if(!notices.length)return
    const groups=await activeEventGroups()
    for(const group of groups){
      for(let i=0;i<notices.length;i++){
        const key='boss_final_result:weekly:'+state.weekendKey+':'+group.chat_jid+':'+(i+1)
        const now=Date.now()
        const claimed=await db.query(`
          INSERT INTO trevo_settings(key,value,updated_at)
          VALUES($1,$2::jsonb,EXTRACT(EPOCH FROM NOW())::BIGINT)
          ON CONFLICT(key) DO UPDATE SET
            value=jsonb_build_object('status','sending','claimedAt',$3::bigint,
              'attempts',COALESCE((trevo_settings.value->>'attempts')::int,1)+1),
            updated_at=EXTRACT(EPOCH FROM NOW())::BIGINT
          WHERE COALESCE((trevo_settings.value->>'attempts')::int,1)<$4::int
            AND (
              (trevo_settings.value->>'status'='retry'
                AND COALESCE((trevo_settings.value->>'nextRetryAt')::bigint,0)<=$3::bigint)
              OR
              (trevo_settings.value->>'status'='sending'
                AND COALESCE((trevo_settings.value->>'claimedAt')::bigint,0)<$5::bigint)
            )
          RETURNING (value->>'attempts')::int AS attempts
        `,[key,JSON.stringify({status:'sending',claimedAt:now,attempts:1}),
          now,BOSS_FINAL_NOTICE_MAX_ATTEMPTS,now-60000])
        if(!claimed.rowCount)continue
        const attempts=Number(claimed.rows[0]?.attempts||1)
        try{
          await sock.sendMessage(group.chat_jid,{text:notices[i]})
          await db.query(
            "UPDATE trevo_settings SET value=$2::jsonb,updated_at=EXTRACT(EPOCH FROM NOW())::BIGINT WHERE key=$1",
            [key,JSON.stringify({status:'sent',sentAt:Date.now(),
              attempts,weekendKey:state.weekendKey})]
          )
          console.log('[Boss Final] resultado publicado',state.weekendKey,group.chat_jid,i+1)
        }catch(sendError){
          const failure=bossFinalNoticeFailureState(sendError,attempts)
          // Preservar o marcador: apagar aqui provoca um novo envio a cada 20s.
          await db.query(
            "UPDATE trevo_settings SET value=$2::jsonb,updated_at=EXTRACT(EPOCH FROM NOW())::BIGINT WHERE key=$1 AND value->>'status'='sending'",
            [key,JSON.stringify({...failure,weekendKey:state.weekendKey})]
          )
          if(failure.status==='undeliverable'||failure.status==='abandoned')
            console.warn('[Boss Final] aviso encerrado para grupo',group.chat_jid,
              failure.status,sendError?.message||String(sendError))
          else
            console.warn('[Boss Final] aviso temporariamente indisponivel; proxima tentativa agendada',
              group.chat_jid,attempts)
        }
      }
    }
  }catch(err){
    console.error('[Boss Final] falha ao publicar resultado',err?.message||err)
  }finally{completedWeeklyBossNoticeBusy=false}
}
announceCompletedWeeklyBossFromSession=announceCompletedWeeklyBoss

let eclipseResultBroadcastBusy=false
async function announceCompletedEclipse(){
if(trevoHealth.whatsapp!=='open'||eclipseResultBroadcastBusy) return
eclipseResultBroadcastBusy=true
try{
const row=(await db.query(
"SELECT state FROM trevo_games WHERE chat_jid='__alpha_global_boss_event__' AND game_type='boss_event'"
)).rows[0]
const state=row?.state
if(state?.mode!=='event_completed'||state?.eventId!=='eclipse'||Number(state.hp)!==0) return
const completedAt=Number(state.completedAt||0)
if(!completedAt||Date.now()-completedAt>24*60*60*1000) return
let rewardRows=Array.isArray(state.result?.rewards)?state.result.rewards:[]
const archival=!rewardRows.length
if(archival && String(state.scheduleKey)==='2026-10-09'){
const result=await db.query(`
SELECT t.to_jid AS jid,COALESCE(NULLIF(u.push_name,''),'Jogador') AS name,
t.amount AS cash
FROM transactions t LEFT JOIN users u ON u.jid=t.to_jid
WHERE t.note='boss_event_eclipse'
AND t.created_at BETWEEN $1 AND $2
ORDER BY t.amount DESC
`,[Math.floor(Date.parse('2026-10-09T19:00:00-03:00')/1000),
Math.floor(Date.parse('2026-10-09T20:00:00-03:00')/1000)])
rewardRows=result.rows.map((x,n)=>({...x,position:n+1}))
}
if(!rewardRows.length){console.warn('[Eclipse Result] evento concluido sem premiacoes auditaveis');return}
const fmtEclipse=n=>Math.round(Number(n)||0).toLocaleString('pt-BR')
const safeEclipse=n=>String(n||'Jogador').replace(/[\r\n*_~]/g,' ').slice(0,60)
const key='boss_eclipse_final_formatted_v2:'+String(state.scheduleKey||state.completedAt)
let message='🌘🏆 *IMPERADOR DO ECLIPSE DERROTADO!*\n\n'
+'👹 HP eliminado: *'+fmtEclipse(state.maxHp)+'*\n'
+'✅ *Resultado final e premiacao processados*\n\n'
+'🏅 *RANKING E RECOMPENSAS*\n'
for(const p of rewardRows){
const rank=Number(p.position||0)
message+='\n'+(rank===1?'🥇':rank===2?'🥈':rank===3?'🥉':String(rank)+'.')
+' *'+safeEclipse(p.name)+'* — 💰 R$ '+fmtEclipse(p.cash)
if(!archival){
message+=' • ✨ +'+fmtEclipse(p.exp)+' XP'
if(Number(p.damage||0)>0)message+='\n💥 '+fmtEclipse(p.damage)+' dano'
if(Array.isArray(p.drops)&&p.drops.length) message+='\n🎁 '+p.drops.map(d=>safeEclipse(d.name)).join(', ')
}else if(rank===1) message+='\n🎁 Caixa Epica garantida'
else if(rank===2||rank===3) message+='\n🎁 Caixa Rara garantida'
message+='\n'
}
message+=archival?'\n📣 Retificacao de formato do anuncio anterior. Nenhum premio adicional foi distribuido.\nℹ️ Valores confirmados no historico financeiro. O registro antigo nao preservou EXP detalhada nem sorteios da insignia. Nenhum premio foi redistribuido.':'\n✅ Premios acima ja creditados. Nenhuma entrega duplicada.'
const groups=(await listGroupLicenses(500)).filter(groupLicenseIsActive)
for(const group of groups){
const chat=group.chat_jid
if(!chat?.endsWith('@g.us')) continue
const marker='boss_result_notice:'+key+':'+chat
const sent=(await db.query('SELECT 1 FROM trevo_settings WHERE key=$1',[marker])).rowCount>0
if(sent) continue
try{
await sock.sendMessage(chat,{text:message})
await db.query(
"INSERT INTO trevo_settings(key,value,updated_at) VALUES($1,$2::jsonb,EXTRACT(EPOCH FROM NOW())::BIGINT) ON CONFLICT(key) DO NOTHING",
[marker,JSON.stringify({sentAt:Date.now(),eventId:state.eventId,completedAt})])
console.log('[Eclipse Result] resultado enviado ao grupo',chat)
}catch(err){console.error('[Eclipse Result] falha ao avisar',chat,err?.message||err)}
}
}catch(err){console.error('[Eclipse Result] falha de auditoria/anuncio',err?.stack||err)}
finally{eclipseResultBroadcastBusy=false}
}
let bossEventSchedulerBusy=false
let historicBossCleanupDone=false
async function runBossEventScheduler(){
if(trevoHealth.whatsapp!=='open'||bossEventSchedulerBusy) return
bossEventSchedulerBusy=true
try{
const historicalNoticesOpen=Date.now()<Date.parse('2026-10-10T00:00:00-03:00')
if(historicalNoticesOpen)await announceCompletedEclipse()
if(!historicalNoticesOpen&&!historicBossCleanupDone){
await encerrarRupturaEstelar('__alpha_global_boss_event__')
historicBossCleanupDone=true
}
const rupturaState=historicalNoticesOpen?(await db.query(
"SELECT state FROM trevo_games WHERE chat_jid='__alpha_global_boss_event__' AND game_type='boss_event'"
)).rows[0]?.state:null
const rupturaDefeated=rupturaState?.eventId==='ruptura_estelar' &&
rupturaState?.scheduleKey==='ruptura-estelar-2026-10-09' &&
rupturaState?.mode==='event_completed' && rupturaState?.outcome==='defeated' &&
Number(rupturaState?.hp)===0
const rupturaRanking=rupturaDefeated
? (rupturaState.rankings||[]).slice(0,3).map(p=>
(Number(p.position)===1?'🥇':Number(p.position)===2?'🥈':'🥉')+
' *'+String(p.name||'Jogador').replace(/[\r\n*_~]/g,' ').slice(0,60)+'* — '+
Number(p.damage||0).toLocaleString('pt-BR')+' dano').join('\n')
: ''
const groups=(await listGroupLicenses(500)).filter(groupLicenseIsActive)
const publicNotice=historicalNoticesOpen?(await db.query("SELECT value FROM trevo_settings WHERE key='admin_broadcast:economy_audit_20261008'")).rows[0]?.value?.message:null
const raidComp=(await db.query("SELECT value FROM trevo_settings WHERE key='raid_compensation_event'")).rows[0]?.value||{}
for(const lic of groups){
const chat=lic.chat_jid
if(!chat?.endsWith('@g.us')) continue
try{
if(rupturaDefeated){
await sendScheduledGroupNotice(chat,'ruptura-estelar-09-10-end',
'💥 *BOSS DE EVENTO DERROTADO!*\n\n'+
'👹 *Nharok, o Devorador de Mundos*\n'+
'❤️ *'+Number(rupturaState.maxHp||480000).toLocaleString('pt-BR')+
' HP eliminados!*\n\n🏆 *RANKING GLOBAL*\n'+
(rupturaRanking||'Resultado registrado.')+'\n\n'+
'🎁 🥇 20 Caixas Épicas • 🥈 5 • 🥉 3\n'+
'🏅 Insígnia Guardião da Ruptura para os três primeiros.\n'+
'✅ Recompensas já processadas; este aviso não concede prêmios adicionais.')
}
if(publicNotice) await sendScheduledGroupNotice(chat,'economy-audit-20261008',String(publicNotice))
const now=Date.now()
if(now>=Date.parse('2026-11-13T00:01:00-03:00')&&now<Date.parse('2026-11-15T00:00:00-03:00')){
 await sendScheduledGroupNotice(chat,'golem-v2-forja5-20261113',
 '👹🏆 *SUPERBOSS SEMANAL — TESOURO ANCESTRAL!*\n\n'+
 '🎁 *PRÊMIOS EXCLUSIVOS JÁ FORJADOS ★★★★★ Lv.10*\n'+
 '🥇 1º lugar: escolhe Martelo, Armadura ou Elmo.\n'+
 '🥈 2º lugar: também escolhe um dos três.\n'+
 '💰 DINHEIRO EXTRA por contribuição:\n'+
 '🥇 R$ 12 milhões • 🥈 R$ 10 milhões\n'+
 '🥉 R$ 8 milhões • 4º R$ 6 milhões\n'+
 '5º R$ 5 milhões • demais R$ 3 milhões.\n'+
 '🎯 Mínimo: *10.000 de dano real* para os prêmios especiais.\n'+
 '✅ Se o Golem resistir até sábado 23:59, o ranking ainda recebe esses novos prêmios.\n'+
 '🔐 A escolha é individual por *!golempremio*, após a liquidação.\n'+
 '⚔️ *!atacar* para participar. Os prêmios antigos por vitória continuam.')
}
const weeklyStart=Date.parse('2026-10-09T00:01:00-03:00')
const weeklyEnd=Date.parse('2026-10-11T00:00:00-03:00')
if(now>=weeklyStart&&now<weeklyEnd){
const weekly=await startBoss(chat)
if(weekly?.mode==='weekly'){
await sendScheduledGroupNotice(chat,'weekly-golem-2026-10-09',
`🌍👹 *BOSS SEMANAL — GOLEM ANCESTRAL DO ALPHA!*
🕛 *INÍCIO: SEXTA 09/10 ÀS 00:01*
🏁 *FIM: SÁBADO 10/10 ÀS 23:59* (Brasília)
❤️ HP: *${Number(weekly.maxHp).toLocaleString('pt-BR')}*
⚔️ ATK: *${weekly.atk}*
🔥 Desafio de dois dias, com recompensas aprimoradas por colocação!\n💰 Bônus Top 1 a 5: R$ 650 mil / 450 mil / 300 mil / 200 mil / 125 mil.\n📦 Caixas Épicas garantidas: 12 / 9 / 7 / 5 / 3 (Top 1 a 5).
🎁 Top 5 com caixas épicas garantidas e chances de equipamentos lendários.\n👑 *PRÊMIO EXCLUSIVO TOP 1:* Elmo do Soberano Ancestral — *+85 DEF / +220 HP*!\n🪖 Novo slot de Elmo: prêmio garantido somente ao campeão do Boss semanal.
⚔️ Use *!boss* para participar. Boa caçada!`)
}
}
const rushStart=Date.parse('2026-10-04T10:30:00-03:00')
const rushEnd=Date.parse('2026-10-04T11:30:00-03:00')
const raidStart=Date.parse('2026-10-04T14:00:00-03:00')
const raidEnd=Date.parse('2026-10-04T15:30:00-03:00')
const siegeStart=Date.parse('2026-10-04T18:00:00-03:00')
const siegeEnd=Date.parse('2026-10-04T20:10:00-03:00')
const petCareStart=Date.parse('2026-10-04T20:00:00-03:00')
const petCareEnd=Date.parse('2026-10-04T20:30:00-03:00')
const luckyGamesStart=Date.parse('2026-10-06T07:30:00-03:00')
const luckyGamesEnd=Date.parse('2026-10-06T08:30:00-03:00')
if(now>=luckyGamesStart&&now<luckyGamesEnd){
await sendScheduledGroupNotice(chat,'lucky-games-3x-2026-10-06',
`🍀🎰 *LUCKY 3X ATIVO!*
⏰ *Até 08:30 de hoje*
🎰 Roleta/Cassino: *prêmios 3x*
🪙 Cara ou Coroa: *prêmios 3x*
⚖️ *As chances continuam exatamente as mesmas.*
O evento não aumenta a chance de ganhar — somente *triplica a recompensa quando você vence*.
👥 Apostas PvP ficam fora do bônus.
🔥 Aproveitem enquanto está valendo!`)
}
if(now<siegeEnd){
await sendScheduledGroupNotice(chat,'agenda-2026-10-04',
`📅 *EVENTOS DE HOJE — 04/10*
⚡ *10:30–11:30 — HORA DO CORRE*
💰 +50% em *!trabalhar*, *!uber* e *!ifood*
🚕 CLT Uber não recebe o bônus.
🔥 *14:00–15:30 — INVASÃO DAS RAIDS*
✨ +50% XP de jogador
🐾 +50% XP de pet
⚔️ Chance maior de equipamento
💰 Dinheiro continua normal.
👹 *18:00–20:00 — CERCO DO COLOSSO*
🤝 Boss coletivo de *170–200 mil HP*
🏆 Recompensas por colaboração
🛡️ Novas armaduras híbridas com HP/crítico.
⚔️ Preparem poções, pets e equipamentos.`)
}
if(now>=rushStart&&now<rushEnd) await sendScheduledGroupNotice(chat,'rush-start-2026-10-04',
`⚡ *HORA DO CORRE COMEÇOU!*
⏱️ Até *11:30*
💰 *+50%* em !trabalhar, !uber e !ifood
🚕 CLT Uber fica fora do bônus.
🏃 Quem jogar ativo ganha mais nesta hora.`)
if(now>=raidStart&&now<raidEnd) await sendScheduledGroupNotice(chat,'raid-start-2026-10-04',
`🔥 *INVASÃO DAS RAIDS COMEÇOU!*
⏱️ Até *15:30*
✨ +50% XP de jogador
🐾 +50% XP de pet
⚔️ Chance adicional de equipamento
💰 Recompensa em dinheiro continua normal.
🔑 Abram as Raids e montem o grupo.`)
if(Number(raidComp.startsAt||0)<=now && now<Number(raidComp.endsAt||0)){
const compRemaining=Math.max(1,Math.ceil((Number(raidComp.endsAt)-now)/60000))
await sendScheduledGroupNotice(chat,'raid-compensation-'+String(raidComp.oneOffId||raidComp.startsAt),
`🛠️ *COMPENSAÇÃO POR DESCONEXÕES ATIVA!*
⏱️ *10 minutos completos* de compensação.
🔥 Restam aproximadamente *${compRemaining} min*.
✨ +50% XP de jogador
🐾 +50% XP de pet
⚔️ Chance adicional de equipamento
🧩 Materiais de invocação da Raid continuam *3x*
💰 Dinheiro da Raid continua normal.`)
}
if(now>=siegeStart&&now<siegeEnd){
const siege=await autoStartSiegeBossEvent(chat)
if(siege?.spawned){
await sendScheduledGroupNotice(chat,'siege-start-2026-10-04',
`👹 *CERCO DO COLOSSO COMEÇOU!*
🗿 *${siege.name}*
❤️ HP: *${Number(siege.maxHp).toLocaleString('pt-BR')}*
⚔️ ATK: *${siege.atk}*
⏱️ O Cerco termina às *20:10*.
🏆 *DROPS ESPECIAIS*
🟢 Colete Vital — +18 DEF / +60 HP
🟣 Couraça do Predador — +38 DEF / +90 HP / +3% CRIT
🔴 Armadura do Colosso — +52 DEF / +140 HP / +4% CRIT
🥇 Top 1 garante a Armadura do Colosso.
🥈/🥉 têm chance da Couraça do Predador.
🤝 Participantes com dano relevante podem encontrar o Colete Vital.
⚔️ Usem *!boss* e depois *!atacar*.`)
}
}else if(now>=siegeEnd && now<siegeEnd+10*60*1000){
const siege=await autoStartSiegeBossEvent(chat)
if(siege?.stopped) await sendScheduledGroupNotice(chat,'siege-end-2026-10-04',
`🌘 *CERCO ENCERRADO*
O Colosso recuou às *20:10*.
Se ele não foi derrotado, o HP restante foi perdido. Até o próximo Cerco.`)
}
if(now<petCareStart){
await sendScheduledGroupNotice(chat,'pet-care-announcement-2026-10-04',
`⚡🐾 *EVENTO RELÂMPAGO HOJE — CUIDANDO DOS PETS*
⏰ *20:00 → 20:30*
✨ *2X XP SOMENTE PARA PETS*
Durante 30 minutos, XP de pet será dobrado em atividades relacionadas a eles:
🐾 treino, passeio e aventura
⚔️ duelo de pets
🧭 expedições concluídas
👹 Boss e ⚔️ Raid
💰 Dinheiro e XP do jogador continuam normais.
🔥 Aproveitem para evoluir o time pet.`)
}
if(now>=petCareStart&&now<petCareEnd){
await sendScheduledGroupNotice(chat,'pet-care-start-2026-10-04',
`🐾⚡ *CUIDANDO DOS PETS COMEÇOU!*
⏱️ Até *20:30*
✨ *2X XP DE PET* ativo.
🐾 Treine, passeie, aventure, duele e conclua expedições.
👹 XP de pet em Boss e ⚔️ Raid também recebe o bônus.
💰 Sem bônus de dinheiro.
⭐ Sem bônus de XP do jogador.
🔥 É meia hora só para evoluir os pets!`)
}else if(now>=petCareEnd && now<petCareEnd+10*60*1000){
await sendScheduledGroupNotice(chat,'pet-care-end-2026-10-04',
`🐾 *CUIDANDO DOS PETS ENCERRADO*
⏰ O evento terminou às *20:30*.
✨ O XP dos pets voltou ao normal.
Quem aproveitou a meia hora acelerou bem a evolução do time. 🐾`)
}
if(now<=Date.parse('2026-10-10T04:34:00-03:00'))await autoStartNightBossEvent(chat)
const horaRuptura=Date.parse('2026-10-09T20:00:00-03:00')
if(now>=horaRuptura-600000&&now<horaRuptura){
await sendScheduledGroupNotice(chat,'ruptura-estelar-09-10-preview',
'🌌 *RUPTURA ESTELAR ÀS 20H!*\n\n👹 Nharok, o Devorador de Mundos\n' +
'⚔️ Três fases e um ranking global.\n✨ 2x EXP de jogador • 🐾 1,5x EXP pet\n' +
'🥇 20 Caixas Épicas • 🥈 5 • 🥉 3\n' +
'🏅 Insígnia inédita: Guardião da Ruptura\n⏰ 20h–21h. Use !boss e !atacar!')
}
const ruptura=await iniciarRupturaEstelar(chat)
if(ruptura?.spawned||ruptura?.already){
await sendScheduledGroupNotice(chat,'ruptura-estelar-09-10-start',
'🌌 *A RUPTURA ESTELAR COMEÇOU!*\n\n👹 *Nharok, o Devorador de Mundos*\n' +
'❤️ HP GLOBAL: *'+Number(ruptura.maxHp).toLocaleString('pt-BR')+'*\n⚔️ ATK: *'+ruptura.atk+'*\n' +
'🌑 Fase 1: Invasão\n🔥 Fase 2: +15% ATK\n💀 Fase 3: +20% ATK, recebe +10% dano\n\n' +
'✨ 2x EXP • 🐾 1,5x EXP pet\n🥇 *20 CAIXAS ÉPICAS* • 🥈 5 • 🥉 3\n' +
'🏅 Top 3 garante *Insígnia Guardião da Ruptura*; demais: 15% com 10 ataques.\n' +
'🧭 Missões: 10 ataques, lutar em 2 fases e na fase 3.\n' +
'🌐 Ranking, HP e cooldown globais. Sem multiplicador de dinheiro.\n' +
'⏰ Até 21h; premiação do ranking garantida mesmo se não for derrotado.\n\n' +
'⚔️ Use *!boss* e *!atacar*.')
}
const fimRuptura=historicalNoticesOpen?await encerrarRupturaEstelar(chat):null
if(fimRuptura?.ended||(fimRuptura?.due&&fimRuptura?.alreadyEnded)){
const colocados=(fimRuptura.rankings||[]).slice(0,3).map(p=>
p.position+'º '+p.name+' — '+Number(p.damage).toLocaleString('pt-BR')+' dano').join('\n')
await sendScheduledGroupNotice(chat,'ruptura-estelar-09-10-end',
'🌌 *RUPTURA ESTELAR ENCERRADA!*\n\n🏆 *RANKING GLOBAL*\n'+
(colocados||'Sem participantes com dano.')+'\n\n' +
'🥇 20 Caixas Épicas • 🥈 5 • 🥉 3.\n🏅 Insígnias entregues conforme as regras.')
}
if(ruptura?.spawned||ruptura?.already) continue
const r=await autoStartBossEvent(chat)
if(r?.eventId==='ruptura_estelar') continue
if(!r?.spawned && !r?.already) continue
const universalBossNoticeKey='universal-boss-event-'+String(r.scheduleKey||r.eventId||r.startedAt||'active')
await sendScheduledGroupNotice(chat,universalBossNoticeKey,
`🌘 *BOSS UNIVERSAL DE EVENTO APARECEU!*
👹 *${r.name}*
❤️ HP GLOBAL: *${Number(r.maxHp).toLocaleString('pt-BR')}*
⚔️ ATK: *${r.atk}*
🌐 É *o mesmo Boss para todos os grupos* com Alpha Bot.
💥 Todo dano reduz o mesmo HP e entra no mesmo ranking.
🔒 O cooldown do jogador também é global: trocar de grupo não libera ataque extra.
✨ EXP elevada para jogador
🐾 EXP elevada para o pet
🎁 Top 3 recebe caixa garantida
🏅 Chance de *Insígnia do Eclipse — Evento Único*
⚔️ Usem *${prefix}boss* para ver o status e *${prefix}atacar* para lutar.`)
}catch(err){
console.error('[BossEvento] falha no grupo',chat,err?.message||err)
}
}
}catch(err){
console.error('[BossEvento] falha no agendamento',err?.message||err)
}finally{bossEventSchedulerBusy=false}
}
let bossProgressBroadcastRunning=false
let bossProgressLastCheckWindow=0
let bossProgressLastCheckAt=0
async function broadcastBossProgressEvery30Minutes(){
if(trevoHealth.whatsapp!=='open' || bossProgressBroadcastRunning) return
const now=Date.now()
if(neonEcoMode && bossSessions.size===0 && bossProgressKnownActiveUntil<=now)return
const slotMs=30*60*1000
const windowStart=Math.floor(now/slotMs)*slotMs
if(now-windowStart>4*60*1000) return
if(bossProgressLastCheckWindow===windowStart && now-bossProgressLastCheckAt<60000) return
bossProgressLastCheckWindow=windowStart
bossProgressLastCheckAt=now
bossProgressBroadcastRunning=true
try{
const {rows}=await db.query(`
SELECT chat_jid,game_type,state FROM trevo_games
WHERE (chat_jid='__alpha_global_weekly_boss__' AND game_type='boss')
OR (chat_jid='__alpha_global_boss_event__' AND game_type='boss_event')
`)
const weekly=rows.find(x=>x.chat_jid==='__alpha_global_weekly_boss__')?.state
const event=rows.find(x=>x.chat_jid==='__alpha_global_boss_event__')?.state
const vharzunActive=vharzunAvailable(event,now)
const eventActive=vharzunActive||Boolean(!classesOnlyRebootEnabled()&&event?.mode==='event'&&event.active!==false&&Number(event.hp)>0
&& (!event.endsAt||Number(event.endsAt)>now))
const weeklyActive=Boolean(weekly?.mode==='weekly'&&Number(weekly.hp)>0
&& Number(weekly.endsAt||0)>now)
const current=eventActive?event:(weeklyActive?weekly:null)
if(!current) return
if(vharzunActive&&!vharzunBulletinDue(current,windowStart,now))return
const maxHp=Number(current.maxHp||0)
const hp=Math.max(0,Number(current.hp||0))
if(!Number.isFinite(maxHp)||maxHp<=0||!Number.isFinite(hp)) return
const progress=Math.max(0,Math.min(1,(maxHp-hp)/maxHp))
const percent=(progress*100).toLocaleString('pt-BR',{maximumFractionDigits:1})
const barFilled=Math.max(0,Math.min(10,Math.round((hp/maxHp)*10)))
const healthBar='█'.repeat(barFilled)+'░'.repeat(10-barFilled)
const fmt=n=>Math.round(Number(n)||0).toLocaleString('pt-BR')
const safeName=n=>String(n||'Jogador').replace(/[\r\n\t*_~`]/g,' ').trim().slice(0,50)||'Jogador'
const recoveredAttacks=new Map()
if(current.mode==='weekly'&&String(current.weekendKey)==='2026-10-09'){
const repairRow=(await db.query(
"SELECT value FROM trevo_settings WHERE key='boss-auto-repair-20261009-all-participants-v4'"
)).rows[0]?.value
if(repairRow?.status==='applied'){
for(const item of repairRow.allocations||[]){
recoveredAttacks.set(String(item.jid),Math.max(0,Number(item.expectedTicks||0)))
}
}
}
const participants=Object.entries(current.participants||{})
.map(([jid,p])=>({
jid,name:safeName(p?.name),damage:Math.max(0,Number(p?.damage||0)),
realAttacks:Math.max(0,Number(p?.attacks||0)),
estimatedAttacks:recoveredAttacks.get(jid)||0
}))
.filter(p=>p.damage>0)
.sort((a,b)=>b.damage-a.damage)
const totalRegistered=participants.reduce((sum,p)=>sum+p.damage,0)
const ranking=participants.length?participants.slice(0,10).map((p,i)=>{
const medal=['🥇','🥈','🥉'][i]||(i+1)+'.'
const contribution=totalRegistered>0
?' ('+(p.damage/totalRegistered*100).toLocaleString('pt-BR',{maximumFractionDigits:1})+'%)'
:''
const estimated=p.estimatedAttacks>0
?' + ~'+fmt(p.estimatedAttacks)+' estimados pela falha'
:''
return medal+' *'+p.name+'* — '+fmt(p.damage)+' dano'+contribution+(vharzunActive&&p.damage>=VHARZUN.minDamage?' ✅':'')+
'\n   ⚔️ '+fmt(p.realAttacks)+' golpes registrados'+estimated
}).join('\n'):'_Ainda não há dano registrado._'
const extra=participants.length>10?'\n... e mais '+(participants.length-10)+' participantes.':''
const brTime=new Intl.DateTimeFormat('pt-BR',{
timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit',hourCycle:'h23'
}).format(new Date(windowStart))
const weeklyBoss=current.mode==='weekly'
const bossIdentity=weeklyBoss
?'semanal-'+String(current.weekendKey||current.startedAt||current.endsAt)
:'evento-'+String(current.scheduleKey||current.eventId||current.startedAt)
const body=`🌍👹 *${vharzunActive?'VHARZÛN':weeklyBoss?'SUPERBOSS SEMANAL':'BOSS GLOBAL'} — BOLETIM 30 MIN*
👹 *${safeName(current.name||'Boss do Alpha')}*
🕒 Atualização: *${brTime}* (São Paulo)
❤️ *HP: ${fmt(hp)}/${fmt(maxHp)}*
[${healthBar}]
💥 Dano acumulado: *${fmt(maxHp-hp)}* (*${percent}%*)
👥 Participantes com dano: *${participants.length}*
🏆 *RANKING DE DANO*
${ranking}${extra}
${vharzunActive?'🔥 Fase '+Number(current.phase||1)+'/4 — '+VHARZUN_PHASES[Math.max(0,Math.min(3,Number(current.phase||1)-1))].name+' • ATK '+fmt(current.atk)+'\n🎯 Picareta: vitória + 1.000.000 de dano individual.':'📊 Golpes corrigidos são *estimativas*, separados dos ataques registrados.'}
⚔️ O combate continua automaticamente.
🔎 Use *!boss* para consultar o HP quando quiser.`
const groups=(await listGroupLicenses(500)).filter(groupLicenseIsActive)
let sent=0
for(const group of groups){
const chat=String(group.chat_jid||'')
if(!chat.endsWith('@g.us')) continue
try{
const key='boss_progress_30m:'+bossIdentity+':'+windowStart+':'+chat
const claim=await db.query(
"INSERT INTO trevo_settings(key,value,updated_at) VALUES($1,$2::jsonb,EXTRACT(EPOCH FROM NOW())::BIGINT) ON CONFLICT(key) DO NOTHING RETURNING key",
[key,JSON.stringify({status:'sending',slot:windowStart,claimedAt:Date.now()})]
)
if(!claim.rowCount) continue
try{
await sock.sendMessage(chat,{text:body})
sent++
await db.query(
"UPDATE trevo_settings SET value=$2::jsonb,updated_at=EXTRACT(EPOCH FROM NOW())::BIGINT WHERE key=$1",
[key,JSON.stringify({status:'sent',slot:windowStart,sentAt:Date.now()})]
).catch(err=>console.warn('[Boss 30m] envio realizado, mas atualização do marcador falhou',err?.message||err))
}catch(err){
console.error('[Boss 30m] falha ao enviar boletim',chat,err?.message||err)
await db.query(
"UPDATE trevo_settings SET value=$2::jsonb WHERE key=$1",
[key,JSON.stringify({status:'delivery_unknown',slot:windowStart})]
).catch(()=>{})
}
}catch(err){
console.error('[Boss 30m] falha ao registrar boletim',chat,err?.message||err)
}
}
console.log('[Boss 30m] boletim',JSON.stringify({
boss:current.name,slot:new Date(windowStart).toISOString(),
remainingHp:hp,maxHp,participants:participants.length,groupsSent:sent,
rankingTop:participants.slice(0,10).map(p=>({
name:p.name,damage:p.damage,realAttacks:p.realAttacks,
estimatedMissedAttacks:p.estimatedAttacks
}))
}))
}catch(err){
console.error('[Boss 30m] falha no agendamento',err?.message||err)
}finally{
bossProgressBroadcastRunning=false
}
}
if(bossProgressScheduler) clearInterval(bossProgressScheduler)
bossProgressScheduler=setInterval(()=>{void broadcastBossProgressEvery30Minutes();void settleExpiredWeeklyBoss().then(()=>announceCompletedWeeklyBoss()).catch(err=>console.error('[Golem V2] falha na liquidação por prazo',err?.message||err))},20*1000)
bossProgressScheduler.unref?.()
if(neonEcoMode)setTimeout(async()=>{
try{
const {rows}=await db.query("SELECT state FROM trevo_games WHERE chat_jid IN ('__alpha_global_weekly_boss__','__alpha_global_boss_event__') AND game_type IN ('boss','boss_event')")
for(const {state} of rows){
if(Number(state?.hp||0)>0 && state.active!==false){
bossProgressKnownActiveUntil=Math.max(bossProgressKnownActiveUntil,Number(state.endsAt||0))
}
}
}catch(err){console.warn('[Neon Eco] leitura de Boss ativo',err?.message||err)}
},1000).unref?.()
setTimeout(()=>{void broadcastBossProgressEvery30Minutes();void settleExpiredWeeklyBoss().then(()=>announceCompletedWeeklyBoss()).catch(err=>console.error('[Golem V2] retomada pendente',err?.message||err))},3000).unref?.()
setTimeout(async()=>{
try{
const {rows}=await db.query(
"SELECT state FROM trevo_games WHERE chat_jid='__alpha_global_weekly_boss__' AND game_type='boss'"
)
const state=rows[0]?.state
if(state?.mode!=='weekly'||Number(state.hp)<=0) return
const ranking=Object.values(state.participants||{})
.map(p=>({name:String(p?.name||'Jogador'),damage:Number(p?.damage||0),attacks:Number(p?.attacks||0)}))
.filter(p=>p.damage>0)
.sort((a,b)=>b.damage-a.damage)
console.log('[Boss Live Ranking]',JSON.stringify({
at:new Date().toISOString(),remainingHp:Number(state.hp),maxHp:Number(state.maxHp),ranking
}))
}catch(err){console.error('[Boss Live Ranking] consulta falhou',err?.message||err)}
},10000).unref?.()
if(bossEventScheduler) clearInterval(bossEventScheduler)
if(!neonEcoMode || Date.now()<Date.parse('2026-10-11T00:15:00-03:00')){
bossEventScheduler=setInterval(runBossEventScheduler,30*1000)
bossEventScheduler.unref?.()
}else{
bossEventScheduler=null
console.log('[Neon Eco] sem polling dos eventos históricos encerrados')
}
setTimeout(runBossEventScheduler,5000).unref?.()
for(const horario of [Date.parse('2026-10-09T19:50:00-03:00'),Date.parse('2026-10-09T20:00:00-03:00'),Date.parse('2026-10-09T21:00:00-03:00')]){
if(horario>Date.now()) setTimeout(runBossEventScheduler,horario-Date.now()+500).unref?.()
}
const flash3xStartsAt=Date.parse('2026-10-03T15:00:00-03:00')
const flash3xEndsAt=Date.parse('2026-10-03T15:10:00-03:00')
if(Date.now()<flash3xEndsAt){
const currentFlash=(await db.query("SELECT value FROM trevo_settings WHERE key='double_reward_event'")).rows[0]?.value||{}
if(String(currentFlash.oneOffId||'')!=='flash-3x-2026-10-03-1500'){
const flashState={
active:false,
startsAt:flash3xStartsAt,
startedAt:flash3xStartsAt,
endsAt:flash3xEndsAt,
moneyMultiplier:3,
xpMultiplier:3,
activatedBy:'scheduled-flash',
oneOffId:'flash-3x-2026-10-03-1500',
eventLabel:'EVENTO RELÂMPAGO 3X',
silentNotice:true
}
await db.query(`
INSERT INTO trevo_settings(key,value,updated_at)
VALUES('double_reward_event',$1::jsonb,EXTRACT(EPOCH FROM NOW())::BIGINT)
ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value,updated_at=EXCLUDED.updated_at
`,[JSON.stringify(flashState)])
console.log('[Eventos] Evento Relâmpago 3x de 03/10 agendado para 15:00–15:10')
}
}
const treinoAlphaStartsAt=Date.parse('2026-10-06T19:00:00-03:00')
const treinoAlphaEndsAt=Date.parse('2026-10-06T20:30:00-03:00')
if(Date.now()<treinoAlphaEndsAt){
const currentEvent=(await db.query("SELECT value FROM trevo_settings WHERE key='double_reward_event'")).rows[0]?.value||{}
if(String(currentEvent.oneOffId||'')!=='treino-alpha-2026-10-06-1900' || Number(currentEvent.endsAt||0)<treinoAlphaEndsAt){
const treinoState={
active:false,
startsAt:treinoAlphaStartsAt,
startedAt:treinoAlphaStartsAt,
endsAt:treinoAlphaEndsAt,
moneyMultiplier:1,
xpMultiplier:1,
activatedBy:'scheduled-treino-alpha',
oneOffId:'treino-alpha-2026-10-06-1900',
eventLabel:'CAÇADA ALPHA'
}
await db.query(`
INSERT INTO trevo_settings(key,value,updated_at)
VALUES('double_reward_event',$1::jsonb,EXTRACT(EPOCH FROM NOW())::BIGINT)
ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value,updated_at=EXCLUDED.updated_at
`,[JSON.stringify(treinoState)])
console.log('[Eventos] Caçada Alpha estendida até 20:30 BRT como compensação')
}
}
let doubleRewardEventScheduler=null
let luckyBoxEventScheduler=null
let setePecadosScheduler=null
let doubleRewardStartupTimer=null
let luckyBoxStartupTimer=null
let eventSchedulerClosed=false
let doubleRewardAnnouncementRunning=false
let luckyBoxAnnouncementRunning=false
const eventMultLabel=n=>Number(n||1).toLocaleString('pt-BR',{maximumFractionDigits:2})
async function activeEventGroups(){
return (await listGroupLicenses(500)).filter(groupLicenseIsActive).filter(x=>x.chat_jid?.endsWith('@g.us'))
}
async function sendEventToGroups(text){
const groups=await activeEventGroups()
const formattedText=formatEventNotice(text)
for(const lic of groups){
await sock.sendMessage(lic.chat_jid,{text:formattedText}).catch(err=>console.error('[Eventos] aviso',lic.chat_jid,err?.message||err))
}
}
// Track delivery separately for every group. A failed group can be retried
// without repeating a successful announcement to another group.
async function sendTrackedXpEventStart(text,eventId){
const groups=await activeEventGroups()
if(!groups.length){
console.warn('[Eventos XP] nenhum grupo ativo para anúncio')
return false
}
const formattedText=formatEventNotice(text)
let failures=0,delivered=0,alreadySent=0
for(const lic of groups){
const marker='xp_event_notice:'+eventId+':'+lic.chat_jid
try{
const exists=await db.query('SELECT 1 FROM trevo_settings WHERE key=$1',[marker])
if(exists.rowCount){alreadySent++;continue}
await sock.sendMessage(lic.chat_jid,{text:formattedText})
await db.query(
'INSERT INTO trevo_settings(key,value,updated_at) VALUES($1,$2::jsonb,EXTRACT(EPOCH FROM NOW())::BIGINT) ON CONFLICT(key) DO NOTHING',
[marker,JSON.stringify({sentAt:Date.now(),eventId})]
)
delivered++
}catch(err){
failures++
console.error('[Eventos XP] envio falhou',err?.message||err)
}
}
console.log('[Eventos XP] resumo de anúncios',JSON.stringify({groups:groups.length,delivered,alreadySent,failures}))
return failures===0
}
const quizPending=new Map()
const quizFinishPrompt='🧠 *QUIZ FINALIZADO!*\n\n1. 🔄 Outra pergunta\n2. ❌ Finalizar quiz\n\nResponda com *1 ou 2*.'
const quizFormat=q=>{
let t='🧠 *QUIZ DO ALPHA BOT*'+(q.difficulty==='difícil'?' • 🔥 DIFÍCIL':'')+'\n\n'+q.q+'\n\n'
q.a.forEach((x,i)=>t+='*'+(i+1)+'.* '+x+'\n')
return t+'\n⏳ Você tem *2 minutos*.\nResponda com *1, 2, 3 ou 4*.'
}
function quizClear(chat){
const p=quizPending.get(chat)
if(p?.timer)clearTimeout(p.timer)
quizPending.delete(chat)
}
function quizAwaitChoice(chat){
quizClear(chat)
const p={expiresAt:Date.now()+120000}
p.timer=setTimeout(()=>{if(quizPending.get(chat)===p)quizPending.delete(chat)},120000)
p.timer.unref?.()
quizPending.set(chat,p)
}
async function quizStartRequested(chat,sender,reply){
quizClear(chat)
const q=await startQuiz(chat,sender)
await reply((q.already?'🧠 *JÁ EXISTE UM QUIZ ATIVO*\n\n':'')+quizFormat(q))
const started=Number(q.started)
const delay=Math.max(100,started+120000-Date.now()+100)
const timeout=setTimeout(async()=>{
try{
const expired=await expireQuiz(chat,started)
if(expired){
quizAwaitChoice(chat)
await sock.sendMessage(chat,{text:'⏳ *Tempo esgotado!*\n\n'+quizFinishPrompt})
}
}catch(err){console.error('[QUIZ EXPIRE]',err?.message||err)}
},delay)
timeout.unref?.()
return q
}
async function quizAnswerRequested(chat,sender,answer,reply,isGroup){
const r=await answerQuiz(chat,sender,answer)
if(r.correct&&isGroup)await progressGroupMission(chat,sender,'quiz')
await reply((r.correct?'✅ *Acertou!* '+(r.rewardCooldown?'Prêmio em recarga (30 min entre Quiz e Número).':'+R$ '+fmt(r.reward))+'\nResposta: *'+r.correctText+'*':
'❌ Errou. A resposta correta era *'+r.correctAnswer+'. '+r.correctText+'*.')+'\n\n'+quizFinishPrompt)
quizAwaitChoice(chat)
return r
}
async function quizHandleChoice(chat,sender,choice,reply){
const p=quizPending.get(chat)
if(!p)return false
if(Date.now()>p.expiresAt){quizClear(chat);return false}
if(choice!=='1'&&choice!=='2')return false
quizClear(chat)
if(choice==='2')await reply('❌ *Sessão de quiz encerrada.*')
else await quizStartRequested(chat,sender,reply)
return true
}
let pollThirtyRunning=false
if(Date.now()<Date.parse('2026-10-11T00:00:00-03:00'))setInterval(async()=>{
if(pollThirtyRunning||trevoHealth.whatsapp!=='open')return
pollThirtyRunning=true
try{
const groups=await activeEventGroups()
const options=['⚔️ Boss Mundial','🐉 Caçada Lendária','🎁 Chuva de Caixas','💰 Festival da Fortuna','🏆 Torneio dos Campeões','🌑 Evento Surpresa']
for(const group of groups){
const key='poll:next-event:20261010:'+group.chat_jid
const row=(await db.query("SELECT value FROM trevo_settings WHERE key=$1",[key])).rows[0]
if(!row){
const created=await db.query(
"INSERT INTO trevo_settings(key,value,updated_at) VALUES($1,$2::jsonb,EXTRACT(EPOCH FROM NOW())::BIGINT) ON CONFLICT(key) DO NOTHING RETURNING key",
[key,JSON.stringify({status:'sending',createdAt:Date.now()})]
)
if(created.rowCount){
try{
const sent=await sock.sendMessage(group.chat_jid,{poll:{name:'🗳️ Qual será o próximo evento do Alpha RPG? (30 minutos para votar)',values:options,selectableCount:1}})
const endAt=Date.now()+30*60*1000
await db.query("UPDATE trevo_settings SET value=$2::jsonb,updated_at=EXTRACT(EPOCH FROM NOW())::BIGINT WHERE key=$1",
[key,JSON.stringify({status:'open',createdAt:Date.now(),endsAt:endAt,pollId:sent?.key?.id||null})])
console.log('[EVENT POLL 30M] enviada',group.chat_jid,sent?.key?.id)
await sock.sendMessage(group.chat_jid,{text:'🗳️ *ENQUETE ABERTA!*\\n⏳ Vocês têm *30 minutos* para escolher o próximo evento do Alpha RPG.\\n✅ Apenas uma opção por pessoa. O prazo da votação será sinalizado no grupo.'})
}catch(err){
console.error('[EVENT POLL 30M] envio falhou',group.chat_jid,err?.message||err)
await db.query("DELETE FROM trevo_settings WHERE key=$1 AND value->>'status'='sending'",[key])
}
}
}else if(row.value?.status==='open'&&Date.now()>=Number(row.value.endsAt||0)){
const claimed=await db.query(
"UPDATE trevo_settings SET value=jsonb_set(value,'{status}',to_jsonb('closed'::text)),updated_at=EXTRACT(EPOCH FROM NOW())::BIGINT WHERE key=$1 AND value->>'status'='open' RETURNING key",
[key]
)
if(claimed.rowCount){
await sock.sendMessage(group.chat_jid,{text:'🗳️ *VOTAÇÃO ENCERRADA!*\\n⏳ Os 30 minutos terminaram. Obrigado por participarem!\\n📊 Confiram a contagem dos votos na enquete acima. Votos posteriores ao prazo não serão considerados para a escolha do evento.'})
console.log('[EVENT POLL 30M] encerrada',group.chat_jid)
}
}
}
}catch(err){console.error('[EVENT POLL 30M]',err?.stack||err)}
finally{pollThirtyRunning=false}
},12000).unref?.()
let auroraPreviewBusy=false
const auroraPreviewEnd=Date.parse('2026-10-11T07:00:00-03:00')
if(Date.now()<auroraPreviewEnd)setInterval(async()=>{
if(auroraPreviewBusy||trevoHealth.whatsapp!=='open'||Date.now()>=auroraPreviewEnd)return
auroraPreviewBusy=true
try{
const groups=await activeEventGroups()
const notice='🌅🪖 *AMANHÃ, 11/10, ÀS 07H — GUARDIÃO DA AURORA!*\\n\\n👹 Boss GLOBAL, compartilhado entre os grupos.\\n🏆 Os *3 primeiros* que cumprirem a meta individual de *20.000 de dano* garantem um *ELMO EXCLUSIVO DA AURORA*!\\n✨ EXP e 💰 dinheiro de acordo com sua contribuição.\\n⏰ Início: *07:00* • fim: *07:45* (horário de Brasília).\\n⚔️ Prepare seus pets, poções e equipamentos!'
for(const lic of groups) await sendScheduledGroupNotice(lic.chat_jid,'aurora-preview-20261011',notice)
}catch(err){console.error('[AURORA PREVIEW]',err?.message||err)}
finally{auroraPreviewBusy=false}
},12000).unref?.()
let inicioMadrugadaBusy=false
if(Date.now()<Date.parse('2026-10-11T01:30:00-03:00'))setInterval(async()=>{
if(inicioMadrugadaBusy||trevoHealth.whatsapp!=='open')return
inicioMadrugadaBusy=true
try{
const start=Date.parse('2026-10-10T01:00:00-03:00')
const end=Date.parse('2026-10-10T01:30:00-03:00')
const now=Date.now()
if(now>=Date.parse('2026-10-09T22:00:00-03:00')&&now<start){
const key='scheduled_global_notice:inicio_madrugada_preview_20261010'
const claim=await db.query("INSERT INTO trevo_settings(key,value) VALUES($1,$2::jsonb) ON CONFLICT(key) DO NOTHING RETURNING key",[key,JSON.stringify({sentAt:now})])
if(claim.rowCount)await sendEventToGroups('🌑 *O INÍCIO DA MADRUGADA* 🌑\n\n⏰ HOJE À *01:00* (Brasília) — batalha de 30 minutos!\n👹 *Vigia do Primeiro Breu* • ❤️ 90.000 HP • ⚔️ ATK 120\n💊 Preparem poções: este Boss bate forte!\n\n💰 *PRÊMIOS GARANTIDOS POR DANO:*\n🥇 Top 1: *R$ 1.000.000*\n🥈 Top 2: *R$ 500.000*\n🥉 Top 3: *R$ 200.000*\n🐾 EXP somente para pets. 🚫 EXP do personagem: ZERO.\n✅ Ranking pago também se o Boss sobreviver.\n🌐 Boss e ranking globais. Mínimo de 1.000 dano para concorrer.\n⚔️ Use !boss e !atacar ao começar!')
}
if(now>=start&&now<end){
const r=await autoStartInicioMadrugada('__alpha_global_boss_event__')
if(r?.spawned){
await sendEventToGroups('🌑⚔️ *O INÍCIO DA MADRUGADA COMEÇOU!*\n\n👹 Vigia do Primeiro Breu • ❤️ 90.000 HP • ⚔️ ATK 120\n⏰ Até 01:30 (Brasília)\n🥇 R$ 1.000.000 • 🥈 R$ 500.000 • 🥉 R$ 200.000\n🐾 Apenas EXP para pets — EXP do jogador: 0\n💊 Prepare suas poções! Use *!atacar*.')
}
}
if(now>=end&&now<end+24*60*60*1000){
const r=await autoStartInicioMadrugada('__alpha_global_boss_event__')
if(r?.stopped){
const rankings=(r.rewards||[]).slice(0,3).map(p=>
(p.position===1?'🥇':p.position===2?'🥈':'🥉')+' '+String(p.name).replace(/[\\r\n*_~]/g,' ')+' — '+p.damage.toLocaleString('pt-BR')+' dano • R$ '+p.cash.toLocaleString('pt-BR')).join('\n')
await sendEventToGroups('🌑 *O INÍCIO DA MADRUGADA TERMINOU!*\n\n'+(rankings||'Nenhum jogador atingiu o mínimo de dano.')+'\n🐾 EXP de pet creditada. 🚫 Nenhuma EXP ao jogador.')
}
}
}catch(err){console.error('[INICIO MADRUGADA] scheduler',err?.stack||err)}
finally{inicioMadrugadaBusy=false}
},5000).unref?.()
setePecadosBroadcaster=sendEventToGroups
// Retificação retroativa: publicada UMA vez por grupo a partir do ledger
// concluído, com marcador gravado somente APÓS confirmação do transporte.
let setePecadosCorrectionBusy=false
let setePecadosCorrectionDone=false
async function resendCorrectedSetePecados25(){
if(classesOnlyRebootEnabled())return;
if(setePecadosCorrectionBusy||setePecadosCorrectionDone||trevoHealth.whatsapp!=='open')return
setePecadosCorrectionBusy=true
try{
 const state=(await db.query("SELECT state FROM trevo_games WHERE chat_jid='__alpha_global_boss_event__' AND game_type='boss_event'")).rows[0]?.state
 const notice=formatSetePecados25Correction(state)
 if(!notice)return
 const groups=new Set((await activeEventGroups()).map(g=>String(g.chat_jid||'')).filter(j=>j.endsWith('@g.us')))
 const historical=(await db.query(
  "SELECT DISTINCT value->>'chat' AS chat FROM trevo_settings WHERE key LIKE 'global_boss_event_group:sete-pecados-collab-20261025:%'"
 )).rows
 for(const x of historical)if(String(x.chat||'').endsWith('@g.us'))groups.add(x.chat)
 let sent=0,failed=0,already=0
 for(const chat of groups){
  const key='sete_pecados_correction_20261025_v1:'+chat
  try{
   const stored=(await db.query('SELECT value FROM trevo_settings WHERE key=$1',[key])).rows[0]?.value
   if(stored?.status==='sent'){already++;continue}
   await sock.sendMessage(chat,{text:notice})
   await db.query(
    "INSERT INTO trevo_settings(key,value,updated_at) VALUES($1,$2::jsonb,EXTRACT(EPOCH FROM NOW())::BIGINT) ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value,updated_at=EXCLUDED.updated_at",
    [key,JSON.stringify({status:'sent',sentAt:Date.now(),event:'sete-pecados-collab-20261025'})]
   )
   sent++
   console.log('[SETE PECADOS CORRECAO 25/10] enviada',chat)
  }catch(e){failed++;console.warn('[SETE PECADOS CORRECAO 25/10] falhou',chat,e?.message||e)}
 }
 if(groups.size>0&&failed===0&&sent+already===groups.size){
  setePecadosCorrectionDone=true
  clearInterval(setePecadosCorrectionTimer)
  console.log('[SETE PECADOS CORRECAO 25/10] concluida',JSON.stringify({groups:groups.size,sent,already}))
 }
}catch(err){console.error('[SETE PECADOS CORRECAO 25/10]',err?.stack||err)}
finally{setePecadosCorrectionBusy=false}
}
const setePecadosCorrectionTimer=classesOnlyRebootEnabled()?null:setInterval(()=>{void resendCorrectedSetePecados25()},30000)
setePecadosCorrectionTimer?.unref?.()
if(!classesOnlyRebootEnabled())setTimeout(()=>{void resendCorrectedSetePecados25()},2500).unref?.()
async function announceNextPecado(){
if(classesOnlyRebootEnabled())return;
if(trevoHealth.whatsapp!=='open') return
const current=(await db.query(
"SELECT state FROM trevo_games WHERE chat_jid='__alpha_global_boss_event__' AND game_type='boss_event'"
)).rows[0]?.state
const index=Number(current?.phaseIndex||0)
if(current?.eventId!=='sete_pecados'||current.active===false||index<1||index>7||
Date.now()>=Number(current.endsAt||0)) return
const groupIds=new Set((await activeEventGroups()).map(x=>String(x.chat_jid||'')).filter(x=>x.endsWith('@g.us')))
const claims=(await db.query(
"SELECT DISTINCT value->>'chat' AS chat FROM trevo_settings WHERE key LIKE $1",
['global_boss_event_group:'+String(current.scheduleKey)+':%']
)).rows
for(const row of claims){
const chat=String(row.chat||'')
if(chat.endsWith('@g.us')) groupIds.add(chat)
}
const message='🌑⚔️ *PRÓXIMO PECADO LIBERADO! — FASE '+(index+1)+'/8*\n\n'+
'👹 *'+String(current.name||'Boss de Evento')+'*\n'+
'❤️ HP: *'+Number(current.maxHp||0).toLocaleString('pt-BR')+'*'+
' • ⚔️ ATK: *'+Number(current.atk||0)+'*\n'+
'⏰ Evento até *20h* (Brasília)\n'+
'🎯 Cause pelo menos *10.000 de dano* neste Boss para contar para a insígnia.\n'+
'⚔️ Use *!atacar* para participar!'
for(const chat of groupIds){
const key='sete_pecados_phase_notice:'+String(current.scheduleKey)+':'+index+':'+chat
const now=Date.now()
try{
const claim=await db.query(`
INSERT INTO trevo_settings(key,value,updated_at)
VALUES($1,$2::jsonb,EXTRACT(EPOCH FROM NOW())::BIGINT)
ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value,updated_at=EXCLUDED.updated_at
WHERE (
trevo_settings.value->>'status'='failed'
AND COALESCE((trevo_settings.value->>'retryAt')::bigint,0)<=$3
) OR (
trevo_settings.value->>'status'='sending'
AND COALESCE((trevo_settings.value->>'claimedAt')::bigint,0)<=$4
)
RETURNING key
`,[key,JSON.stringify({status:'sending',claimedAt:now}),now,now-90000])
if(!claim.rowCount) continue
try{
await sock.sendMessage(chat,{text:message})
await db.query(
"UPDATE trevo_settings SET value=$2::jsonb,updated_at=EXTRACT(EPOCH FROM NOW())::BIGINT WHERE key=$1",
[key,JSON.stringify({status:'sent',sentAt:Date.now()})]
)
console.log('[SETE PECADOS] fase anunciada',index,chat)
}catch(err){
console.warn('[SETE PECADOS] falha ao anunciar fase',index,chat,err?.message||err)
await db.query(
"UPDATE trevo_settings SET value=$2::jsonb,updated_at=EXTRACT(EPOCH FROM NOW())::BIGINT WHERE key=$1",
[key,JSON.stringify({status:'failed',retryAt:Date.now()+60000})]
).catch(e=>console.warn('[SETE PECADOS] falha ao salvar retry',e?.message||e))
}
}catch(err){console.error('[SETE PECADOS] notificação',chat,err?.message||err)}
}
}
const calcanharStart=Date.parse('2026-10-16T19:30:00-03:00')
const calcanharEnd=Date.parse('2026-10-16T21:30:00-03:00')
let calcanharBusy=false
if(Date.now()<calcanharEnd+60000)datedEventStops.push(scheduleUntil(async()=>{
if(calcanharBusy)return false
const now=Date.now()
if(now<calcanharStart-5*60000)return false
if(trevoHealth.whatsapp!=='open')return false
calcanharBusy=true
try{
const groups=await activeEventGroups()
if(now<calcanharStart){
const notice='🦶⚔️ *CALCANHAR DE AQUILES — EM 5 MINUTOS!*\n\n👹 Carrasco de Aquiles — Calcanhar do JP\n❤️ HP inicial: *1.000.000*\n⏰ Começa *19:30* • termina *21:30* (Brasília)\n🏆 Bota exclusiva ao campeão se o Boss cair.\n🏅 Insígnia Nem a Cirurgia Derrubou a Lenda aos demais que causarem dano.\n💰 Dinheiro e XP conforme dano.\n⚔️ Preparem pets e poções!'
for(const group of groups)await sendScheduledGroupNotice(group.chat_jid,'calcanhar-jp-preview-20261016',notice)
return false
}
const r=await tickCalcanharBoss(now)
if(r?.blocked){
console.warn('[CALCANHAR JP] aguardando Boss anterior',r.blockingBoss)
return false
}
if(r?.spawned||r?.active){
const notice='🦶⚔️ *CALCANHAR DE AQUILES COMEÇOU!*\n\n👹 *Carrasco de Aquiles — Calcanhar do JP*\n❤️ HP inicial: *1.000.000* (+12% da base por jogador adicional)\n⏰ Até *21:30* (Brasília)\n🌐 Boss global com ranking único em todos os grupos.\n🥇 Se derrotado, campeão ganha *Bota do JP — Passo da Lenda* (+12 VEL / +2% CRIT).\n🏅 Outros participantes que causarem dano ganham *Insígnia Nem a Cirurgia Derrubou a Lenda* (+1% dano Boss/Raid).\n💰 Dinheiro e EXP proporcionais ao dano.\n⚔️ Use *!atacar* para lutar!'
for(const group of groups)await sendScheduledGroupNotice(group.chat_jid,'calcanhar-jp-start-20261016',notice)
return false
}
if(r?.ended||r?.completed){
const rewards=r.rewards||r.result?.rewards||[]
const fmt=n=>Math.round(Number(n)||0).toLocaleString('pt-BR')
const ranking=rewards.slice(0,8).map((p,i)=>(i===0?'🥇':i===1?'🥈':i===2?'🥉':'🏅')+' '+String(p.name||'Jogador').replace(/[\r\n*_~]/g,' ')+' — '+fmt(p.damage)+' dano • R$ '+fmt(p.cash)+' • '+fmt(p.exp)+' XP'+(p.drops?.length?' • 🎁 '+p.drops.map(d=>d.name).join(', '):'')).join('\n')
const won=Boolean(r.won||r.result?.defeated)
const notice='🦶🏆 *CALCANHAR DE AQUILES ENCERRADO!*\n\n'+(won?'✅ Carrasco de Aquiles derrotado!':'⏰ O tempo acabou; o Boss resistiu.')+'\n\n'+(ranking||'Sem dano registrado.')+'\n\n✅ Recompensas creditadas no inventário.'
for(const group of groups)await sendScheduledGroupNotice(group.chat_jid,'calcanhar-jp-end-20261016',notice)
return true
}
return Boolean(r?.expired)
}catch(err){console.error('[CALCANHAR JP]',err?.stack||err);return false}
finally{calcanharBusy=false}
},calcanharEnd+60000,{intervalMs:10000,startupMs:1000}))
if(Date.now()<Date.parse('2026-10-17T23:00:00-03:00')){
const extraCorreTimer=setInterval(async()=>{
if(trevoHealth.whatsapp!=='open')return
const now=Date.now()
if(now<Date.parse('2026-10-17T22:30:00-03:00'))return
if(now>=Date.parse('2026-10-17T23:00:00-03:00')){clearInterval(extraCorreTimer);return}
try{
const groups=(await listGroupLicenses(500)).filter(groupLicenseIsActive)
for(const group of groups){
if(group.chat_jid?.endsWith('@g.us')){
await sendScheduledGroupNotice(group.chat_jid,'hora-corre-extra-20261017-2230',
'🚗🍔 *HORA DO CORRE ATIVA!*\n\n⏰ Até *23h00* (Brasília)\n💰 *2X DINHEIRO* em *!uber* e *!ifood*.\n\n⚠️ CLT, trabalho, negócios e demais comandos continuam normais.\n🔥 Aproveitem os 30 minutos!')
}
}
clearInterval(extraCorreTimer)
}catch(err){console.error('[Hora do Corre Extra]',err?.message||err)}
},5000)
extraCorreTimer.unref?.()
}
const titasStart=Date.parse('2026-10-17T21:30:00-03:00')
const titasEnd=Date.parse('2026-10-17T22:10:00-03:00')
let titasBusy=false
if(Date.now()<titasEnd+2*60*1000){
const titasTimer=setInterval(async()=>{
if(titasBusy||trevoHealth.whatsapp!=='open')return
const now=Date.now()
if(now<titasStart||now>titasEnd+2*60*1000){
if(now>titasEnd+2*60*1000)clearInterval(titasTimer)
return
}
titasBusy=true
try{
const state=await tickTitanInvasion(now)
if(state.blocked){
console.warn('[TITAS] aguardando outro Boss global',state.blockingBoss)
return
}
const groups=await activeEventGroups()
if(state.spawned||state.active){
const phase=Number(state.phaseIndex||0)
const phases=[
{name:'🔥 Titã Vulcânico',hp:450000,atk:120},
{name:'🗿 Colosso Ancestral',hp:650000,atk:150},
{name:'⚡ Imperador dos Titãs',hp:900000,atk:180}
]
const t=phases[phase]
if(t){
const notice='⚔️ *INVASÃO DOS TITÃS — FASE '+(phase+1)+'/3*\n\n'+
'👹 *'+t.name+'*\n❤️ HP: *'+t.hp.toLocaleString('pt-BR')+'*\n⚔️ ATK: *'+t.atk+'*\n'+
'⏰ Evento global até *22h10* (Brasília).\n'+
'🏆 Prêmios por contribuição apenas uma vez, no encerramento.\n'+
'🛡️ HP fixo: entrar ou sair não aumenta a vida do Titã.\n'+
'⚔️ Use *!boss* e *!atacar*. Ataque automático continua nas próximas fases.'
for(const g of groups)await sendScheduledGroupNotice(g.chat_jid,'invasao-titas-20261017-fase-'+phase,notice)
}
}
if(state.ended||state.result){
const rewards=state.rewards||state.result?.rewards||[]
const ranking=rewards.filter(x=>x.eligible).slice(0,10).map((x,i)=>
(i===0?'🥇':i===1?'🥈':i===2?'🥉':'🏅')+' '+String(x.name||'Jogador').replace(/[\r\n*_~]/g,' ')+
' — '+Number(x.damage||0).toLocaleString('pt-BR')+' dano • R$ '+
Number(x.cash||0).toLocaleString('pt-BR')+' • '+Number(x.exp||0).toLocaleString('pt-BR')+' XP'
).join('\n')
const text='🏆 *INVASÃO DOS TITÃS ENCERRADA!*\n\n'+
(state.completed||state.result?.defeated?'✅ Os três Titãs foram derrotados!':'⏰ O tempo do evento acabou.')+
'\n\n'+(ranking||'Nenhum participante elegível.')+
'\n\n✅ Recompensas processadas uma única vez. Insígnia exclusiva para participantes das três fases concluídas.'
for(const g of groups)await sendScheduledGroupNotice(g.chat_jid,'invasao-titas-20261017-final',text)
clearInterval(titasTimer)
}
}catch(err){console.error('[TITAS] agendamento',err?.stack||err)}
finally{titasBusy=false}
},5000)
titasTimer.unref?.()
}
if(Date.now()<Date.parse('2026-10-18T22:00:00-03:00')){
const raidDoubleNotice=setInterval(async()=>{
const now=Date.now()
if(now<Date.parse('2026-10-18T21:00:00-03:00')||now>=Date.parse('2026-10-18T22:00:00-03:00'))return
try{
for(const group of await activeEventGroups()){
await sendScheduledGroupNotice(group.chat_jid,'raid-2x-20261018-21h',
'⚔️💰 *HORA DOURADA DAS RAIDS ATIVA!*\n\n⏰ Hoje, das *21h às 22h* (Brasília).\n✨ *2× XP do jogador*\n💰 *2× dinheiro*\n🏰 Vale para Raids concluídas durante o evento.\n🐾 XP de pets e materiais permanecem normais.\n🔥 Bora farmar!')
}
}catch(err){console.error('[Raid 2x] aviso',err?.message||err)}
},10000)
raidDoubleNotice.unref?.()
}
if(Date.now()<Date.parse('2026-10-18T21:00:00-03:00')){
const goldTimer=setInterval(async()=>{
const now=Date.now()
if(now<Date.parse('2026-10-18T20:25:00-03:00')||now>=Date.parse('2026-10-18T21:00:00-03:00'))return
const before=now<Date.parse('2026-10-18T20:30:00-03:00')
const groups=await activeEventGroups()
const key=before?'garimpo-20261018-aviso':'garimpo-20261018-inicio'
const message=before
?'⛏️💰 *CORRIDA DO OURO ALPHA EM 5 MINUTOS!*\n\n⏰ 20h30–21h (Brasília)\n🎯 15 rodadas fixas de 2 minutos.\n💰 R$ 20 mil a R$ 300 mil por tentativa!\n⚔️ Não precisa de força. Use *!garimpar* a partir das 20h30.'
:'⛏️💰 *CORRIDA DO OURO COMEÇOU!*\n\n⏰ Até 21h!\n🎯 Uma tentativa por rodada fixa de 2 minutos. Perdeu uma rodada? Participe da próxima.\n💎 Prêmios de R$ 20 mil a R$ 300 mil.\n👉 Digite *!garimpar*.'
for(const group of groups)await sendScheduledGroupNotice(group.chat_jid,key,message)
},15000)
goldTimer.unref?.()
}
let setePecadosBusy=false
if(!classesOnlyRebootEnabled()&&Date.now()<=PECADOS_EDITIONS[PECADOS_EDITIONS.length-1].end+120000){
setePecadosScheduler=setInterval(async()=>{
if(eventSchedulerClosed||setePecadosBusy)return
const now=Date.now()
if(now>PECADOS_EDITIONS[PECADOS_EDITIONS.length-1].end+120000){
clearInterval(setePecadosScheduler)
setePecadosScheduler=null
return
}
const edition=PECADOS_EDITIONS.find(e=>now>=e.start-300000&&now<=e.end+120000)
if(!edition)return
const editionBonusEssences=pecadosEditionCompletionBonus(edition.key)
const editionTotalEssences=7*PECADOS_ESSENCES_PER_PHASE+editionBonusEssences
const editionSummons=Math.floor(editionTotalEssences/7)
setePecadosBusy=true
try{
if(now<edition.start){
const groups=await activeEventGroups()
for(const group of groups){
await sendScheduledGroupNotice(group.chat_jid,edition.key+'-aviso-1755',
'🌈⚔️ *7 PECADOS CAPITAIS EM 5 MINUTOS!*\n\n⏰ 18h–20h (Brasília).\n👹 Oito Bosses em sequência • 1.920.000 HP totais (sem escalonamento por participante).\n🩸 +2 essências por pecado vencido (10 mil de dano por Boss).\n🎁 '+(editionBonusEssences>0?'+'+editionBonusEssences+' essências por completar as 8 fases.':'Sem essências extras ao completar as 8 fases hoje.')+'\n🩸 *'+editionTotalEssences+' essências = '+editionSummons+' invocações* nesta edição.\n♻️ Armas e armaduras repetidas ficam no inventário.\n⚔️ Prepare-se para *!atacar*!')
}
return
}
const event=await tickSetePecados(now)
if(event.spawned){
await sendEventToGroups('🌈⚔️ *COLLAB DOS 7 PECADOS COMEÇOU!*\n\n⏰ 18h–20h (Brasília)\n👹 Sete Pecados + Azazel • oito Bosses sequenciais • 1.920.000 HP fixos no total.\n🎯 10.000 de dano em cada Boss para receber os prêmios da fase.\n🩸 *+2 essências* por pecado (7 fases); '+(editionBonusEssences>0?'*+'+editionBonusEssences+'* essências por concluir os oito.':'*sem bônus de essências* ao concluir os oito hoje.')+'\n🎁 *'+editionTotalEssences+' essências = '+editionSummons+' invocações* nesta edição.\n🎁 *!7pecados abrir*: 7 essências por baú (1/3 personagem, 1/3 arma, 1/3 armadura).\n♻️ Arma/armadura repetida: cópia guardada para futura forja; personagem repetido: 50 Fragmentos Universais.\n⚔️ Use *!atacar*!')
}
if(event.resumed)await sendEventToGroups('🌈⚔️ *7 PECADOS — EVENTO REABERTO!*\n\n⏰ Prazo corrigido: *até 21h30 de hoje* (Brasília).\n✅ HP, fase, ranking e recompensas já conquistadas foram preservados.\n⚔️ Se seu combate automático foi interrompido no encerramento prematuro, use *!atacar* novamente.\n🏆 O Boss atual continua de onde parou.')
if(event.extended)await sendEventToGroups('🌈⚔️ *7 PECADOS — PRAZO PRORROGADO!*\n\n⏰ *Novo encerramento: hoje, às 22h (Brasília).*\n✅ Mesmo Boss: fase, HP, ranking e recompensas preservados.\n⚔️ Continue o combate normalmente; se seu ataque automático parar após o reinício, envie *!atacar*.')
if(event.rebalanced){
  if(edition.key.endsWith('20261101')){
    await sendEventToGroups('⚖️ *7 PECADOS — BALANCEAMENTO CORRIGIDO!*\n\n'+
      '⏰ *Evento permanece até as 20h* (Brasília).\n'+
      '👹 Oito Bosses: *1.920.000 HP fixos* ao todo.\n'+
      '✅ Sem adicionar HP por novos participantes.\n'+
      '✅ HP restante recalculado mantendo TODO o dano já causado, ranking, essências e prêmios.\n'+
      '⚔️ Combates podem continuar normalmente. Se a sessão automática parar durante a atualização, envie *!atacar* novamente.')
  }else await sendEventToGroups('⚖️ *SETE PECADOS REEQUILIBRADO!*\n\n🔥 Ira: 140.000 HP base.\n👑 Soberba: 160.000 HP base.\n👹 Azazel: 200.000 HP base.\n✅ Ataques dos Bosses restaurados aos valores da semana anterior.\n✅ Sem HP extra por novos participantes nas tres fases finais.\n✅ Danos, ranking, essencias e recompensas anteriores preservados.\n⏰ Prazo mantido ate as 22h.\n⚔️ Continuem atacando normalmente.')
}
if(event.ended)await sendEventToGroups('🌈🏁 *COLLAB DOS 7 PECADOS ENCERRADA POR HOJE!*\n\n⏰ A janela de 18h–'+(edition.key.endsWith('20261025')?'22h':'20h')+' acabou.\n🩸 Essências conquistadas permanecem no inventário para o baú.\n🎁 Use *!7pecados* para ver sua coleção.')
if(event.blocked)console.warn('[SETE PECADOS] Boss existente bloqueia início',event.blockingBoss)
if(event.active&&Number(event.phaseIndex||0)>=1)await announceNextPecado()
}catch(err){console.error('[SETE PECADOS] scheduler',err?.stack||err)}
finally{setePecadosBusy=false}
},30000)
setePecadosScheduler.unref?.()
}
// Separate one-off V2 scheduler, not dependent on legacy polling or Eco mode.
if(classesOnlyRebootEnabled()&&miningRuntimeEnabled()&&eclipseScheduled()){
 console.log('[ECLIPSE] agendamento ativo',JSON.stringify({id:ECLIPSE.id,start:new Date(ECLIPSE.start).toISOString(),end:new Date(ECLIPSE.end).toISOString(),hp:ECLIPSE.hp}))
 let eclipseBusy=false,previewDone=false,startDone=false,resultDone=false
 const eclipseTick=async()=>{
 if(eclipseBusy)return false
 eclipseBusy=true
 try{
   const r=await tickEclipseNoturno()
   if(trevoHealth.whatsapp!=='open')return false
   if(Date.now()<ECLIPSE.start){if(!previewDone)previewDone=await sendTrackedXpEventStart(ECLIPSE_NOTICE,ECLIPSE.id+':preview');return previewDone}
   if(r.status==='active'){if(!startDone)startDone=await sendTrackedXpEventStart('🌑 *SENTINELA DO ECLIPSE NOTURNO COMEÇOU!*\n❤️ 700.000 HP • '+eclipseScheduleLabel()+'.\n⚔️ Use *!boss* e *!atacar*.',ECLIPSE.id+':start');return startDone}
   if(r.status==='ended'){
     if(resultDone)return true
     const rows=r.result.rewards||[]
     const rank=rows.map(p=>p.position+'º '+String(p.name).replace(/[\r\n*_~]/g,' ').slice(0,60)+' — '+fmt(p.damage)+' dano • R$ '+fmt(p.cash)+' • +'+fmt(p.exp)+' EXP'+(p.drops?.length?'\n🎁 '+p.drops.map(d=>d.name).join(' • '):'')).join('\n')
     resultDone=await sendTrackedXpEventStart('🌑 *ECLIPSE NOTURNO ENCERRADO*\n'+(r.result.defeated?'🏆 Boss derrotado!':'💀 Boss resistiu ao prazo.')+'\n\n'+(rank||'Nenhum participante.')+'\nPrêmios creditados. Abra a caixa com !caixaeclipse.',ECLIPSE.id+':result');return resultDone
   }
   if(r.status==='missed')return await sendTrackedXpEventStart('🌑 *ECLIPSE NOTURNO* — a janela terminou sem início; nenhum prêmio foi distribuído.',ECLIPSE.id+':missed')
   return false
 }finally{eclipseBusy=false}
 }
 const stopEclipse=scheduleUntil(eclipseTick,ECLIPSE.end,{intervalMs:10000,startupMs:1000})
 const exactTimers=[ECLIPSE.start,ECLIPSE.end].filter(t=>t>Date.now()).map(t=>{
  const timer=setTimeout(()=>void eclipseTick().catch(err=>console.error('[ECLIPSE]',err?.message||err)),t-Date.now());timer.unref?.();return timer
 })
 datedEventStops.push(()=>{stopEclipse();exactTimers.forEach(clearTimeout)})
}
// Explicit opt-in; no legacy event scheduler and no weekly Golem replacement.
if(natalGuardianRuntimeEnabled()){
 let busy=false,startDone=false,resultDone=false
 const guardianTick=async()=>{
  if(busy)return false
  busy=true
  try{
   const r=await tickNatalGuardian()
   if(trevoHealth.whatsapp!=='open')return false
   if(r.status==='active'){
    if(!startDone)startDone=await sendTrackedXpEventStart('🎄 *GUARDIÃO DO NATAL COMEÇOU!*\n❤️ 700.000 HP • até 20h45 (Brasília)\n⚔️ Use *!boss* e escolha o Guardião. Mínimo 20.000 dano; prêmios apenas na vitória.',NATAL_GUARDIAN.id+':start')
    return startDone
   }
   if(r.status==='ended'){
    if(resultDone)return true
    const rows=r.result.rewards||[]
    const rank=rows.map(p=>p.position+'º '+String(p.name).replace(/[\r\n*_~]/g,' ').slice(0,60)+' — '+fmt(p.damage)+' dano • R$ '+fmt(p.cash)+' • +'+fmt(p.exp)+' EXP').join('\n')
    resultDone=await sendTrackedXpEventStart('🎄 *GUARDIÃO DO NATAL ENCERRADO*\n'+(r.result.defeated?'🏆 Boss derrotado!\n'+(rank||'Nenhum elegível.')+'\nPrêmios creditados.':'O Guardião resistiu. Nenhum prêmio distribuído.'),NATAL_GUARDIAN.id+':result')
    return resultDone
   }
   return false
  }finally{busy=false}
 }
 // Avoid continuous polling until the event window. Recovery after restart also covers expiry.
 const startTimer=setTimeout(()=>{
  datedEventStops.push(scheduleUntil(guardianTick,NATAL_GUARDIAN.end,{intervalMs:10000,startupMs:0}))
 },Math.max(0,NATAL_GUARDIAN.start-Date.now()));startTimer.unref?.()
 const endTimer=setTimeout(()=>void guardianTick().catch(err=>console.error('[Natal Guardian]',err?.message||err)),Math.max(0,NATAL_GUARDIAN.end-Date.now()));endTimer.unref?.()
 datedEventStops.push(()=>{clearTimeout(startTimer);clearTimeout(endTimer)})
}
// Vharzûn: explicit configuration, disabled until the owner approves a date.
const vharzunWindow=vharzunSchedule()
if(vharzunWindow){
 let startDone=false,resultDone=false,stopVharzun=()=>{}
 const notice=async(kind,body)=>{
  const groups=await activeEventGroups()
  if(!groups.length)return false
  for(const group of groups){
   const marker='vharzun_notice:'+VHARZUN.id+':'+kind+':'+group.chat_jid
   const claim=await db.query("INSERT INTO trevo_settings(key,value,updated_at) VALUES($1,$2::jsonb,EXTRACT(EPOCH FROM NOW())::BIGINT) ON CONFLICT(key) DO NOTHING RETURNING key",[marker,JSON.stringify({status:'sending',at:Date.now()})])
   if(!claim.rowCount)continue
   try{
    await sock.sendMessage(group.chat_jid,{text:body})
    await db.query("UPDATE trevo_settings SET value=$2::jsonb WHERE key=$1",[marker,JSON.stringify({status:'sent',at:Date.now()})])
   }catch(err){
    // Unknown delivery is not retried: avoid flooding groups after reconnect.
    await db.query("UPDATE trevo_settings SET value=$2::jsonb WHERE key=$1",[marker,JSON.stringify({status:'delivery_unknown',at:Date.now()})]).catch(()=>{})
    console.error('[Vharzun] anúncio',err?.message||err)
   }
  }
  return true
 }
 const tick=async()=>{
  if(resultDone)return true
  const r=await tickVharzun()
  if(trevoHealth.whatsapp!=='open')return false
  if(r.status==='active'){
   bossProgressKnownActiveUntil=Math.max(bossProgressKnownActiveUntil,vharzunWindow.end)
   if(startDone)return true
   startDone=await notice('start','🐉 *VHARZÛN — O DEVORADOR DAS PROFUNDEZAS*\n❤️ 8.000.000 HP • 24h\n⛏️ Noxaris: vitória e 1.000.000 de dano individual.\n💰 Ranking: até R$ 300.000 e 80.000 XP; mínimo 300.000 de dano para prêmio por colocação.\n⚔️ !boss e !atacar • Boletim a cada 30 minutos.')
   return startDone
  }
  if(r.status==='ended'){
   const rank=(r.result.rewards||[]).map(p=>p.position+'º '+String(p.name).replace(/[\r\n*_~]/g,' ').slice(0,60)+' — '+fmt(p.damage)+' dano • R$ '+fmt(p.cash)+' • '+fmt(p.exp)+' XP'+(p.drops?.length?'\n🎁 '+p.drops.map(d=>d.name).join(' + '):'')).join('\n')
   resultDone=await notice('result','🐉 *VHARZÛN ENCERRADO*\n'+(r.result.defeated?'🏆 Boss derrotado!\n'+rank+'\nPrêmios creditados. Use !picaretas.':'⏰ Boss resistiu com '+fmt(r.result.remainingHp)+' HP. Nenhum prêmio distribuído.'))
   if(resultDone)stopVharzun()
   return resultDone
  }
  return r.status==='missed'||r.status==='blocked'
 }
 const start=setTimeout(()=>{stopVharzun=scheduleUntil(tick,vharzunWindow.end,{intervalMs:20000,startupMs:0});datedEventStops.push(stopVharzun)},Math.max(0,vharzunWindow.start-Date.now()))
 start.unref?.()
 datedEventStops.push(()=>clearTimeout(start))
}
let camEventBusy=false
datedEventStops.push(scheduleUntil(async()=>{
if(camEventBusy||trevoHealth.whatsapp!=='open')return false;camEventBusy=true
try{
const e=await autoStartCamEvent()
if(e.spawned)await sendEventToGroups('🦎⚔️ *QUIMERA CROMÁTICA — BOSS ESPECIAL!*\n\n🕚 *23:15 até 23:45* (Brasília)\n❤️ *1.300.000 HP* • ⚔️ *220 ATK*\n🏆 *PET LENDÁRIO EXCLUSIVO: 🦎 CAMALEÃO!*\n🃏 Pet coringa, compatível com todas as sinergias!\n🥇 Se o Boss cair, apenas o *1º lugar* recebe o pet.\n💰 Demais participantes recebem dinheiro e EXP conforme dano.\n⚔️ Use *!atacar*!')
if(e.ended)await sendEventToGroups('🦎 *QUIMERA CROMÁTICA ENCERRADA!*\n'+(e.won?'🏆 Quarteto venceu! Camaleão entregue ao maior dano.':'💀 Boss resistiu; não houve drop do Camaleão.')+'\n💰 Recompensas de participação creditadas.')
if(e.blocked)console.log('[CAM] outro Boss global ativo; bloqueado')
}catch(err){console.error('[CAM EVENT]',err?.stack||err);return false}finally{camEventBusy=false}
},Date.parse('2026-10-10T23:45:00-03:00')))
let auroraTickerBusy=false
datedEventStops.push(scheduleUntil(async()=>{
if(auroraTickerBusy||trevoHealth.whatsapp!=='open')return false
auroraTickerBusy=true
try{
const result=await autoStartAuroraBossEvent('__alpha_global_boss_event__')
if(result?.spawned){
await sendEventToGroups('🌅🪖 *GUARDIÃO DA AURORA COMEÇOU!*\n\n⏰ 07:00–07:45 (Brasília)\n❤️ HP GLOBAL: *180.000* • ⚔️ ATK: *35*\n🌐 Mesmo Boss em todos os grupos.\n🎯 *20.000 de dano individual* para concorrer ao Elmo.\n🏆 *TOP 3 ELEGÍVEL:* 1 Elmo da Aurora (+40 DEF / +100 HP) para cada.\n💰 Dinheiro e EXP por participação, proporcionais ao dano.\n🪖 Elmos garantidos aos 3 elegíveis mesmo se o tempo acabar.\n⚔️ Use *!atacar*!')
}
if(result?.ended){
const ranking=(result.rewards||[]).map(p=>
(p.position===1?'🥇':p.position===2?'🥈':p.position===3?'🥉':'🏅')+' '+String(p.name).replace(/[\\r\\n*_~]/g,' ')+' — '+p.damage.toLocaleString('pt-BR')+' dano • R$ '+p.cash.toLocaleString('pt-BR')+' • +'+p.exp+' EXP'+(p.drops?.length?' • 🪖 EL​​MO':'')).join('\n')
await sendEventToGroups('🌅 *GUARDIÃO DA AURORA ENCERRADO!*\n\n'+(ranking||'Sem participantes.')+'\n🏆 Prêmios creditados no inventário.')
}
if(result?.blocked)console.log('[AURORA 07H] Boss anterior bloqueia início',result.blockingBoss)
}catch(e){console.error('[AURORA 07H] scheduler',e?.stack||e);return false}
finally{auroraTickerBusy=false}
},Date.parse('2026-10-11T07:45:00-03:00')))
let night0404TickerBusy=false
datedEventStops.push(scheduleUntil(async()=>{
if(night0404TickerBusy||trevoHealth.whatsapp!=='open') return false
night0404TickerBusy=true
try{
const result=await autoStartNightBossEvent('__alpha_global_boss_event__')
if(result?.spawned){
console.log('[NIGHT 04:04] evento iniciado automaticamente',result.eventId)
if(trevoHealth.whatsapp==='open'){
await sendEventToGroups('🌑💀 *MADRUGADA MALDITA COMEÇOU!*\n\n⏰ *04:04 às 04:34* (Brasília)\n👹 *Madrugada Maldita*\n❤️ HP global: *350.000* • ⚔️ ATK: *24*\n\n👢 *BOTA LENDÁRIA GARANTIDA* para cada jogador com 25.000 ou mais de dano, mesmo se o Boss sobreviver.\n🦇 *MORCEGO EXCLUSIVO* ao Top 1 somente se o Boss for derrotado.\n💰 Dinheiro e EXP proporcionais ao dano.\n🌐 Mesmo Boss em todos os grupos.\n\n⚔️ *!boss* e *!atacar* para participar!')
}
}
if(result?.stopped) console.log('[NIGHT 04:04] boss resistiu; apenas dinheiro/XP creditados',JSON.stringify(result.result?.rewards||[]))
}catch(err){console.error('[NIGHT 04:04] agendamento',err?.message||err);return false}
finally{night0404TickerBusy=false}
},Date.parse('2026-10-10T04:34:00-03:00')))
let trickBoxesAnnouncing=false
let trickBoxReminderLastScan=0
const TRICK_BOX_END_FIXED=Date.parse('2026-10-09T23:00:00-03:00')
let trickBoxesRetireAt=TRICK_BOX_END_FIXED+10*60*1000
async function announceTrickBoxes(){
if(trevoHealth.whatsapp!=='open'||trickBoxesAnnouncing)return false
trickBoxesAnnouncing=true
try{
const event=(await db.query("SELECT value FROM trevo_settings WHERE key='trick_boxes_event'")).rows[0]?.value||{}
const now=Date.now(),start=Number(event.startsAt||0)
trickBoxesRetireAt=Math.max(TRICK_BOX_END_FIXED,Number(event.endsAt||0))+10*60*1000
if(!start||!Number(event.endsAt||0))return
if(event.eventId==='trick_boxes_2026_10_09_2204' && Number(event.endsAt)!==TRICK_BOX_END_FIXED){
event.endsAt=TRICK_BOX_END_FIXED
await db.query("UPDATE trevo_settings SET value=$1::jsonb,updated_at=EXTRACT(EPOCH FROM NOW())::bigint WHERE key='trick_boxes_event' AND value->>'eventId'=$2",[JSON.stringify(event),event.eventId])
console.log('[TrickBoxes] horário corrigido: 23:00 BRT')
}
const end=Number(event.endsAt)
if(now>=start && now<end && event.eventId==='trick_boxes_2026_10_09_2204'){
const fixKey='trick_boxes_extended_notice_2026_10_09_2300'
const already=(await db.query('SELECT 1 FROM trevo_settings WHERE key=$1',[fixKey])).rowCount>0
if(!already){
await sendEventToGroups(`🎭 *AZAR OU SORTE?* 🎭
📦 *ESCOLHA SUA CAIXA*
1️⃣ 🔵 Azul
2️⃣ 🔴 Vermelha
3️⃣ ⚫ Preta
🍀 *30% de chance:* GANHE *R$ 90.000*
💀 *70% de chance:* PERCA até *R$ 30.000*
⏰ *EVENTO PRORROGADO ATÉ 23H!*
🔁 Você pode jogar novamente após *5 minutos* da última tentativa.
🎲 *!azarousorte 1*, *2* ou *3*
🛡️ Não deixa a carteira negativa.`)
await db.query('INSERT INTO trevo_settings(key,value) VALUES($1,$2::jsonb) ON CONFLICT(key) DO NOTHING',[fixKey,JSON.stringify({sentAt:now})])
console.log('[TrickBoxes] aviso corrigido reenviado para todos os grupos ativos')
}
if(now-trickBoxReminderLastScan>=15000){
trickBoxReminderLastScan=now
const plays=(await db.query("SELECT key,value FROM trevo_settings WHERE key LIKE $1",['trick_box_play:'+event.eventId+':%'])).rows
for(const play of plays){
const data=play.value||{},playedAt=Number(data.playedAt||0)
const target=String(data.chat||'')
if(!target||!playedAt||now<playedAt+300000||Number(data.remindedFor||0)===playedAt)continue
if(!target.endsWith('@g.us')&&!target.endsWith('@s.whatsapp.net'))continue
try{
await sock.sendMessage(target,{text:'🎭 *AZAR OU SORTE?*\\n\\n⏰ Seus 5 minutos passaram! Você já pode escolher outra caixa.\\n\\n1️⃣ 🔵 Azul  |  2️⃣ 🔴 Vermelha  |  3️⃣ ⚫ Preta\\n\\n🎲 *!azarousorte 1*, *2* ou *3*\\n🍀 R$ 90.000 de prêmio • 💀 risco de R$ 30.000\\n🏁 Evento até *23h*.'})
await db.query("UPDATE trevo_settings SET value=$2::jsonb,updated_at=EXTRACT(EPOCH FROM NOW())::bigint WHERE key=$1",[play.key,JSON.stringify({...data,remindedFor:playedAt})])
}catch(err){console.error('[TrickBoxes] lembrete falhou',target,err?.message||err)}
}
}
}
const key='trick_boxes_notice:'+String(event.eventId)
const notice=(await db.query('SELECT value FROM trevo_settings WHERE key=$1',[key])).rows[0]?.value||{}
if(now>=start&&now<end&&!notice.started){
const endClock=new Date(end).toLocaleTimeString('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit'})
await sendEventToGroups('🎭 *AZAR OU SORTE? — EVENTO PEGADINHA!* 🎭\n\n📦 Escolha uma caixa:\n1️⃣ 🔵 Azul\n2️⃣ 🔴 Vermelha\n3️⃣ ⚫ Preta\n\n🍀 *30% de chance* de ganhar R$ 90.000!\n💀 *70% de chance* de perder até R$ 30.000 da carteira!\n⏳ Uma tentativa a cada 5 minutos.\n🕒 Evento de 30 minutos — termina às *'+endClock+'*.\n\n🎲 Digite *!azarousorte 1*, *2* ou *3* para jogar.\n⚠️ Dinheiro do jogo. O resultado é aleatório; nenhuma cor garante vitória.')
await db.query("INSERT INTO trevo_settings(key,value) VALUES($1,$2::jsonb) ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value",[key,JSON.stringify({started:true})])
}else if(now>=end&&notice.started&&!notice.ended){
await sendEventToGroups('🎭 *AZAR OU SORTE ENCERRADO!*\n\n📦 As caixas pegadinha foram fechadas. Obrigado por participar!')
await db.query("UPDATE trevo_settings SET value=$2::jsonb WHERE key=$1",[key,JSON.stringify({started:true,ended:true})])
}
}catch(e){console.error('[TrickBoxes notice]',e?.message||e);return false}
finally{trickBoxesAnnouncing=false}
}
datedEventStops.push(scheduleUntil(announceTrickBoxes,()=>trickBoxesRetireAt,{startupMs:3000}))
let cacadaCompAnnouncementRunning=false
async function updateCacadaCompAnnouncement(){
if(trevoHealth.whatsapp!=='open' || cacadaCompAnnouncementRunning) return
cacadaCompAnnouncementRunning=true
try{
const now=Date.now()
const endsAt=Date.parse('2026-10-06T20:30:00-03:00')
if(now>=endsAt) return
const key='cacada_alpha_comp_2026_10_06_30min'
const sent=(await db.query('SELECT value FROM trevo_settings WHERE key=$1',[key])).rows[0]?.value
if(sent?.sent) return
await sendEventToGroups(
`🛠️⚔️ *COMPENSAÇÃO — CAÇADA ALPHA*
⏱️ O evento foi estendido em *30 minutos*.
🔥 Novo término: *20:30*.
💰 Raid: *+25% dinheiro*
✨ XP do jogador: *+50%*
🐾 XP de pet: *+25%*
🎁 Caixas/equipamentos: *+20% sobre a chance normal*
🧩 Fragmentos continuam *1x*.
A compensação cobre o período prejudicado sem adicionar bônus além do evento original.`
)
await db.query(
`INSERT INTO trevo_settings(key,value,updated_at)
VALUES($1,$2::jsonb,EXTRACT(EPOCH FROM NOW())::BIGINT)
ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value,updated_at=EXCLUDED.updated_at`,
[key,JSON.stringify({sent:true,sentAt:Date.now()})]
)
}catch(err){
console.error('[CaçadaAlpha] falha no aviso de compensação',err?.message||err)
}finally{
cacadaCompAnnouncementRunning=false
}
}
if(Date.now()<Date.parse('2026-10-06T20:30:00-03:00')){
setInterval(updateCacadaCompAnnouncement,5000).unref?.()
setTimeout(updateCacadaCompAnnouncement,2500).unref?.()
}
let horaCorreAnnouncementRunning=false
async function updateHoraCorreAnnouncement(){
if(trevoHealth.whatsapp!=='open' || horaCorreAnnouncementRunning) return
horaCorreAnnouncementRunning=true
try{
const startsAt=Date.parse('2026-10-06T19:30:00-03:00')
const endsAt=Date.parse('2026-10-06T20:00:00-03:00')
const now=Date.now()
if(now>=endsAt) return
if(now<startsAt){
const preKey='hora_corre_2026_10_06_1930_preannounced'
const preRaw=(await db.query('SELECT value FROM trevo_settings WHERE key=$1',[preKey])).rows[0]?.value
if(preRaw?.sent) return
await sendEventToGroups(
`📢🔥 *ATENÇÃO — HORA DO CORRE ÀS 19:30!* 🔥📢
🚗🍔 Das *19:30 às 20:00* vai ter:
💰 *2X DINHEIRO NO UBER*
💰 *2X DINHEIRO NO IFOOD*
⚠️ O bônus vale *somente* para Uber e iFood.
🏢 Negócios, 💼 trabalho, ⚔️ Raid/Boss e 🎰 minigames seguem normais.
⏰ Se prepara: às *19:30* começa o corre!`
)
await db.query(`
INSERT INTO trevo_settings(key,value,updated_at)
VALUES($1,$2::jsonb,EXTRACT(EPOCH FROM NOW())::BIGINT)
ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value,updated_at=EXCLUDED.updated_at
`,[preKey,JSON.stringify({sent:true,sentAt:Date.now()})])
return
}
const key='hora_corre_2026_10_06_1930_announced'
const raw=(await db.query('SELECT value FROM trevo_settings WHERE key=$1',[key])).rows[0]?.value
if(raw?.sent) return
await sendEventToGroups(
`🚗🍔 *HORA DO CORRE COMEÇOU!* 🍔🚗
⏱️ *19:30 → 20:00*
💰 *2X DINHEIRO* somente em:
🚗 *Uber*
🍔 *iFood*
⚠️ Trabalho, negócios, Raid, Boss e minigames continuam com ganhos normais.
🔥 É meia hora pra fazer caixa. *Corre!*`
)
await db.query(`
INSERT INTO trevo_settings(key,value,updated_at)
VALUES($1,$2::jsonb,EXTRACT(EPOCH FROM NOW())::BIGINT)
ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value,updated_at=EXCLUDED.updated_at
`,[key,JSON.stringify({sent:true,sentAt:Date.now()})])
}catch(err){
console.error('[HoraDoCorre] falha no anúncio',err?.message||err)
}finally{
horaCorreAnnouncementRunning=false
}
}
if(Date.now()<Date.parse('2026-10-06T20:00:00-03:00')){
setInterval(updateHoraCorreAnnouncement,5000).unref?.()
setTimeout(updateHoraCorreAnnouncement,2500).unref?.()
}
async function updateDoubleRewardAnnouncements(){
if(eventSchedulerClosed || trevoHealth.whatsapp!=='open' || doubleRewardAnnouncementRunning) return
doubleRewardAnnouncementRunning=true
try{
const event=await getDoubleRewardEvent()
const raw=(await db.query("SELECT value FROM trevo_settings WHERE key='double_reward_event'")).rows[0]?.value||{}
const startsAt=Number(raw.startsAt||raw.startedAt||0)
const endsAt=Number(raw.endsAt||0)
if(!startsAt || !endsAt) return
const now=Date.now()
const eventId=`${startsAt}:${endsAt}:${raw.moneyMultiplier||2}:${raw.xpMultiplier||2}`
if(event.active && String(raw.startAnnouncementId||'')!==eventId){
if(String(raw.oneOffId||'')==='treino-alpha-2026-10-06-1900'){
await sendEventToGroups(
`⚔️🔥 *CAÇADA ALPHA COMEÇOU!* 🔥⚔️
⏱️ *19:00 → 20:30*
🎯 Bônus válidos *somente nas RAIDS*:
💰 Recompensa em dinheiro: *+25%*
✨ XP do jogador: *+50%*
🐾 XP de pet: *+25%*
🎁 Chance de caixas/equipamentos: *+20% sobre a chance normal*
🧩 Fragmentos continuam *1x*.
🏢 Negócios, 💼 trabalho, 🚗 Uber, 🍔 iFood e 🎰 minigames continuam *sem bônus*.
🔥 Hora de farmar sem destruir a economia.`
)
raw.startAnnouncementId=eventId
await db.query(
"UPDATE trevo_settings SET value=$1::jsonb,updated_at=EXTRACT(EPOCH FROM NOW())::BIGINT WHERE key='double_reward_event'",
[JSON.stringify(raw)]
)
return
}
const mult=eventMultLabel(event.moneyMultiplier)
const xpMult=eventMultLabel(event.xpMultiplier)
const title=String(raw.eventLabel||`EVENTO ${xpMult}X XP`)
const endClock=new Date(endsAt).toLocaleTimeString('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit'})
const moneyLine=Number(event.moneyMultiplier||1)>1
? `💰 Dinheiro de recompensas: *${mult}x*\n`
: '💰 Dinheiro: *normal* — sem inflação de moeda\n'
const sentToAll=await sendTrackedXpEventStart(
`⚡🔥 *${title} COMEÇOU!* 🔥⚡
⏱️ Duração: *${Math.max(1,Math.round((endsAt-startsAt)/60000))} minutos*
${moneyLine}✨ XP: *${xpMult}x*
🎯 Evento focado em progressão, sem bônus de dinheiro, drops ou caixas.
⏰ Termina às *${endClock}*.`,
eventId
)
if(!sentToAll) return
raw.startAnnouncementId=eventId
console.log('[Eventos] evento de ganhos iniciado e anunciado')
await db.query(
"UPDATE trevo_settings SET value=$1::jsonb,updated_at=EXTRACT(EPOCH FROM NOW())::BIGINT WHERE key='double_reward_event'",
[JSON.stringify(raw)]
)
return
}
if(now>=endsAt && String(raw.startAnnouncementId||'')===eventId && String(raw.endAnnouncementId||'')!==eventId){
if(now>=endsAt+10*60*1000){
raw.endAnnouncementId=eventId
await db.query(
"UPDATE trevo_settings SET value=$1::jsonb,updated_at=EXTRACT(EPOCH FROM NOW())::BIGINT WHERE key='double_reward_event'",
[JSON.stringify(raw)]
)
return
}
if(String(raw.oneOffId||'')==='treino-alpha-2026-10-06-1900'){
await sendEventToGroups(
`⏱️ *CAÇADA ALPHA ENCERRADA!*
⚔️ Os bônus das Raids voltaram ao normal.
💰 Nenhuma fonte passiva de renda recebeu multiplicador durante o evento.`
)
raw.endAnnouncementId=eventId
await db.query(
"UPDATE trevo_settings SET value=$1::jsonb,updated_at=EXTRACT(EPOCH FROM NOW())::BIGINT WHERE key='double_reward_event'",
[JSON.stringify(raw)]
)
return
}
const title=String(raw.eventLabel||`EVENTO ${eventMultLabel(event.moneyMultiplier)}X`)
await sendEventToGroups(
`⏱️ *${title} ENCERRADO!*
✨ O bônus de XP acabou.
💰 A economia permaneceu sem multiplicador de dinheiro durante todo o evento.`
)
raw.endAnnouncementId=eventId
await db.query(
"UPDATE trevo_settings SET value=$1::jsonb,updated_at=EXTRACT(EPOCH FROM NOW())::BIGINT WHERE key='double_reward_event'",
[JSON.stringify(raw)]
)
}
}catch(err){
console.error('[EventoMultiplicador] falha nos avisos automáticos',err?.message||err)
}finally{
doubleRewardAnnouncementRunning=false
}
}
async function updateLuckyBoxAnnouncements(){
if(eventSchedulerClosed || trevoHealth.whatsapp!=='open' || luckyBoxAnnouncementRunning) return
luckyBoxAnnouncementRunning=true
try{
const event=await getLuckyBoxEvent()
const raw=(await db.query("SELECT value FROM trevo_settings WHERE key='lucky_box_event'")).rows[0]?.value||{}
const startsAt=Number(raw.startsAt||0)
const endsAt=Number(raw.endsAt||0)
if(!startsAt || !endsAt) return
const now=Date.now()
const eventId=`${startsAt}:${endsAt}:${raw.multiplier||2}`
if(event.active && String(raw.startAnnouncementId||'')!==eventId){
await sendEventToGroups(
`🍀🍀 *DOUBLE LUCKY COMEÇOU!* 🍀🍀
🎁 Durante *${Math.max(1,Math.round((endsAt-startsAt)/60000))} minutos*, ao abrir caixas:
✨ chances de raridade: *${Number(raw.multiplier||2)}X*
📦 Vale para Caixa da Sorte, Caixa Rara e Caixa Épica.
⏱️ Termina às *${new Date(endsAt).toLocaleTimeString('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit'})}*.
🛡️ Proteção de pico: *3s entre ações por jogador*; aberturas simultâneas são escalonadas.`
)
raw.startAnnouncementId=eventId
console.log('[Eventos] Double Lucky iniciado e anunciado')
await db.query(
"UPDATE trevo_settings SET value=$1::jsonb,updated_at=EXTRACT(EPOCH FROM NOW())::BIGINT WHERE key='lucky_box_event'",
[JSON.stringify(raw)]
)
return
}
if(now>=endsAt && String(raw.startAnnouncementId||'')===eventId && String(raw.endAnnouncementId||'')!==eventId){
if(now>=endsAt+10*60*1000){
raw.endAnnouncementId=eventId
await db.query(
"UPDATE trevo_settings SET value=$1::jsonb,updated_at=EXTRACT(EPOCH FROM NOW())::BIGINT WHERE key='lucky_box_event'",
[JSON.stringify(raw)]
)
return
}
await sendEventToGroups(
`🍀 *DOUBLE LUCKY ENCERRADO!*
🎁 As chances das caixas voltaram ao normal.
🔥 Obrigado a quem participou dos eventos!`
)
raw.endAnnouncementId=eventId
await db.query(
"UPDATE trevo_settings SET value=$1::jsonb,updated_at=EXTRACT(EPOCH FROM NOW())::BIGINT WHERE key='lucky_box_event'",
[JSON.stringify(raw)]
)
}
}catch(err){
console.error('[DoubleLucky] falha nos avisos automáticos',err?.message||err)
}finally{
luckyBoxAnnouncementRunning=false
}
}
if(doubleRewardEventScheduler)clearInterval(doubleRewardEventScheduler)
if(luckyBoxEventScheduler)clearInterval(luckyBoxEventScheduler)

let ownerEventTimers=[]
async function refreshOwnerEventTimers(){
  for(const timer of ownerEventTimers)clearTimeout(timer)
  ownerEventTimers=[]
  if(trevoHealth.whatsapp!=='open')return
  await announceOwnerEventTransitions(sendEventToGroups)
  const events=await listOwnerEvents()
  const gatheringTransitions=await refreshGatheringEvent(db,sendEventToGroups).catch(err=>{console.error('[Coleta V2]',err?.message||err);return []})
  for(const timestamp of [...new Set([...ownerEventNextTransitions(events),...gatheringTransitions])]){
    const timer=setTimeout(()=>{
      void refreshOwnerEventTimers().catch(err=>console.error('[Eventos Owner] agendamento',err?.message||err))
    },Math.min(2**31-1,Math.max(1000,timestamp-Date.now())))
    timer.unref?.()
    ownerEventTimers.push(timer)
  }
}

async function refreshEcoScheduledEvents(){
if(!neonEcoMode)return
for(const t of globalThis.__alphaEcoNoticeTimers||[])clearTimeout(t)
globalThis.__alphaEcoNoticeTimers=[]
try{
const {rows}=await db.query("SELECT key,value FROM trevo_settings WHERE key IN ('double_reward_event','lucky_box_event')")
const now=Date.now()
for(const entry of rows){
const v=entry.value||{}
const start=Number(v.startsAt||v.startedAt||0),end=Number(v.endsAt||0)
if(!start||!end||end<=now)continue
for(const stamp of [start,end]){
if(stamp<=now)continue
const delay=Math.min(2**31-1,Math.max(1000,stamp-now+700))
const timer=setTimeout(async()=>{
if(entry.key==='double_reward_event')await updateDoubleRewardAnnouncements()
else await updateLuckyBoxAnnouncements()
await refreshEcoScheduledEvents()
},delay)
timer.unref?.()
globalThis.__alphaEcoNoticeTimers.push(timer)
}
}
}catch(err){console.error('[Neon Eco] falha no agendamento de eventos',err?.message||err)}
}
if(neonEcoMode){
// One lightweight check per minute detects externally activated XP events.
doubleRewardEventScheduler=setInterval(updateDoubleRewardAnnouncements,60*1000)
doubleRewardEventScheduler.unref?.()
luckyBoxEventScheduler=null
for(const t of globalThis.__alphaEcoNoticeTimers||[])clearTimeout(t)
globalThis.__alphaEcoNoticeTimers=[]
doubleRewardStartupTimer=setTimeout(async()=>{
await updateDoubleRewardAnnouncements()
await updateLuckyBoxAnnouncements()
await refreshEcoScheduledEvents()
console.log('[Neon Eco] avisos agendados; verificação leve de XP a cada 60s')
},3000)
doubleRewardStartupTimer.unref?.()
}else{
doubleRewardEventScheduler=setInterval(updateDoubleRewardAnnouncements,30000)
doubleRewardEventScheduler.unref?.()
doubleRewardStartupTimer=setTimeout(updateDoubleRewardAnnouncements,3000)
doubleRewardStartupTimer.unref?.()
luckyBoxEventScheduler=setInterval(updateLuckyBoxAnnouncements,30000)
luckyBoxEventScheduler.unref?.()
luckyBoxStartupTimer=setTimeout(updateLuckyBoxAnnouncements,3500)
luckyBoxStartupTimer.unref?.()
}
async function senderIsGroupAdmin(chatJid,userJid){
if(userJid===ownerJid) return true
if(!chatJid?.endsWith('@g.us')) return false
try{
const meta=await sock.groupMetadata(chatJid)
const p=meta.participants?.find(x=>
x.id===userJid ||
x.jid===userJid ||
x.lid===userJid ||
x.phoneNumber===userJid
)
return Boolean(p?.admin)
}catch(err){
console.error('[grupo] falha ao validar admin',err?.message||err)
return false
}
}
async function groupModuleEnabled(chatJid,key){
if(!chatJid?.endsWith('@g.us')) return true
const settings=await getGroupSettings(chatJid)
return settings?.[key]!==false
}
// O JID real e descoberto pelo nome autenticado do WhatsApp apenas uma vez.
// Apos o registro, nenhuma mudanca de nome pode redirecionar o bloqueio.
async function isSupportRestrictedInGroup(chatJid){
if(!chatJid?.endsWith('@g.us'))return false
const registered=await getSupportBlockedGroupJid()
if(registered)return isSupportBlockedGroupJid(chatJid,registered)
let meta
try{
meta=await sock.groupMetadata(chatJid)
}catch(err){
console.warn('[suporte] falha ao obter metadata do grupo para identificar restricao',err?.message||err)
return false
}
if(!isAlphaBotGroupSubject(meta?.subject))return false
const saved=await registerSupportBlockedGroupJid(chatJid)
console.info('[suporte] grupo protegido identificado por JID autenticado')
return isSupportBlockedGroupJid(chatJid,saved)
}
async function currentGroupPlayerJids(chatJid){
if(!chatJid?.endsWith('@g.us')) return []
try{
const meta=await sock.groupMetadata(chatJid)
const resolved=await Promise.all((meta?.participants||[]).map(async participant=>{
const candidates=[participant?.phoneNumber,participant?.pn,participant?.id,participant?.jid,participant?.lid].filter(Boolean)
for(const candidate of candidates){
const jid=await resolvePlayerJid(sock,chatJid,candidate)
if(jid?.endsWith('@s.whatsapp.net')) return canonicalPlayerJid(jid)
}
return null
}))
return [...new Set(resolved.filter(Boolean))]
}catch(err){
console.error('[ranking] falha ao listar participantes',err?.message||err)
return []
}
}
async function showShopCategoryMenu(chat,sender,reply){
setQuickFlow(chat,sender,'shop_category',{},90000)
await reply(
`🍀 *LOJA DO ALPHA BOT*
1️⃣ 🧪 Consumíveis
2️⃣ ⚔️ Armas
3️⃣ 🛡️ Armaduras
4️⃣ 👢 Botas
5️⃣ 🎁 Caixas
6️⃣ 🎭 Diversão
7️⃣ 🚗 Carros
8️⃣ 🚲🏍️ Bicicletas e motos
9️⃣ 🔑 Chaves de Raid
12️⃣ 🛡️ Escudos Anti-Crítico
0️⃣ Sair
_Responda só com o número._`
)
}
async function showBoxQuantityMenu(chat,sender,reply,box){
const stock=Number(box?.quantity||0)
setQuickFlow(chat,sender,'inventory_box_qty',{
boxId:box.item_id,
boxName:box.name,
stock
},90000)
await reply(
`🎁 *${box.name.toUpperCase()}*
Você possui: *${stock}*
1️⃣ Abrir 1
2️⃣ Abrir 5
3️⃣ Abrir 10
4️⃣ Abrir todas
5️⃣ Escolher quantidade
9️⃣ Voltar
0️⃣ Sair`
)
}
const isEventInsignia=item=>Boolean(item && (
String(item.item_id||'').startsWith('insignia_') ||
Boolean(relicCatalog[item.item_id])
))
const isEnchantStone=item=>String(item?.item_id||'').startsWith('pedra_') && String(item.item_id).endsWith('_alpha')
const isUsableConsumable=item=>item?.category==='consumable'&&!isEnchantStone(item)
async function showInventoryMenu(chat,sender,reply){
const items=await getInventory(sender)
if(!items.length){
clearQuickFlow(chat,sender)
await reply('🎒 Seu inventário está vazio.')
return
}
const count=category=>items.filter(i=>i.category===category).length
const potions=items.filter(isUsableConsumable)
const boxes=items.filter(i=>BOX_IDS.includes(i.item_id))
const others=items.filter(i=>!['weapon','armor','helmet','boots','shield','consumable'].includes(i.category) && !BOX_IDS.includes(i.item_id) && !isEventInsignia(i))
const relicItems=items.filter(isEventInsignia)
setQuickFlow(chat,sender,'inventory_category',{},5*60*1000)
await reply(
'🎒 *INVENTÁRIO*\n\n'+
'1️⃣ ⚔️ Armas — '+count('weapon')+' tipos\n'+
'2️⃣ 🛡️ Armaduras — '+count('armor')+' tipos\n'+
'3️⃣ 🪖 Elmos — '+count('helmet')+' tipos\n'+
'4️⃣ 👢 Botas — '+count('boots')+' tipos\n'+
'5️⃣ 🧪 Consumíveis — '+potions.reduce((a,i)=>a+Number(i.quantity),0)+' un.\n'+
'   🐾 Poções de pet: '+potions.filter(i=>String(i.item_id).startsWith('pocao_pet_')).reduce((a,i)=>a+Number(i.quantity),0)+' un.\n'+
'6️⃣ 🎁 Caixas — '+boxes.reduce((a,i)=>a+Number(i.quantity),0)+' un.\n'+
'7️⃣ 🧩 Materiais de Raid / Outros — '+others.length+' tipos\n'+
'8️⃣ 💰 Vender / descartar itens\n'+
'9️⃣ ⚜️ Insígnias — '+relicItems.length+' tipos\n'+
'11️⃣ ✨ Encantamentos — '+items.filter(isEnchantStone).reduce((a,i)=>a+Number(i.quantity),0)+' pedra(s)\n'+
'12️⃣ 🛡️ Escudos — '+count('shield')+' tipos\n\n'+
'🔟 Voltar\n0️⃣ Sair'
)
}
const EQUIPMENT_BONUS_FIELDS={
atk:['⚔️','ATK'],def:['🛡️','DEF'],hp:['❤️','HP'],spd:['💨','VEL'],crit:['🎯','CRIT'],damage:['💥','DANO adicional'],atkPct:['⚔️','ATK percentual'],defPct:['🛡️','DEF percentual'],hpPct:['❤️','HP percentual'],critResist:['🛡️','RESIST. CRIT (p.p.)'],critGuard:['🧱','PROTEÇÃO DO BÔNUS CRÍTICO'],dodge:['🌀','ESQUIVA']
}
const gearStatKeys=category=>{
const primary=category==='weapon'?'atk':category==='boots'?'spd':category==='shield'?'critResist':'def'
return [primary,...Object.keys(EQUIPMENT_BONUS_FIELDS).filter(key=>key!==primary)]
}
const gearStatValue=(key,value)=>{
const n=Number(value||0)
return ['crit','critResist','critGuard','damage','atkPct','defPct','hpPct','dodge'].includes(key)?(n*100).toLocaleString('pt-BR',{maximumFractionDigits:2})+(key==='critResist'?' p.p.':'%'):fmt(Math.round(n))
}
const gearStatsText=(stats,category)=>{
const keys=gearStatKeys(category)
return keys.map((key,i)=>{
const n=Number(stats?.[key]||0)
if(!n&&i!==0)return null
const [emoji,label]=EQUIPMENT_BONUS_FIELDS[key]
return emoji+' +'+gearStatValue(key,n)+' '+label
}).filter(Boolean).join(' • ')
}
const gearStatsChanges=(before,after,category)=>{
const keys=gearStatKeys(category)
return keys.map((key,i)=>{
const a=Number(before?.[key]||0),b=Number(after?.[key]||0)
if(!a&&!b&&i!==0)return null
const [emoji,label]=EQUIPMENT_BONUS_FIELDS[key]
return emoji+' '+label+': '+gearStatValue(key,a)+' → *'+gearStatValue(key,b)+'*'
}).filter(Boolean).join('\n')
}
// Exibe o bônus gravado no banco, não apenas os atributos-base da peça.
// Forjar ou upar muda estrelas/nível, mas não consome pedras já aplicadas.
const enchantmentsReceipt=rows=>{
const lines=(rows||[]).filter(row=>STONES[row.stone_id]&&Number(row.quantity)>0)
.map(row=>'💎 '+STONES[row.stone_id].name+' — '+stoneLevels(row).map(lv=>'Lv.'+lv+' '+stoneLevelLabel(STONES[row.stone_id],lv)).join(' • '))
return '\n✨ *ENCANTAMENTOS DA PEÇA (PRESERVADOS)*\n'+(lines.length?lines.join('\n'):'Nenhum encantamento registrado neste modelo.')
}
// Uma estrela de forja (🌟) nao e o nivel da copia (⭐).
const forgeStarsIcon=stars=>{
const n=Math.max(1,Math.min(5,Math.trunc(Number(stars)||1)))
return '★'.repeat(n)+'☆'.repeat(5-n)
}
const forgeBonusText=stars=>'+'+((Math.max(1,Math.trunc(Number(stars)||1))-1)*4)+'%'
const equipmentCopyLabel=i=>i.sourceKind==='star'
?'🌟 *FORJADA '+forgeStarsIcon(i.stars)+'* • bônus *'+forgeBonusText(i.stars)+'*'
:'⚪ *COMUM* • ×'+Number(i.tierQuantity||1)+' cópia(s)'
const activeCopyLabel=(p,category)=>{
const stars=Number(category==='weapon'?p?.weapon_stars:category==='armor'?p?.armor_stars:category==='helmet'?p?.helmet_stars:category==='shield'?p?.shield_stars:p?.boot_stars)
const level=Number(category==='weapon'?p?.weapon_level:category==='armor'?p?.armor_level:category==='helmet'?p?.helmet_level:category==='shield'?p?.shield_level:p?.boot_level)||1
return (stars>1?'🌟 FORJADA '+forgeStarsIcon(stars)+' ('+forgeBonusText(stars)+')':'⚪ COMUM')+' • ⭐ Lv.'+level
}
async function showEquipmentMenu(chat,sender,reply){
const [items,p]=await Promise.all([getInventory(sender),getCombatProfile(sender)])
const weapons=items.filter(i=>i.category==='weapon')
const armors=items.filter(i=>i.category==='armor')
const boots=items.filter(i=>i.category==='boots')
const helmets=items.filter(i=>i.category==='helmet')
const shields=items.filter(i=>i.category==='shield')
if(!weapons.length&&!armors.length&&!boots.length&&!helmets.length&&!shields.length){
clearQuickFlow(chat,sender)
await reply('⚙️ Você não possui armas, armaduras, elmos, botas ou escudos para equipar.')
return
}
setQuickFlow(chat,sender,'equip_category',{},5*60*1000)
const equippedStats=slot=>equipmentStatsAtLevel(p[slot+'_id'],Number(p[slot+'_level']||1),Number(p[slot+'_stars']||1))||{}
const weaponStats=equippedStats('weapon')
const armorStats=equippedStats('armor')
const bootStats=equippedStats('boot')
const helmetStats=equippedStats('helmet')
const shieldStats=equippedStats('shield')
const gearEnchants=await equipmentEnchantmentsByItem(db,sender,[p.weapon_id,p.armor_id,p.boot_id,p.helmet_id])
const decorated=(itemId,stats)=>gearStatsWithEnchants(stats,gearEnchants.get(itemId)||[],STONES)
await reply(
`⚙️ *EQUIPAR*
🗡️ Arma atual: *${p.weapon_name} Lv.${Number(p.weapon_level||1)}${Number(p.weapon_stars||1)>1?' • 🌟 '+Number(p.weapon_stars)+'/5':''}* — ${gearStatsText(decorated(p.weapon_id,weaponStats),'weapon')}
🛡️ Armadura atual: *${p.armor_name} Lv.${Number(p.armor_level||1)}${Number(p.armor_stars||1)>1?' • 🌟 '+Number(p.armor_stars)+'/5':''}* — ${gearStatsText(decorated(p.armor_id,armorStats),'armor')}
👢 Botas atuais: *${p.boot_name||'Nenhuma'} Lv.${Number(p.boot_level||1)}${Number(p.boot_stars||1)>1?' • 🌟 '+Number(p.boot_stars)+'/5':''}* — ${gearStatsText(decorated(p.boot_id,bootStats),'boots')}
🪖 Elmo atual: *${p.helmet_name||'Nenhum'} Lv.${Number(p.helmet_level||1)}${Number(p.helmet_stars||1)>1?' • 🌟 '+Number(p.helmet_stars)+'/5':''}* — ${gearStatsText(decorated(p.helmet_id,helmetStats),'helmet')}
🛡️ Escudo atual: *${p.shield_name||'Nenhum'} Lv.${Number(p.shield_level||1)}${Number(p.shield_stars||1)>1?' • 🌟 '+Number(p.shield_stars)+'/5':''}* — ${p.shield_id?gearStatsText(shieldStats,'shield'):'Nenhum'}
O que deseja trocar?
1️⃣ ⚔️ *Arma* — ${weapons.length} opção(ões)
2️⃣ 🛡️ *Armadura* — ${armors.length} opção(ões)
3️⃣ 👢 *Botas* — ${boots.length} opção(ões)
4️⃣ 🪖 *Elmo* — ${helmets.length} opção(ões)
5️⃣ 🛡️ *Escudo* — ${shields.length} opção(ões)
9️⃣ Voltar ao inventário
0️⃣ Sair`
)
}
async function showEquipmentTypeMenu(chat,sender,reply,category){
const [items,p]=await Promise.all([getInventory(sender),getCombatProfile(sender)])
const filtered=items.filter(i=>i.category===category)
const isWeapon=category==='weapon'
const isArmor=category==='armor'
const isHelmet=category==='helmet'
const isShield=category==='shield'
const title=isWeapon?'⚔️ *ESCOLHA UMA ARMA*':isArmor?'🛡️ *ESCOLHA UMA ARMADURA*':isHelmet?'🪖 *ESCOLHA UM ELMO*':isShield?'🛡️ *ESCOLHA UM ESCUDO*':'👢 *ESCOLHA UMA BOTA*'
if(!filtered.length){
setQuickFlow(chat,sender,'equip_category',{},5*60*1000)
await reply(title+'\n\nVocê não possui itens desta categoria.\n\n9️⃣ Voltar\n0️⃣ Sair')
return
}
setQuickFlow(chat,sender,'equip_select',{items:filtered.map(i=>i.item_id),category},5*60*1000)
const gearEnchants=await equipmentEnchantmentsByItem(db,sender,filtered.map(i=>i.item_id))
const activeId=isWeapon?p.weapon_id:isArmor?p.armor_id:isHelmet?p.helmet_id:isShield?p.shield_id:p.boot_id
let text=title+'\n\n'
filtered.forEach((i,idx)=>{
const active=activeId===i.item_id
const tiers=(i.upgrade_distribution||[]).filter(c=>Number(c.quantity)>0)
const itemEnchants=gearEnchants.get(i.item_id)||[]
text+='*'+(idx+1)+'.* '+rarityLabel(i.rarity)+' — *'+i.name+'*\n'
text+='   📦 *'+Number(i.quantity||0)+' unidade(s)*'+(active?' • ✅ EQUIPADO':'')+'\n'
for(const c of tiers){
const forged=Number(c.stars||1)>1
const level=Number(c.level||1)
const stars=forged?Number(c.stars):1
const stats=gearStatsWithEnchants(equipmentStatsAtLevel(i.item_id,level,stars)||getEquipmentInfo(i.item_id)||{},itemEnchants,STONES)
text+='   '+(forged?'🌟 *FORJADA '+forgeStarsIcon(stars)+'* ('+forgeBonusText(stars)+')':'⚪ *COMUM* ×'+Number(c.quantity||1))+' • ⭐ Lv.'+level+'\n'
text+='      '+gearStatsText(stats,category)+'\n'
}
if(!tiers.length){
const level=Number(i.equipment_level||1)
text+='   ⚪ COMUM • ⭐ Lv.'+level+'\n'
text+='      '+gearStatsText(gearStatsWithEnchants(equipmentStatsAtLevel(i.item_id,level)||getEquipmentInfo(i.item_id)||{},itemEnchants,STONES),category)+'\n'
}
if(itemEnchants.length)text+='   💎 Encantamentos aplicados: '+itemEnchants.filter(e=>STONES[e.stone_id]).map(e=>STONES[e.stone_id].label+' ×'+Number(e.quantity)).join(' • ')+'\n'
if(active)text+='   ✅ *Em uso:* '+activeCopyLabel(isHelmet?{...p,helmet_level:Number(i.equipment_level||1)}:p,category)+'\n'
text+='   🎒 Reservas: '+Math.max(0,Number(i.quantity||0)-(active?1:0))+'\n\n'
})
text+='📌 Atributos atuais incluem nível, forja e pedras do modelo. Bônus percentuais contribuem para o personagem, sujeitos aos limites globais. *⭐ Lv.* indica nível. *🌟 ★★* indica forja (+4% por estrela adicional).\n'
text+='🔎 Cada copia tem atributos proprios; o bot utiliza automaticamente a mais forte do mesmo modelo.\n\n'
text+='👉 Responda apenas o número do modelo.\n9️⃣ Voltar\n0️⃣ Sair'
await reply(text)
}
async function showSellMenu(chat,sender,reply){
const items=(await getInventory(sender)).filter(i=>i.sellable!==false)
const p=await getCombatProfile(sender)
const equippedIds=new Set([p.weapon_id,p.armor_id,p.boot_id,p.helmet_id,p.shield_id].filter(Boolean))
const equipment=items.filter(i=>['weapon','armor','boots','helmet','shield'].includes(i.category)&&Number(i.sellable_quantity||0)>0)
const potions=items.filter(i=>POTION_SELL_IDS.includes(i.item_id))
const raid=items.filter(i=>RAID_SELL_IDS.includes(i.item_id)&&Number(i.sellable_quantity||0)>0)
const others=items.filter(i=>!['weapon','armor','boots','helmet','shield'].includes(i.category)&&!POTION_SELL_IDS.includes(i.item_id)&&!RAID_SELL_IDS.includes(i.item_id)&&(!classesOnlyRebootEnabled()||!isSaleStone(i.item_id))&&Number(i.sellable_quantity||0)>0)
const stones=classesOnlyRebootEnabled()?freeStoneSales(items):[]
if(!equipment.length&&!potions.length&&!raid.length&&!others.length&&!stones.length){
clearQuickFlow(chat,sender)
await reply('💰 Você não possui itens vendáveis agora.')
return
}
setQuickFlow(chat,sender,'inventory_sell_category',{},5*60*1000)
await reply(
`💰 *VENDER ITENS*
Escolha o que deseja vender:
1️⃣ ⚔️ *Equipamentos* — inclusive lendários e forjados livres
2️⃣ 🧪 *Poções e cura* — jogador e pet
3️⃣ 🧩 *Itens de Raid* — materiais e chaves
4️⃣ 🎁 *Outros* — eventos, insígnias reservas e materiais especiais${classesOnlyRebootEnabled()?'\n5️⃣ 💎 *Pedras* — vender em quantidade ou por raridade':''}
🔒 Apenas a cópia equipada/insígnia ativa fica protegida.
⚠️ Venda de forjados e itens exclusivos é definitiva.
9️⃣ Voltar ao inventário
0️⃣ Sair`
)
}
async function showStoneSaleMenu(chat,sender,reply){
 if(!classesOnlyRebootEnabled())return showSellMenu(chat,sender,reply)
 const rows=freeStoneSales(await getInventory(sender))
 if(!rows.length){clearQuickFlow(chat,sender);return reply('💎 Nenhuma pedra livre vendável. Pedras aplicadas ficam protegidas.')}
 const count=r=>rows.filter(i=>i.rarity===r).reduce((n,i)=>n+i.maxAll,0)
 setQuickFlow(chat,sender,'inventory_stone_sale_menu',{},5*60*1000)
 await reply('💎 *VENDER PEDRAS*\n\n1️⃣ Comuns ('+fmt(count('common'))+')\n2️⃣ Raras ('+fmt(count('rare'))+')\n3️⃣ Épicas ('+fmt(count('epic'))+')\n4️⃣ Lendárias ('+fmt(count('legendary'))+')\n5️⃣ Comuns + raras\n6️⃣ Todas, exceto lendárias\n7️⃣ Escolher pedra e quantidade\n8️⃣ Repetidas (mantém 1 de cada; exclui lendárias)\n9️⃣ Voltar\n0️⃣ Sair\n\n🔒 Apenas pedras livres. Toda venda exige confirmação.')
}
async function showSellItemsMenu(chat,sender,reply,category){
const items=(await getInventory(sender)).filter(i=>i.sellable!==false)
const p=await getCombatProfile(sender)
const equippedIds=new Set([p.weapon_id,p.armor_id,p.boot_id,p.helmet_id,p.shield_id].filter(Boolean))
let filtered=[]
let title=''
if(category==='equipment'){
title='⚔️ *VENDER EQUIPAMENTOS*'
filtered=items.filter(i=>['weapon','armor','boots','helmet','shield'].includes(i.category)&&Number(i.sellable_quantity||0)>0)
}else if(category==='potions'){
title='🧪 *VENDER POÇÕES E CURA*'
filtered=items.filter(i=>POTION_SELL_IDS.includes(i.item_id)&&Number(i.sellable_quantity||0)>0)
}else if(category==='raid'){
title='🧩 *VENDER ITENS DE RAID*'
filtered=items.filter(i=>RAID_SELL_IDS.includes(i.item_id)&&Number(i.sellable_quantity||0)>0)
}else if(category==='stones'&&classesOnlyRebootEnabled()){
title='💎 *VENDER PEDRAS LIVRES*'
filtered=freeStoneSales(items)
}else if(category==='other'){
title='🎁 *VENDER OUTROS ITENS*'
filtered=items.filter(i=>!['weapon','armor','boots','helmet','shield'].includes(i.category)&&!POTION_SELL_IDS.includes(i.item_id)&&!RAID_SELL_IDS.includes(i.item_id)&&(!classesOnlyRebootEnabled()||!isSaleStone(i.item_id))&&Number(i.sellable_quantity||0)>0)
}else{
return showSellMenu(chat,sender,reply)
}
if(!filtered.length){
setQuickFlow(chat,sender,'inventory_sell_category',{},5*60*1000)
await reply(title+'\n\nNenhum item vendável nesta categoria.\n\n9️⃣ Voltar\n0️⃣ Sair')
return
}
setQuickFlow(chat,sender,'inventory_sell_select',{items:filtered,category},5*60*1000)
let text=title+'\n\n'
filtered.forEach((i,idx)=>{
const levelLine=['weapon','armor','boots'].includes(i.category)&&Number(i.equipment_level||1)>1 ? ' • ⭐ Lv.'+Number(i.equipment_level) : ''
text+='*'+(idx+1)+'.* '+rarityLabel(i.rarity)+' — *'+i.name+'* ×'+i.quantity+levelLine+'\n'
const saleCount=Math.max(0,Number(i.sellable_quantity||0))
const protectedCount=Math.max(0,Number(i.quantity||0)-saleCount)
text+='   Vendáveis: *'+fmt(saleCount)+'* • R$ '+fmt(i.sell_unit)+' cada\n'
if(protectedCount) text+='   🔒 Protegidas (equipadas): *'+fmt(protectedCount)+'*\n'
if(Number(i.forged_level||0)>0) text+='   🌟 Forjado: pode vender a cópia não equipada.\n'
if(Number(i.upgrade_refund||0)>0) text+='   ♻️ Venda das cópias livres: *+R$ '+fmt(i.upgrade_refund)+'* pelos upgrades\n'
})
text+='\n🚀 *VENDA EM MASSA*\nDigite *T* — vender todas as unidades vendáveis '+(category==='stones'?'exceto lendárias':'de TODOS os itens desta lista')+'\nDigite *R* — vender só os repetidos (mantém 1 de cada)\n🔒 Itens equipados ficam protegidos. A venda exige confirmação.\n'
if(category==='stones') text+='\n🌟 T/R excluem lendárias. Escolha explicitamente o número de uma lendária para vender.\n'
text+='\n👉 Um item: mande só o número.\n📦 Vários: *1,3,5*\n'
text+='\nAo selecionar vários:\n1️⃣ vender tudo\n2️⃣ vender só repetidos\n3️⃣ descartar tudo\n'
text+='\n99️⃣ Voltar às categorias\n0️⃣ Sair'
await reply(text)
}
function quotedGearRefund(item,qty){
 if(Array.isArray(item.upgradeRefundSteps))return Math.floor(item.upgradeRefundSteps.filter(s=>s.at<=qty).reduce((n,s)=>n+Number(s.basis||0),0)/2)
 return !item.equipped&&qty===Number(item.quantity)?Number(item.upgradeRefund||0):0
}
async function showSellBatchConfirmation(chat,sender,reply,items,mode){
const batch=[]
const skipped=[]
for(const item of items||[]){
const maxAll=Math.max(0,Number(item.maxAll||0))
const qty=mode==='sell_duplicates'
? Math.min(maxAll,Math.max(0,Number(item.duplicates||0)))
: mode==='discard_all'
? (item.rarity==='legendary'?0:Math.min(maxAll,Math.max(0,Number(item.regularSellable||0))))
: maxAll
if(qty<1){
skipped.push(item.name)
continue
}
const upgradeRefundApplied=mode==='discard_all'?0:quotedGearRefund(item,qty)
batch.push({...item,qty,upgradeRefundApplied})
}
if(!batch.length){
await reply(mode==='sell_duplicates'
? '♻️ Não há cópias repetidas disponíveis para venda nesta seleção.'
: '🔒 Nenhum dos itens selecionados pode ser alterado.')
return
}
if(batch.length>50 || batch.some(i=>!Number.isSafeInteger(i.qty)||i.qty>9999)){
await reply('⚠️ Lote muito grande. Selecione menos tipos ou quantidades por vez (máximo: 50 tipos e 9.999 unidades por tipo). Nenhum item foi alterado.')
return
}
if(mode==='discard_all'){
let text='⚠️ *CONFIRMAR DESCARTE EM LOTE*\n\n'
batch.forEach(i=>{text+='• *'+i.name+'* ×'+i.qty+'\n'})
text+='\n🗑️ Unidades que serão apagadas: *'+batch.reduce((s,i)=>s+i.qty,0)+'*'
text+='\n💰 Você receberá: *R$ 0*'
text+='\n\n⚠️ Essa ação não pode ser desfeita.\n\n1️⃣ Confirmar descarte\n2️⃣ Cancelar'
setQuickFlow(chat,sender,'inventory_discard_batch_confirm',{batch},90000)
await reply(text)
return
}
const total=batch.reduce((sum,i)=>sum+(i.qty*i.unit)+Number(i.upgradeRefundApplied||0),0)
let text='⚠️ *CONFIRMAR VENDA EM LOTE*\n\n'
batch.forEach(i=>{
const base=i.qty*i.unit
text+='• *'+i.name+'* ×'+i.qty+' — R$ '+fmt(base+Number(i.upgradeRefundApplied||0))
if(Number(i.upgradeRefundApplied||0)>0) text+=' _(inclui +R$ '+fmt(i.upgradeRefundApplied)+' dos upgrades)_'
text+='\n'
})
text+='\n🧮 Unidades: *'+batch.reduce((s,i)=>s+i.qty,0)+'*'
text+='\n💵 Total estimado: *R$ '+fmt(total)+'*'
if(batch.some(i=>i.rarity==='legendary')) text+='\n🌟 Atenção: inclui itens lendários.'
if(skipped.length) text+='\n⏭️ Sem unidades para vender: '+skipped.join(', ')
text+='\n🔒 Equipados permanecem protegidos.'
text+='\n\n1️⃣ Confirmar venda\n2️⃣ Cancelar'
setQuickFlow(chat,sender,'inventory_sell_batch_confirm',{batch},90000)
await reply(text)
}
function legendaryPetBulkReceipt(result){
let text='🔮 *INVOCAÇÃO DE PETS EM LOTE CONCLUÍDA!*\n\n'
text+='🏰 Raid Lv.'+result.altar.raidLevel+' — '+result.altar.materialName+'\n'
text+='🎲 Invocações realizadas: *'+result.attempts+'*\n'
text+='✨ Pets novos: *'+result.newPets.length+'*\n'
text+='♻️ Repetidos convertidos: *'+result.duplicateCount+'*\n'
if(result.newPets.length){
text+='\n🐾 *NOVOS PETS*\n'
for(const p of result.newPets)text+='• '+p.name+' — ID '+p.id+' ('+p.chance+'%)\n'
}
text+='\n💰 Devolução por repetidos: *R$ '+fmt(result.cashRefund)+'*'
text+='\n🧩 Fragmentos devolvidos por repetidos: *+'+result.fragmentRefund+'*'
text+='\n📦 '+result.altar.materialName+' restantes: *'+result.remaining.material+'*'
text+='\n🧩 Universais restantes: *'+result.remaining.universal+'*'
if(result.hitLimit)text+='\n⚠️ Limite de 30 invocações por operação. Ainda há materiais: use *!invocarpet '+String(LEGENDARY_PET_SUMMONS.findIndex(a=>a.materialId===result.altar.materialId)+1)+' todos* novamente.'
text+='\n\n✅ Pets novos adicionados à coleção. *!meuspets* para consultar.'
return text
}
// O uso do Vale Domador abre um menu; só a confirmação debita o item.
const voucherPetFlowDeps=()=>({
  pool:db,altars:LEGENDARY_PET_SUMMONS,petMaxHp,petMaxEnergy,
  styleLabel:petStyleLabel,getInventory,listPets
})
function voucherPetFlowTools(chat,sender){
  return {
    setFlow:(stage,data,ttl)=>setQuickFlow(chat,sender,stage,data,ttl),
    clearFlow:()=>clearQuickFlow(chat,sender)
  }
}
async function openRaidPetVoucherMenu(chat,sender,reply,raidLevel=null){
  return startRaidPetVoucherFlow({
    sender,reply,requestedRaid:raidLevel,
    ...voucherPetFlowTools(chat,sender),...voucherPetFlowDeps()
  })
}
async function openCollarMenu(chat,sender,reply,stage='main',data={},input){
 return collarMenu({jid:sender,chat,stage,data,input,reply,fmt,
 setFlow:(s,d,t)=>setQuickFlow(chat,sender,s,d,t),clearFlow:()=>clearQuickFlow(chat,sender),
 api:{catalog:getPetCollarCatalog,pets:listPets,inventory:getInventory,team:getPetTeam,buy:buyPetCollar,craft:craftPetCollar,equip:equipPetCollar}})
}
async function handleQuickGameFlow({sock,chat,sender,body,reply,msg,isOwner=false,isGroup=false}){
let flow=getQuickFlow(chat,sender)
if(!flow){
flow=await recoverQuickFlow(chat,sender)
}
if(!flow) return false
if(String(flow.stage||'').startsWith('pet_adopt_')){
clearQuickFlow(chat,sender)
await reply('🐾 *ADOÇÃO COMUM DESATIVADA*\n\nOs pets já adquiridos permanecem na coleção.\n🔮 Use *!invocarpet* para o Altar Lendário ou *!meuspets* para administrar seus pets.')
return true
}
let nativeFlowSelection=''
try{
const params=msg?.message?.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson
if(params){
const parsed=JSON.parse(params)
nativeFlowSelection=parsed?.id || parsed?.row_id || parsed?.selectedRowId || ''
}
}catch{}
const listSelection=
nativeFlowSelection ||
msg?.message?.listResponseMessage?.singleSelectReply?.selectedRowId ||
msg?.message?.templateButtonReplyMessage?.selectedId ||
msg?.message?.buttonsResponseMessage?.selectedButtonId ||
''
const rawInput=String(listSelection || body || '').trim()
const input=rawInput.toLowerCase()
if(flow.stage==='arena_select'){
 if(!classesOnlyRebootEnabled()){clearQuickFlow(chat,sender);return true}
 if(input==='0'){clearQuickFlow(chat,sender);await reply('Arena encerrada.');return true}
 const difficulty={'1':'easy','2':'medium','3':'hard'}[input]
 if(!difficulty){await reply('Escolha 1, 2, 3 ou 0 para sair.');return true}
 if(isGroup&&!isOwner&&!(await groupModuleEnabled(chat,'rpg_enabled'))){clearQuickFlow(chat,sender);await reply('🔒 RPG desativado neste grupo.');return true}
 if(!(await allowEventPlayerAction(chat,sender,isOwner)))return true
 clearQuickFlow(chat,sender)
 const r=await arenaBattle(sender,difficulty)
 if(!r.ok){await reply(r.arenaLimit?'⚔️ As '+ARENA_DAILY_LIMIT+' tentativas de hoje acabaram.':'⏳ Você poderá batalhar novamente em '+duration(r.remaining)+'.');return true}
 await notifyDailyActivity(r.mission,reply)
 const report=formatCompactPvpBattleReport(r).replace('DUELO ALPHA','ARENA ALPHA')
 await reply(report+'\n\n🎯 Tentativas restantes: '+r.remainingAttempts+'/'+ARENA_DAILY_LIMIT+(r.petEnergyUsed?' • ⚡ -'+r.petEnergyUsed+' energia do pet':'')+(r.won?'\n🐾 XP pet: +'+fmt(r.petXpGain||0)+' • 💎 Fragmentos universais: +'+fmt(r.fragments||0)+'\n✅ Vitória válida para a missão diária.':'')+(r.achievement?'\n🏅 Conquista: '+r.achievement:'')+'\nSem alteração no ranking PvP.')
 return true
}
if(String(flow.stage||'').startsWith('collar_')){
 if(isGroup&&!isOwner&&!(await groupModuleEnabled(chat,'rpg_enabled'))){clearQuickFlow(chat,sender);await reply('🔒 RPG desativado neste grupo.');return true}
 if(getQuickFlow(chat,sender)!==flow)return true
 await openCollarMenu(chat,sender,reply,flow.stage.slice(7),flow.data,input)
 return true
}
if(flow.stage===RAID_LOTE_NUMERIC_CONFIRM_STAGE){
  const decision=raidLoteNumericDecision(input)
  if(decision==='cancel'||['0','cancelar','cancel','sair'].includes(input)){
    clearQuickFlow(chat,sender)
    await reply('❌ *RAIDLOTE 2.0 CANCELADO*\nNenhuma sessão iniciada e nenhuma chave ou valor consumido.')
    return true
  }
  if(decision!=='confirm'){
    await reply('⚔️ *RAIDLOTE 2.0*\nResponda somente *1 — Confirmar* ou *2 — Cancelar*.')
    return true
  }
  const level=Number(flow.data?.level),hours=Number(flow.data?.hours)
  const requestKey=String(flow.data?.requestKey||'')
  if(!classesOnlyRebootEnabled()||!raidLoteV1Enabled ||
    ![4,8,12].includes(hours) || level===70 ||
    !getRaidCatalog().some(x=>Number(x.level)===level) ||
    !/^wa:[a-f0-9]{64}$/.test(requestKey)){
    clearQuickFlow(chat,sender)
    await reply('⚠️ Prévia do Raidlote inválida ou indisponível. Consulte novamente com *!raidlote 15 8h*. Nenhuma sessão foi ativada.')
    return true
  }
  // A chave nasce do pedido de prévia: resposta 1 repetida não cria
  // sessões duplicadas, mesmo com IDs de mensagens diferentes.
  const activated=await startTimedRaidLoteSession(db,
    {jid:sender,level,durationHours:hours,requestKey,confirmed:true,usePet:flow.data?.usePet!==false,quotedPlayerLevel:flow.data?.rewardPlayerLevel??null},
    {getCatalog:getRaidCatalog})
  clearQuickFlow(chat,sender)
  await reply((activated.alreadyPurchased?'✅ *SESSÃO JÁ REGISTRADA*':'✅ *RAIDLOTE AUTOMÁTICO ATIVADO*')
    +'\n⚔️ Raid Lv.'+level+' • '+hours+' horas'
    +'\n🐾 '+(activated.job?.use_pet===false?'Sem pets durante todo o pacote':'Com pets')
    +'\n'+raidLoteRelativeText(raidLoteRelativePolicy(activated.job?.reward_player_level,level,activated.job?.reward_rule_version??null))
    +'\n⚡ Primeira Raid: imediata, na próxima verificação do bot (até 8s)'
    +'\n🔄 Ao terminar uma Raid, começa outra sem espera de 80 minutos'
    +'\n💳 Chave e taxa cobradas apenas ao iniciar CADA tentativa'
    +'\n🛑 Encerra por tempo, morte, falta de saldo ou cancelamento'
    +'\n📊 Acompanhe: !raidlote status')
  return true
}
if(['mining_pickaxe','mining_duration'].includes(flow.stage)){
if(!miningRuntimeEnabled()){clearQuickFlow(chat,sender);return true}
if(isGroup&&!isOwner&&!(await groupModuleEnabled(chat,'progression_enabled'))){clearQuickFlow(chat,sender);await reply('🔒 Progressão desativada neste grupo.');return true}
if(getQuickFlow(chat,sender)!==flow)return true
return await handleMiningDurationFlow({db,stage:flow.stage,data:flow.data,input,sender,reply,
setFlow:(next,values,ttl)=>setQuickFlow(chat,sender,next,values,ttl),clearFlow:()=>clearQuickFlow(chat,sender)})
}
if(['0','sair','cancelar','cancel'].includes(input)){
clearQuickFlow(chat,sender)
await reply(String(flow.stage||'').startsWith('pet_adopt_')?'✅ Adoção encerrada. Use *!adotar* para abrir novamente.':String(flow.stage||'').startsWith('pet_collection_')?'✅ Coleção encerrada. Use *!meuspets* para abrir novamente.':String(flow.stage||'').startsWith('enchant_')?'✅ Encantamento cancelado. Nenhuma pedra consumida. Use *!encantar* para voltar.':'✅ Menu encerrado. Use *!menu* ou *!games* quando quiser abrir novamente.')
return true
}
if(flow.stage==='gt_sponsor_choose'){
 // Aceita apenas escolha do mesmo jogador/chat com menu pendente; 0 cancela antes.
 if(!/^[1-3]$/.test(input)){
   if(/^\d+$/.test(input))await reply('🤝 Escolha *1*, *2* ou *3* (ou *0* para cancelar).')
   return true
 }
 let picked
 try{picked=await gtSponsorChoose(sender,input)}
 catch(err){
   clearQuickFlow(chat,sender)
   await reply('🤝 '+String(err?.message||'Não foi possível registrar o patrocínio.').slice(0,200))
   return true
 }
 clearQuickFlow(chat,sender)
 await reply(gtSponsorConfirmedText(picked))
 return true
}
if(String(flow.stage||'').startsWith('voucher_')){
  return handleRaidPetVoucherFlow({flow,input,sender,reply,
    ...voucherPetFlowTools(chat,sender),...voucherPetFlowDeps()})
}
if(String(flow.stage||'').startsWith('enchant_')){
return await handleEnchantFlow({stage:flow.stage,data:flow.data,input,sender,reply,
setFlow:(next,values,ttl)=>setQuickFlow(chat,sender,next,values,ttl),
clearFlow:()=>clearQuickFlow(chat,sender)})
}
if(flow.stage==='pet_adopt_categories'){
const category=petAdoptionCategory(input)
if(!category){
await reply('🐾 Escolha uma categoria de *1 a 8* ou *0* para sair.')
return true
}
setQuickFlow(chat,sender,'pet_adopt_list',{category:category.id},5*60*1000)
await reply(petAdoptionListText(category.id,{style:petStyleLabel,ability:petAbilityBaseText,money:fmt}))
return true
}
if(flow.stage==='pet_adopt_list'){
if(input==='9'){
setQuickFlow(chat,sender,'pet_adopt_categories',{},5*60*1000)
await reply(petAdoptionMenuText())
return true
}
const pets=petAdoptionCategoryPets(flow.data?.category)
const choice=Number(input)
if(!Number.isInteger(choice)||choice<1||choice>pets.length){
await reply(`🐾 Escolha um pet de *1 a ${pets.length}*, *9* para voltar ou *0* para sair.`)
return true
}
const pet=pets[choice-1]
setQuickFlow(chat,sender,'pet_adopt_detail',{category:flow.data.category,species:pet.species},5*60*1000)
await reply(petAdoptionDetailText(pet.species,{style:petStyleLabel,ability:petAbilityBaseText,money:fmt}))
return true
}
if(flow.stage==='pet_adopt_detail'){
if(input==='9'){
setQuickFlow(chat,sender,'pet_adopt_list',{category:flow.data.category},5*60*1000)
await reply(petAdoptionListText(flow.data.category,{style:petStyleLabel,ability:petAbilityBaseText,money:fmt}))
return true
}
await reply('🐾 Para comprar use *!adotar espécie Nome*.\n9️⃣ Voltar à lista • 0️⃣ Sair')
return true
}
if(flow.stage==='pet_collection_categories'){
const category=petCollectionCategory(input)
if(!category){
await reply('🐾 Escolha uma categoria de *1 a 10* ou *0* para sair.')
return true
}
const mode=flow.data?.mode==='sacrifice'?'sacrifice':'manage'
const state=await getPetCollectionState(sender)
setQuickFlow(chat,sender,'pet_collection_list',{category:category.id,mode},5*60*1000)
await reply(petCollectionListMessage(state,category.id,mode))
return true
}
if(flow.stage==='pet_collection_list'){
const mode=flow.data?.mode==='sacrifice'?'sacrifice':'manage'
const category=petCollectionCategory(flow.data?.category)
if(!category){
setQuickFlow(chat,sender,'pet_collection_categories',{mode},5*60*1000)
await reply(petCollectionMenuText((await getPetCollectionState(sender)).pets,{mode,isLegendary:isCollectionLegendary}))
return true
}
if(input==='99'){
const state=await getPetCollectionState(sender)
setQuickFlow(chat,sender,'pet_collection_categories',{mode},5*60*1000)
await reply(petCollectionMenuText(state.pets,{mode,isLegendary:isCollectionLegendary}))
return true
}
const state=await getPetCollectionState(sender)
const choices=petCollectionCategoryPets(state.pets,category.id,isCollectionLegendary)
const choice=Number(input)
if(!Number.isInteger(choice)||choice<1||choice>choices.length){
await reply('🐾 Escolha um pet de *1 a '+choices.length+'*, *99* para voltar ou *0* para sair.')
return true
}
const pet=choices[choice-1]
setQuickFlow(chat,sender,'pet_collection_detail',{petId:pet.id,category:category.id,mode},5*60*1000)
await reply(petCollectionDetailMessage(state,pet.id,mode))
return true
}
if(flow.stage==='pet_collection_detail'){
const {petId,category}=flow.data||{}
const mode=flow.data?.mode==='sacrifice'?'sacrifice':'manage'
const state=await getPetCollectionState(sender)
const pet=state.pets.find(p=>Number(p.id)===Number(petId))
if(!pet){
setQuickFlow(chat,sender,'pet_collection_categories',{mode},5*60*1000)
await reply('⚠️ Este pet não está mais na coleção.\n\n'+petCollectionMenuText(state.pets,{mode,isLegendary:isCollectionLegendary}))
return true
}
if(input==='3'&&mode==='manage'&&getPetCollarCatalog().length){
 if(isGroup&&!isOwner&&!(await groupModuleEnabled(chat,'rpg_enabled'))){await reply('🔒 RPG desativado neste grupo.');return true}
 await openCollarMenu(chat,sender,reply,'main',{petId:pet.id});return true
}
if(input==='99'){
setQuickFlow(chat,sender,'pet_collection_list',{category,mode},5*60*1000)
await reply(petCollectionListMessage(state,category,mode))
return true
}
if(input==='1'){
if(pet.active){
await reply('🟢 *'+pet.name+'* já está equipado.\n\n'+petCollectionDetailMessage(state,pet.id,mode))
return true
}
setQuickFlow(chat,sender,'pet_collection_equip_confirm',{petId:pet.id,category,mode},90*1000)
await reply('🐾 *EQUIPAR PET?*\n\n🐾 *'+pet.name+'* — Nv.'+pet.level+
'\n❤️ '+pet.hp+'/'+petMaxHp(pet.level,pet.xp,pet.species)+
'\n\n1️⃣ Confirmar equipamento\n2️⃣ Voltar sem equipar\n0️⃣ Sair')
return true
}
if(input==='2'){
const locked=pet.active||state.teamIds.has(Number(pet.id))||state.expeditionIds.has(Number(pet.id))
if(locked){
await reply('🔒 *PET PROTEGIDO*\n\nPara sacrificar, ele não pode estar equipado, no time nem em expedição.\n\n'+
petCollectionDetailMessage(state,pet.id,mode))
return true
}
setQuickFlow(chat,sender,'pet_collection_sacrifice_confirm',{
petId:pet.id,category,mode,species:pet.species,petName:pet.name
},90*1000)
await reply(petCollectionSacrificeText(pet,{money:fmt,isLegendary:isCollectionLegendary}))
return true
}
await reply('🐾 Escolha *1* para equipar, *2* para sacrificar, *99* para voltar ou *0* para sair.')
return true
}
if(flow.stage==='pet_collection_equip_confirm'){
const {petId,category}=flow.data||{}
const mode=flow.data?.mode==='sacrifice'?'sacrifice':'manage'
if(input==='2'||input==='99'){
const state=await getPetCollectionState(sender)
setQuickFlow(chat,sender,'pet_collection_detail',{petId,category,mode},5*60*1000)
await reply(petCollectionDetailMessage(state,petId,mode)||'⚠️ Pet não encontrado. Use *!meuspets*.')
return true
}
if(input!=='1'){
await reply('🐾 1️⃣ Confirmar equipamento • 2️⃣ Voltar • 0️⃣ Sair')
return true
}
try{
const pet=await selectPet(sender,petId)
clearQuickFlow(chat,sender)
await reply(pet.already?'🟢 Este pet já estava equipado.':'✅ *PET EQUIPADO!*\n\n🐾 '+pet.name+
'\n⭐ Nv.'+pet.level+' • ❤️ '+pet.hp+'/'+petMaxHp(pet.level,pet.xp,pet.species)+
'\n\n👉 Use *!meuspets* para voltar à coleção.')
}catch(err){
clearQuickFlow(chat,sender)
await reply('⚠️ Não foi possível equipar este pet: '+String(err?.message||'Erro inesperado.'))
}
return true
}
if(flow.stage==='pet_collection_sacrifice_confirm'){
const {petId,category,species,petName}=flow.data||{}
const mode=flow.data?.mode==='sacrifice'?'sacrifice':'manage'
if(input==='2'||input==='99'){
const state=await getPetCollectionState(sender)
setQuickFlow(chat,sender,'pet_collection_detail',{petId,category,mode},5*60*1000)
await reply('✅ Sacrifício cancelado. O pet foi preservado.\n\n'+
(petCollectionDetailMessage(state,petId,mode)||'Use *!meuspets* para abrir a coleção.'))
return true
}
if(input!=='1'){
await reply('⚠️ Confirmação necessária: *1* para sacrificar definitivamente ou *2* para preservar o pet.')
return true
}
try{
const state=await getPetCollectionState(sender)
const pet=state.pets.find(p=>Number(p.id)===Number(petId))
if(!pet||pet.species!==species||pet.name!==petName)
throw new Error('O pet mudou desde a confirmação. Sacrifício cancelado por segurança.')
const result=await sacrificePet(sender,pet.id)
clearQuickFlow(chat,sender)
await reply('🕊️ *SACRIFÍCIO CONCLUÍDO*\n\n🐾 *'+result.name+'* — Nv.'+result.level+
'\n💰 Recebido: *R$ '+fmt(result.cash)+'*'+
(result.shopRefund?'\n♻️ Reembolso: *50% da adoção*':'\n🌟 Retorno simbólico do pet especial')+
'\n✨ EXP do personagem: *+'+fmt(result.exp)+'*'+
'\n\n✅ Pet removido da coleção. Use *!meuspets* para consultar os demais.')
}catch(err){
clearQuickFlow(chat,sender)
await reply('🛡️ *SACRIFÍCIO NÃO REALIZADO*\n'+String(err?.message||'Tente novamente.')+
'\n\nNenhum pet foi sacrificado neste fluxo. Use *!meuspets* para conferir.')
}
return true
}
if(flow.stage==='carpinar_select'){
const choice=CARPINAR_MENU.find(x=>String(x.option)===input)
if(!choice){
await reply('🌾 Escolha uma opção de *1 a 6* ou *0* para sair.')
return true
}
const bossBusy=[...bossSessions.keys()].some(key=>key.endsWith('|'+sender))
if(bossBusy){
clearQuickFlow(chat,sender)
await reply('👹 Você está em uma sessão automática de Boss. Espere ela terminar antes de carpinar.')
return true
}
const activeLote=await getRaidLoteJob(db,sender)
if(activeLote&&['queued','running'].includes(activeLote.status)){
clearQuickFlow(chat,sender)
await reply('⚔️ Você já está no Raidlote. Aguarde o término ou cancele o pacote antes de carpinar.')
return true
}
const r=await startPlayerCarpinar(sender,choice.hours)
clearQuickFlow(chat,sender)
await reply(
`🌾 *VOCÊ FOI CARPINAR!*
⏳ Jornada: *${r.hours}h*
✨ XP ao concluir: *+${r.xp_reward}*
💰 Dinheiro ao concluir: *R$ ${fmt(r.cash_reward)}*
🎁 Chance de Caixa Rara: *${Math.round(Number(r.rare_box_chance||0)*100)}%*
🕒 Tempo restante: *${duration(r.remaining)}*
🔒 Enquanto estiver carpindo você não pode usar outros comandos, entrar em combate, ser roubado ou atacado.
🚪 Para sair antes: *!carpinarsair*
_A saída antecipada cobra uma taxa, paga XP/dinheiro proporcional e não concorre à Caixa Rara._`
)
return true
}
if(flow.stage==='carpinar_exit_confirm'){
if(input==='2'){
clearQuickFlow(chat,sender)
await reply('🌾 Você continuou carpindo.')
return true
}
if(input!=='1'){
await reply('Escolha *1 para sair agora* ou *2 para continuar carpindo*.')
return true
}
const r=await leavePlayerCarpinarEarly(sender)
clearQuickFlow(chat,sender)
await reply(
`🚪 *VOCÊ SAIU DO SERVIÇO*
💸 Taxa: *R$ ${fmt(r.fee)}*
✨ XP pelo tempo trabalhado: *+${r.xp}*
💰 Dinheiro pelo tempo trabalhado: *R$ ${fmt(r.cash||0)}*
🎁 Caixa Rara: *não concorre ao sair antes*
✅ Você está livre para usar os comandos novamente.`
)
return true
}
if(flow.stage==='loan_offer_response'){
if(input!=='1'&&input!=='2'){
await reply('💳 Responda *1 para aceitar* ou *2 para recusar* a proposta de empréstimo.')
return true
}
const loanId=Number(flow.data?.loanId||0)
if(!loanId){
clearQuickFlow(chat,sender)
await reply('⚠️ Essa proposta não está mais disponível.')
return true
}
try{
if(input==='1'){
const r=await acceptLoan(sender,loanId)
clearQuickFlow(chat,sender)
await reply(`✅ *EMPRÉSTIMO ACEITO #${r.id}*
💰 Recebido: *R$ ${fmt(r.principal)}*
🕛 Sem juros até: *${fmtDate(r.due_at)}*
📈 Depois: *2% por hora de atraso*
🤖 Após o vencimento o Alpha cobra automaticamente. Se faltar saldo, o banco pode ficar *negativo*.`)
}else{
const r=await rejectLoan(sender,loanId)
clearQuickFlow(chat,sender)
await reply(`❌ Proposta de empréstimo *#${r.id}* recusada.`)
}
}catch(err){
clearQuickFlow(chat,sender)
await reply('⚠️ '+String(err?.message||'Essa proposta não está mais disponível.'))
}
return true
}
if(flow.stage==='driver_sale_select'){
const n=Number(input), ids=flow.data.ids||[]
if(!Number.isInteger(n)||n<1||n>ids.length){
await reply('👨‍✈️ Selecione um motorista pelo número ou 0 para sair.')
return true
}
const d=(await getCltUberStatus(sender)).drivers.find(x=>Number(x.id)===Number(ids[n-1]))
if(!d){clearQuickFlow(chat,sender);await reply('❌ Motorista não encontrado. Use !vendermotorista novamente.');return true}
setQuickFlow(chat,sender,'driver_sale_action',{id:d.id},90000)
await reply('👨‍✈️ *REVENDA OU TROCA?*\n\n'+
'🚕 *'+d.type.name+'*\n'+
'💰 Valor pago: R$ '+fmt(d.paid)+'\n'+
'♻️ Revenda/entrada (70%): *R$ '+fmt(d.resale)+'*\n'+
(d.active?'🔒 Em turno: faltam '+duration(d.remaining)+'\n':'')+
(Number(d.accrued||0)>0?'💵 Saldo pendente: R$ '+fmt(Number(d.accrued))+' — use !coletauber primeiro\n':'')+
'\n1️⃣ Vender e receber o dinheiro\n2️⃣ Trocar por motorista superior\n0️⃣ Cancelar')
return true
}
if(flow.stage==='driver_sale_action'){
const d=(await getCltUberStatus(sender)).drivers.find(x=>Number(x.id)===Number(flow.data.id))
if(!d){clearQuickFlow(chat,sender);await reply('❌ Motorista não encontrado.');return true}
if(input==='1'){
setQuickFlow(chat,sender,'driver_sale_confirm',{id:d.id},90000)
await reply('⚠️ *CONFIRMAR REVENDA DO MOTORISTA*\n\n'+
'👨‍✈️ '+d.type.name+'\n💰 Valor pago: R$ '+fmt(d.paid)+
'\n💵 Você receberá: *R$ '+fmt(d.resale)+'*\n📉 Desvalorização: 30%\n\n'+
'1️⃣ Confirmar venda\n2️⃣ Cancelar')
return true
}
if(input==='2'){
const options=CLT_UBER_TYPES.filter(type=>type.price>d.type.price&&type.price>d.resale)
if(!options.length){await reply('🏆 Esse motorista já é da maior categoria. Use 1 para vender ou 0 para sair.');return true}
setQuickFlow(chat,sender,'driver_trade_select',{id:d.id,types:options.map(x=>x.id)},90000)
let out='🔄 *TROCAR MOTORISTA*\n\n👨‍✈️ Atual: '+d.type.name+
'\n♻️ Crédito de entrada: R$ '+fmt(d.resale)+'\n\n'
options.forEach((type,i)=>out+='*'+(i+1)+'.* '+type.name+' — R$ '+fmt(type.price)+
'\n   💸 Diferença: *R$ '+fmt(type.price-d.resale)+'*\n')
out+='\n👉 Escolha pelo número.\n0️⃣ Cancelar'
await reply(out)
return true
}
await reply('👨‍✈️ Escolha *1* Vender, *2* Trocar ou *0* Cancelar.')
return true
}
if(flow.stage==='driver_trade_select'){
const n=Number(input),ids=flow.data.types||[]
if(!Number.isInteger(n)||n<1||n>ids.length){await reply('👨‍✈️ Escolha um motorista pelo número.');return true}
const d=(await getCltUberStatus(sender)).drivers.find(x=>Number(x.id)===Number(flow.data.id))
const type=CLT_UBER_TYPES.find(x=>x.id===ids[n-1])
if(!d||!type||type.price<=d.type.price){clearQuickFlow(chat,sender);await reply('❌ Oferta indisponível. Abra !vendermotorista novamente.');return true}
setQuickFlow(chat,sender,'driver_trade_confirm',{id:d.id,typeId:type.id},90000)
await reply('🔄 *CONFIRMAR TROCA DE MOTORISTA*\n\n'+
'👨‍✈️ Atual: *'+d.type.name+'*\n💰 Valor pago: R$ '+fmt(d.paid)+
'\n♻️ Entrada de 70%: *R$ '+fmt(d.resale)+'*\n\n'+
'👨‍✈️ Novo: *'+type.name+'*\n🏷️ Preço: R$ '+fmt(type.price)+
'\n💸 Diferença a pagar: *R$ '+fmt(type.price-d.resale)+'*\n\n'+
'1️⃣ Confirmar troca\n2️⃣ Cancelar')
return true
}
if(flow.stage==='driver_sale_confirm'){
if(input==='2'){clearQuickFlow(chat,sender);await reply('✅ Venda cancelada.');return true}
if(input!=='1'){await reply('Digite 1 para confirmar ou 2 para cancelar.');return true}
const result=await sellCltUberDriver(sender,flow.data.id)
clearQuickFlow(chat,sender)
await reply('✅ *MOTORISTA VENDIDO!*\n\n👨‍✈️ '+result.type.name+
'\n💵 Recebido: *R$ '+fmt(result.resale)+'*\n'+
'📉 Desvalorização: R$ '+fmt(result.depreciation)+
'\n🪙 Carteira: R$ '+fmt(result.cash))
return true
}
if(flow.stage==='driver_trade_confirm'){
if(input==='2'){clearQuickFlow(chat,sender);await reply('✅ Troca cancelada.');return true}
if(input!=='1'){await reply('Digite 1 para confirmar ou 2 para cancelar.');return true}
const result=await tradeCltUberDriver(sender,flow.data.id,flow.data.typeId)
clearQuickFlow(chat,sender)
await reply('✅ *MOTORISTA TROCADO!*\n\n👨‍✈️ Anterior: '+result.previous.name+
'\n🏆 Novo: *'+result.target.name+'*\n♻️ Entrada: R$ '+fmt(result.credit)+
'\n💸 Pago: *R$ '+fmt(result.difference)+'*\n'+
'🪙 Carteira: R$ '+fmt(result.cash)+'\n\n🚘 Use !centraluber para iniciar o próximo turno.')
return true
}
if(flow.stage==='cltuber_driver_select'){
const slot=Number(input)
const status=await getCltUberStatus(sender)
const d=status.drivers[slot-1]
if(!d){
await reply('🚘 Escolha um motorista válido pelo número.')
return true
}
if(d.active){
await reply(`👨‍✈️ *${d.type.name}* ainda está trabalhando com *${d.car?.name||'carro'}*.
⏳ Falta: *${duration(d.remaining)}*
💰 Acumulado: *R$ ${fmt(Number(d.accrued||0))}*`)
return true
}
if(!status.garage.length){
clearQuickFlow(chat,sender)
await reply('🚗 Você ainda não possui carro. Use *!carros* primeiro.')
return true
}
setQuickFlow(chat,sender,'cltuber_car_select',{driverSlot:slot},90000)
let out=`🚗 *ESCOLHA O CARRO — MOTORISTA ${slot}*
`
status.garage.forEach((car,i)=>{
const busy=status.drivers.some(x=>x.active&&x.car?.id===car.id)
out+=`${i+1}. *${car.name}*${busy?' — 🔒 em turno':''}
`
})
out+='\n👉 Responda somente com o número do carro.\n0️⃣ Cancelar'
await reply(out)
return true
}
if(flow.stage==='cltuber_car_select'){
const carSlot=Number(input)
if(!Number.isInteger(carSlot)||carSlot<1){
await reply('🚗 Escolha um carro válido pelo número.')
return true
}
const r=await startCltUberShift(sender,flow.data.driverSlot,carSlot)
clearQuickFlow(chat,sender)
await reply(
`🚕 *TURNO CLT UBER INICIADO!*
👨‍✈️ ${r.type.name}
🚗 ${r.car.name}
⏱️ Turno: *8 horas*
💰 Retorno estimado em 8h: *R$ ${fmt(r.estimated8h)}*
🛑 Após 8h o motorista *PARA AUTOMATICAMENTE*.
🚘 Enquanto estiver em turno, esse carro não participa do *!uber* manual.
💵 Use *!coletauber* para sacar o que já foi produzido.`
)
return true
}
const gamesMenu=async()=>{
setQuickFlow(chat,sender,'main',{},90000)
await reply(
`🎮 *MINIGAMES DO ALPHA BOT*
1️⃣ 🎰 Roleta
2️⃣ 🪙 Cara ou Coroa
3️⃣ ✊ Pedra, Papel e Tesoura
4️⃣ 🔤 Forca
5️⃣ 🧠 Quiz
6️⃣ 🔢 Adivinhe o Número
7️⃣ 👹 Boss
0️⃣ Sair`
)
}
const commandPages={
'1':`👤 *PERFIL, CONTA & SOCIAL*
*!perfil* — mostra seu perfil completo em texto
*!web* — gera link de acesso ao RPG Web com seu personagem e inventário
*!perfil @pessoa* — vê o perfil de outra pessoa em texto
*!daily* — coleta a recompensa diária
*!streak* — mostra sua sequência
*!dormir* — descansa protegido e recebe XP ao acordar
*!acordar* — interrompe o sono pagando uma taxa que cai conforme o fim se aproxima
*!casar @pessoa* — envia pedido de casamento
*!aceitarcasamento @pessoa* — aceita o pedido
*!casal* — mostra seu relacionamento
*!divorciar* — encerra o relacionamento
*!conquistas* — badges e objetivos desbloqueados
*!ping* — verifica se o Alpha está online
9️⃣ Voltar • 0️⃣ Fechar`,
'2':`💰 *ECONOMIA, TRABALHO & BANCO*
💼 *TRABALHO ATIVO*
*!trabalhar* — trabalha e evolui a carreira
*!carreira* — cargo e progresso profissional
*!all* — Trabalho + Uber + iFood disponíveis de uma vez
*!ifood* — coloca sua frota de bike/motos para entregar
*!uber* — coloca seus carros livres para trabalhar
🚕 *CLT UBER — RENDA AUTOMÁTICA*
*!cltuber* — mostra os motoristas disponíveis
*!cltuber 1* — contrata pelo número\n*!vendermotorista* — revenda de 70% ou troca por motorista superior
*!centraluber* — motoristas, carros, turnos e saldo acumulado\n*!centraluber todos* — envia todos os disponíveis, pareando melhor motorista com melhor carro\n*!centraluber 1 3* — envia somente os motoristas escolhidos
*!coletauber* — coleta todo o dinheiro da Central Uber
🛑 Cada turno automático dura no máximo *8 horas*.
🏍️ *CLT IFOOD — MOTOBOYS AUTOMÁTICOS*
*!cltifood* — catálogo de motoboys (até 3)
*!cltifood 1* — contrata motoboy pela opção
*!centralifood* — vê motoristas, motos e saldos
*!centralifood todos* — envia todos os motoboys livres por 8h
*!centralifood 1 3* — inicia turnos selecionados
*!coletaifood* — coleta o líquido acumulado
🏪 *NEGÓCIOS*
*!negocios* — catálogo de negócios
*!comprarnegocio N* — compra pelo número
*!meusnegocios* — seus negócios e upgrades
*!coletar* — coleta a renda acumulada
🏦 *BANCO & DINHEIRO*
*!bolsafamilia* — benefício emergencial conforme elegibilidade
*!saldo* — carteira, banco e total
*!depositar valor* / *!depositar total* — deposita
*!sacar valor* — saca
*!pix @pessoa valor* — transfere
*!ranking* — ranking dos mais ricos
🚙 *VEÍCULOS & FROTAS*
*!carros* / *!garagem* — modelos e carros próprios
*!motos* / *!minhasmotos* — motos e garagem
💳 *EMPRÉSTIMOS*
*!emprestimo @pessoa valor* — oferece empréstimo
*!aceitaremprestimo [ID]* — aceita proposta
*!recusaremprestimo [ID]* — recusa proposta
*!pagar valor|total* — paga dívida
*!credito* — limite de crédito
*!dividas* — empréstimos recebidos e concedidos
🎉 *EXTRAS*
*!evento* — mostra evento de recompensa ativo
*!piada* • *!horoscopo* • *!dado* • *!chance*
*!escolher A | B* • *!ship @pessoa @pessoa*
*!verdade* • *!desafio*
9️⃣ Voltar • 0️⃣ Fechar`,
'3':`💎 *EQUIPAMENTOS, ENCANTAMENTOS & LOJA*
💎 *ENCANTAMENTOS*
*!encantamentos* — consulta pedras e níveis aplicados
*!encantar* — aplica uma pedra em um equipamento
${classesOnlyRebootEnabled()?'*!uparencanto* — aprimora pedras aplicadas do Lv.1 ao Lv.10\n*!encantamentos upar* — atalho de aprimoramento\n⚠️ Falha cobra dinheiro; quebra destrói apenas a pedra. Confirme com 1 ou cancele com 2.\n':''}
🛒 *LOJA & INVENTÁRIO*
*!itens* — abre o menu de itens
*!loja* — loja completa (itens, carros, bike e motos)
*!comprar item quantidade* — compra da loja
⛏️ *PICARETAS DA TORRE*
*!picaretas* — modelos, resistência e chance de pedra
*!comprarpicareta madeira* — compra Madeira; também ferro ou aco
*!repararpicareta madeira* — restaura os usos faltantes; também ferro, aco, ouro ou diamante
💡 Ouro é exclusivo do Cerco do Clã; Diamante, de evento.
*!atalhos* — exemplos de comandos rápidos com explicações\n*!atalhos loja* — lista dos números fixos para !comprar
*!inventario* — abre seu inventário
*!vender* — abre a venda por categoria\n*!venderequipamentos* — armas/armaduras não equipadas\n*!venderpocoes* — poções e cura\n*!venderraid* — materiais e chaves de Raid
${classesOnlyRebootEnabled()?'*!venderpedras* — venda de pedras livres por raridade ou quantidade\n':''}*!venderrepetidos* — vende equipamentos repetidos e mantém 1 de cada
*!equipar* — equipa arma ou armadura
*!uparitem* — melhora arma/armadura do Lv.1 ao Lv.10
*!forjar* — Forja Estelar de equipamentos (até 5 estrelas)\n*!autoforja* — evolui cópias existentes, funde até onde alcançar e cobra taxa extra após confirmar
*!forja5* — compra e evolui automaticamente equipamento da loja até ★5 Lv.10 (taxa R$ ${fmt(shopForge5ServiceFee())})
*!usar* — usa um consumível (incluindo elixires e pergaminhos de XP)
*!buffxp* — mostra elixir ativo, tempo e itens de XP
*!usarxp NOME* — ativa elixir ou tomo de experiência
*!curarpet* — usa automaticamente a menor poção suficiente para curar o pet\n*!curarpet comum|rara|epica|suprema|full* — escolhe a poção de cura do pet\n*!energiapet* — usa Energético Pet e restaura 100% da energia do pet ativo
🏪 *Mercado entre jogadores*
*!mercado* — lista anúncios e mostra quanto tempo falta para expirar
*!anunciar* — escolhe item, quantidade e preço; mostra preço sugerido e anuncia por 1 hora
*!comprar#3* / *!comprar #3* — abre o anúncio #3 e confirma a compra
*!compraritem* — abre a lista de anúncios
*!cancelarvenda ID* / *!cancelaranuncio ID* — cancela seu anúncio
🤝 *Troca direta*
*!troca @pessoa* — troca itens da mesma raridade e na mesma quantidade
*!aceitartroca ID* — aceita uma proposta recebida
*!recusartroca ID* — recusa uma proposta
🔒 Equipamentos e itens de Evento Único não entram em trocas.
9️⃣ Voltar • 0️⃣ Fechar`,
'4':`⚔️ *RPG, COMBATE & PETS*
*!rpg* — abre o menu de RPG
*!web* — conecta o mesmo personagem ao RPG visual no navegador
*!status* — atributos com equipamentos
*!compare @jogador* — compara PvP
*!personagem status* — base sem equipamentos e Despertar da classe atual
${classesOnlyRebootEnabled()?'':'*!heroi status* — mesma consulta da base do combatente ativo'}
*!nível* — progresso e resgata recompensas a cada 5 níveis
*!despertar* — missões do Despertar
*!habilidades* — técnicas
*!reliquias* — equipar 1 insígnia de evento por vez
*!despertar evoluir* — paga e recebe bônus base ao cumprir os desafios
*!batalhar @pessoa* — duelo${classesOnlyRebootEnabled()?' (ambos Lv.21+)':''}
*!dungeon* — entra em uma dungeon e ganha dinheiro/XP
*!curar* — recupera HP usando cura disponível
*!roubar @pessoa* / *!fazoL @pessoa* — tenta roubar
*!rankingrpg* — ranking de combate
⚔️ *Raids cooperativas*
*!raid* — lista as Raids e mostra a Raid ativa
*!raid 20* — abre a Raid Lv.20; se faltar chave, compra automaticamente
*!raid 50 go* — abre e inicia imediatamente (host)
*!raid 50 go sempet* — abre e inicia sem usar pets
*!raid 30 sempet* — abre sala sem pets
*!chaveraid 20* — compra a chave manualmente
*!lojaraid* — loja especial de fragmentos e itens de Raid
*!entrar 1* / *!entrar 10* — escolhe a sala e compra a chave automaticamente se faltar
*!entrar 30 sempet* — entra sem pet nesta Raid
*!go 30 sempet* — host inicia sem pet
*!go NÚMERO/NÍVEL* — host inicia sua sala; ${classesOnlyRebootEnabled()?'*Raid 70 aceita solo manual Lv.90+ e exige contribuição efetiva.*':'*todas as Raids podem ser feitas solo*'}
*!cancelarraide NÚMERO/NÍVEL* — host cancela sua sala antes de começar
*!desistir 30* — abandona Raid ativa sem receber prêmios
⚔️ *RAIDLOTE 2.0 — SESSÕES CONTÍNUAS*
*!raidlote 50 4h* — prévia automática de 4 horas
*!raidlote 50 8h* / *!raidlote 50 12h* — 8 ou 12 horas
*!raidlote 50 8h sempet* — automático, sem pets durante todo o pacote
*1* para confirmar / *2* para cancelar a prévia (90s)
*!raidlote confirmar 50 8h* — confirmação direta
*!raidlote status* / *!raidlote status @pessoa* — acompanhamento
*!raidlote painel* — mostra pacotes de todos
*!raidlote historico* — pacotes anteriores
*!raidlote recibo* — comprovante ao terminar
*!raidlote cancelar* — solicita encerramento\n*!raidlote encerrar agora* — libera seu personagem após o prazo (abandona a última Raid)
💳 Cada tentativa cobra chave + taxa; sessões encerram por prazo, morte ou falta de saldo.
🔑 As chaves também ficam em *!loja → Chaves de Raid*
🏆 Recompensas são proporcionais ao dano: dinheiro, XP, XP de pet e drops específicos
🐾 *Pets & Time Pet*
*!pet* — atalhos de pets e Altar Lendário
*!pets* — selecionar um pet da coleção
*!invocarpet* — abre o Altar de Pets Lendários\n*!altarpets* — atalho para o altar lendário
🔒 Adoção de pets comuns inativa; pets já obtidos permanecem na coleção
*!meuspets* — mostra todos os seus pets
*!equiparpet* — abre o gerenciador do time; monte 1,2,3 de uma vez ou troque um slot
*!timepet* — mostra os 3 slots, estilos e a sinergia ativa
*!sinergia* — lista times recomendados, estilos e bônus de sinergia
*!coleiras* — catálogo, compra, fabricação e equipamento defensivo do pet
*!usarpet ID* — troca apenas o pet Principal
*!meupet* / *!statuspet* — mostra seu pet ativo e evolução
*!nomepet NovoNome* / *!petnome NovoNome* — troca o nome por R$ 1.000
*!alimentar* — alimenta o pet
*!descansar* — recupera energia e HP do pet
*!banho* — cuidado cosmético
*!passear* — passeia
*!treinarpet* — treina
*!aventurapet* — manda para aventura
*!petaventura* — gasta toda a energia e retorna com dinheiro e XP\n*!expedicaopet ID 2|4|8* — manda um pet reserva em expedição\n*!expedicaopet todos 2|4|8* — envia todos os reservas livres\n*!expedicoespet* — acompanha e recebe pets que retornaram\n*!expedicaopetsair* — escolher um pet e retirar antes do prazo (sem recompensas)\n*!expedicaopetsair todos* — retirar todos os pets em andamento (sem recompensas)
*!rankpet* — ranking de pets
*!duelopet @pessoa* — duelo entre pets
9️⃣ Voltar • 0️⃣ Fechar`,
'5':`🎮 *MINIGAMES, EVENTOS & CORRIDAS*
*!games* / *!minigames* — menu de jogos
🎟️ *BINGO & LEILÃO AGENDADOS*
*!bingo* / *!bingov2* — comprar cartela do bingo V2, quando agendado
*!cartela* / *!cartelav2* — conferir sua cartela
*!leilao* / *!leilaov2* — consultar leilão ativo
*!lance 500* / *!lancev2 500* — ofertar lance no lote ativo
*!roleta valor cor* — roleta
*!cara valor* / *!coroa valor* — cara ou coroa
*!cara @pessoa valor* + *!aceitar* — duelo valendo dinheiro
*!ppt pedra|papel|tesoura* — contra o Alpha
*!ppt @pessoa 5000 pedra* — desafia jogador valendo dinheiro
*!aceitarppt pedra* — aceita desafio de PPT
*!roletagrupo 5000 vermelho* / *!roleta grupo ...* — abre coletiva
*!entrarroleta 5000 preto* / *!apostar ...* — entra na coletiva
*!girarroleta* / *!girar* — criador gira a roleta
*!torneio 5000* — cria torneio com aposta
*!entrartorneio* — entra no torneio
*!iniciartorneio* — criador inicia
*!forca* — inicia a forca
*!letra a* — tenta uma letra
*!palavra resposta* — tenta a palavra
*!quiz* — inicia quiz
*1 / 2 / 3 / 4* — responde diretamente ao quiz ativo
*!resposta 1* — forma alternativa de responder
*!numero* — adivinhe o número
*!chute 50* — dá um palpite
*!boss* — inicia/mostra o Boss disponível${classesOnlyRebootEnabled()?'':'; Boss de Evento tem prioridade'}
*!atacar* — inicia ataque automático ao Boss
*!atacar sempet* — ataca sem consumir energia do pet
${classesOnlyRebootEnabled()?'*!atacar 1 sempet* / *!atacar 2 sempet* — escolhe o alvo sem pet, quando listado\n':''}*!pararatacar* — encerra o ataque automático
👹 *Boss comum:* 9–12 mil HP
🏆 *Superboss semanal:* sexta 00:01 até sábado 23:59 • ${classesOnlyRebootEnabled()?'150 mil HP • ATK 45 • fundo R$ 40 mil':'8–9,5 milhões HP • ATK 200'} • 1 Boss global por fim de semana
💢 Bosses têm *5% de crítico* (1,5× dano); na Raid o crítico não acumula com Golpe Devastador
⚔️ *Raids:* HP foi reajustado e escala +12% por jogador adicional; o ATK não escala com o grupo
${classesOnlyRebootEnabled()?'🎁 *Boss comum:* fundo até R$ 2.500, 120 XP e chance de Caixa da Sorte com 2% de participação. Prêmio por jogador a cada 1h, compartilhado entre grupos.':'🎁 *Drops do Boss:* Poção Grande, Elixir Supremo, Lâmina Abissal, Armadura Abissal, Excalibur e Armadura do Titã\n🌘 *Boss de Evento:* sexta às 19:00 • muita EXP para jogador e pet + chance de item Evento Único'}
🐾 Principal luta, Reserva assume se ele cair e o Suporte entra nas sinergias passivas
🏎️ *GARAGEM ALPHA & CORRIDAS*
*!corridas* — guia completo da garagem de corrida
*!corridacarros* / *!comprarcorrida gol* — modelos e compra
*!garagemcorrida* / *!equiparcorrida ID* — garagem e carro ativo
*!corescarro* / *!pintarcarro ID azul* — cores e pintura
*!oficina* / *!melhorarcarro motor* — melhorias
*!repararcarro* — restaura condição do veículo
*!corrida rua cidade equilibrada* — corrida solo
*!desafiocorrida @pessoa reta* / *!aceitarcorrida tecnica* — PvP
*!cancelarcorrida* — cancela desafio
*!rankcorrida* / *!historicocorrida* — ranking e histórico
🏁 *GT ALPHA — 20H30*
*!gt* / *!gtcarro* — regras e carro participante
*!gttabela* / *!gttabela semana* — classificação diária/semanal
*!gtclima* / *!gtpistas* — pistas e previsão do evento
*!gtpatrocinio* — escolher patrocínio
🌌 *POÇO DO ABISMO (EVENTO SAZONAL)*
*!poco* / *!poco relatorio* — consulta e relatório, quando disponível
*!pocorank* — ranking da temporada
*!poco iniciar* / *!poco sair* — iniciar/encerrar durante o evento
*!poco abrir epica* / *!poco abrir lendaria* — abrir caixas obtidas
9️⃣ Voltar • 0️⃣ Fechar`,
'6':`📋 *PROGRESSÃO, MISSÕES & PATRIMÔNIO*
📈 *PROGRESSÃO*
*!progressao* — abre o menu de progressão
*!carpinar* — trabalho AFK de 1h a 12h para ganhar XP
*!buffxp* / *!usarxp* — elixires de experiência e tomos instantâneos
*!carpinarsair* — encerra o carpinar antes
⛏️ *MINERAÇÃO DA TORRE — 4H*
*!minerar* / *!minerar status* — ver expedição e tempo restante
*!minerar iniciar madeira* — começa 4h, consome 1 uso
*!minerar resgatar* — coleta dinheiro, XP e chance de pedra ao completar
*!minerar cancelar* — sai antes, sem devolver o uso
*!picaretas* — ferramentas próprias e loja; reparo em *!repararpicareta*
🔒 Não simultânea a Raidlote, Carpinar ou Dormir.
*!missoes* — missões diárias
*!resgatarmissoes* — coleta recompensas concluídas
*!conquistas* — conquistas e objetivos
🏠 *IMÓVEIS*
*!casas* — lista imóveis
*!comprarcasa número* — compra imóvel
*!minhacasa* — mostra sua casa
📜 *CONTRATOS ALPHA — MISSÕES DA HORA*
*!contratos* — consulta 5 missões rotativas, por nível, a cada 4 horas
*!aceitarcontrato 1* — aceita o contrato número 1 (escolha de 1 a 5)
*!resgatarcontrato* — recebe dinheiro, XP e itens após concluir
📊 O progresso é automático em roubo, Uber, iFood, carpinar, Dungeon, Boss e Raid.
🤝 *MISSÕES COLETIVAS & EVENTOS*
*!missaogrupo* / *!missao* — objetivo, progresso e ranking
*!missaostatus* — status da missão coletiva
*!resgatarmissao* — resgata sua parte da recompensa
*!pegar* — pega evento aleatório ativo no grupo
💎 *PATRIMÔNIO*
*!patrimonio* — soma dinheiro, itens, imóveis, veículos e negócios
*!rankingpatrimonio* — ranking de patrimônio
💡 Carros, motos, Uber e negócios ficam na categoria *2 — Economia*.
🛒 Itens e mercado ficam na categoria *3 — Loja*.
9️⃣ Voltar • 0️⃣ Fechar`,
'7':`🏴 *CLÃS*
*!clans* — menu de clãs
*!cla* — mostra seu clã/cofre
*!claajuda* — ajuda de clãs
*!criarcla Nome* — cria um clã
*!claconvidar @pessoa* — convida
*!claaceitar* — aceita convite
*!clapromover @pessoa* — transfere liderança
*!claexpulsar @pessoa* — expulsa membro
*!cladoar valor* — doa ao cofre
*!rankingclas* — ranking
🌐 Cerco e melhorias do clã: consulte o RPG Web em *!web*.
*!rankdoacoes* / *!rankingdoacoes* — classificação das doações do clã
*!saircla* — sai do clã
9️⃣ Voltar • 0️⃣ Fechar`,
'8':`💚 *GRUPO & MODERAÇÃO*
*!grupo* — menu do grupo
*!statusgrupo* — status da assinatura
*!assinar* — cria/renova assinatura
*!pedido CODIGO* — consulta pedido
*!termos* — termos resumidos
*!configgrupo* — painel de módulos (ADM do grupo)
*!regras* — mostra as regras
*!setregras texto* — define regras (ADM)
*!advertir @pessoa* — registra aviso (ADM)
*!avisos @pessoa* — consulta avisos
*!limparavisos @pessoa* — zera avisos (ADM)
*!topativo* — ranking de atividade dos últimos 7 dias
*!abrirgrupo* — libera mensagens (ADM)
*!fechargrupo* — restringe mensagens (ADM)
*!banir @pessoa* — remove participante (ADM)
*!expulsar @pessoa* — alias de !banir (ADM)
*!promover @pessoa* — promove a ADM
*!rebaixar @pessoa* — remove ADM
⚙️ No *!configgrupo*: Anti-link, Anti-palavrão, Anti-delete, Antiflood, Boas-vindas e módulos do Alpha.
9️⃣ Voltar • 0️⃣ Fechar`,
'9':`⚽ *FUTEBOL, UTILIDADES & SUPORTE*
⚽ *Futebol*
*!futebol* — ajuda de futebol
*!partidas* — jogos brasileiros de hoje
*!partidas amanha* — jogos de amanhã
*!tabela* — Brasileirão Série A
*!time Corinthians* — resumo do clube
🛠️ *Utilidades & resenha*
*!sticker* / *!s* / *!fig* — cria figurinha
*!snipe* — última mensagem apagada do grupo
*!xingar @pessoa* — meme aleatório
*!arrogante @pessoa* — meme
*!gado @pessoa* — meme
*!burro @pessoa* — meme
*!menu* — menu principal
*!comandos* — este catálogo, navegue pelas páginas 1 a 9
🆘 *Suporte*
*!suporte* — abre chamado
*!chamado CODIGO* — consulta chamado
9️⃣ Voltar • 0️⃣ Fechar`
}
const commandsMenu=async()=>showCommandsMainMenu(chat,sender,reply)
const commandCategory=async(input)=>{
const page=commandPages[input]
if(!page) return false
setQuickFlow(chat,sender,'commands_category',{},5*60*1000)
await reply(page)
return true
}
const adminMainMenu=async()=>{
setQuickFlow(chat,sender,'admin_main',{},5*60*1000)
await reply(
`👑 *ADMIN ALPHA BOT*
1️⃣ 👤 Jogadores
2️⃣ 💚 Grupos / assinaturas
3️⃣ 🧾 Pedidos pendentes
4️⃣ ⚙️ Configurações comerciais
5️⃣ 🩺 Diagnóstico
6️⃣ 🆘 Chamados de suporte
7️⃣ 🎪 Central de Eventos (Owner)
${classesOnlyRebootEnabled()&&!chat.endsWith('@g.us')?'8️⃣ 👥 Controle de vagas\n':''}
🔥 Evento 2x: *!eventodobro* (20 min) • *!eventodobro off*
0️⃣ Sair
_Responda apenas com o número._`
)
}

const adminEventsMenu=async()=>showOwnerEventsMenu(chat,sender,reply)

const adminMoreEventsMenu=async()=>{
  setQuickFlow(chat,sender,'admin_more_events',{},5*60*1000)
  if(classesOnlyRebootEnabled()){
    await reply('🎪 *OUTROS EVENTOS V2*\n\nOs eventos históricos Boss Global, 2x geral e Mimics não podem ser reativados na nova temporada.\nConsulte !evento, !boss, !leilao e !cartela.\n9️⃣ Voltar\n0️⃣ Sair')
    return
  }
  await reply('🎪 *CENTRAL — OUTROS EVENTOS*\n\n'+
    '1️⃣ 👹 Boss Global — ativar, consultar e encerrar\n'+
    '2️⃣ 🔥 Evento 2x geral — dinheiro e XP\n'+
    '3️⃣ 🟤 Mimics — evento histórico (somente consulta)\n'+
    '9️⃣ Voltar\n0️⃣ Sair')
}
const adminBossEventMenu=async()=>{
  setQuickFlow(chat,sender,'admin_event_boss',{},5*60*1000)
  await reply('👹 *BOSS GLOBAL — OWNER*\n\n1️⃣ Ativar agora\n2️⃣ Consultar status\n3️⃣ Encerrar\n9️⃣ Voltar\n0️⃣ Sair\n\n🌐 Controle global disponível também no privado.')
}
const adminDoubleEventMenu=async()=>{
  setQuickFlow(chat,sender,'admin_event_double',{},5*60*1000)
  await reply('🔥 *EVENTO 2X GERAL*\n\n1️⃣ Ativar por 20 minutos\n2️⃣ Consultar status\n3️⃣ Encerrar\n9️⃣ Voltar\n0️⃣ Sair')
}
const adminEventDetailMenu=async(type)=>{
  if(!ownerEventAvailable(type)){await reply('⚪ Este evento legado está indisponível na V2. Nenhum bônus foi alterado.');return adminEventsMenu()}
  const d=OWNER_EVENT_TYPES[type]
  const s=await getOwnerEvent(type)
  setQuickFlow(chat,sender,'admin_event_detail',{type},5*60*1000)
  const status=s.active?'🟢 ATIVO':s.scheduled?'📅 AGENDADO':'⚪ INATIVO'
  await reply('🎪 *'+d.label+'*\n'+status+(s.budgetPerPlayer?'\nV2: até '+s.budgetPerPlayer+' '+s.budgetUnit+' por jogador com classe ativa ao agendar. '+s.scope+'. Sem Raidlote.':'')+
    '\n\n1️⃣ Ativar 20 minutos (2x)'+
    '\n2️⃣ Ativar 60 minutos (2x)'+
    '\n3️⃣ Consultar status'+
    '\n4️⃣ Encerrar / cancelar'+
    '\n5️⃣ Agendar data e hora\n9️⃣ Voltar\n0️⃣ Sair')
}
const activateAdminEvent=async(type,minutes,multiplier=2,startsAt=Date.now())=>{
  const event=await setOwnerEvent(type,{minutes,multiplier,startsAt,owner:sender})
  await refreshOwnerEventTimers()
  await reply('✅ *EVENTO '+(event.scheduled?'AGENDADO':'ATIVADO')+'*\n\n'+
    event.label+' • *'+event.multiplier+'x*\n⏱️ '+minutes+' minuto(s)\n'+(event.budgetPerPlayer?'Até '+event.budgetPerPlayer+' '+event.budgetUnit+' por jogador • '+event.eligiblePlayers+' participantes elegíveis.\n':'')+
    (event.scheduled?'📅 Agendado para '+new Date(event.startsAt).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}):'🌐 Bônus global para os grupos habilitados.')+
    '\n🛑 Para cancelar: *!eventoadm off '+type+'*')
}
const cancelAdminEvent=async(type)=>{
  const result=await stopOwnerEvent(type,sender)
  await refreshOwnerEventTimers()
  await reply(result.stopped?'🛑 *Evento cancelado:* '+OWNER_EVENT_TYPES[type].label:'⚪ Nenhum evento ativo/agendado deste tipo.')
}

const selfAdminMode=classesOnlyRebootEnabled()&&tempSelfAdminMode()
const selfAdminScoped=selfAdminMode&&!isOwner&&String(flow.stage||'').startsWith('admin_')
const selfAdminAuthorized=selfAdminScoped&&tempSelfAdminFlowAllowed(flow,sender)&&await tempSelfAdminAuthorized(db,{actor:sender,isGroup,chat})
const privateV2Admin=classesOnlyRebootEnabled()&&(selfAdminScoped?selfAdminAuthorized:isOwner&&(!isGroup||selfAdminMode))
const adminPetCtx={actor:sender,isOwner:selfAdminScoped?selfAdminAuthorized:isOwner,isGroup:privateV2Admin?false:isGroup,selfOnly:selfAdminScoped}
const adminPetOps=createV2AdminPets({db,enabled:classesOnlyRebootEnabled,petMaxHp,petMaxEnergy,heroIds:ADMIN_HERO_IDS,catalog:LEGENDARY_PET_SUMMONS,petSummonStartLevel:adminPetSummonStartLevel})
const adminV2Menu=createAdminV2Menu({ops:adminPetOps,ctx:adminPetCtx,setFlow:(stage,data,ttl)=>setQuickFlow(chat,sender,stage,data,ttl),clearFlow:()=>clearQuickFlow(chat,sender),reply,mainMenu:adminMainMenu})
const adminV2GrantMenu=createV2AdminGrantMenu({ctx:adminPetCtx,getPlayer:adminPetOps.getPlayer,catalog:getV2AdminGrantCatalog,grant:ownerGrantV2Item,setFlow:(stage,data,ttl)=>setQuickFlow(chat,sender,stage,data,ttl),clearFlow:()=>clearQuickFlow(chat,sender),reply,back:()=>adminPlayersMenu()})
const openAdminPlayerAction=async(action,target)=>{
if(action==='resetplayer'){
setQuickFlow(chat,sender,'admin_player_reset',{target},5*60*1000)
await reply(
`🧹 *RESET / AJUSTE DO JOGADOR*
1️⃣ Zerar saldo (carteira + banco)
2️⃣ Resetar EXP e nível
3️⃣ Limpar inventário
4️⃣ Definir saldo da carteira
5️⃣ ⚠️ RESET TOTAL
9️⃣ Voltar
0️⃣ Sair`,
{mentions:target===sender?[]:[target]}
)
return true
}
if(action==='curar'){
setQuickFlow(chat,sender,'admin_confirm',{action,target},5*60*1000)
await reply('❤️ Curar completamente o jogador selecionado?\n\n1️⃣ Confirmar\n2️⃣ Cancelar',{mentions:target===sender?[]:[target]})
return true
}
if(action==='daritem'){
if(classesOnlyRebootEnabled()){
 if(!privateV2Admin){clearQuickFlow(chat,sender);await reply('⛔ Abra !admin no privado do bot.');return true}
 return adminV2GrantMenu.open(target)
}
const shop=await getShop()
const items=shop.filter(i=>SHOP_IDS.includes(i.id || i.item_id))
const ids=items.map(i=>i.id || i.item_id)
let text='🎁 *ESCOLHA O ITEM*\n\n'
items.forEach((i,idx)=>text+=`${idx+1}️⃣ ${i.name}\n`)
text+='\n9️⃣ Voltar\n0️⃣ Sair'
setQuickFlow(chat,sender,'admin_item_select',{action,target,ids},5*60*1000)
await reply(text,{mentions:target===sender?[]:[target]})
return true
}
if(action==='setnivel'){
setQuickFlow(chat,sender,'admin_level_value',{action,target},5*60*1000)
await reply('⭐ Digite o *novo nível* do jogador.\nExemplo: *10*\n\n9️⃣ Voltar\n0️⃣ Sair')
return true
}
const isExp=action==='addexp'
const presets=isExp?[100,500,1000]:[1000,5000,10000]
setQuickFlow(chat,sender,'admin_amount',{action,target,presets},5*60*1000)
await reply(
`💰 *ESCOLHA O VALOR*
1️⃣ ${fmt(presets[0])}
2️⃣ ${fmt(presets[1])}
3️⃣ ${fmt(presets[2])}
4️⃣ Outro valor
9️⃣ Voltar
0️⃣ Sair`
)
return true
}
const adminPlayersMenu=async()=>{
if(selfAdminScoped)return adminV2Menu.player(sender)
if(privateV2Admin)return adminV2Menu.roster()
setQuickFlow(chat,sender,'admin_players',{},5*60*1000)
await reply(
`👤 *ADMIN — JOGADORES*
1️⃣ Adicionar saldo
2️⃣ Remover saldo
3️⃣ Adicionar EXP
4️⃣ Alterar nível
5️⃣ Curar jogador
6️⃣ Dar item
7️⃣ Resetar / ajustar jogador
9️⃣ Voltar
0️⃣ Sair`
)
}
const adminGroupsMenu=async()=>{
setQuickFlow(chat,sender,'admin_groups',{},5*60*1000)
await reply(
`💚 *ADMIN — GRUPOS*
1️⃣ Status deste grupo
2️⃣ Ativar este grupo por 30 dias
3️⃣ Ativar por outro período
4️⃣ Tornar este grupo permanente
5️⃣ Bloquear este grupo
6️⃣ Ver grupos registrados
9️⃣ Voltar
0️⃣ Sair`
)
}
const adminOrdersMenu=async()=>{
const rows=await listPendingSubscriptionOrders(30)
const codes=rows.map(r=>r.code)
setQuickFlow(chat,sender,'admin_orders',{codes},5*60*1000)
if(!rows.length){
await reply(
`🧾 *PEDIDOS PENDENTES*
Nenhum pedido pendente agora.
9️⃣ Voltar
0️⃣ Sair`
)
return
}
let text='🧾 *PEDIDOS PENDENTES*\n\n'
rows.forEach((r,i)=>{
text+=`${i+1}️⃣ *${r.code}* — R$ ${Number(r.amount).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})}\n`
})
text+='\n👉 Escolha o número do pedido.\n\n9️⃣ Voltar\n0️⃣ Sair'
await reply(text)
}
const adminSettingsMenu=async()=>{
setQuickFlow(chat,sender,'admin_settings',{},5*60*1000)
await reply(
`⚙️ *ADMIN — CONFIGURAÇÕES*
1️⃣ Ver preço atual
2️⃣ Alterar preço
3️⃣ Alterar link de pagamento
9️⃣ Voltar
0️⃣ Sair`
)
}
const supportMenu=async()=>{
if(await isSupportRestrictedInGroup(chat)){
clearQuickFlow(chat,sender)
await reply(SUPPORT_ONLY_PAGANTES_MESSAGE)
return
}
setQuickFlow(chat,sender,'support_menu',{},10*60*1000)
await reply(
`🆘 *SUPORTE ALPHA BOT*
Como podemos ajudar?
1️⃣ 💳 Pagamento / assinatura
2️⃣ 🛠️ Problema técnico
3️⃣ ❓ Dúvida sobre comandos
4️⃣ 🐞 Reportar erro / bug
5️⃣ 💬 Outro assunto
0️⃣ Sair`
)
}
const adminSupportMenu=async()=>{
const rows=await listOpenSupportTickets(30)
const codes=rows.map(r=>r.code)
setQuickFlow(chat,sender,'admin_support',{codes},10*60*1000)
if(!rows.length){
await reply(
`🆘 *CHAMADOS DE SUPORTE*
Nenhum chamado aberto agora.
9️⃣ Voltar
0️⃣ Sair`
)
return
}
let text='🆘 *CHAMADOS DE SUPORTE*\n\n'
rows.forEach((r,i)=>{
const preview=String(r.message||'').replace(/\s+/g,' ').slice(0,55)
text+=`${i+1}. *${r.code}* — ${r.category}\n   ${preview}${String(r.message||'').length>55?'…':''}\n\n`
})
text+='👉 Escolha o número do chamado.\n\n9️⃣ Voltar\n0️⃣ Sair'
await reply(text.trim())
}
const adminBackFor=async(action)=>{
if(['addsaldo','remsaldo','addexp','setnivel','curar','daritem','setsaldo','resetsaldo','resetxp','resetinventory','resettotal'].includes(action)) return adminPlayersMenu()
if(['activategroup','activategrouppermanent','blockgroup'].includes(action)) return adminGroupsMenu()
if(['approveorder','cancelorder'].includes(action)) return adminOrdersMenu()
if(['setprice','setlink'].includes(action)) return adminSettingsMenu()
return adminMainMenu()
}
const shopCategoryMenu=async()=>showShopCategoryMenu(chat,sender,reply)
const boxQuantityMenu=async(box)=>showBoxQuantityMenu(chat,sender,reply,box)
const inventoryMenu=async()=>showInventoryMenu(chat,sender,reply)
const materialsMenu=async()=>{
const items=await getInventory(sender)
const others=items.filter(i=>!['weapon','armor','helmet','boots','shield','consumable'].includes(i.category) && !BOX_IDS.includes(i.item_id) && !isEventInsignia(i))
if(!others.length){
await reply('📦 Você não possui outros itens no momento.')
return
}
setQuickFlow(chat,sender,'inventory_materials_select',{itemIds:others.map(i=>i.item_id)},90000)
let text=classesOnlyRebootEnabled()
 ?'🧩 *MATERIAIS DE RAID / OUTROS ITENS*\n\n💰 Materiais de Raid: venda apenas para o bot por *R$ 100/unidade*. Itens exclusivos de evento não são vendidos.\n\n'
 :'🧩 *MATERIAIS DE RAID / OUTROS ITENS*\n\n💰 Materiais de Raid: venda apenas para o bot por *R$ 100/unidade*. Essências dos Pecados e itens de evento não são vendidos.\n\n'
others.forEach((i,idx)=>text+='*'+(idx+1)+'.* '+rarityLabel(i.rarity)+' — *'+i.name+'* ×'+i.quantity+'\n')
const collabEssences=others.filter(i=>String(i.item_id||'').startsWith('essencia_pecado_'))
.reduce((sum,i)=>sum+Number(i.quantity||0),0)
if(collabEssences>0)text+='\n🌈 *7 PECADOS:* '+collabEssences+' essências = *'+Math.floor(collabEssences/7)+' invocação(ões) disponível(is)*.\n🎁 Use *!7pecados abrir* para sortear personagem, arma ou armadura.\n'
text+='\n👉 Digite o número para consultar o item (sem consumir ou vender).\n99️⃣ Voltar ao inventário\n0️⃣ Sair'
await reply(text)
}
const equipmentMenu=async()=>showEquipmentMenu(chat,sender,reply)
const equipmentTypeMenu=async(category)=>showEquipmentTypeMenu(chat,sender,reply,category)
const sellMenu=async()=>showSellMenu(chat,sender,reply)
const sellItemsMenu=async(category)=>showSellItemsMenu(chat,sender,reply,category)
const funMenu=async()=>{
setQuickFlow(chat,sender,'fun_shop',{},90000)
await reply(
`🎭 *DIVERSÃO*
1️⃣ 😂 Piada do Alpha Bot — R$ ${fmt(FUN_PRICES.joke)}
2️⃣ 🔮 Horóscopo do dia — R$ ${fmt(FUN_PRICES.horoscope)}
9️⃣ Voltar
0️⃣ Sair`
)
}
const horoscopeSignMenu=async()=>{
setQuickFlow(chat,sender,'horoscope_sign',{},90000)
let text='🔮 *ESCOLHA SEU SIGNO*\n\n'
SIGNS.forEach((s,i)=>text+='*'+(i+1)+'.* '+s[1]+'\n')
text+='\n9️⃣ Voltar\n0️⃣ Sair'
await reply(text)
}
const afterGame=async(game,data,text)=>{
setQuickFlow(chat,sender,'game_after',{game,...data},5*60*1000)
await reply(
`${text}
1️⃣ *Jogar novamente*
2️⃣ Voltar aos minigames
9️⃣ Menu principal
0️⃣ Sair`
)
}
const askBet=(stage)=> {
setQuickFlow(chat,sender,stage,{},90000)
return reply(
`💰 *QUANTO QUER APOSTAR?*
1️⃣ R$ 100
2️⃣ R$ 500
3️⃣ R$ 1.000
4️⃣ Outro valor
_Responda só com 1, 2, 3 ou 4. Digite 0 para sair._`
)
}
if(flow.stage==='pet_team_select'){
if(input==='0'){
clearQuickFlow(chat,sender)
await reply('✅ Montagem do time cancelada.')
return true
}
const pets=Array.isArray(flow.data?.pets)?flow.data.pets:[]
const picks=String(input||'').split(/[\s,;]+/).map(Number).filter(Number.isInteger)
if(!picks.length||picks.length>3||new Set(picks).size!==picks.length||picks.some(n=>n<1||n>pets.length)){
await reply('🐾 Escolha de *1 a 3 pets* pelos números da lista. Ex.: *1,2,5*.')
return true
}
const ids=picks.map(n=>pets[n-1].id)
const team=await setPetTeam(sender,ids,flow.data?.replaceAll!==false)
clearQuickFlow(chat,sender)
const bySlot=s=>team.find(x=>Number(x.slot)===s)
const p1=bySlot(1),p2=bySlot(2),p3=bySlot(3)
const synergy=petTeamSynergy(team)
let text='🐾 *TIME PET EQUIPADO!*\n\n'
text+='1️⃣ *PRINCIPAL:* '+(p1?`${p1.name} — ${p1.species} • ${petStyleLabel(p1.species)} • Nv.${p1.level}`:'Vazio')+'\n'
text+='2️⃣ *SUPORTE:* '+(p2?`${p2.name} — ${p2.species} • ${petStyleLabel(p2.species)} • Nv.${p2.level}`:'Vazio')+'\n'
text+='3️⃣ *RESERVA:* '+(p3?`${p3.name} — ${p3.species} • ${petStyleLabel(p3.species)} • Nv.${p3.level}`:'Vazio')+'\n\n'
if(synergy) text+=`✨ *SINERGIA ATIVA — ${synergy.label}*\n🎯 Bônus: *${synergy.text}*\n\n`
else if(team.length===3) text+='🧩 *Sinergia:* nenhuma ativa. Use três espécies distintas do mesmo estilo, substituindo até duas por Coringas.\n\n'
text+='💡 Principal luta; Reserva assume se ele cair; Suporte fortalece a sinergia.'
await reply(text)
return true
}
if(flow.stage==='pet_team_manage'){
if(input==='0'){
clearQuickFlow(chat,sender)
await reply('✅ Gerenciador do time fechado.')
return true
}
const pets=Array.isArray(flow.data?.pets)?flow.data.pets:[]
const choice=Number(input)
if(choice===4){
setQuickFlow(chat,sender,'pet_team_select',{pets,replaceAll:true},5*60*1000)
let text='🔁 *REMONTAR TIME PET*\n\n'
pets.forEach((p,i)=>{text+=`*${i+1}.* *${p.name}* — ${p.species} • ${petStyleLabel(p.species)} • Nv.${p.level}\n`})
text+='\n👉 Envie até *3 números na ordem dos slots*. Ex.: *1,2,3*\n1º Principal • 2º Suporte • 3º Reserva\n0️⃣ Cancelar'
await reply(text)
return true
}
if(![1,2,3].includes(choice)){
await reply('🐾 Escolha *1 Principal*, *2 Suporte*, *3 Reserva*, *4 Remontar tudo* ou *0 Sair*.')
return true
}
const current=await getPetTeam(sender)
const occupiedOtherIds=new Set(current.filter(x=>Number(x.slot)!==choice).map(x=>Number(x.id)))
const available=pets.filter(p=>!occupiedOtherIds.has(Number(p.id)))
if(!available.length){
await reply('🐾 Não há outro pet disponível para esse slot.')
return true
}
setQuickFlow(chat,sender,'pet_team_replace_select',{pets:available,slot:choice},5*60*1000)
const slotName=choice===1?'PRINCIPAL':choice===2?'SUPORTE':'RESERVA'
let text=`🔄 *TROCAR ${slotName}*\n\nEscolha o pet que vai ocupar o Slot ${choice}:\n\n`
available.forEach((p,i)=>{
const bonus=petStatusBonus(p)
text+=`*${i+1}.* *${p.name}* — ${p.species} • ${petStyleLabel(p.species)} • Nv.${p.level}\n   ✨ ${bonus.text}\n`
})
text+='\n0️⃣ Cancelar'
await reply(text)
return true
}
if(flow.stage==='pet_team_replace_select'){
if(input==='0'){
clearQuickFlow(chat,sender)
await reply('✅ Troca de slot cancelada.')
return true
}
const pets=Array.isArray(flow.data?.pets)?flow.data.pets:[]
const choice=Number(input)
if(!Number.isInteger(choice)||choice<1||choice>pets.length){
await reply(`🐾 Escolha um pet de *1 a ${pets.length}* ou *0 para cancelar*.`)
return true
}
const selected=pets[choice-1]
const slot=Number(flow.data?.slot||0)
const current=await getPetTeam(sender)
const bySlot=n=>current.find(x=>Number(x.slot)===n)
const slots={1:bySlot(1)?.id||null,2:bySlot(2)?.id||null,3:bySlot(3)?.id||null}
slots[slot]=selected.id
const ids=[slots[1],slots[2],slots[3]].filter(Boolean)
const team=await setPetTeam(sender,ids,true)
clearQuickFlow(chat,sender)
const nowBySlot=n=>team.find(x=>Number(x.slot)===n)
const synergy=petTeamSynergy(team)
let text='✅ *SLOT ATUALIZADO!*\n\n'
text+='1️⃣ Principal: *'+(nowBySlot(1)?.name||'Vazio')+'*\n'
text+='2️⃣ Suporte: *'+(nowBySlot(2)?.name||'Vazio')+'*\n'
text+='3️⃣ Reserva: *'+(nowBySlot(3)?.name||'Vazio')+'*\n'
if(synergy) text+=`\n✨ *SINERGIA ATIVA — ${synergy.label}*\n🎯 Bônus: *${synergy.text}*`
else if(team.length===3) text+='\n\n🧩 Sem sinergia ativa.'
await reply(text)
return true
}
if(flow.stage==='pet_expedition_exit_select'){
const petIds=Array.isArray(flow.data?.petIds)?flow.data.petIds:[]
const choice=Number(input)
if(!/^[0-9]+$/.test(input)||!Number.isSafeInteger(choice)||choice<1||choice>petIds.length){
await reply(`🐾 Escolha um pet de *1 a ${petIds.length}* ou *0 para cancelar*. Nenhuma expedição foi alterada.`)
return true
}
const petId=Number(petIds[choice-1])
try{
const out=await cancelPetExpedition(sender,petId)
clearQuickFlow(chat,sender)
await reply(`✅ *PET RETIRADO DA EXPEDIÇÃO*\n\n🐾 *${out.petName}* (ID ${out.petId}) está disponível novamente.\n⏱️ Restavam *${duration(out.secondsRemaining)}*.\n⚠️ A viagem foi cancelada sem XP, dinheiro ou itens.\n🧭 Os outros pets continuam em suas expedições.`)
}catch(err){
clearQuickFlow(chat,sender)
await reply('❌ '+(err?.message||'Não foi possível retirar o pet. Use !expedicoespet para conferir.'))
}
return true
}
if(flow.stage==='pet_select'){
const pets=Array.isArray(flow.data?.pets)?flow.data.pets:[]
const choice=Number(input)
if(!Number.isInteger(choice)||choice<1||choice>pets.length){
await reply(`🐾 Escolha um pet de *1 a ${pets.length}* ou *0 para cancelar*.`)
return true
}
const selected=pets[choice-1]
if(selected.active){
clearQuickFlow(chat,sender)
await reply(`🟢 *${selected.name}* já é seu pet ativo.`)
return true
}
const bonus=petStatusBonus(selected)
setQuickFlow(chat,sender,'pet_equip_confirm',{petId:selected.id},90000)
await reply(
`🐾 *EQUIPAR PET?*
🐾 *${selected.name}* — ${selected.species}
🏷️ Tipo: *${petHpType(selected.species)}*
⭐ Nv.${selected.level} • ⚔️ Poder ${selected.power}
❤️ ${selected.hp}/${petMaxHp(selected.level,selected.xp,selected.species)}
⚡ ${selected.energy}/${petMaxEnergy(selected.level,selected.species)}
✨ *${bonus.label}*
${bonus.text}
1️⃣ *Equipar*
2️⃣ Cancelar`
)
return true
}
if(flow.stage==='pet_equip_confirm'){
if(input==='2'){
clearQuickFlow(chat,sender)
await reply('✅ Troca de pet cancelada.')
return true
}
if(input!=='1'){
await reply('🐾 Escolha *1 para equipar* ou *2 para cancelar*.')
return true
}
try{
const p=await selectPet(sender,flow.data.petId)
clearQuickFlow(chat,sender)
const bonus=petStatusBonus(p)
await reply(p.already
? `🟢 *${p.name}* já é seu pet ativo.`
: `🐾 *PET EQUIPADO!*
🟢 *${p.name}* — ${p.species}
🏷️ Tipo: *${petHpType(p.species)}*
⭐ Nv.${p.level} • ⚔️ Poder ${p.power}
❤️ ${p.hp}/${petMaxHp(p.level,p.xp,p.species)} • ⚡ ${p.energy}/${petMaxEnergy(p.level,p.species)}
✨ ${bonus.label}: ${bonus.text}`
)
}catch(err){
clearQuickFlow(chat,sender)
await reply('❌ '+(err?.message||'Não foi possível equipar esse pet.'))
}
return true
}
if(flow.stage==='loot_disposition_bulk'){
const items=Array.isArray(flow.data?.items)?flow.data.items:[]
if(!items.length){
clearQuickFlow(chat,sender)
await reply('✅ Nenhum item para processar.')
return true
}
const legendaryQty=items
.filter(i=>String(i.rarity)==='legendary')
.reduce((sum,item)=>sum+Number(item.qty||0),0)
const legendaryLine=legendaryQty
? '\n🛡️ Lendários protegidos: *'+fmt(legendaryQty)+'*'
: ''
if(input==='0'||input==='1'){
clearQuickFlow(chat,sender)
await reply('✅ *ITENS GUARDADOS*\n\n🎒 Tudo ficou no inventário.'+legendaryLine)
return true
}
if(input==='8'){
const manualItems=items.filter(i=>String(i.rarity)!=='legendary')
if(!manualItems.length){
clearQuickFlow(chat,sender)
await reply('🛡️ Só vieram itens Lendários. Eles foram mantidos no inventário e não podem ser vendidos por este atalho.')
return true
}
setQuickFlow(chat,sender,'loot_disposition',{items:manualItems,index:0,soldTotal:0},5*60*1000)
const protectedNotice=items.length!==manualItems.length
? '🛡️ Lendários já foram protegidos e ficarão no inventário.\n\n'
: ''
await reply(protectedNotice+lootDispositionPrompt(manualItems[0],0,manualItems.length))
return true
}
const filters={
'2':()=>true,
'3':item=>String(item.rarity)==='common',
'4':item=>String(item.rarity)==='uncommon',
'5':item=>String(item.rarity)==='rare',
'6':item=>String(item.rarity)==='epic',
'7':item=>['rare','epic'].includes(String(item.rarity))
}
const predicate=filters[input]
if(!predicate){
await reply('🎒 Escolha uma opção de *1 a 8*.')
return true
}
const result=await sellLootBatch(sender,items,predicate)
clearQuickFlow(chat,sender)
const failedLine=result.failures.length
? '\n⚠️ Não foi possível vender: *'+result.failures.join(', ')+'*. Esses itens ficaram no inventário.'
: ''
if(result.soldQty<1){
await reply('ℹ️ Nenhum item dessa seleção foi vendido.\n🎒 Os itens continuam no inventário.'+legendaryLine+failedLine)
return true
}
await reply(
'💰 *VENDA EM MASSA CONCLUÍDA*\n\n'+
'📦 Itens vendidos: *'+fmt(result.soldQty)+'*\n'+
'💵 Recebido: *R$ '+fmt(result.soldTotal)+'*'+
legendaryLine+
'\n🎒 O restante ficou no inventário.'+
failedLine
)
return true
}
if(flow.stage==='loot_disposition'){
const items=Array.isArray(flow.data?.items)?flow.data.items:[]
const index=Math.max(0,Number(flow.data?.index||0))
const item=items[index]
if(!item){
clearQuickFlow(chat,sender)
await reply('✅ Drops processados.')
return true
}
if(input!=='1'&&input!=='2'){
await reply('🎒 Escolha *1 Guardar* ou *2 Vender agora*.')
return true
}
let soldTotal=Number(flow.data?.soldTotal||0)
if(input==='2'){
try{
const sold=await sellItem(sender,item.itemId,Number(item.qty||1))
soldTotal+=Number(sold.total||0)
await reply(`💰 *VENDIDO!*\n${rarityLabel(item.rarity)} — *${item.name}* ×${item.qty}\n💵 Recebido: *R$ ${fmt(sold.total)}*`)
}catch(err){
await reply('❌ '+(err?.message||'Não foi possível vender esse drop. Ele foi mantido no inventário.'))
}
}else{
await reply(`✅ *GUARDADO!*\n${rarityLabel(item.rarity)} — *${item.name}* ×${item.qty}`)
}
const nextIndex=index+1
if(nextIndex>=items.length){
clearQuickFlow(chat,sender)
await reply(`✅ *DROPS PROCESSADOS*\n\n💰 Total vendido agora: *R$ ${fmt(soldTotal)}*\n🎒 O restante ficou no inventário.`)
return true
}
setQuickFlow(chat,sender,'loot_disposition',{items,index:nextIndex,soldTotal},5*60*1000)
await reply(lootDispositionPrompt(items[nextIndex],nextIndex,items.length))
return true
}
if(flow.stage==='wake_confirm'){
if(input==='2'){
clearQuickFlow(chat,sender)
await reply('😴 Tudo bem. Você continua dormindo normalmente.')
return true
}
if(input!=='1'){
await reply('⏰ Escolha *1 para acordar agora* ou *2 para continuar dormindo*.')
return true
}
try{
const r=await wakePlayerEarly(sender)
clearQuickFlow(chat,sender)
if(r.natural){
await reply(`☀️ *VOCÊ ACORDOU!*\n🏠 Descanso: *${r.place}*\n✨ XP recebido: *+${r.xp}*\n💰 Taxa: *R$ 0*`)
}else{
const petLine=r.petEnergy?.gained ? `\n🐾 Pet recuperou: *+${r.petEnergy.gained} energia*` : ''
await reply(`⏰ *ACORDOU MAIS CEDO!*\n\n🏠 Local: *${r.place}*\n💸 Taxa cobrada: *R$ ${fmt(r.fee)}*\n✨ XP proporcional recebido: *+${r.xp}*${petLine}\n\n✅ Despertar confirmado.`)
}
}catch(err){
clearQuickFlow(chat,sender)
await reply('❌ '+(err?.message||'Não foi possível acordar agora.'))
}
return true
}
if(flow.stage==='legendary_pet_altar_select'){
const choice=Number(input)
if(!Number.isInteger(choice)||choice<1||choice>LEGENDARY_PET_SUMMONS.length){
await reply(`🔮 Escolha um altar de *1 a ${LEGENDARY_PET_SUMMONS.length}*.`)
return true
}
const altar=LEGENDARY_PET_SUMMONS[choice-1]
const inv=await getInventory(sender)
const owned=Number(inv.find(i=>i.item_id===altar.materialId)?.quantity||0)
const universal=Number(inv.find(i=>i.item_id==='fragmento_universal_raid')?.quantity||0)
const summonCost=Math.max(1,Number(altar.summonCost||100))
let text=`🔮 *ALTAR — RAID Lv.${altar.raidLevel}*\n\n🧩 Material: *${altar.materialName}*\n📦 Você possui: *${owned}/${summonCost}*\n💠 Custo: *${summonCost}*\n\n🎲 *CHANCES*\n`
altar.pets.forEach(p=>{ text+=`• ${p.name} — *${p.chance}%* • ${petStyleLabel(p.species)}\n` })
const guarantee=altar.materialId==='nucleo_alpha_corrompido'?await raid50DragonGuaranteeStatus(sender):null
if(guarantee?.active){
text+='\n🎯 *GARANTIA ATIVA: DRAGÃO CORROMPIDO 100% nesta invocação!*\n'
if(guarantee.alreadyOwned)text+='⚠️ Você JÁ POSSUI Dragão Corrompido: o pet repetido vira dinheiro + fragmentos. Não receberá uma segunda cópia.\n'
text+='\n'
}
if(owned+universal<summonCost){
clearQuickFlow(chat,sender)
await reply(text+'\n❌ Faltam *'+(summonCost-owned-universal)+'* materiais para invocar.')
return true
}
setQuickFlow(chat,sender,'legendary_pet_summon_confirm',{materialId:altar.materialId},90000)
await reply(text+'\n🧩 Universais disponíveis: *'+universal+'* (usados se o material desta Raid acabar).'+
  '\n⚠️ No modo tudo, pets repetidos devolvem fragmentos e o lote continua até acabar o saldo ou atingir '+LEGENDARY_PET_BULK_LIMIT+' invocações.'+
  '\n\n1️⃣ *Invocar 1 pet*\n3️⃣ *Invocar tudo*\n2️⃣ Cancelar')
return true
}
if(flow.stage==='legendary_pet_bulk_confirm'){
if(input==='2'){
clearQuickFlow(chat,sender)
await reply('✅ Invocação em lote cancelada. Nenhum fragmento foi consumido.')
return true
}
if(input!=='1'){
await reply('🔮 Confirme com *1* para invocar em lote ou *2* para cancelar.')
return true
}
try{
const r=await summonLegendaryPetsBulk(sender,flow.data.materialId,flow.data.amount||'todos')
clearQuickFlow(chat,sender)
await reply(legendaryPetBulkReceipt(r))
}catch(err){
clearQuickFlow(chat,sender)
await reply('❌ '+(err?.message||'Não foi possível invocar em lote. Nenhum resultado parcial foi aplicado.'))
}
return true
}
if(flow.stage==='legendary_pet_summon_confirm'){
if(input==='2'){
clearQuickFlow(chat,sender)
await reply('✅ Invocação cancelada.')
return true
}
if(input==='3'){
try{
const r=await summonLegendaryPetsBulk(sender,flow.data.materialId,'todos')
clearQuickFlow(chat,sender)
await reply(legendaryPetBulkReceipt(r))
}catch(err){
clearQuickFlow(chat,sender)
await reply('❌ '+(err?.message||'Não foi possível invocar em lote.'))
}
return true
}
if(input!=='1'){
await reply('🔮 Escolha *1 para invocar 1 pet*, *3 para invocar tudo* ou *2 para cancelar*.')
return true
}
try{
const r=await summonLegendaryPet(sender,flow.data.materialId)
clearQuickFlow(chat,sender)
if(r.duplicate){
await reply(`♻️ *PET DE RAID REPETIDO!*\n\n🐾 Saiu novamente: *${r.pet.name}*\n🧬 Tipo: *${petStyleLabel(r.pet.species)}*\n🚫 Cópias da mesma espécie não acumulam no time.\n\n💰 Conversão automática: *R$ ${fmt(r.cashRefund)}*\n🧩 Fragmentos devolvidos: *+${r.fragmentRefund} ${r.altar.materialName}*\n📦 Materiais restantes: *${r.remaining}*\n\nAssim a repetição ainda devolve valor sem permitir empilhar lendários iguais.`)
}else{
await reply(`✨ *INVOCAÇÃO LENDÁRIA!*\n\n🔮 Altar Lv.${r.altar.raidLevel}\n🧩 ${r.altar.summonCost||100} × ${r.altar.materialName} consumidos\n\n🐾 Você invocou: *${r.pet.name}*\n🧬 Tipo: *${petStyleLabel(r.pet.species)}*\n✨ Especialidade: ${petAbilityBaseText(r.pet.species)}\n🎲 Chance: *${r.pet.chance}%*\n⚡ Poder inicial: *${r.pet.power}*\n📦 Materiais restantes: *${r.remaining}*\n\nO pet foi adicionado à coleção. Use *!meuspets* e *!usarpet ID* para ativá-lo.`)
}
}catch(err){
clearQuickFlow(chat,sender)
await reply('❌ '+(err?.message||'Não foi possível concluir a invocação.'))
}
return true
}
if((flow.stage==='support_menu'||flow.stage==='support_message') && await isSupportRestrictedInGroup(chat)){
clearQuickFlow(chat,sender)
await reply(SUPPORT_ONLY_PAGANTES_MESSAGE)
return true
}
if(flow.stage==='support_menu'){
const categories={
'1':['pagamento','💳 Pagamento / assinatura'],
'2':['tecnico','🛠️ Problema técnico'],
'3':['comandos','❓ Dúvida sobre comandos'],
'4':['bug','🐞 Erro / bug'],
'5':['outro','💬 Outro assunto']
}
const selected=categories[input]
if(!selected){
await reply('🆘 Escolha uma opção de *1 a 5* ou *0* para sair.')
return true
}
setQuickFlow(chat,sender,'support_message',{category:selected[0],label:selected[1]},15*60*1000)
await reply(
`🆘 *${selected[1]}*
Escreva agora sua mensagem para o suporte.
Explique o que aconteceu com o máximo de detalhes que conseguir.
0️⃣ Cancelar`
)
return true
}
if(flow.stage==='support_message'){
const message=rawInput.trim()
if(message.length<3){
await reply('🆘 Escreva uma mensagem um pouco mais detalhada.')
return true
}
const ticket=await createSupportTicket(
sender,
chat,
flow.data.category,
message
)
clearQuickFlow(chat,sender)
await reply(
`✅ *CHAMADO ABERTO*
Protocolo: *${ticket.code}*
Assunto: *${flow.data.label}*
Sua mensagem foi enviada ao suporte do Alpha Bot.
Quando houver resposta, ela chegará por aqui.
Guarde o protocolo: *${ticket.code}*`
)
if(ownerJid){
try{
let origin='Conversa privada'
if(chat.endsWith('@g.us')){
try{
const meta=await sock.groupMetadata(chat)
origin='Grupo: '+(meta?.subject||'grupo')
}catch{
origin='Grupo do WhatsApp'
}
}
await sock.sendMessage(ownerJid,{text:
`🆘 *NOVO CHAMADO ALPHA BOT*
Protocolo: *${ticket.code}*
Categoria: *${flow.data.label}*
Usuário: *${msg.pushName||'Usuário'}*
Origem: *${origin}*
📝 ${message}
Abra *!admin* → *Chamados de suporte* para responder.`
})
}catch(err){
console.error('[suporte] não foi possível avisar o dono',err?.message||err)
}
}
return true
}
if(flow.stage.startsWith('admin_')){
if(selfAdminScoped&&!selfAdminAuthorized){clearQuickFlow(chat,sender);await reply('⛔ Administração temporária exclusiva do seu personagem. Escolha sua classe e reabra !admin no grupo Alpha Bot ou privado.');return true}
if(!isOwner&&!selfAdminAuthorized){
clearQuickFlow(chat,sender)
await reply('⛔ Comando não disponível para Beta.')
return true
}
if(flow.stage==='admin_main'){
if(input==='1') return await adminPlayersMenu(),true
if(input==='2') return await adminGroupsMenu(),true
if(input==='3') return await adminOrdersMenu(),true
if(input==='4') return await adminSettingsMenu(),true
if(input==='6') return await adminSupportMenu(),true
if(input==='7') return await adminEventsMenu(),true
if(input==='8'&&privateV2Admin){
 const status=await readPlayerAdmission(db)
 setQuickFlow(chat,sender,'admin_admission',{},5*60*1000)
 await reply('👥 *CONTROLE DE VAGAS — GLOBAL*\n\nCadastrados: *'+status.registered+'/'+status.limit+'*\nVagas disponíveis: *'+status.available+'*\n\nPara alterar, digite *limite 15* (ou outro número).\n9️⃣ Voltar\n0️⃣ Sair')
 return true
}
if(input==='5'){
const age=(ts)=>ts?Math.max(0,Math.floor((Date.now()-ts)/1000)):null
const lastUpsert=age(trevoHealth.lastUpsertAt)
const lastInbound=age(trevoHealth.lastInboundAt)
await reply(
`🩺 *DIAGNÓSTICO ALPHA BOT*
WhatsApp: *${String(trevoHealth.whatsapp||'desconhecido').toUpperCase()}*
Mensagens observadas: *${Number(trevoHealth.messagesSeen||0)}*
Último evento: *${lastUpsert===null?'ainda nenhum':lastUpsert+'s atrás'}*
Última mensagem recebida: *${lastInbound===null?'ainda nenhuma':lastInbound+'s atrás'}*
Processo ativo há: *${Math.floor(process.uptime()/60)} min*
9️⃣ Voltar
0️⃣ Sair`
)
setQuickFlow(chat,sender,'admin_diag',{},5*60*1000)
return true
}
await reply(privateV2Admin?'👑 Escolha uma opção de *1 a 8* ou *0* para sair.':'👑 Escolha uma opção de *1 a 7* ou *0* para sair.')
return true
}

if(flow.stage==='admin_admission'){
 if(!privateV2Admin){clearQuickFlow(chat,sender);return true}
 if(input==='9')return await adminMainMenu(),true
 const m=input.match(/^limite\s+(\d+)$/)
 if(!m){await reply('Digite *limite 15* (ou outro número inteiro), ou *9* para voltar.');return true}
 const status=await setPlayerAdmissionLimit(db,Number(m[1]))
 await reply('✅ Limite global atualizado: *'+status.registered+'/'+status.limit+'* contas. Vagas livres: *'+status.available+'*. Nenhuma conta removida.')
 return true
}
if(flow.stage==='admin_events'){
  if(input==='9')return await adminMoreEventsMenu(),true
  const type=ownerEventKeys[Number(input)-1]
  if(!type)return await reply('🎪 Escolha um evento de 1 a 8, 9 para outros eventos ou 0 para sair.'),true
  await adminEventDetailMenu(type)
  return true
}

if(flow.stage==='admin_more_events'){
  if(input==='9')return await adminEventsMenu(),true
  if(classesOnlyRebootEnabled()){await adminMoreEventsMenu();return true}
  if(input==='1')return await adminBossEventMenu(),true
  if(input==='2')return await adminDoubleEventMenu(),true
  if(input==='3'){
    await reply('🟤 *MIMICS*\n\nA edição de 24/10 tem identificador, metas e premiações exclusivos; reativá-la poderia pagar novamente prêmios únicos.\nUma nova edição precisa de implementação separada.\n9️⃣ Voltar')
    return true
  }
  await reply('🎪 Escolha 1, 2, 3 ou 9 para voltar.')
  return true
}
if(flow.stage==='admin_event_boss'){
  if(input==='9'||classesOnlyRebootEnabled())return await adminMoreEventsMenu(),true
  if(input==='2'){
    const status=await getBossEventStatus(chat)
    await reply(status?'👹 *BOSS GLOBAL ATIVO*\n\n'+status.name+'\n❤️ HP: '+fmt(status.hp)+'/'+fmt(status.maxHp):'👹 *BOSS GLOBAL INATIVO*')
    return await adminBossEventMenu(),true
  }
  if(input==='1'||input==='3'){
    const result=input==='1'?await activateBossEvent(chat):await deactivateBossEvent(chat)
    if(!result.already){
      await sendEventToGroups(input==='1'
        ?'👹 *BOSS GLOBAL ATIVADO PELO OWNER*\n\n'+result.name+'\n❤️ HP global: '+fmt(result.maxHp)+'\n⚔️ Use !boss e !atacar.'
        :'🛑 *BOSS GLOBAL ENCERRADO PELO OWNER*\n\n'+result.name+'\n🌐 Encerrado em todos os grupos.')
    }
    await reply(result.already?'ℹ️ Boss já estava nesse estado.':input==='1'?'✅ Boss Global ativado.':'🛑 Boss Global encerrado.')
    return await adminBossEventMenu(),true
  }
  await reply('👹 Selecione 1, 2, 3 ou 9 para voltar.')
  return true
}
if(flow.stage==='admin_event_double'){
  if(input==='9'||classesOnlyRebootEnabled())return await adminMoreEventsMenu(),true
  if(input==='1'){
    await startDoubleRewardEvent(20,sender)
    if(neonEcoMode){void updateDoubleRewardAnnouncements();void refreshEcoScheduledEvents()}
    await reply('🔥 Evento 2x de dinheiro e XP ativado por 20 minutos.')
    return await adminDoubleEventMenu(),true
  }
  if(input==='2'){
    const event=await getDoubleRewardEvent()
    await reply(event.active?'🔥 *2X GERAL ATIVO*\n⏱️ '+Math.ceil(event.remainingMs/60000)+' min restantes.':'⚪ 2x geral inativo.')
    return await adminDoubleEventMenu(),true
  }
  if(input==='3'){
    await stopDoubleRewardEvent(sender)
    if(neonEcoMode)void refreshEcoScheduledEvents()
    await reply('🛑 Evento 2x geral encerrado.')
    return await adminDoubleEventMenu(),true
  }
  await reply('🔥 Escolha 1, 2, 3 ou 9 para voltar.')
  return true
}

if(flow.stage==='admin_event_detail'){
  if(input==='9')return await adminEventsMenu(),true
  const type=flow.data.type
  if(!OWNER_EVENT_TYPES[type]||!ownerEventAvailable(type))return await adminEventsMenu(),true
  if(input==='1'||input==='2'){
    try{await activateAdminEvent(type,input==='1'?20:60,2)}
    catch(err){await reply('⚠️ '+err.message)}
    return await adminEventDetailMenu(type),true
  }
  if(input==='3'){
    await reply(ownerEventsStatusText([await getOwnerEvent(type)]))
    return await adminEventDetailMenu(type),true
  }
  if(input==='4'){
    await cancelAdminEvent(type)
    return await adminEventDetailMenu(type),true
  }
  if(input==='5'){
    setQuickFlow(chat,sender,'admin_event_schedule',{type},5*60*1000)
    await reply('📅 *AGENDAR '+OWNER_EVENT_TYPES[type].label+'*\n\nDigite *data hora duração multiplicador*.\nExemplo: *27/11 19:00 60 2*\n⏱️ Até 180 min, em até 30 dias.\n9️⃣ Voltar')
    return true
  }
  await reply('🎪 Escolha 1 a 5, 9 para voltar ou 0 para sair.')
  return true
}
if(flow.stage==='admin_event_schedule'){
  const type=flow.data.type
  if(!ownerEventAvailable(type))return await adminEventsMenu(),true
  if(input==='9')return await adminEventDetailMenu(type),true
  const [dateText,timeText,minutes,multiplier,...extras]=input.split(/\s+/)
  if(extras.length||!dateText||!timeText||!minutes){
    await reply('📅 Informe: *27/10 19:00 60 2* ou digite 9 para voltar.')
    return true
  }
  try{
    const startsAt=parseOwnerEventBrazilDate(dateText,timeText)
    await activateAdminEvent(type,minutes,multiplier===undefined?2:multiplier,startsAt)
    return await adminEventDetailMenu(type),true
  }catch(err){
    await reply('⚠️ '+err.message+'\nTente novamente ou digite 9.')
    return true
  }
}
if(flow.stage==='admin_diag'){
if(input==='9') return await adminMainMenu(),true
await reply('🩺 Digite *9* para voltar ou *0* para sair.')
return true
}
if(flow.stage==='admin_support'){
if(input==='9') return await adminMainMenu(),true
const code=flow.data.codes?.[Number(input)-1]
if(!code){
await reply('🆘 Escolha um chamado pelo número, *9* para voltar ou *0* para sair.')
return true
}
const ticket=await getSupportTicket(code)
if(!ticket || ticket.status!=='open'){
await reply('Esse chamado não está mais aberto.')
return await adminSupportMenu(),true
}
setQuickFlow(chat,sender,'admin_support_ticket',{code},10*60*1000)
await reply(
`🆘 *${ticket.code}*
Categoria: *${ticket.category}*
Criado: *${fmtDate(ticket.created_at)}*
📝 *Mensagem:*
${ticket.message}
1️⃣ Responder
9️⃣ Voltar
0️⃣ Sair`
)
return true
}
if(flow.stage==='admin_support_ticket'){
if(input==='9') return await adminSupportMenu(),true
if(input!=='1'){
await reply('🆘 Escolha *1 Responder*, *9 Voltar* ou *0 Sair*.')
return true
}
setQuickFlow(chat,sender,'admin_support_answer',{code:flow.data.code},15*60*1000)
await reply('✍️ Digite agora a resposta que será enviada ao usuário.\n\n0️⃣ Cancelar')
return true
}
if(flow.stage==='admin_support_answer'){
const answer=rawInput.trim()
if(answer.length<1){
await reply('Digite uma resposta antes de enviar.')
return true
}
const ticket=await answerSupportTicket(flow.data.code,sender,answer)
let delivered=false
try{
await sock.sendMessage(ticket.requester_jid,{text:
`🆘 *RESPOSTA DO SUPORTE ALPHA BOT*
Protocolo: *${ticket.code}*
💬 ${answer}
Se precisar de mais ajuda, use *!suporte* para abrir um novo chamado.`
})
delivered=true
}catch(err){
console.error('[suporte] falha ao enviar resposta direta',err?.message||err)
try{
await sock.sendMessage(ticket.chat_jid,{text:
`🆘 *RESPOSTA DO SUPORTE ALPHA BOT*
Protocolo: *${ticket.code}*
💬 ${answer}
Se precisar de mais ajuda, use *!suporte*.`
})
delivered=true
}catch(err2){
console.error('[suporte] falha no fallback da resposta',err2?.message||err2)
}
}
await reply(
`✅ *CHAMADO RESPONDIDO*
Protocolo: *${ticket.code}*
Entrega: *${delivered?'enviada ao usuário':'não foi possível entregar automaticamente'}*`
)
return await adminSupportMenu(),true
}
if(flow.stage.startsWith('admin_v2_grant_')){
 if(!privateV2Admin){clearQuickFlow(chat,sender);await reply('⛔ Abra !admin no privado do bot.');return true}
 return await adminV2GrantMenu.handle(flow,input)
}
if(classesOnlyRebootEnabled()&&(flow.stage.startsWith('admin_item_')||(flow.stage==='admin_confirm'&&flow.data?.action==='daritem'))){
 clearQuickFlow(chat,sender);await reply('⚠️ Menu de itens atualizado. Abra !admin no privado e selecione o jogador novamente.');return true
}
if(flow.stage.startsWith('admin_v2_')){
if(!privateV2Admin){clearQuickFlow(chat,sender);await reply('⛔ Abra !admin no privado do bot.');return true}
return await adminV2Menu.handle(flow,input)
}
if(flow.stage==='admin_players'){
if(input==='9') return await (selfAdminScoped?adminV2Menu.player(sender):privateV2Admin?adminV2Menu.roster():adminMainMenu()),true
if(flow.data?.target&&!privateV2Admin){clearQuickFlow(chat,sender);await reply('⛔ Abra !admin no privado.');return true}
if(input==='8'&&privateV2Admin&&flow.data?.target)return await adminV2Menu.pet(flow.data.target),true
if(input==='10'&&privateV2Admin&&flow.data?.target)return await adminV2Menu.missions(flow.data.target),true
if(input==='11'&&privateV2Admin&&flow.data?.target)return await adminV2Menu.inventory(flow.data.target),true
if(input==='12'&&privateV2Admin&&flow.data?.target)return await adminV2Menu.audit(flow.data.target),true
const actions={1:'addsaldo',2:'remsaldo',3:'addexp',4:'setnivel',5:'curar',6:'daritem',7:'resetplayer'}
const action=actions[input]
if(!action){
await reply('👤 Escolha uma opção de *1 a 7*, *9* para voltar ou *0* para sair.')
return true
}
if(privateV2Admin&&flow.data?.target){
 const p=await adminPetOps.getPlayer(adminPetCtx,flow.data.target)
 return await openAdminPlayerAction(action,p.jid),true
}
setQuickFlow(chat,sender,'admin_player_target',{action},5*60*1000)
await reply(
`👤 *ESCOLHA O JOGADOR*
1️⃣ Aplicar em mim
ou marque a pessoa com *@*.
🔎 O destinatário será validado antes de qualquer crédito.
9️⃣ Voltar
0️⃣ Sair`
)
return true
}
if(flow.stage==='admin_player_target'){
if(input==='9') return await adminPlayersMenu(),true
const action=flow.data.action
const mentioned=mentionsOf(msg)[0]
const target=input==='1'?sender:mentioned?await resolveVerifiedAdminTarget(sock,chat,mentioned,msg):null
if(!target || !/^\d{10,15}@s\.whatsapp\.net$/.test(target)){
await reply('⚠️ Não identifiquei o número verificado do destinatário. Peça que a pessoa use *!saldo* no grupo, marque-a novamente ou envie *1* para selecionar sua própria conta. Nenhuma alteração realizada.')
return true
}
return await openAdminPlayerAction(action,target),true
}
if(flow.stage==='admin_player_reset'){
if(input==='9') return await adminPlayersMenu(),true
const target=flow.data.target
if(input==='4'){
setQuickFlow(chat,sender,'admin_set_balance_value',{target},5*60*1000)
await reply('💰 Digite o novo saldo da *carteira*.\nExemplo: *5000*\nPara zerar, envie *0*.')
return true
}
const actions={1:'resetsaldo',2:'resetxp',3:'resetinventory',5:'resettotal'}
const action=actions[input]
if(!action){
await reply('🧹 Escolha *1, 2, 3, 4 ou 5*, *9* para voltar ou *0* para sair.')
return true
}
setQuickFlow(chat,sender,'admin_confirm',{action,target},5*60*1000)
const warning=action==='resettotal'
? '⚠️ *RESET TOTAL* apaga saldo, banco, EXP, nível, inventário, equipamentos, vitórias/derrotas, missões, casa, carros e cooldowns do jogador.\n\n1️⃣ Confirmar\n2️⃣ Cancelar'
: action==='resetsaldo'
? '⚠️ Zerar *carteira e banco* deste jogador?\n\n1️⃣ Confirmar\n2️⃣ Cancelar'
: action==='resetxp'
? '⚠️ Resetar *nível e EXP* para o início?\n\n1️⃣ Confirmar\n2️⃣ Cancelar'
: '⚠️ Limpar todo o *inventário e equipamentos* deste jogador?\n\n1️⃣ Confirmar\n2️⃣ Cancelar'
await reply(warning,{mentions:target===sender?[]:[target]})
return true
}
if(flow.stage==='admin_set_balance_value'){
if(input==='9') return await adminPlayersMenu(),true
const target=flow.data.target
if(!/^\d[\d.]*$/.test(rawInput)){
await reply('💰 Digite um valor inteiro. Exemplo: *5000* ou *0*.')
return true
}
const amount=parseAmount(rawInput)
if(!Number.isSafeInteger(amount) || amount<0){
await reply('💰 Valor inválido.')
return true
}
setQuickFlow(chat,sender,'admin_confirm',{action:'setsaldo',target,amount},5*60*1000)
await reply(`⚠️ Definir o saldo da carteira para *R$ ${fmt(amount)}*?\n\n1️⃣ Confirmar\n2️⃣ Cancelar`,{mentions:target===sender?[]:[target]})
return true
}
if(flow.stage==='admin_amount'){
if(input==='9') return await adminPlayersMenu(),true
const {action,target,presets}=flow.data
if(input==='4'){
setQuickFlow(chat,sender,'admin_amount_custom',{action,target},5*60*1000)
await reply('⌨️ Digite o valor desejado.\nExemplo: *25000*')
return true
}
const amount=presets?.[Number(input)-1]
if(!amount){
await reply('Escolha *1, 2, 3 ou 4*.')
return true
}
setQuickFlow(chat,sender,'admin_confirm',{action,target,amount},5*60*1000)
await reply(
`⚠️ *CONFIRMAR AÇÃO*
${action==='remsaldo'?'Remover':action==='addexp'?'Adicionar EXP':'Adicionar saldo'}: *${action==='addexp'?fmt(amount):'R$ '+fmt(amount)}*
1️⃣ Confirmar
2️⃣ Cancelar`,
{mentions:target===sender?[]:[target]}
)
return true
}
if(flow.stage==='admin_amount_custom'){
const {action,target}=flow.data
const amount=parseAmount(rawInput)
const max=action==='addexp' ? 50_000_000 : 1_000_000_000_000
if(!Number.isSafeInteger(amount) || amount<1 || amount>max){
await reply(action==='addexp'
? '⚠️ EXP inválida. Use um valor entre *1 e 50.000.000*.'
: '⚠️ Valor inválido. Use um valor entre *1 e 1.000.000.000.000*.')
return true
}
setQuickFlow(chat,sender,'admin_confirm',{action,target,amount},5*60*1000)
await reply(
`⚠️ *CONFIRMAR AÇÃO*
${action==='remsaldo'?'Remover':action==='addexp'?'Adicionar EXP':'Adicionar saldo'}: *${action==='addexp'?fmt(amount):'R$ '+fmt(amount)}*
1️⃣ Confirmar
2️⃣ Cancelar`,
{mentions:target===sender?[]:[target]}
)
return true
}
if(flow.stage==='admin_level_value'){
if(input==='9') return await adminPlayersMenu(),true
const level=parseInt(input,10)
if(!Number.isInteger(level)||level<1||level>999){
await reply('⭐ Digite um nível entre *1 e 999*.')
return true
}
setQuickFlow(chat,sender,'admin_confirm',{action:'setnivel',target:flow.data.target,level},5*60*1000)
await reply(`⚠️ Alterar o nível para *${level}*?\n\n1️⃣ Confirmar\n2️⃣ Cancelar`)
return true
}
if(flow.stage==='admin_item_select'){
if(input==='9') return await adminPlayersMenu(),true
const idx=Number(input)-1
const itemId=flow.data.ids?.[idx]
if(!itemId){
await reply('🎁 Escolha um dos números da lista.')
return true
}
setQuickFlow(chat,sender,'admin_item_qty',{target:flow.data.target,itemId},5*60*1000)
await reply('🎁 *QUANTIDADE*\n\n1️⃣ 1 unidade\n2️⃣ 5 unidades\n3️⃣ 10 unidades\n4️⃣ Outra quantidade\n\n9️⃣ Voltar\n0️⃣ Sair')
return true
}
if(flow.stage==='admin_item_qty'){
if(input==='9') return await adminPlayersMenu(),true
if(input==='4'){
setQuickFlow(chat,sender,'admin_item_qty_custom',flow.data,5*60*1000)
await reply('⌨️ Digite a quantidade.')
return true
}
const qtyMap={1:1,2:5,3:10}
const qty=qtyMap[input]
if(!qty){
await reply('Escolha *1, 2, 3 ou 4*.')
return true
}
setQuickFlow(chat,sender,'admin_confirm',{action:'daritem',...flow.data,qty},5*60*1000)
await reply(`⚠️ Entregar *${qty} unidade(s)* deste item?\n\n1️⃣ Confirmar\n2️⃣ Cancelar`)
return true
}
if(flow.stage==='admin_item_qty_custom'){
const qty=parseInt(input,10)
if(!Number.isInteger(qty)||qty<1||qty>999){
await reply('Digite uma quantidade entre *1 e 999*.')
return true
}
setQuickFlow(chat,sender,'admin_confirm',{action:'daritem',...flow.data,qty},5*60*1000)
await reply(`⚠️ Entregar *${qty} unidade(s)* deste item?\n\n1️⃣ Confirmar\n2️⃣ Cancelar`)
return true
}
if(flow.stage==='admin_groups'){
if(input==='9') return await adminMainMenu(),true
if(input==='1'){
if(!chat.endsWith('@g.us')){
await reply('💚 Use esta opção dentro do grupo que deseja consultar.')
return true
}
const lic=await getGroupLicense(chat)
await reply(groupLicenseStatusText(lic,'💚 *STATUS DO GRUPO*'))
return true
}
if(input==='2'){
if(!chat.endsWith('@g.us')){
await reply('💚 Use esta opção dentro do grupo que deseja ativar.')
return true
}
setQuickFlow(chat,sender,'admin_confirm',{action:'activategroup',days:30},5*60*1000)
await reply('⚠️ Ativar este grupo por *30 dias*?\n\n1️⃣ Confirmar\n2️⃣ Cancelar')
return true
}
if(input==='3'){
if(!chat.endsWith('@g.us')){
await reply('💚 Use esta opção dentro do grupo que deseja ativar.')
return true
}
setQuickFlow(chat,sender,'admin_group_days',{},5*60*1000)
await reply('📅 Digite a quantidade de dias.\nExemplo: *30*\n\n9️⃣ Voltar\n0️⃣ Sair')
return true
}
if(input==='4'){
if(!chat.endsWith('@g.us')){
await reply('💚 Use esta opção dentro do grupo que deseja tornar permanente.')
return true
}
setQuickFlow(chat,sender,'admin_confirm',{action:'activategrouppermanent'},5*60*1000)
await reply('⚠️ Tornar este grupo *PERMANENTE*?\n\n♾️ Ele não terá data de expiração.\n\n1️⃣ Confirmar\n2️⃣ Cancelar')
return true
}
if(input==='5'){
if(!chat.endsWith('@g.us')){
await reply('💚 Use esta opção dentro do grupo que deseja bloquear.')
return true
}
setQuickFlow(chat,sender,'admin_confirm',{action:'blockgroup'},5*60*1000)
await reply('⚠️ *Bloquear este grupo?*\nO acesso do Alpha Bot será interrompido.\n\n1️⃣ Confirmar\n2️⃣ Cancelar')
return true
}
if(input==='6'){
const rows=await listGroupLicenses(50)
if(!rows.length){
await reply('Nenhum grupo registrado ainda.')
return true
}
const named=await Promise.all(rows.map(async r=>{
try{
const meta=await sock.groupMetadata(r.chat_jid)
return {...r,group_name:meta?.subject||'Grupo sem nome'}
}catch{
return {...r,group_name:'Grupo registrado'}
}
}))
let text='💚 *GRUPOS REGISTRADOS*\n\n'
named.forEach((r,i)=>{
const permanent=String(r.plan||'').toLowerCase()==='permanent'
const plan=permanent?'Permanente':String(r.plan||'Plano')
text+=`${i+1}. ${groupLicenseIsActive(r)?'✅':'❌'} *${r.group_name}*\n   Plano: *${plan}*\n   Validade: *${permanent?'Sem expiração':fmtDate(r.paid_until)}*\n\n`
})
text+='9️⃣ Voltar'
await reply(text.trim())
return true
}
await reply('💚 Escolha uma opção de *1 a 6*, *9* para voltar ou *0* para sair.')
return true
}
if(flow.stage==='admin_group_days'){
if(input==='9') return await adminGroupsMenu(),true
const days=parseInt(input,10)
if(!Number.isInteger(days)||days<1||days>3650){
await reply('📅 Digite um período entre *1 e 3650 dias*.')
return true
}
setQuickFlow(chat,sender,'admin_confirm',{action:'activategroup',days},5*60*1000)
await reply(`⚠️ Ativar este grupo por *${days} dias*?\n\n1️⃣ Confirmar\n2️⃣ Cancelar`)
return true
}
if(flow.stage==='admin_orders'){
if(input==='9') return await adminMainMenu(),true
const idx=Number(input)-1
const code=flow.data.codes?.[idx]
if(!code){
await reply('🧾 Escolha o número de um pedido ou *9* para voltar.')
return true
}
const order=await getSubscriptionOrder(code)
if(!order){
await reply('Pedido não encontrado. Atualizando lista...')
await adminOrdersMenu()
return true
}
setQuickFlow(chat,sender,'admin_order_action',{code},5*60*1000)
await reply(
`🧾 *${order.code}*
Status: *${String(order.status).toUpperCase()}*
Valor: *R$ ${Number(order.amount).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})}*
Criado: *${fmtDate(order.created_at)}*
1️⃣ ✅ Aprovar
2️⃣ 🚫 Cancelar
9️⃣ Voltar
0️⃣ Sair`
)
return true
}
if(flow.stage==='admin_order_action'){
if(input==='9') return await adminOrdersMenu(),true
if(input==='1'){
setQuickFlow(chat,sender,'admin_confirm',{action:'approveorder',code:flow.data.code},5*60*1000)
await reply(`⚠️ Aprovar o pedido *${flow.data.code}* e liberar 30 dias?\n\n1️⃣ Confirmar\n2️⃣ Cancelar`)
return true
}
if(input==='2'){
setQuickFlow(chat,sender,'admin_confirm',{action:'cancelorder',code:flow.data.code},5*60*1000)
await reply(`⚠️ Cancelar o pedido *${flow.data.code}*?\n\n1️⃣ Confirmar\n2️⃣ Cancelar`)
return true
}
await reply('Escolha *1 Aprovar*, *2 Cancelar* ou *9 Voltar*.')
return true
}
if(flow.stage==='admin_settings'){
if(input==='9') return await adminMainMenu(),true
if(input==='1'){
const [price,link]=await Promise.all([getLaunchPrice(),getPaymentLink()])
await reply(
`⚙️ *CONFIGURAÇÃO ATUAL*
💰 Preço: *R$ ${Number(price).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})} / 30 dias*
💳 Link: ${link}
9️⃣ Voltar`
)
return true
}
if(input==='2'){
setQuickFlow(chat,sender,'admin_price_value',{},5*60*1000)
await reply('💰 Digite o novo preço.\nExemplo: *5* ou *5,90*\n\n9️⃣ Voltar\n0️⃣ Sair')
return true
}
if(input==='3'){
setQuickFlow(chat,sender,'admin_link_value',{},5*60*1000)
await reply('💳 Envie o novo link de pagamento completo.\n\n9️⃣ Voltar\n0️⃣ Sair')
return true
}
await reply('⚙️ Escolha *1, 2 ou 3*, *9* para voltar ou *0* para sair.')
return true
}
if(flow.stage==='admin_price_value'){
if(input==='9') return await adminSettingsMenu(),true
const raw=rawInput.replace(',','.')
const price=Number(raw)
if(!Number.isFinite(price)||price<=0||price>10000){
await reply('💰 Digite um preço válido maior que zero.')
return true
}
setQuickFlow(chat,sender,'admin_confirm',{action:'setprice',price},5*60*1000)
await reply(`⚠️ Alterar o preço para *R$ ${price.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})}*?\n\n1️⃣ Confirmar\n2️⃣ Cancelar`)
return true
}
if(flow.stage==='admin_link_value'){
if(input==='9') return await adminSettingsMenu(),true
if(!/^https?:\/\//i.test(rawInput)){
await reply('💳 Envie um link completo começando com *https://*.')
return true
}
setQuickFlow(chat,sender,'admin_confirm',{action:'setlink',link:rawInput},5*60*1000)
await reply('⚠️ Atualizar o link de pagamento?\n\n1️⃣ Confirmar\n2️⃣ Cancelar')
return true
}
if(flow.stage==='admin_confirm'){
const data=flow.data
if(input==='2'){
await reply('✅ Ação cancelada.')
await adminBackFor(data.action)
return true
}
if(input!=='1'){
await reply('Escolha *1 Confirmar* ou *2 Cancelar*.')
return true
}
if(data.action==='addsaldo'){
const p=await ownerAddBalance(data.target,data.amount)
await reply(`✅ *CRÉDITO ADMINISTRATIVO CONFIRMADO*\n🎯 Destino: *${data.target===sender?'sua conta':'jogador marcado'}*\n➕ Valor: *R$ ${fmt(data.amount)}*\n🪙 Carteira após o crédito: *R$ ${fmt(p.cash)}*\n🏦 Banco: *R$ ${fmt(p.bank)}*`,{mentions:data.target===sender?[]:[data.target]})
}else if(data.action==='setsaldo'){
const r=await ownerSetBalance(data.target,data.amount)
await reply(`✅ Saldo definido: *R$ ${fmt(r.oldCash)} → R$ ${fmt(r.cash)}*.\n🏦 Banco mantido: *R$ ${fmt(r.bank)}*.`,{mentions:data.target===sender?[]:[data.target]})
}else if(data.action==='resetsaldo'){
const r=await ownerResetBalance(data.target)
await reply(`✅ Saldo resetado.\n💵 Carteira anterior: *R$ ${fmt(r.oldCash)}*\n🏦 Banco anterior: *R$ ${fmt(r.oldBank)}*\n💰 Agora: *R$ 0*.`,{mentions:data.target===sender?[]:[data.target]})
}else if(data.action==='resetxp'){
const r=await ownerResetExp(data.target)
await reply(`✅ EXP resetada.\n⭐ Nível: *${r.oldLevel} → 1*\n✨ EXP: *${fmt(r.oldExp)} → 0*.`,{mentions:data.target===sender?[]:[data.target]})
}else if(data.action==='resetinventory'){
const r=await ownerResetInventory(data.target)
await reply(`✅ Inventário limpo. *${fmt(r.removed)} item(ns)* removidos e equipamentos desequipados.`,{mentions:data.target===sender?[]:[data.target]})
}else if(data.action==='resettotal'){
const r=await ownerResetTotal(data.target)
await reply(`✅ *RESET TOTAL CONCLUÍDO*\n\n💰 Saldo anterior: R$ ${fmt(r.cash+r.bank)}\n⭐ Nível anterior: ${r.level}\n✨ EXP anterior: ${fmt(r.exp)}\n🎒 Itens anteriores: ${fmt(r.inventory)}\n\nO jogador voltou ao estado inicial.`,{mentions:data.target===sender?[]:[data.target]})
}else if(data.action==='remsaldo'){
const r=await ownerRemoveBalance(data.target,data.amount)
await reply(`✅ Removido *R$ ${fmt(r.removed)}*. Saldo atual: *R$ ${fmt(r.cash)}*.`,{mentions:data.target===sender?[]:[data.target]})
}else if(data.action==='addexp'){
const r=await ownerAddExp(data.target,data.amount)
await reply(`✅ +${fmt(data.amount)} EXP. Nível: *${r.level}*.`,{mentions:data.target===sender?[]:[data.target]})
}else if(data.action==='setnivel'){
const r=await ownerSetLevel(data.target,data.level)
await reply(`✅ Nível alterado: *${r.oldLevel} → ${r.level}*.`,{mentions:data.target===sender?[]:[data.target]})
}else if(data.action==='curar'){
const r=await ownerHeal(data.target)
await reply(`✅ Cura completa: ❤️ *${r.hp}/${r.max_hp}*.`,{mentions:data.target===sender?[]:[data.target]})
}else if(data.action==='daritem'){
const r=await ownerGrantItem(data.target,data.itemId,data.qty)
await reply(`✅ Item entregue: *${r.item.name} ×${r.qty}*.\n📦 Saldo no inventário após entrega: *${r.total}*.`,{mentions:data.target===sender?[]:[data.target]})
}else if(data.action==='activategroup'){
const lic=await activateGroupLicense(chat,data.days,sender,'basic')
await reply(`✅ Grupo ativado por *${data.days} dias*.\n📅 Validade: *${fmtDate(lic.paid_until)}*`)
}else if(data.action==='activategrouppermanent'){
await activateGroupLicense(chat,null,sender,'permanent')
await reply('✅ *GRUPO PERMANENTE ATIVADO!*\n♾️ Este grupo agora não possui data de expiração.')
}else if(data.action==='blockgroup'){
await blockGroupLicense(chat,sender)
await reply('✅ Grupo bloqueado.')
}else if(data.action==='approveorder'){
const r=await approveSubscriptionOrder(data.code,sender)
await reply(`✅ Pedido *${r.code}* aprovado.\n📅 Grupo liberado até: *${fmtDate(r.paid_until)}*`)
try{
await sock.sendMessage(r.chat_jid,{text:
`💚 *PAGAMENTO CONFIRMADO!*
🧾 Pedido: *${r.code}*
✅ Alpha Bot liberado por mais *30 dias*.
📅 Validade: *${fmtDate(r.paid_until)}*
Obrigado por apoiar o Alpha Bot 🍀`
})
}catch(err){
console.error('[assinatura] não foi possível avisar o grupo',err?.message||err)
}
}else if(data.action==='cancelorder'){
const r=await cancelSubscriptionOrder(data.code)
await reply(`✅ Pedido *${r.code}* cancelado.`)
}else if(data.action==='setprice'){
const value=await setLaunchPrice(data.price)
await reply(`✅ Preço atualizado para *R$ ${value.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})} / 30 dias*.`)
}else if(data.action==='setlink'){
await setPaymentLink(data.link)
await reply('✅ Link de pagamento atualizado.')
}
await adminBackFor(data.action)
return true
}
return true
}
if(flow.stage==='game_after'){
const game=flow.data.game
if(input==='2'){
await gamesMenu()
return true
}
if(input==='9'){
await showMainMenu(chat,sender,reply)
return true
}
if(input!=='1'){
await reply('🎮 Escolha *1 Jogar novamente*, *2 Minigames*, *9 Menu principal* ou *0 Sair*.')
return true
}
if(game==='roulette'){
const r=await roulette(sender,flow.data.amount,flow.data.choice,chat)
await progressDailyMission(sender,'game')
const result=r.payout>0
? `🎉 Você ganhou R$ ${fmt(r.payout)}! Lucro: R$ ${fmt(r.profit)}`
: `💸 Você perdeu R$ ${fmt(r.amount)}.`
await afterGame('roulette',{amount:flow.data.amount,choice:flow.data.choice},
`🎰 *ROLETA*
Número: *${r.number}*
Cor: *${r.color}*
Sua escolha: *${r.choice}*
${result}`)
return true
}
if(game==='coin'){
const r=await coinFlip(sender,flow.data.amount,flow.data.choice,chat)
await progressDailyMission(sender,'game')
await afterGame('coin',{amount:flow.data.amount,choice:flow.data.choice},
`🪙 *CARA OU COROA*
Resultado: *${r.result}*
Você escolheu: *${r.choice}*
${r.payout>0?`🎉 Ganhou R$ ${fmt(r.payout)}!`:`💸 Perdeu R$ ${fmt(r.amount)}.`}`)
return true
}
if(game==='ppt'){
const r=rps(flow.data.choice)
await progressDailyMission(sender,'game')
const emoji=r.result==='vitoria'?'🏆':r.result==='empate'?'🤝':'💀'
await afterGame('ppt',{choice:flow.data.choice},
`✊ *PEDRA, PAPEL E TESOURA*
Você: *${r.choice}*
Alpha Bot: *${r.bot}*
${emoji} *${r.result.toUpperCase()}*`)
return true
}
if(game==='hangman'){
const r=await startHangman(chat)
setQuickFlow(chat,sender,'hangman',{},5*60*1000)
if(!r.already) await progressDailyMission(sender,'game')
const masked=r.word.split('').map(ch=>r.letters?.includes(ch)?ch:'_').join(' ')
await reply(
`🔤 *FORCA*
Dica: *${r.hint}*
Palavra: ${masked}
❤️ Vidas: ${r.lives||6}
Digite uma *letra* ou tente a *palavra inteira*.
0️⃣ Sair`
)
return true
}
if(game==='quiz'){
const q=await quizStartRequested(chat,sender,reply)
if(!q.already)await progressDailyMission(sender,'game')
return true
}
if(game==='number'){
const r=await startNumberGame(chat)
if(!r.already) await progressDailyMission(sender,'game')
setQuickFlow(chat,sender,'number_guess',{},5*60*1000)
await reply(
`🔢 *ADIVINHE O NÚMERO*
Escolhi um número de *1 a 100*.
Vocês têm até *10 tentativas*.
Digite apenas seu chute.
0️⃣ Sair`
)
return true
}
if(game==='boss'){
const r=await startBoss(chat)
if(r.finished){for(const part of weeklyBossResultMessages(r)) await reply(part);return true}
if(isUnarchivedWeeklyBoss20261030(r)){
  const archive=await loadBossArchive20261030(db,r)
  if(archive.length){for(const part of archive)await reply(part);return true}
}
if(!r.already) await progressDailyMission(sender,'game')
setQuickFlow(chat,sender,'boss_attack',{},10*60*1000)
const schedule=r.mode==='weekly'?`\n📅 Disponível: *sexta 00:01 → sábado 23:59*\n⏰ Encerra: *${r.endsLabel}* (São Paulo)`:(r.mode==='event'?'\n🌘 *Boss de Evento em andamento.*':'')
await reply(
`👹 *${r.name}*
❤️ ${Number(r.hp).toLocaleString('pt-BR')}/${Number(r.maxHp).toLocaleString('pt-BR')}${schedule}
1️⃣ Iniciar combate automático
0️⃣ Sair`
)
return true
}
await gamesMenu()
return true
}
if(flow.stage==='main'){
if(!/^[1-7]$/.test(input)){
await reply('🎮 Escolha uma opção de *1 a 7* ou digite *0* para sair.')
return true
}
if(input==='1'){
await askBet('roulette_bet')
return true
}
if(input==='2'){
await askBet('coin_bet')
return true
}
if(input==='3'){
setQuickFlow(chat,sender,'ppt_choice',{},90000)
await reply(
`✊ *PEDRA, PAPEL E TESOURA*
1️⃣ Pedra
2️⃣ Papel
3️⃣ Tesoura
_Responda só com o número._`
)
return true
}
if(input==='4'){
const r=await startHangman(chat)
setQuickFlow(chat,sender,'hangman',{},5*60*1000)
if(!r.already) await progressDailyMission(sender,'game')
const masked=r.word.split('').map(ch=>r.letters?.includes(ch)?ch:'_').join(' ')
await reply(
`🔤 *FORCA*
Dica: *${r.hint}*
Palavra: ${masked}
❤️ Vidas: ${r.lives||6}
Digite apenas uma *letra* ou tente a *palavra inteira*.
Digite *0* para sair do modo rápido.`
)
return true
}
if(input==='5'){
const q=await quizStartRequested(chat,sender,reply)
if(!q.already)await progressDailyMission(sender,'game')
return true
}
if(input==='6'){
const r=await startNumberGame(chat)
if(!r.already) await progressDailyMission(sender,'game')
setQuickFlow(chat,sender,'number_guess',{},5*60*1000)
await reply(
`🔢 *ADIVINHE O NÚMERO*
Escolhi um número de *1 a 100*.
Vocês têm até *10 tentativas*.
Digite apenas seu chute, por exemplo: *50*.
Digite *0* para sair do modo rápido.`
)
return true
}
if(input==='7'){
const r=await startBoss(chat)
if(r.finished){for(const part of weeklyBossResultMessages(r)) await reply(part);return true}
if(isUnarchivedWeeklyBoss20261030(r)){
  const archive=await loadBossArchive20261030(db,r)
  if(archive.length){for(const part of archive)await reply(part);return true}
}
if(!r.already) await progressDailyMission(sender,'game')
setQuickFlow(chat,sender,'boss_attack',{},10*60*1000)
const schedule=r.mode==='weekly'?`\n📅 Disponível: *sexta 00:01 → sábado 23:59*\n⏰ Encerra: *${r.endsLabel}* (São Paulo)`:(r.mode==='event'?'\n🌘 *Boss de Evento em andamento.*':'')
await reply(
`👹 *${r.name}*
❤️ ${Number(r.hp).toLocaleString('pt-BR')}/${Number(r.maxHp).toLocaleString('pt-BR')}${schedule}
1️⃣ Iniciar combate automático
0️⃣ Sair do modo rápido
_Ao mandar 1, começa uma sessão automática de até 5 minutos._`
)
return true
}
}
if(flow.stage==='roulette_bet' || flow.stage==='coin_bet'){
const presets={1:100,2:500,3:1000}
if(input==='4'){
setQuickFlow(chat,sender,flow.stage==='roulette_bet'?'roulette_custom':'coin_custom',{},90000)
await reply('💰 Digite o valor que quer apostar. Exemplo: *2500*')
return true
}
const amount=presets[input]
if(!amount){
await reply('Escolha *1, 2, 3 ou 4*.')
return true
}
if(flow.stage==='roulette_bet'){
setQuickFlow(chat,sender,'roulette_color',{amount},90000)
await reply(
`🎰 *ESCOLHA A COR*
1️⃣ 🔴 Vermelho
2️⃣ ⚫ Preto
3️⃣ 🟢 Verde
_Responda só com o número._`
)
}else{
setQuickFlow(chat,sender,'coin_side',{amount},90000)
await reply(
`🪙 *CARA OU COROA*
1️⃣ Cara
2️⃣ Coroa
_Responda só com o número._`
)
}
return true
}
if(flow.stage==='roulette_custom' || flow.stage==='coin_custom'){
const amount=parseAmount(input)
if(amount<1){
await reply('Digite um valor válido. Exemplo: *2500*.')
return true
}
if(flow.stage==='roulette_custom'){
setQuickFlow(chat,sender,'roulette_color',{amount},90000)
await reply('🎰 Escolha: *1 Vermelho*, *2 Preto* ou *3 Verde*.')
}else{
setQuickFlow(chat,sender,'coin_side',{amount},90000)
await reply('🪙 Escolha: *1 Cara* ou *2 Coroa*.')
}
return true
}
if(flow.stage==='roulette_color'){
const colors={1:'vermelho',2:'preto',3:'verde'}
const choice=colors[input]
if(!choice){
await reply('Escolha *1, 2 ou 3*.')
return true
}
const r=await roulette(sender,flow.data.amount,choice,chat)
await progressDailyMission(sender,'game')
const result=r.payout>0
? `🎉 Você ganhou R$ ${fmt(r.payout)}! Lucro: R$ ${fmt(r.profit)}`
: `💸 Você perdeu R$ ${fmt(r.amount)}.`
await afterGame('roulette',{amount:flow.data.amount,choice},
`🎰 *ROLETA*
Número: *${r.number}*
Cor: *${r.color}*
Sua escolha: *${r.choice}*
${result}`)
return true
}
if(flow.stage==='coin_side'){
const sides={1:'cara',2:'coroa'}
const choice=sides[input]
if(!choice){
await reply('Escolha *1 ou 2*.')
return true
}
const r=await coinFlip(sender,flow.data.amount,choice,chat)
await progressDailyMission(sender,'game')
await afterGame('coin',{amount:flow.data.amount,choice},
`🪙 *CARA OU COROA*
Resultado: *${r.result}*
Você escolheu: *${r.choice}*
${r.payout>0?`🎉 Ganhou R$ ${fmt(r.payout)}!`:`💸 Perdeu R$ ${fmt(r.amount)}.`}`)
return true
}
if(flow.stage==='ppt_choice'){
const choices={1:'pedra',2:'papel',3:'tesoura'}
const choice=choices[input]
if(!choice){
await reply('Escolha *1, 2 ou 3*.')
return true
}
const r=rps(choice)
await progressDailyMission(sender,'game')
const emoji=r.result==='vitoria'?'🏆':r.result==='empate'?'🤝':'💀'
await afterGame('ppt',{choice},
`✊ *PEDRA, PAPEL E TESOURA*
Você: *${r.choice}*
Alpha Bot: *${r.bot}*
${emoji} *${r.result.toUpperCase()}*`)
return true
}
if(flow.stage==='hangman'){
let r
if(input.length===1) r=await hangmanLetter(chat,input)
else r=await hangmanWord(chat,input)
if(r.repeat){
await reply(`🔁 Essa letra já foi usada.\n${r.masked}\n❤️ Vidas: ${r.lives}`)
return true
}
if(r.won){
await afterGame('hangman',{},`🎉 *ACERTOU!* A palavra era *${r.word}*.`)
return true
}
if(r.lost){
await afterGame('hangman',{},`💀 *FORCA ENCERRADA!* A palavra era *${r.word}*.`)
return true
}
await reply(`🔤 ${r.masked}\n❤️ Vidas: ${r.lives}${r.wrong?`\n❌ Erros: ${r.wrong.join(', ')||'nenhum'}`:''}`)
return true
}
if(flow.stage==='quiz_answer'){
if(!/^[1-4]$/.test(input)){await reply('Responda apenas com *1, 2, 3 ou 4*.');return true}
try{await quizAnswerRequested(chat,sender,Number(input),reply,String(chat).endsWith('@g.us'))}
catch(err){if(!/Não há quiz ativo|expirou/.test(String(err?.message||'')))throw err}
clearQuickFlow(chat,sender)
return true
}
if(flow.stage==='number_guess'){
const n=parseInt(input,10)
if(!Number.isInteger(n)||n<1||n>100){
await reply('Digite um número de *1 a 100*.')
return true
}
const r=await guessNumber(chat,sender,n)
if(r.won){
await afterGame('number',{},`🎉 *ACERTOU!* O número era *${r.number}*.\n${r.rewardCooldown?'⏳ Prêmio em recarga (30 min entre Quiz e Número).':'💰 +R$ '+fmt(r.reward)}\nTentativas: ${r.attempts}`)
}else if(r.lost){
await afterGame('number',{},`💀 Acabaram as tentativas. O número era *${r.number}*.`)
}else{
await reply(`🔢 É *${r.hint}*!\nTentativas restantes: *${r.left}*\n\nDigite outro número.`)
}
return true
}
if(flow.stage==='boss_attack'){
if(input!=='1'){
await reply('👹 Mande *1* para iniciar o combate automático ou *0* para sair.')
return true
}
clearQuickFlow(chat,sender)
if(classesOnlyRebootEnabled()){
  const targets=await getAttackableBossTargets(chat)
  const choice=parseBossAttackSelection([],targets)
  if(choice.choose)return await reply(formatBossTargetMenu(targets,prefix))
  if(choice.error)return await reply('⚠️ '+choice.error)
  const started=await runBossSession(chat,sender,msg.pushName||'Jogador',reply,choice.usePet,choice.target)
  if(!started)return await reply('⚔️ Você já está em uma sessão automática contra o Boss.')
  return await reply('⚔️ Combate automático iniciado no '+String(targets[0]?.name||'Boss')+'. Use !boss para acompanhar.')
}
const started=await runBossSession(chat,sender,msg.pushName||'Jogador',reply)
if(!started) return await reply('⚔️ Você já está em uma sessão automática contra o Boss.')
await reply('⚔️ *COMBATE AUTOMÁTICO INICIADO!*\n\n⏱️ Até *5 minutos* • 🥊 ataque a cada *10 segundos*\n🧪 Cura automática quando possível.\n📅 O Boss encerra *sábado às 23:59* (São Paulo).\n\nUse *!boss* para acompanhar o HP.')
return true
}
if(flow.stage==='autoforge_select'){
 const items=flow.data?.items||[]
 const n=Number(input)
 if(!Number.isSafeInteger(n)||n<1||n>items.length){
   await reply('⚒️ Escolha um numero da lista do !autoforja ou 0 para cancelar.')
   return true
 }
 let p
 try{p=await getAutoForgeInventoryQuote(sender,items[n-1])}
 catch(err){clearQuickFlow(chat,sender);await reply('❌ '+(err?.message||'Falha na consulta da forja.'));return true}
 if(!p){clearQuickFlow(chat,sender);await reply('🔒 O equipamento nao esta mais disponivel para autoforja.');return true}
 const breakdown='⚒️ *AUTOFORJA — ORÇAMENTO*\n\n'
  +'🎯 *'+p.name+'*\n'
  +'🌟 Estrelas: *'+p.starsBefore+' → '+(p.canExecute?p.starsAfter:p.starsBefore+1)+'*\n'
  +'⭐ Resultado: *Lv.10*\n'
  +'📦 Cópias no inventário: *'+(p.quantityBefore||'—')+'*\n'
  +'🛡️ Doadores consumidos: *'+(p.donorLevels?.length||0)+'*\n'
  +'⬆️ Aprimoramentos: *R$ '+fmt(p.upgrades||p.firstStep?.upgrades||0)+'*\n'
  +'⚒️ Custos de forja dos escudos: *R$ '+fmt(p.forgeFees||p.firstStep?.forgeFee||0)+'*\n'
  +'🧩 Fragmentos usados: *'+(p.fragments||p.firstStep?.materials||0)+'*'+(p.materialName?' ('+p.materialName+')':'')+'\n'
  +'⚙️ Taxa extra de automação: *R$ '+fmt(p.serviceFee||p.firstStep?.serviceFee||0)+'*\n'
  +'💰 *TOTAL: R$ '+fmt(p.total)+'*\n'
  +'🏦 Disponível: R$ '+fmt(p.cash+p.bank)+' (carteira + banco)\n'
 if(!p.canExecute){
   clearQuickFlow(chat,sender)
   await reply(breakdown+'\n🔒 Faltam *R$ '+fmt(p.shortage)+'*. Não foi realizado nenhum upgrade nem consumo.')
   return true
 }
 setQuickFlow(chat,sender,'autoforge_confirm',{itemId:p.itemId,quoteKey:p.quoteKey},90000)
 await reply(breakdown+
   '\n📌 Será usada somente a quantidade atual de cópias e fragmentos, sem comprar equipamentos. As cópias doadoras terão os níveis necessários pagos automaticamente; após cada fusão, a peça principal será levada de volta ao Lv.10. Equipados, vinculados e encantamentos são preservados.\n'+
   '✅ Tudo ocorre em uma transação: se qualquer etapa falhar, valores e itens voltam ao estado anterior.\n\n'+
   '1️⃣ Confirmar autoforja e pagar\n2️⃣ Cancelar')
 return true
}
if(flow.stage==='autoforge_confirm'){
 if(input==='2'){
   clearQuickFlow(chat,sender)
   await reply('✅ Autoforja cancelada. Nenhum material ou dinheiro consumido.')
   return true
 }
 if(input!=='1'){
   await reply('⚒️ Escolha 1 para confirmar ou 2 para cancelar.')
   return true
 }
 const chosen=flow.data
 clearQuickFlow(chat,sender)
 try{
   const r=await executeAutoForgeInventory(sender,chosen.itemId,chosen.quoteKey)
   await reply('🌟 *AUTOFORJA CONCLUÍDA!*\n\n'
    +'🎯 *'+r.name+'*\n'
    +'🌟 '+forgeStarsIcon(r.starsBefore)+' → *'+forgeStarsIcon(r.starsAfter)+'* • ⭐ *Lv.10*\n'
    +'⚒️ Fusões: *'+r.steps.length+'*\n'
    +'📦 Cópias doadoras consumidas: *'+r.donorLevels.length+'*\n'
    +'🧩 Fragmentos utilizados: *'+r.fragments+'*'+(r.materialName?' ('+r.materialName+')':'')+'\n'
    +'⬆️ Evoluções pagas: R$ '+fmt(r.upgrades)+'\n'
    +'🛡️ Taxas dos escudos: R$ '+fmt(r.forgeFees)+'\n'
    +'⚙️ Taxa automática: R$ '+fmt(r.serviceFee)+'\n'
    +'💸 *Total pago: R$ '+fmt(r.total)+'*\n'
    +'📦 Cópias restantes: *'+r.quantityAfter+'*\n'
    +'🏦 Saldo restante: R$ '+fmt(r.cash+r.bank)+'\n\n'
    +'✅ Equipados, vinculados e encantamentos mantidos.')
 }catch(err){
   await reply('❌ '+(err?.message||'Autoforja não concluída; operação revertida.')+
     '\nUse !autoforja para gerar uma nova proposta.')
 }
 return true
}
if(flow.stage==='shopforge5_select'){
 const ids=flow.data?.items||[]
 const selected=Number(input)
 if(!Number.isSafeInteger(selected)||selected<1||selected>ids.length){
  await reply('⚒️ Escolha o numero de uma arma, armadura ou escudo da loja.')
  return true
 }
 const itemId=ids[selected-1]
 let p
 try{p=await getShopForge5Quote(sender,itemId)}
 catch(err){clearQuickFlow(chat,sender);await reply('❌ '+(err?.message||'Nao foi possivel calcular a forja.'));return true}
 if(p.alreadyFull){
  clearQuickFlow(chat,sender)
  await reply('🏆 '+p.name+' ja esta em ★★★★★ Lv.10. Nada sera cobrado.')
  return true
 }
 const priceText = n=>'R$ '+fmt(n)
 const summary = '⚒️ *FORJA5 — PROPOSTA COMPLETA*\n\n'
  +'🎯 *'+p.name+'*\n'
  +'🌟 Situacao atual: *'+p.stars+' estrela(s)*'+(p.forgedLevel?' • Lv.'+p.forgedLevel:'')+'\n'
  +'🏆 Destino: *★★★★★ Lv.10*\n\n'
  +'📦 Copias doadoras necessarias: *'+p.donorsRequired+'*\n'
  +'⭐ Principal: *Lv.'+p.principalLevel+' → Lv.10*\n'
  +'✅ Doadoras existentes: *'+(p.donorLevels.length?p.donorLevels.map(level=>'Lv.'+level).join(', '):'nenhuma')+'*\n'
  +'🛒 Copias a comprar: *'+p.buyCopies+'*\n'
  +'⬆️ Principal ate Lv.10: *'+priceText(p.principalUpgrade)+'*\n'
  +'⬆️ Doadoras ate Lv.10: *'+priceText(p.donorUpgrade)+'*\n'
  +'🌟 Reaprimorar apos '+p.donorsRequired+' fusao(oes): *'+priceText(p.forgedResetsUpgrade)+'*\n'
  +'⬆️ *TOTAL DE UPGRADES: '+priceText(p.upgrades)+'*\n\n'
  +'💰 Compra de copias: *'+priceText(p.purchases)+'*\n'
  +'🛡️ Forjas de escudo: *'+priceText(p.forgeFees)+'*\n'
  +'⚙️ Taxa de automacao: *'+priceText(p.serviceFee)+'*\n'
  +'💵 *TOTAL: '+priceText(p.total)+'*\n'
  +'🏦 Disponivel: '+priceText(p.cash+p.bank)+' (carteira + banco)\n'
 if(!p.canExecute){
  clearQuickFlow(chat,sender)
  await reply(summary+'\n🔒 *Faltam '+priceText(p.shortage)+'*. Nenhum item ou dinheiro foi consumido.')
  return true
 }
 setQuickFlow(chat,sender,'shopforge5_confirm',{itemId,quoteKey:p.quoteKey},90000)
 await reply(summary+'\n📌 Todas as doadoras chegam ao Lv.10 antes da fusao. A cada nova estrela, a principal reinicia no Lv.1 e e reaprimorada ate o Lv.10.\n⚠️ Compra, aprimoramentos e forja acontecem juntos: se falhar, nada e cobrado.\n\n1️⃣ Confirmar e pagar\n2️⃣ Cancelar')
 return true
}
if(flow.stage==='shopforge5_confirm'){
 if(input==='2'){clearQuickFlow(chat,sender);await reply('✅ Forja automatica cancelada. Nenhum valor cobrado.');return true}
 if(input!=='1'){await reply('⚒️ Responda 1 para executar ou 2 para cancelar.');return true}
 const chosen=flow.data
 clearQuickFlow(chat,sender)
 try{
  const r=await completeShopForge5(sender,chosen.itemId,chosen.quoteKey)
  await reply('🌟 *FORJA5 CONCLUIDA!*\n\n'
   +'⚔️ *'+r.name+'* — *★★★★★ Lv.10*\n'
   +'🛒 Copias compradas: '+r.buyCopies+'\n'
   +'⭐ Principal: Lv.'+r.principalLevel+' → Lv.10\n'
   +'✅ Doadoras aproveitadas: '+r.donorLevels.map(n=>'Lv.'+n).join(', ')+'\n'
   +'⬆️ Upgrades: R$ '+fmt(r.upgrades)+'\n'
   +'⚒️ Forjas de escudo: R$ '+fmt(r.forgeFees)+'\n'
   +'💰 Taxa automatica: R$ '+fmt(r.serviceFee)+'\n'
   +'💵 *Total cobrado: R$ '+fmt(r.total)+'*\n'
   +'📦 Copias restantes: '+r.remainingCopies+'\n'
   +'🏦 Saldo: R$ '+fmt(r.cash+r.bank)+'\n\n'
   +'✅ Encantamentos e pecas protegidas preservados.')
 }catch(err){await reply('❌ '+(err?.message||'Falha na forja automatica; operacao revertida.')+'\nUse !forja5 para consultar novamente.')}
 return true
}
if(flow.stage==='starforge_select'){
const items=flow.data?.items||[]
const index=Number(input)
if(!Number.isSafeInteger(index)||index<1||index>items.length){
await reply('⚒️ Escolha o número de um equipamento da lista ou 0 para cancelar.')
return true
}
const latest=(await listStarForgeEquipment(sender)).find(x=>x.item_id===items[index-1])
if(!latest){clearQuickFlow(chat,sender);await reply('⚠️ Esse equipamento não está mais no inventário.');return true}
if(latest.stars>=5){clearQuickFlow(chat,sender);await reply('🌟 Esse equipamento já está em ★★★★★.');return true}
const missing=[]
if(latest.stars>1&&latest.forged_level<10)missing.push('⬆️ Aprimore a peça estrelada ao Lv.10.')
if(latest.shieldForge){
  if(latest.basicCopies<latest.requiredCopies)missing.push('🛡️ Faltam '+(latest.requiredCopies-latest.basicCopies)+' cópia(s) idêntica(s) comum(ns) Lv.1.')
  if(latest.shieldDonorCopies<1)missing.push('🔒 Falta 1 escudo comum Lv.1 livre para consumir (não equipado, vinculado ou aprimorado).')
  if(Number(latest.quantity)<2)missing.push('🔒 São necessários ao menos 2 escudos idênticos no inventário.')
  if(Number(latest.cash)<latest.fee)missing.push('💰 Faltam R$ '+fmt(latest.fee-Number(latest.cash))+' em carteira.')
}else{
  if(latest.level10_copies<latest.requiredCopies)missing.push('⚔️ Aprimore '+(latest.requiredCopies-latest.level10_copies)+' cópia(s) comum(ns) ao Lv.10.')
  if(!latest.collab&&Number(latest.quantity)<2)missing.push('⚔️ Faltam '+Math.max(0,2-Number(latest.quantity))+' cópia(s) idêntica(s) no Lv.10.')
  if(!latest.collab&&Number(latest.free)<1)missing.push('🔒 Não há cópia livre para consumir (vinculadas são protegidas).')
  if(latest.materials<latest.needed)missing.push('🧩 Faltam '+(latest.needed-latest.materials)+'× '+latest.origin.materialName+'.')
}
if(missing.length){
clearQuickFlow(chat,sender)
await reply('⚒️ *REQUISITOS PARA FORJAR*\n\n*'+latest.name+'*\n'+missing.join('\n')+'\n\nUse *!forjar* para consultar novamente.')
return true
}
setQuickFlow(chat,sender,'starforge_confirm',{itemId:latest.item_id,stars:latest.stars},90000)
await reply(
'⚒️ *CONFIRMAR FORJA ESTELAR?*\n\n'+
'*'+latest.name+'*\n'+
'🌟 Estrelas: *'+latest.stars+' → '+(latest.stars+1)+'*\n⭐ A peça resultante volta ao *Lv.1*.\n'+
(latest.shieldForge?'🛡️ Será consumido *1 escudo idêntico comum Lv.1*; a peça principal permanece.\n':latest.collab?'⚔️ *Nenhuma cópia será consumida.* Fragmentos substituem a cópia extra.\n':'⚔️ Será consumida: *1 cópia extra Lv.10* (a principal permanece)\n')+
(latest.shieldForge||latest.shopStandard?'':'🧩 Fragmentos: *'+latest.needed+'× '+latest.origin.materialName+'* (Raid '+latest.origin.raidLevel+')\n')+
'💰 Dinheiro: *R$ '+fmt(latest.fee||0)+'*\n'+
(latest.shieldForge?'🛡️ Cada estrela aumenta a eficácia anti-crítico do escudo em *4%* (respeitando os limites de resistência).\n':'📈 A nova estrela já aplica *+4%* aos atributos desta peça desde o *Lv.1*.\n')+
'📌 O nível da peça recomeça; não é perda das estrelas nem dos upgrades das cópias comuns.\n\n'+
'1️⃣ Confirmar forja\n2️⃣ Cancelar')
return true
}
if(flow.stage==='starforge_confirm'){
if(input==='2'){clearQuickFlow(chat,sender);await reply('✅ Forja cancelada. Nenhuma cópia ou material consumido.');return true}
if(input!=='1'){await reply('⚒️ Escolha 1 para confirmar ou 2 para cancelar.');return true}
const chosen=flow.data
clearQuickFlow(chat,sender)
try{
const result=await forgeEquipmentStar(sender,chosen.itemId,chosen.stars)
await reply('🌟 *FORJA ESTELAR CONCLUÍDA!*\n\n'+(result.category==='boots'?'👢':result.category==='helmet'?'🪖':['armor','shield'].includes(result.category)?'🛡️':'⚔️')+' *'+result.name+'*\n'+
'🌟 *'+forgeStarsIcon(result.stars)+'* • bônus *'+forgeBonusText(result.stars)+'* • ⭐ *Lv.1*\n'+
'💪 Atributos (Lv.1 + pedras): '+gearStatsText(gearStatsWithEnchants(result.after,result.enchantments,STONES),result.category)+'\n\n'+
(result.shieldForge?'💰 Gasto: R$ '+fmt(result.cashSpent)+'\n':result.shopStandard?'🧩 Sem custo em fragmentos.\n':'🧩 Gasto: '+result.materialsSpent+'× '+result.origin.materialName+'\n')+
'📦 Cópias: '+result.copies+(result.shieldForge||result.shopStandard?'':' • Fragmentos: '+result.remainingMaterials)+enchantmentsReceipt(result.enchantments)+'\n\n'+
'📌 A forja reiniciou o nível BASE. As pedras foram mantidas e seus bônus continuam somando quando a peça estiver equipada.\n⬆️ Use *!uparitem* para voltar ao Lv.10.\n📋 Confira em *!encantamentos*.')
}catch(err){await reply('❌ '+(err?.message||'Não foi possível concluir a forja; confira os requisitos.'))}
return true
}
if(flow.stage==='upgrade_select'){
const n=Number(input), items=flow.data?.items||[]
if(!Number.isInteger(n)||n<1||n>items.length){
await reply('⚙️ Escolha um número da lista de upgrades disponíveis.')
return true
}
const pick=items[n-1]
const current=await listUpgradeableCopies(sender)
const item=current.find(i=>i.item_id===pick.itemId&&i.sourceLevel===Number(pick.sourceLevel)&&i.sourceKind===(pick.sourceKind||'normal'))
if(!item || !item.next){
clearQuickFlow(chat,sender)
await reply('✅ Esse equipamento já está no nível máximo ou não está mais disponível.')
return true
}
const level=Number(item.level)
const targets={
1:Math.min(10,level+1),
2:Math.min(10,level+3),
3:Math.min(10,level+5),
4:10
}
setQuickFlow(chat,sender,'upgrade_amount',{itemId:item.item_id,sourceLevel:item.sourceLevel,sourceKind:item.sourceKind},90000)
const line=(option,label,target)=>{
const gain=Math.max(0,target-level)
const cost=Number(item.targetCosts?.[target]||0)
return option+' '+label+' → *Lv.'+target+'* (+'+gain+') — *R$ '+fmt(cost)+'*'
}
await reply(
'⬆️ *QUANTOS NÍVEIS QUER SUBIR?*\n\n'+
rarityLabel(item.rarity)+' — *'+item.name+'*\n'+
equipmentCopyLabel(item)+'\n'+
'⭐ Nível atual: *Lv.'+level+'*\n\n'+
line('1️⃣','+1 nível',targets[1])+'\n'+
line('2️⃣','até +3 níveis',targets[2])+'\n'+
line('3️⃣','até +5 níveis',targets[3])+'\n'+
line('4️⃣','direto ao Lv.10',targets[4])+'\n'+
'5️⃣ 🎯 Escolher nível exato\n\n'+
'💡 O custo é a soma normal de cada upgrade, sem desconto nem taxa extra.\n'+
'0️⃣ Cancelar'
)
return true
}
if(flow.stage==='upgrade_amount'){
const current=await listUpgradeableCopies(sender)
const item=current.find(i=>i.item_id===flow.data.itemId&&i.sourceLevel===Number(flow.data.sourceLevel)&&i.sourceKind===(flow.data.sourceKind||'normal'))
if(!item || !item.next){
clearQuickFlow(chat,sender)
await reply('✅ Esse equipamento já está no nível máximo ou não está mais disponível.')
return true
}
if(input==='5'){
setQuickFlow(chat,sender,'upgrade_custom_level',{itemId:item.item_id,sourceLevel:item.sourceLevel,sourceKind:item.sourceKind},90000)
await reply('🎯 *ESCOLHER NÍVEL*\n\n'+
rarityLabel(item.rarity)+' — *'+item.name+'*\n'+
equipmentCopyLabel(item)+'\n'+
'⭐ Atual: *Lv.'+item.level+'*\n\n'+
'Digite o nível final desejado entre *'+(Number(item.level)+1)+' e 10*.\n'+
'Ex.: *8*\n\n0️⃣ Cancelar')
return true
}
if(!['1','2','3','4'].includes(input)){
await reply('⬆️ Escolha *1, 2, 3, 4 ou 5*.')
return true
}
const level=Number(item.level)
const target={
1:Math.min(10,level+1),
2:Math.min(10,level+3),
3:Math.min(10,level+5),
4:10
}[input]
const targetStats=item.targetStats?.[target]
const cost=Number(item.targetCosts?.[target]||0)
if(!targetStats || target<=level){
clearQuickFlow(chat,sender)
await reply('✅ Esse equipamento já está no nível máximo.')
return true
}
const applied=(await equipmentEnchantmentsByItem(db,sender,[item.item_id])).get(item.item_id)||[]
const stat=gearStatsChanges(gearStatsWithEnchants(item.current,applied,STONES),gearStatsWithEnchants(targetStats,applied,STONES),item.category)
setQuickFlow(chat,sender,'upgrade_confirm',{itemId:item.item_id,sourceLevel:item.sourceLevel,sourceKind:item.sourceKind,targetLevel:target},90000)
await reply(
'⬆️ *CONFIRMAR UPGRADE?*\n\n'+
rarityLabel(item.rarity)+' — *'+item.name+'*\n'+
equipmentCopyLabel(item)+'\n'+
'⭐ Lv.'+level+' → *Lv.'+target+'* (+'+(target-level)+' níveis)\n'+
'💪 '+stat+'\n'+
'💰 Custo total: *R$ '+fmt(cost)+'*\n\n'+
'1️⃣ Confirmar\n2️⃣ Cancelar'
)
return true
}
if(flow.stage==='upgrade_custom_level'){
const target=Number(input)
const current=await listUpgradeableCopies(sender)
const item=current.find(i=>i.item_id===flow.data.itemId&&i.sourceLevel===Number(flow.data.sourceLevel)&&i.sourceKind===(flow.data.sourceKind||'normal'))
if(!item || !item.next){
clearQuickFlow(chat,sender)
await reply('✅ Esse equipamento já está no nível máximo ou não está mais disponível.')
return true
}
const level=Number(item.level)
if(!Number.isInteger(target)||target<=level||target>10){
await reply('🎯 Digite um nível entre *'+(level+1)+' e 10*.')
return true
}
const targetStats=item.targetStats?.[target]
const cost=Number(item.targetCosts?.[target]||0)
if(!targetStats){
await reply('❌ Não consegui calcular esse nível. Tente novamente.')
return true
}
const applied=(await equipmentEnchantmentsByItem(db,sender,[item.item_id])).get(item.item_id)||[]
const stat=gearStatsChanges(gearStatsWithEnchants(item.current,applied,STONES),gearStatsWithEnchants(targetStats,applied,STONES),item.category)
setQuickFlow(chat,sender,'upgrade_confirm',{itemId:item.item_id,sourceLevel:item.sourceLevel,sourceKind:item.sourceKind,targetLevel:target},90000)
await reply(
'⬆️ *CONFIRMAR UPGRADE?*\n\n'+
rarityLabel(item.rarity)+' — *'+item.name+'*\n'+equipmentCopyLabel(item)+'\n'+
'⭐ Lv.'+level+' → *Lv.'+target+'* (+'+(target-level)+' níveis)\n'+
'💪 '+stat+'\n'+
'💰 Custo total: *R$ '+fmt(cost)+'*\n\n'+
'1️⃣ Confirmar\n2️⃣ Cancelar'
)
return true
}
if(flow.stage==='upgrade_confirm'){
if(input==='2'){
clearQuickFlow(chat,sender)
await reply('✅ Upgrade cancelado.')
return true
}
if(input!=='1'){
await reply('Escolha *1 Confirmar* ou *2 Cancelar*.')
return true
}
const r=await upgradeEquipment(sender,flow.data.itemId,flow.data.targetLevel,flow.data.sourceLevel,flow.data.sourceKind)
clearQuickFlow(chat,sender)
const stat=gearStatsText(gearStatsWithEnchants(r.stats,r.enchantments,STONES),r.stats.category)
await reply(
'⬆️ *EQUIPAMENTO APRIMORADO!*\n\n'+
'⚙️ *'+r.name+'*\n'+
'⭐ Lv.'+r.fromLevel+' → *Lv.'+r.level+'* (+'+r.levelsGained+' níveis)\n'+
'💪 Atributos (nível + pedras): *'+stat+'*\n'+
'💸 Pago: *R$ '+fmt(r.cost)+'*\n'+
'🪙 Carteira: *R$ '+fmt(r.cash)+'*'+enchantmentsReceipt(r.enchantments)+'\n\n'+
(r.level>=10?'🏆 Equipamento no nível máximo.':'Use *!uparitem* para continuar evoluindo.')
)
return true
}
if(flow.stage==='equip_category'){
if(input==='9'){
await inventoryMenu()
return true
}
const category=input==='1'?'weapon':input==='2'?'armor':input==='3'?'boots':input==='4'?'helmet':input==='5'?'shield':null
if(!category){
await reply('⚙️ Escolha *1 Arma*, *2 Armadura*, *3 Botas*, *4 Elmos* ou *5 Escudos*.')
return true
}
await equipmentTypeMenu(category)
return true
}
if(flow.stage==='equip_select'){
if(input==='9'){
await equipmentMenu()
return true
}
const index=Number(input)-1
const itemId=flow.data.items?.[index]
if(!itemId){
await reply('⚙️ Escolha um dos números da lista, *9* para voltar ou *0* para sair.')
return true
}
const [p,items,upgradeables]=await Promise.all([getCombatProfile(sender),getInventory(sender),listUpgradeableEquipment(sender)])
const item=items.find(i=>i.item_id===itemId)
const up=upgradeables.find(i=>i.item_id===itemId)
const info=up?.current||getEquipmentInfo(itemId)
if(!item || !info){
await reply('❌ Não consegui carregar esse equipamento.')
return true
}
const isWeapon=info.category==='weapon'
const isArmor=info.category==='armor'
const isHelmet=info.category==='helmet'
const isShield=info.category==='shield'
const currentName=isWeapon?p.weapon_name:isArmor?p.armor_name:isHelmet?p.helmet_name:isShield?p.shield_name:p.boot_name
const currentId=isWeapon?p.weapon_id:isArmor?p.armor_id:isHelmet?p.helmet_id:isShield?p.shield_id:p.boot_id
const currentSlot=isWeapon?'weapon':isArmor?'armor':isHelmet?'helmet':isShield?'shield':'boot'
const oldStats=equipmentStatsAtLevel(currentId,Number(p[currentSlot+'_level']||1),Number(p[currentSlot+'_stars']||1))||{}
const enchantRows=await equipmentEnchantmentsByItem(db,sender,[currentId,itemId])
const statLines=gearStatsChanges(gearStatsWithEnchants(oldStats,enchantRows.get(currentId)||[],STONES),gearStatsWithEnchants(info,enchantRows.get(itemId)||[],STONES),info.category)
const selectedStars=Number(up?.forged_level||0)===Number(up?.level||1)?Number(up?.stars||1):1
const selectedType=selectedStars>1?'🌟 FORJADA '+forgeStarsIcon(selectedStars)+' ('+forgeBonusText(selectedStars)+')':'⚪ COMUM'
setQuickFlow(chat,sender,'equip_compare_confirm',{itemId,category:flow.data.category||info.category},90000)
await reply(
'⚙️ *TROCAR EQUIPAMENTO?*\n\n'+
(isWeapon?'🗡️':isArmor?'🛡️':isHelmet?'🪖':isShield?'🛡️':'👢')+' Atual: *'+currentName+'*\n'+
'➡️ Novo: '+rarityLabel(item.rarity)+' — *'+item.name+'*\n'+
'   '+selectedType+' • ⭐ Lv.'+Number(up?.level||1)+'\n\n'+
'📊 *ATRIBUTOS (atual → novo):*\n'+statLines+'\n\n'+
'1️⃣ Equipar\n2️⃣ Cancelar\n9️⃣ Voltar'
)
return true
}
if(flow.stage==='equip_compare_confirm'){
if(input==='9' || input==='2'){
await equipmentTypeMenu(flow.data.category||'weapon')
return true
}
if(input!=='1'){
await reply('Escolha *1 Equipar*, *2 Cancelar* ou *9 Voltar*.')
return true
}
const r=await equipItem(sender,flow.data.itemId)
const p=await getCombatProfile(sender)
await reply('✅ *EQUIPADO!*\n\n'+r.name+' agora é '+(r.category==='weapon'?'sua arma':r.category==='armor'?'sua armadura':r.category==='helmet'?'seu elmo':r.category==='shield'?'seu escudo':'sua bota')+' ativo(a).\n\n⚔️ ATK atual: *'+p.effective_atk+'*\n🛡️ DEF atual: *'+p.effective_def+'*')
await equipmentTypeMenu(r.category)
return true
}
if(flow.stage==='use_select'){
if(input==='9'){
await inventoryMenu()
return true
}
const index=Number(input)-1
const itemId=flow.data.items?.[index]
if(!itemId){
await reply('🧪 Escolha um dos números da lista ou digite *0* para cancelar.')
return true
}
if(itemId===RAID_PET_VOUCHER_ID){
  await openRaidPetVoucherMenu(chat,sender,reply)
  return true
}
if(itemId==='energetico_pet'){
const r=await usePetEnergyItem(sender,itemId)
clearQuickFlow(chat,sender)
await reply(`⚡ *ENERGÉTICO PET USADO!*\n\n🐾 ${r.petName}\n🔋 Energia: *${r.before} → ${r.energy}/${r.max}*\n⚡ Recuperado: *+${r.recovered}*\n📦 Restam: *${r.remaining}*`)
return true
}
if(['pocao_pet_comum','pocao_pet_rara','pocao_pet_epica','pocao_pet_suprema','pocao_pet_full'].includes(itemId)){
const r=await usePetPotion(sender,itemId)
clearQuickFlow(chat,sender)
await reply(`🐾🧪 *${r.name} usada!*\n❤️ ${r.petName}: +${r.healed} HP\nHP atual: *${r.hp}/${r.maxHp}*\n📦 Restam: *${r.remaining}*`)
return true
}
if(XP_SPECIAL_ITEM_IDS.has(itemId)){
const r=await useXpConsumable(sender,itemId)
clearQuickFlow(chat,sender)
await reply(xpItemReceipt(r))
return true
}
const r=await usePotion(sender,itemId)
const heroAfterPotion=await getPlayableHeroCombatSheet(sender)
clearQuickFlow(chat,sender)
await reply(await potionReceiptForPlayer(sender,r,heroAfterPotion))
return true
}
if(flow.stage==='commands_main'){
if(await commandCategory(input)) return true
await reply('📚 Escolha uma categoria de *1 a 9* ou *0* para fechar.')
return true
}
if(flow.stage==='commands_category'){
if(input==='9'){
await commandsMenu()
return true
}
await reply('📚 Digite *9* para voltar às categorias ou *0* para fechar.')
return true
}
if(flow.stage==='nav_main'){
if(!/^[1-9]$/.test(input)){
await reply('🍀 Escolha uma opção de *1 a 9* ou digite *0* para sair.')
return true
}
if(input==='1'){
clearQuickFlow(chat,sender)
await sendAlphaProfile(sock,chat,sender,msg)
return true
}
if(input==='2'){
if(sender!==ownerJid && !(await groupModuleEnabled(chat,'economy_enabled'))){
clearQuickFlow(chat,sender)
await reply('🔒 *Economia* foi desativada pelo administrador deste grupo.')
return true
}
setQuickFlow(chat,sender,'nav_economy',{},90000)
await reply(
`💰 *ECONOMIA*
1️⃣ Ver saldo
2️⃣ Daily + sequência 🔥
3️⃣ Trabalhar
4️⃣ Depositar
5️⃣ Sacar
6️⃣ Ranking dos mais ricos
7️⃣ PIX para jogador
0️⃣ Voltar/sair`
)
return true
}
if(input==='3'){
setQuickFlow(chat,sender,'nav_items',{},90000)
await reply(
`🛒 *ITENS E INVENTÁRIO*
1️⃣ Loja
2️⃣ Inventário
3️⃣ Equipar
4️⃣ Usar consumível
5️⃣ Abrir caixas
0️⃣ Sair`
)
return true
}
if(input==='4'){
if(sender!==ownerJid && !(await groupModuleEnabled(chat,'rpg_enabled'))){
clearQuickFlow(chat,sender)
await reply('🔒 *RPG* foi desativado pelo administrador deste grupo.')
return true
}
setQuickFlow(chat,sender,'nav_rpg',{},90000)
await reply(
`⚔️ *RPG*
1️⃣ Status
2️⃣ Dungeon
3️⃣ Batalhar com alguém
4️⃣ Roubar alguém
5️⃣ Ranking RPG
6️⃣ ⚔️ Raids cooperativas
0️⃣ Sair`
)
return true
}
if(input==='5'){
if(sender!==ownerJid && !(await groupModuleEnabled(chat,'games_enabled'))){
clearQuickFlow(chat,sender)
await reply('🔒 *Minigames* foram desativados pelo administrador deste grupo.')
return true
}
setQuickFlow(chat,sender,'main',{},90000)
await reply(
`🎮 *MINIGAMES DO ALPHA BOT*
1️⃣ 🎰 Roleta
2️⃣ 🪙 Cara ou Coroa
3️⃣ ✊ Pedra, Papel e Tesoura
4️⃣ 🔤 Forca
5️⃣ 🧠 Quiz
6️⃣ 🔢 Adivinhe o Número
7️⃣ 👹 Boss
0️⃣ Sair`
)
return true
}
if(input==='6'){
if(sender!==ownerJid && !(await groupModuleEnabled(chat,'progression_enabled'))){
clearQuickFlow(chat,sender)
await reply('🔒 *Progressão* foi desativada pelo administrador deste grupo.')
return true
}
setQuickFlow(chat,sender,'nav_progress',{},90000)
await reply(
`📋 *PROGRESSÃO*
1️⃣ Missões diárias
2️⃣ Resgatar missões
3️⃣ Casas
4️⃣ Carros
5️⃣ Patrimônio
6️⃣ Ranking de patrimônio
7️⃣ 📜 Quadro de Contratos Alpha
8️⃣ 🚀 Semana da Ascensão Alpha
0️⃣ Sair`
)
return true
}
if(input==='7'){
if(sender!==ownerJid && !(await groupModuleEnabled(chat,'progression_enabled'))){
clearQuickFlow(chat,sender)
await reply('🔒 *Progressão* foi desativada pelo administrador deste grupo.')
return true
}
const clan=await getClanForUser(sender)
setQuickFlow(chat,sender,'clan_menu',{},90000)
if(!clan){
await reply(
`🏴 *CLÃS*
1️⃣ Criar um clã
2️⃣ Aceitar convite
3️⃣ Ranking de clãs
4️⃣ Ranking de doações
0️⃣ Sair`
)
}else{
const leader=clan.role==='leader'
await reply(
`🏴 *CLÃ ${clan.name}*
1️⃣ Ver informações
2️⃣ Doar ao cofre
3️⃣ Convidar pessoa
4️⃣ Ranking de clãs
${leader?'5️⃣ Transferir liderança\n6️⃣ Expulsar membro\n7️⃣ Sair do clã\n8️⃣ Ranking de doações':'5️⃣ Sair do clã\n6️⃣ Ranking de doações'}
0️⃣ Sair`
)
}
return true
}
if(input==='8'){
setQuickFlow(chat,sender,'nav_group',{},90000)
await reply(
`💚 *GRUPO / ASSINATURA*
1️⃣ Status do grupo
2️⃣ Assinar / renovar
3️⃣ Termos
4️⃣ ⚙️ Configurações do grupo
0️⃣ Sair`
)
return true
}
if(input==='9'){
await supportMenu()
return true
}
}
if(flow.stage==='business_manage_select'){
const n=Number(input), ids=flow.data.ids||[]
if(!Number.isInteger(n)||n<1||n>ids.length){ await reply('🏢 Escolha um dos seus negócios pelo número.'); return true }
const b=(await getBusinesses(sender)).find(x=>x.id===ids[n-1])
if(!b){ clearQuickFlow(chat,sender); await reply('❌ Negócio não encontrado.'); return true }
const level=Math.max(1,Number(b.level||1))
if(level>=5){ await reply(`🏆 *${b.name}* já está no nível máximo (5).`); return true }
const opts=[
[1,'+1 nível',Math.min(5,level+1)],
[2,'até +2 níveis',Math.min(5,level+2)],
[3,'até +3 níveis',Math.min(5,level+3)],
[4,'direto ao Lv.5',5]
]
const lines=opts.map(([number,label,target])=>{
const q=businessUpgradeQuote(b,level,target)
return `*${number}.* ${label} → *Lv.${target}* — R$ ${fmt(q.cost)}`
})
setQuickFlow(chat,sender,'business_upgrade_amount',{id:b.id},90000)
await reply('🔧 *UPGRADE DE NEGÓCIO*\n\n🏪 *'+b.name+'* • ⭐ Lv.'+level+'/5\n\n'+
lines.join('\n')+'\n*5.* 🎯 Escolher nível final\n\n'+
'💡 A cobrança equivale à soma dos upgrades individuais, sem desconto ou taxa extra.\n0️⃣ Cancelar')
return true
}
if(flow.stage==='business_upgrade_amount'||flow.stage==='business_upgrade_custom'){
const b=(await getBusinesses(sender)).find(x=>x.id===flow.data.id)
if(!b){clearQuickFlow(chat,sender);await reply('❌ Negócio não encontrado.');return true}
const level=Math.max(1,Number(b.level||1))
if(level>=5){clearQuickFlow(chat,sender);await reply('🏆 Esse negócio já está no nível máximo.');return true}
if(flow.stage==='business_upgrade_amount'&&input==='5'){
setQuickFlow(chat,sender,'business_upgrade_custom',{id:b.id},90000)
await reply('🎯 *ESCOLHA O NÍVEL FINAL*\n\n🏪 '+b.name+' — Lv.'+level+
'\nDigite um nível entre *'+(level+1)+' e 5*.\n0️⃣ Cancelar')
return true
}
const target=flow.stage==='business_upgrade_custom'?Number(input):({
'1':Math.min(5,level+1),'2':Math.min(5,level+2),
'3':Math.min(5,level+3),'4':5
})[input]
if(!Number.isInteger(target)||target<=level||target>5){
await reply(flow.stage==='business_upgrade_custom'
?'🎯 Digite um nível entre *'+(level+1)+' e 5*.'
:'⬆️ Escolha *1, 2, 3, 4 ou 5*.')
return true
}
const q=businessUpgradeQuote(b,level,target)
setQuickFlow(chat,sender,'business_upgrade_confirm',{id:b.id,targetLevel:target},90000)
await reply('🔧 *CONFIRMAR UPGRADE?*\n\n🏪 *'+b.name+'*\n'+
'⭐ Lv.'+q.fromLevel+' → *Lv.'+q.toLevel+'* (+'+q.levelsGained+' níveis)\n'+
'📈 Produção: R$ '+fmt(q.previousProfitHour)+'/h → *R$ '+fmt(q.profitHour)+'/h*\n'+
'⏳ Capacidade: '+q.previousCapacityHours+'h → *'+q.capacityHours+'h*\n'+
'💰 Total a pagar: *R$ '+fmt(q.cost)+'*\n\n'+
'1️⃣ Confirmar\n2️⃣ Cancelar')
return true
}
if(flow.stage==='business_upgrade_confirm'){
if(input==='2'){clearQuickFlow(chat,sender);await reply('❌ Upgrade cancelado.');return true}
if(input!=='1'){await reply('Escolha *1 Confirmar* ou *2 Cancelar*.');return true}
const r=await upgradeBusiness(sender,flow.data.id,flow.data.targetLevel)
clearQuickFlow(chat,sender)
await reply('✅ *NEGÓCIO MELHORADO!*\n\n🏪 *'+r.name+'*\n'+
'⭐ Lv.'+r.fromLevel+' → *Lv.'+r.level+'* (+'+r.levelsGained+' níveis)\n'+
'📈 Produção: *R$ '+fmt(r.profitHour)+'/h*\n'+
'⏳ Capacidade: *'+r.capacityHours+'h*\n'+
'💸 Pago: *R$ '+fmt(r.cost)+'*\n'+
'🪙 Carteira: *R$ '+fmt(r.cash)+'*')
return true
}
if(flow.stage==='business_buy_select'){
if(!/^([1-9])$/.test(input)){
await reply('🏪 Escolha um negócio de *1 a 9* ou digite *0* para cancelar.')
return true
}
const b=candidateBusinessCatalog(BUSINESSES[Number(input)-1])
if(!b){ await reply('❌ Negócio inválido.'); return true }
const owned=await getBusinesses(sender)
if(owned.some(x=>x.id===b.id)){
await reply(`⚠️ Você já possui *${b.name}*. Escolha outro negócio.`)
return true
}
setQuickFlow(chat,sender,'business_buy_confirm',{id:b.id,name:b.name,price:b.price,profitHour:b.profitHour,capacityHours:b.capacityHours,cycleHours:b.cycleHours},90000)
await reply(`🏪 Comprar *${b.name}* por *R$ ${fmt(b.price)}*?\n\n${businessV3Enabled()?`💵 Bruto/h: R$ ${fmt(b.profitHour)} • líquido/h aprox.: R$ ${fmt(b.netHour)}\n🕒 Ciclo de referência: ${b.cycleHours}h • acúmulo até ${b.capacityHours}h\n📊 Retorno estimado: ${b.paybackDays24} dias com 24h/dia`: `💵 Lucro: R$ ${fmt(b.profitHour)}/h\n⏳ Acumula até ${b.capacityHours}h`}\n\n1️⃣ Confirmar\n2️⃣ Cancelar`)
return true
}
if(flow.stage==='business_buy_confirm'){
if(input==='2'){
clearQuickFlow(chat,sender)
await reply('❌ Compra cancelada.')
return true
}
if(input!=='1'){
await reply('Escolha *1 Confirmar* ou *2 Cancelar*.')
return true
}
const b=await buyBusiness(sender,flow.data.id)
clearQuickFlow(chat,sender)
await reply(`✅ *NEGÓCIO COMPRADO!*\n\n🏪 ${b.name}\n💰 Investimento: R$ ${fmt(b.price)}\n${businessV3Enabled()?`📈 Líquido/h aprox.: R$ ${fmt(b.netHour)}\n🕒 Ciclo: ${b.cycleHours}h • acumula até ${b.capacityHours}h.`:`📈 Lucro: R$ ${fmt(b.profitHour)}/h\n⏳ Acumula até ${b.capacityHours}h.`}\n\nUse *${prefix}coletar* para receber os lucros.`)
return true
}
if(flow.stage==='car_resale_select'){
const num=Number(input)
const ids=flow.data?.ids||[]
if(!Number.isInteger(num)||num<1||num>ids.length){
await reply('🚗 Escolha um carro da lista pelo número ou *0* para sair.')
return true
}
const car=(await getGarage(sender)).find(c=>c.id===ids[num-1])
if(!car){clearQuickFlow(chat,sender);await reply('❌ Carro não encontrado na garagem. Use !vendercarro novamente.');return true}
const paid=Number(car.price_paid??car.price),credit=carTradeInCredit(paid)
setQuickFlow(chat,sender,'car_resale_action',{id:car.id},90000)
await reply('🚗 *O QUE DESEJA FAZER?*\n\n🔑 *'+car.name+'*\n'+
'💰 Valor pago: R$ '+fmt(paid)+'\n'+
'💵 Crédito de revenda (70%): *R$ '+fmt(credit)+'*\n'+
'📉 Desvalorização: 30%\n\n'+
'1️⃣ Vender e receber o dinheiro\n'+
'2️⃣ Usar como entrada em outro carro\n'+
'0️⃣ Cancelar')
return true
}
if(flow.stage==='car_resale_action'){
const car=(await getGarage(sender)).find(c=>c.id===flow.data.id)
if(!car){clearQuickFlow(chat,sender);await reply('❌ Carro não encontrado. Abra !vendercarro novamente.');return true}
const paid=Number(car.price_paid??car.price),credit=carTradeInCredit(paid)
if(input==='1'){
setQuickFlow(chat,sender,'confirm_sell_car',{id:car.id},90000)
await reply('⚠️ *CONFIRMAR REVENDA*\n\n🚗 *'+car.name+'*\n'+
'💰 Pago originalmente: R$ '+fmt(paid)+'\n'+
'💵 Você receberá: *R$ '+fmt(credit)+'*\n'+
'📉 Desvalorização: R$ '+fmt(paid-credit)+' (30%)\n\n'+
'1️⃣ Confirmar venda\n2️⃣ Cancelar')
return true
}
if(input==='2'){
const garage=await getGarage(sender)
const options=CARS.filter(c=>c.id!==car.id&&!garage.some(g=>g.id===c.id)&&c.price>credit)
if(!options.length){
clearQuickFlow(chat,sender)
await reply('🚗 Não há outro carro disponível para troca com esse crédito.')
return true
}
setQuickFlow(chat,sender,'car_trade_target',{oldId:car.id,ids:options.map(c=>c.id)},90000)
let out='🔄 *TROCAR CARRO — ESCOLHA O NOVO*\n\n'
out+='🚗 Entrada: *'+car.name+'* — R$ '+fmt(credit)+' (70% do pago)\n\n'
options.forEach((c,n)=>out+='*'+(n+1)+'.* '+c.name+' — R$ '+fmt(c.price)+'\n   💸 Diferença: *R$ '+fmt(c.price-credit)+'*\n')
out+='\n👉 Responda com o número.\n0️⃣ Cancelar'
await reply(out)
return true
}
await reply('🚗 Escolha *1* Vender, *2* Trocar ou *0* Cancelar.')
return true
}
if(flow.stage==='car_trade_target'){
const number=Number(input),ids=flow.data?.ids||[]
if(!Number.isInteger(number)||number<1||number>ids.length){
await reply('🚗 Escolha um carro pelo número ou *0* para cancelar.')
return true
}
const car=(await getGarage(sender)).find(c=>c.id===flow.data.oldId)
const target=CARS.find(c=>c.id===ids[number-1])
if(!car||!target){clearQuickFlow(chat,sender);await reply('❌ A garagem mudou. Reinicie com !vendercarro.');return true}
const paid=Number(car.price_paid??car.price),credit=carTradeInCredit(paid)
if(target.price<=credit){clearQuickFlow(chat,sender);await reply('❌ Troca indisponível para esse veículo.');return true}
setQuickFlow(chat,sender,'car_trade_confirm',{oldId:car.id,newId:target.id},90000)
await reply('🔄 *CONFIRMAR TROCA DE CARRO*\n\n'+
'🚙 Seu carro: *'+car.name+'*\n'+
'💰 Valor pago: R$ '+fmt(paid)+'\n'+
'♻️ Entrada (70%): *R$ '+fmt(credit)+'*\n\n'+
'🚗 Novo carro: *'+target.name+'*\n'+
'🏷️ Preço: R$ '+fmt(target.price)+'\n'+
'💸 Diferença a pagar: *R$ '+fmt(target.price-credit)+'*\n\n'+
'1️⃣ Confirmar troca\n2️⃣ Cancelar')
return true
}
if(flow.stage==='car_trade_confirm'){
if(input==='2'){clearQuickFlow(chat,sender);await reply('❌ Troca cancelada.');return true}
if(input!=='1'){await reply('Escolha *1* para confirmar ou *2* para cancelar.');return true}
const result=await tradeCar(sender,flow.data.oldId,flow.data.newId)
clearQuickFlow(chat,sender)
await reply('✅ *CARRO TROCADO!*\n\n'+
'🚗 Antigo: *'+result.oldCar.name+'*\n'+
'🔑 Novo: *'+result.newCar.name+'*\n'+
'♻️ Entrada: R$ '+fmt(result.credit)+'\n'+
'💸 Pago: *R$ '+fmt(result.difference)+'*\n'+
'🪙 Carteira: R$ '+fmt(result.cash))
return true
}
if(flow.stage==='confirm_sell_car'){
if(['nao','não','n','2'].includes(input)){ clearQuickFlow(chat,sender); await reply('❌ Venda cancelada.'); return true }
if(!['sim','s','1'].includes(input)){ await reply('⚠️ Digite *1* para vender ou *2* para cancelar.'); return true }
const r=await sellCar(sender,flow.data.id)
clearQuickFlow(chat,sender)
await reply(`✅ *CARRO VENDIDO*\n🚗 ${r.name}\n💰 Recebido: *R$ ${fmt(r.resale)}*\n📉 Desvalorização: R$ ${fmt(r.depreciation)} (30%)`)
return true
}
if(flow.stage==='confirm_sell_motorcycle'){
if(['nao','não','n'].includes(input)){ clearQuickFlow(chat,sender); await reply('❌ Venda cancelada.'); return true }
if(!['sim','s'].includes(input)){ await reply('⚠️ Responda *SIM* para vender ou *NÃO* para cancelar.'); return true }
const r=await sellMotorcycle(sender,flow.data.id)
clearQuickFlow(chat,sender)
await reply(`✅ *VEÍCULO VENDIDO*\n🚲🏍️ ${r.name}\n💰 Recebido: *R$ ${fmt(r.resale)}*\n📉 Desvalorização: R$ ${fmt(r.depreciation)} (30%)`)
return true
}
if(flow.stage==='delivery_vehicle_buy'){
if(!/^[1-6]$/.test(input)){
await reply('🚲🏍️ Escolha um veículo de *1 a 6* ou digite *0* para cancelar.')
return true
}
try{
const vehicle=await buyMotorcycle(sender,input)
clearQuickFlow(chat,sender)
await reply(`🚲🏍️ *Veículo comprado!*\n\n${vehicle.name}\n💰 R$ ${fmt(vehicle.price)}\n\n🍔 Agora use *${prefix}ifood* para fazer entregas.`)
}catch(err){
await reply(`❌ ${err?.message||'Não foi possível comprar esse veículo.'}`)
}
return true
}
if(flow.stage==='nav_economy'){
if(input==='1'){
const p=await getProfile(sender)
clearQuickFlow(chat,sender)
await reply(`💰 *Saldo*\n\n🪙 Carteira: R$ ${fmt(p.cash)}\n🏦 Banco: R$ ${fmt(p.bank)}\n📊 Total: R$ ${fmt(Number(p.cash)+Number(p.bank))}`)
return true
}
if(input==='2'){
const r=await claimDaily(sender)
clearQuickFlow(chat,sender)
if(!r.ok) await reply(`⏳ Daily já coletado hoje.\n🔥 Sequência atual: *${r.streak} dia${r.streak===1?'':'s'}*.\n🌙 Volte em aproximadamente ${duration(r.remaining)}.`)
else{
await progressDailyMission(sender,'daily')
await reply(dailyResultText(r))
}
return true
}
if(input==='3'){
const r=await work(sender)
clearQuickFlow(chat,sender)
if(!r.ok) await reply(`⏳ Você já trabalhou. Tente novamente em ${duration(r.remaining)}.`)
else{
await creditDailyActivity(sender,'work',1,null,reply)
if(isGroup) await progressGroupMission(chat,sender,'work')
await reply(workResultText(r))
}
return true
}
if(input==='4'){
setQuickFlow(chat,sender,'deposit_amount',{},90000)
await reply(
`🏦 *DEPOSITAR*
1️⃣ R$ 100
2️⃣ R$ 500
3️⃣ R$ 1.000
4️⃣ R$ 5.000
5️⃣ Máximo possível
6️⃣ Outro valor
0️⃣ Cancelar`
)
return true
}
if(input==='5'){
setQuickFlow(chat,sender,'withdraw_amount',{},90000)
await reply(
`💵 *SACAR*
1️⃣ R$ 100
2️⃣ R$ 500
3️⃣ R$ 1.000
4️⃣ R$ 5.000
5️⃣ Todo o saldo do banco
6️⃣ Outro valor
0️⃣ Cancelar`
)
return true
}
if(input==='6'){
const rows=await leaderboard(10,await currentGroupPlayerJids(chat))
clearQuickFlow(chat,sender)
let text='🏆 *RANKING — MAIS RICOS*\n\n'
rows.forEach((r,i)=>{
const medal=i===0?'🥇':i===1?'🥈':i===2?'🥉':`${i+1}º`
text+=`${medal} *${r.push_name || 'Jogador'}* — R$ ${fmt(r.total)}\n`
})
await reply(text.trim())
return true
}
if(input==='7'){
setQuickFlow(chat,sender,'pix_target',{},90000)
await reply('💸 Agora *marque a pessoa* que vai receber o PIX.')
return true
}
await reply('💰 Escolha de *1 a 7* ou *0* para sair.')
return true
}
if(flow.stage==='pix_target'){
const mention=mentionsOf(msg)[0]
if(!mention){
await reply('💸 Marque a pessoa usando @.')
return true
}
const target=await resolvePixRecipient(sock,chat,mention,msg)
if(!target){
await reply('⚠️ Não consegui identificar o número desta pessoa. Peça para ela enviar um comando e tente novamente. Nenhum valor foi debitado.')
return true
}
setQuickFlow(chat,sender,'pix_amount',{target},90000)
await reply(
`💸 *VALOR DO PIX*
1️⃣ R$ 100
2️⃣ R$ 500
3️⃣ R$ 1.000
4️⃣ R$ 5.000
5️⃣ Outro valor
0️⃣ Cancelar`
)
return true
}
if(flow.stage==='pix_amount'){
const values={1:100,2:500,3:1000,4:5000}
if(input==='5'){
setQuickFlow(chat,sender,'pix_custom',flow.data,90000)
await reply('Digite apenas o valor do PIX.')
return true
}
const amount=values[input]
if(!amount){
await reply('Escolha de *1 a 5*.')
return true
}
const r=await transfer(sender,flow.data.target,amount)
clearQuickFlow(chat,sender)
await reply(`💸 *PIX realizado!*\n➡️ Enviado: R$ ${fmt(r.amount)}\n🧾 Taxa: R$ ${fmt(r.fee)}\n💰 Total: R$ ${fmt(r.total)}`,{mentions:[flow.data.target]})
return true
}
if(flow.stage==='pix_custom'){
const amount=parseAmount(input)
if(amount<1){
await reply('Digite um valor válido.')
return true
}
const r=await transfer(sender,flow.data.target,amount)
clearQuickFlow(chat,sender)
await reply(`💸 *PIX realizado!*\n➡️ Enviado: R$ ${fmt(r.amount)}\n🧾 Taxa: R$ ${fmt(r.fee)}\n💰 Total: R$ ${fmt(r.total)}`,{mentions:[flow.data.target]})
return true
}
if(flow.stage==='deposit_amount' || flow.stage==='withdraw_amount'){
const presets={1:100,2:500,3:1000,4:5000}
if(input==='6'){
setQuickFlow(chat,sender,flow.stage==='deposit_amount'?'deposit_custom':'withdraw_custom',{},90000)
await reply('Digite apenas o valor. Exemplo: *2500*')
return true
}
let amount=presets[input]
if(input==='5'){
if(flow.stage==='deposit_amount') amount='total'
else {const p=await getProfile(sender);amount=Number(p.bank)}
}
if(!amount || (amount!=='total'&&amount<1)){
await reply('Escolha uma opção válida.')
return true
}
if(flow.stage==='deposit_amount'){
const r=await deposit(sender,amount)
clearQuickFlow(chat,sender)
await reply(`🏦 Depósito concluído.\n🪙 Carteira: R$ ${fmt(r.cash)}\n🏦 Banco: R$ ${fmt(r.bank)}`)
}else{
const r=await withdraw(sender,amount)
clearQuickFlow(chat,sender)
await reply(`💵 Saque concluído.\n🪙 Carteira: R$ ${fmt(r.cash)}\n🏦 Banco: R$ ${fmt(r.bank)}`)
}
return true
}
if(flow.stage==='deposit_custom' || flow.stage==='withdraw_custom'){
const amount=parseAmount(input)
if(amount<1){
await reply('Digite um valor válido.')
return true
}
if(flow.stage==='deposit_custom'){
const r=await deposit(sender,amount)
clearQuickFlow(chat,sender)
await reply(`🏦 Depósito concluído.\n🪙 Carteira: R$ ${fmt(r.cash)}\n🏦 Banco: R$ ${fmt(r.bank)}`)
}else{
const r=await withdraw(sender,amount)
clearQuickFlow(chat,sender)
await reply(`💵 Saque concluído.\n🪙 Carteira: R$ ${fmt(r.cash)}\n🏦 Banco: R$ ${fmt(r.bank)}`)
}
return true
}
if(flow.stage==='nav_items'){
if(input==='1'){
if(sender!==ownerJid && !(await groupModuleEnabled(chat,'economy_enabled'))){
clearQuickFlow(chat,sender)
await reply('🔒 A *Loja* foi desativada junto com a Economia deste grupo.')
return true
}
await shopCategoryMenu()
return true
}
if(input==='2'){
await inventoryMenu()
return true
}
if(input==='3'){
await equipmentMenu()
return true
}
if(input==='4'){
const items=await getInventory(sender)
const usable=items.filter(isUsableConsumable)
if(!usable.length){
clearQuickFlow(chat,sender)
await reply('🧪 Você não possui consumíveis utilizáveis.')
return true
}
setQuickFlow(chat,sender,'use_select',{items:usable.map(i=>i.item_id)},90000)
let text='🧪 *QUAL ITEM QUER USAR?*\n\n'
usable.forEach((i,idx)=>text+=`*${idx+1}.* ${i.name} ×${i.quantity}\n`)
text+='\n👉 Responda só com o número.'
await reply(text)
return true
}
if(input==='5'){
const items=await getInventory(sender)
const boxes=items.filter(i=>BOX_IDS.includes(i.item_id))
if(!boxes.length){
clearQuickFlow(chat,sender)
await reply('🎁 Você não possui nenhuma caixa.')
return true
}
if(boxes.length===1){
await boxQuantityMenu(boxes[0])
return true
}
setQuickFlow(chat,sender,'inventory_boxes_select',{boxes},90000)
let text='🎁 *QUAL CAIXA QUER ABRIR?*\n\n'
boxes.forEach((b,idx)=>text+=`*${idx+1}.* ${rarityLabel(b.rarity)} — ${b.name} ×${b.quantity}\n`)
text+='\n0️⃣ Sair'
await reply(text)
return true
}
await reply('🛒 Escolha de *1 a 5* ou *0* para sair.')
return true
}
if(flow.stage==='inventory_category'){
if(input==='11'){
clearQuickFlow(chat,sender)
await handleEnchantCommand({cmd:'encantamentos',args:[],sender,reply,
setFlow:(next,values,ttl)=>setQuickFlow(chat,sender,next,values,ttl),
clearFlow:()=>clearQuickFlow(chat,sender)})
return true
}
if(input==='10'){
setQuickFlow(chat,sender,'nav_items',{},90000)
await reply('🛒 *ITENS E INVENTÁRIO*\n\n1️⃣ Loja\n2️⃣ Inventário\n3️⃣ Equipar\n4️⃣ Usar consumível\n5️⃣ Abrir caixas\n\n0️⃣ Sair')
return true
}
const items=await getInventory(sender)
const equipmentCategory={1:'weapon',2:'armor',3:'helmet',4:'boots',12:'shield'}[input]
if(equipmentCategory){
await equipmentTypeMenu(equipmentCategory)
return true
}
if(input==='5'){
const usable=items.filter(isUsableConsumable)
if(!usable.length){
await reply('🧪 Você não possui consumíveis.')
return true
}
setQuickFlow(chat,sender,'use_select',{items:usable.map(i=>i.item_id)},90000)
let text='🧪 *CONSUMÍVEIS*\n\n'
usable.forEach((i,idx)=>text+='*'+(idx+1)+'.* '+rarityLabel(i.rarity)+' — *'+i.name+'* ×'+i.quantity+'\n')
text+='\n9️⃣ Voltar\n0️⃣ Sair'
await reply(text)
return true
}
if(input==='6'){
const boxes=items.filter(i=>BOX_IDS.includes(i.item_id))
if(!boxes.length){
await reply('🎁 Você não possui caixas.')
return true
}
if(boxes.length===1){
await boxQuantityMenu(boxes[0])
return true
}
setQuickFlow(chat,sender,'inventory_boxes_select',{boxes},90000)
let text='🎁 *SUAS CAIXAS*\n\n'
boxes.forEach((b,idx)=>text+='*'+(idx+1)+'.* '+rarityLabel(b.rarity)+' — *'+b.name+'* ×'+b.quantity+'\n')
text+='\n9️⃣ Voltar\n0️⃣ Sair'
await reply(text)
return true
}
if(input==='7'){
await materialsMenu()
return true
}
if(input==='8'){
await sellMenu()
return true
}
if(input==='9'){
const relics=await relicStatus(sender)
const badges=items.filter(isEventInsignia).sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'))
const equipaveis=badges.filter(i=>Boolean(relicCatalog[i.item_id]))
const trofeus=badges.filter(i=>!relicCatalog[i.item_id])
const lines=['⚜️ *SUAS INSÍGNIAS*','']
if(!badges.length){
lines.push('📭 Você ainda não possui insígnias.')
}else{
if(equipaveis.length){
lines.push('🛡️ *INSÍGNIAS COM EFEITO*')
for(const badge of equipaveis){
const ativa=relics.active?.id===badge.item_id
lines.push((ativa?'✅ ':'▫️ ')+'*'+badge.name+'*'+(ativa?' — ATIVA':''))
lines.push('   ✨ '+relicCatalog[badge.item_id].effect)
lines.push('')
}
}
if(trofeus.length){
lines.push('🏆 *TROFÉUS COMEMORATIVOS*')
for(const badge of trofeus){
lines.push('🎖️ *'+badge.name+'*'+(Number(badge.quantity||1)>1?' ×'+badge.quantity:''))
lines.push('   🔒 Exclusivo de evento • visual, sem bônus de combate.')
lines.push('')
}
}
}
lines.push('──────────────')
lines.push('⚙️ *!reliquias* — ativar ou trocar as insígnias com efeito.')
lines.push('9️⃣ Voltar ao inventário  •  0️⃣ Sair')
setQuickFlow(chat,sender,'inventory_relic_view',{},90000)
await reply(lines.join('\n'))
return true
}
await reply('🎒 Escolha uma opção de *1 a 9* ou *11* para Encantamentos.')
return true
}
if(flow.stage==='inventory_materials_select'){
if(input==='99'||input==='voltar'){
await inventoryMenu()
return true
}
const itemIds=Array.isArray(flow.data?.itemIds)?flow.data.itemIds:[]
const choice=Number(input)
if(!/^[1-9]\d*$/.test(input)||!Number.isSafeInteger(choice)||choice>itemIds.length){
await reply('🧩 Escolha um item de *1 a '+itemIds.length+'*, *99* para voltar ou *0* para sair.')
return true
}
const item=(await getInventory(sender)).find(i=>i.item_id===itemIds[choice-1])
if(!item||Number(item.quantity||0)<1){
await reply('⌛ Este item não está mais no seu inventário. Atualizando a lista.')
await materialsMenu()
return true
}
setQuickFlow(chat,sender,'inventory_materials_detail',{itemId:item.item_id},90000)
const voucherNote=/vale arsenal proibido/i.test(String(item.name||''))
?'\n🎟️ Este vale ainda não tem resgate automático definido no bot. Ele permanece no seu inventário.':''
await reply('🧩 *DETALHES DO ITEM*\n\n'+rarityLabel(item.rarity)+' — *'+item.name+'*\n📦 Quantidade: *'+item.quantity+'*'+voucherNote+'\n\n'+(item.item_id===RAID_PET_VOUCHER_ID?'1️⃣ 🎟️ *USAR VALE — escolher pet de Raid*\n\n':'ℹ️ Consulta apenas: nenhum item será consumido, vendido ou ativado aqui.\n\n')+'9️⃣ Voltar à lista\n99️⃣ Voltar ao inventário\n0️⃣ Sair')
return true
}
if(flow.stage==='inventory_materials_detail'){
if(input==='1'&&flow.data?.itemId===RAID_PET_VOUCHER_ID){
  await openRaidPetVoucherMenu(chat,sender,reply)
  return true
}
if(input==='9'){
await materialsMenu()
return true
}
if(input==='99'||input==='voltar'){
await inventoryMenu()
return true
}
await reply('🧩 Use *9* para voltar à lista, *99* para o inventário ou *0* para sair. Nenhum item foi consumido.')
return true
}
if(flow.stage==='inventory_relic_view'){
if(input==='0'||input==='9')await inventoryMenu()
else await reply('⚜️ Use *!reliquias* para ativar ou trocar sua insígnia, ou *0* para voltar ao inventário.')
return true
}
if(flow.stage==='inventory_sell_category'){
if(input==='9'){
await inventoryMenu()
return true
}
const category={1:'equipment',2:'potions',3:'raid',4:'other'}[input]
if(input==='5'&&classesOnlyRebootEnabled()){await showStoneSaleMenu(chat,sender,reply);return true}
if(!category){
await reply('💰 Escolha *1 Equipamentos*, *2 Poções e cura*, *3 Itens de Raid* ou *4 Outros*'+(classesOnlyRebootEnabled()?' ou *5 Pedras*':'')+'.')
return true
}
await sellItemsMenu(category)
return true
}
if(flow.stage==='inventory_stone_sale_menu'){
 if(!classesOnlyRebootEnabled()){clearQuickFlow(chat,sender);return true}
 if(input==='0'){clearQuickFlow(chat,sender);await reply('✅ Venda de pedras encerrada.');return true}
 if(input==='9'){await sellMenu();return true}
 if(input==='7'){await sellItemsMenu('stones');return true}
 const mode={1:'common',2:'rare',3:'epic',4:'legendary',5:'low',6:'nonlegendary',8:'duplicates'}[input]
 if(!mode){await reply('💎 Escolha de 1 a 8, 9 para voltar ou 0 para sair.');return true}
 const prepared=freeStoneSales(await getInventory(sender),mode)
 if(!prepared.length){await reply('💎 Nenhuma pedra livre disponível nessa seleção. Escolha outra opção.');return true}
 await showSellBatchConfirmation(chat,sender,reply,prepared,mode==='duplicates'?'sell_duplicates':'sell_all')
 return true
}
if(flow.stage==='inventory_sell_select'){
if(input==='99'){
if(flow.data.category==='stones')await showStoneSaleMenu(chat,sender,reply)
else await sellMenu()
return true
}
const sellAll=['t','tudo','vender tudo'].includes(input)
const sellDuplicates=['r','repetidos','vender repetidos'].includes(input)
const selectAll=sellAll||sellDuplicates
if(input.includes(',')||selectAll){
const indexes=selectAll
? (flow.data.items||[]).map((_,i)=>i)
: [...new Set(input.split(',').map(x=>Number(x.trim())-1).filter(Number.isInteger))]
const selected=indexes.map(i=>flow.data.items?.[i]).filter(i=>i&&(!(selectAll&&flow.data.category==='stones')||i.rarity!=='legendary'))
if(selected.length<(selectAll?1:2)){
await reply('📦 Para gerenciar vários itens, mande pelo menos dois números (ex.: *1,3,5*) ou *T* para todos.')
return true
}
const p=await getCombatProfile(sender)
const prepared=[]
const protectedItems=[]
for(const item of selected){
const equipped=Boolean(item.equipped || p.weapon_id===item.item_id || p.armor_id===item.item_id || p.boot_id===item.item_id || p.helmet_id===item.item_id || p.shield_id===item.item_id)
const maxAll=Math.max(0,Number(item.sellable_quantity||0))
const regularSellable=Math.max(0,Number(item.regular_sellable_quantity||0))
const duplicates=Math.min(maxAll,regularSellable,Math.max(0,Number(item.quantity)-1))
if(maxAll<1){
protectedItems.push(item.name+' (equipado/protegido)')
continue
}
prepared.push({
itemId:item.item_id,
name:item.name,
rarity:item.rarity,
category:item.category,
quantity:Number(item.quantity),
unit:Number(item.sell_unit),
equipped,
equipmentLevel:Number(item.equipment_level||1),
upgradeRefund:Number(item.upgrade_refund||0),upgradeRefundSteps:item.upgrade_refund_steps,
regularSellable,
maxAll,
duplicates
})
}
if(!prepared.length){
await reply('🔒 Nenhuma cópia livre para venda. Equipamentos e insígnias em uso ficam protegidos.')
return true
}
if(selectAll){
await showSellBatchConfirmation(chat,sender,reply,prepared,sellAll?'sell_all':'sell_duplicates')
return true
}
let text='🧹 *AÇÃO EM LOTE*\n\n'
for(const i of prepared){
text+='• '+rarityLabel(i.rarity)+' *'+i.name+'* ×'+i.quantity
if(i.equipped) text+=' 🔒1 equipado'
text+='\n'
}
if(protectedItems.length) text+='\n⏭️ Protegidos: '+protectedItems.join(', ')+'\n'
text+='\nO que deseja fazer?\n\n1️⃣ 💰 Vender *tudo* que for permitido\n2️⃣ ♻️ Vender *somente repetidos* e manter 1 de cada\n3️⃣ 🗑️ Descartar *tudo* que for permitido\n4️⃣ Cancelar'
setQuickFlow(chat,sender,'inventory_batch_action',{items:prepared},90000)
await reply(text)
return true
}
const item=flow.data.items?.[Number(input)-1]
if(!item){
await reply('💰 Escolha um item pelo número.')
return true
}
const p=await getCombatProfile(sender)
const equipped=Boolean(item.equipped || p.weapon_id===item.item_id || p.armor_id===item.item_id || p.boot_id===item.item_id || p.helmet_id===item.item_id || p.shield_id===item.item_id)
const sellable=Math.max(0,Number(item.sellable_quantity||0))
if(sellable<1){
await reply('🔒 Essa é sua única cópia equipada. Troque o equipamento antes de vender.')
return true
}
setQuickFlow(chat,sender,'inventory_sell_qty',{itemId:item.item_id,name:item.name,rarity:item.rarity,unit:Number(item.sell_unit),sellable,quantity:Number(item.quantity),category:flow.data.category,equipped,equipmentLevel:Number(item.equipment_level||1),upgradeRefund:Number(item.upgrade_refund||0),upgradeRefundSteps:item.upgrade_refund_steps,regularSellable:Number(item.regular_sellable_quantity||0),canSellAll:Boolean(item.can_sell_all),forgedLevel:Number(item.forged_level||0)},90000)
const upInfo=Number(item.upgrade_refund||0)>0 ? '\n♻️ Vendendo todas as cópias livres: *+R$ '+fmt(item.upgrade_refund)+'* de recuperação dos upgrades.' : ''
const saleRuleHint=Number(item.forged_level||0)>0?'\n🌟 Cópias forjadas livres também podem ser vendidas.':''
const protectedCount=Math.max(0,Number(item.quantity||0)-sellable)
await reply('💰 *VENDER '+item.name.toUpperCase()+'*\n\nVocê possui: *'+fmt(item.quantity)+'*\nDisponíveis para venda: *'+fmt(sellable)+'*'+(protectedCount?'\n🔒 Protegidas (equipadas): *'+fmt(protectedCount)+'*':'')+'\nValor unitário: *R$ '+fmt(item.sell_unit)+'*'+(Number(item.equipment_level||1)>1?'\n⭐ Nível do equipamento: *Lv.'+Number(item.equipment_level)+'*':'')+upInfo+saleRuleHint+'\n\n'+sellQuantityOptions(sellable)+'\n\n📌 A opção *4* vende somente este modelo. Para vender todos os equipamentos, use *T* na lista.')
return true
}
if(flow.stage==='inventory_batch_action'){
if(input==='4'){
await sellMenu()
return true
}
if(!['1','2','3'].includes(input)){
await reply('🧹 Escolha *1 Vender tudo*, *2 Vender repetidos*, *3 Descartar tudo* ou *4 Cancelar*.')
return true
}
const mode=input==='1'?'sell_all':input==='2'?'sell_duplicates':'discard_all'
await showSellBatchConfirmation(chat,sender,reply,flow.data.items||[],mode)
return true
}
if(flow.stage==='inventory_discard_batch_confirm'){
if(input==='2'){
await reply('✅ Descarte cancelado.')
await sellMenu()
return true
}
if(input!=='1'){
await reply('Escolha *1 Confirmar descarte* ou *2 Cancelar*.')
return true
}
const selections=(flow.data.batch||[]).map(i=>({itemId:i.itemId,qty:i.qty}))
const r=await discardItemsBatch(sender,selections)
let text='🗑️ *DESCARTE EM LOTE CONCLUÍDO*\n\n'
r.discarded.forEach(i=>{text+='• *'+i.name+'* ×'+i.qty+' descartado(s)\n'})
text+='\n📦 Tipos removidos: *'+r.types+'*'
text+='\n🧮 Unidades removidas: *'+r.totalUnits+'*'
text+='\n💰 Recebido: *R$ 0*'
await reply(text)
await inventoryMenu()
return true
}
if(flow.stage==='inventory_sell_qty'){
if(input==='9'||input==='t'){
await sellItemsMenu(flow.data.category||'equipment')
return true
}
if(input==='5'&&Number(flow.data.sellable)<=1){
await reply('💰 Apenas 1 unidade disponível. Use *1* ou *4*.')
return true
}
if(input==='5'){
setQuickFlow(chat,sender,'inventory_sell_custom',flow.data,90000)
await reply('⌨️ Digite a quantidade que deseja vender. Máximo: *'+flow.data.sellable+'*.')
return true
}
const qtyMap={1:1,2:5,3:10,4:Number(flow.data.sellable)}
const qty=qtyMap[input]
if(!qty || qty<1){
await reply('💰 Escolha *1, 2, 3, 4 ou 5*.')
return true
}
if(qty>Number(flow.data.sellable)){
await reply('💰 Você pode vender no máximo *'+flow.data.sellable+'* unidade(s). Use *T* para voltar à venda em massa.')
return true
}
const upgradeRefundApplied=quotedGearRefund(flow.data,qty)
setQuickFlow(chat,sender,'inventory_sell_confirm',{...flow.data,qty,upgradeRefundApplied},90000)
const warn=(['legendary','event'].includes(flow.data.rarity)?'\n⚠️ Item lendário/de evento.':'')+(flow.data.forgedLevel>0?'\n🌟 Cópia forjada: a venda pode remover suas estrelas e melhorias.':'')
const refundText=upgradeRefundApplied>0?'\n♻️ Recuperação dos upgrades: *+R$ '+fmt(upgradeRefundApplied)+'*':''
await reply('⚠️ *CONFIRMAR VENDA*\n\nItem: *'+flow.data.name+'*\nQuantidade: *'+qty+'*\nVenda base: *R$ '+fmt(Number(flow.data.unit)*qty)+'*'+refundText+'\n💵 Total: *R$ '+fmt(Number(flow.data.unit)*qty+upgradeRefundApplied)+'*\n'+warn+'\n1️⃣ Confirmar venda\n2️⃣ Cancelar')
return true
}
if(flow.stage==='inventory_sell_custom'){
const qty=flow.data.category==='stones'?(/^\d+$/.test(input)?Number(input):NaN):parseInt(input,10)
if(!Number.isInteger(qty)||qty<1||qty>Number(flow.data.sellable)){
await reply('💰 Digite uma quantidade de *1 a '+flow.data.sellable+'*.')
return true
}
const upgradeRefundApplied=quotedGearRefund(flow.data,qty)
setQuickFlow(chat,sender,'inventory_sell_confirm',{...flow.data,qty,upgradeRefundApplied},90000)
const warn=(['legendary','event'].includes(flow.data.rarity)?'\n⚠️ Item lendário/de evento.':'')+(flow.data.forgedLevel>0?'\n🌟 Cópia forjada: a venda pode remover suas estrelas e melhorias.':'')
const refundText=upgradeRefundApplied>0?'\n♻️ Recuperação dos upgrades: *+R$ '+fmt(upgradeRefundApplied)+'*':''
await reply('⚠️ *CONFIRMAR VENDA*\n\nItem: *'+flow.data.name+'*\nQuantidade: *'+qty+'*\nVenda base: *R$ '+fmt(Number(flow.data.unit)*qty)+'*'+refundText+'\n💵 Total: *R$ '+fmt(Number(flow.data.unit)*qty+upgradeRefundApplied)+'*\n'+warn+'\n1️⃣ Confirmar venda\n2️⃣ Cancelar')
return true
}
if(flow.stage==='inventory_sell_batch_confirm'){
if(input==='2'){
await reply('✅ Venda em lote cancelada.')
await sellMenu()
return true
}
if(input!=='1'){
await reply('Escolha *1 Confirmar venda* ou *2 Cancelar*.')
return true
}
const selections=(flow.data.batch||[]).map(i=>({itemId:i.itemId,qty:i.qty}))
const r=await sellItemsBatch(sender,selections)
let text='💰 *VENDA EM LOTE CONCLUÍDA*\n\n'
r.sold.forEach(i=>{ text+='• *'+i.name+'* ×'+i.qty+' — R$ '+fmt(i.total)+(Number(i.upgradeRefund||0)>0?' _(+'+fmt(i.upgradeRefund)+' upgrades)_':'')+'\n' })
text+='\n📦 Tipos vendidos: *'+r.types+'*'
text+='\n🧮 Unidades vendidas: *'+r.totalUnits+'*'
text+='\n💵 Total recebido: *R$ '+fmt(r.total)+'*'
text+='\n🪙 Carteira: *R$ '+fmt(r.cash)+'*'
await reply(text)
await inventoryMenu()
return true
}
if(flow.stage==='inventory_sell_confirm'){
if(input==='2'){
await reply('✅ Venda cancelada.')
await sellMenu()
return true
}
if(input!=='1'){
await reply('Escolha *1 Confirmar venda* ou *2 Cancelar*.')
return true
}
const r=await sellItem(sender,flow.data.itemId,flow.data.qty)
await reply('💰 *VENDA CONCLUÍDA*\n\n📦 '+r.item.name+' ×'+r.qty+(Number(r.equipmentLevel||1)>1?' — ⭐ Lv.'+r.equipmentLevel:'')+'\n💵 Venda base: *R$ '+fmt(r.baseTotal)+'*'+(Number(r.upgradeRefund||0)>0?'\n♻️ Recuperação dos upgrades: *+R$ '+fmt(r.upgradeRefund)+'*':'')+'\n💰 Total recebido: *R$ '+fmt(r.total)+'*\n🎒 Restante: *'+r.remaining+'*\n🪙 Carteira: *R$ '+fmt(r.cash)+'*')
await inventoryMenu()
return true
}
if(flow.stage==='fun_shop'){
if(input==='9'){
await shopCategoryMenu()
return true
}
if(input==='1'){
setQuickFlow(chat,sender,'fun_confirm',{service:'joke',price:FUN_PRICES.joke},90000)
await reply('😂 Comprar uma *Piada do Alpha Bot* por *R$ '+fmt(FUN_PRICES.joke)+'*?\n\n1️⃣ Comprar\n2️⃣ Cancelar')
return true
}
if(input==='2'){
await horoscopeSignMenu()
return true
}
await reply('🎭 Escolha *1 Piada* ou *2 Horóscopo*.')
return true
}
if(flow.stage==='horoscope_sign'){
if(input==='9'){
await funMenu()
return true
}
const sign=SIGNS[Number(input)-1]
if(!sign){
await reply('🔮 Escolha um signo de *1 a 12*.')
return true
}
setQuickFlow(chat,sender,'fun_confirm',{
service:'horoscope',
price:FUN_PRICES.horoscope,
signId:sign[0],
signName:sign[1]
},90000)
await reply(
'🔮 Comprar o horóscopo de *'+sign[1]+'* por *R$ '+fmt(FUN_PRICES.horoscope)+'*?\n\n'+
'1️⃣ Comprar\n2️⃣ Cancelar'
)
return true
}
if(flow.stage==='fun_confirm'){
if(input==='2'){
await funMenu()
return true
}
if(input!=='1'){
await reply('Escolha *1 Comprar* ou *2 Cancelar*.')
return true
}
const service=flow.data.service
const signId=flow.data.signId
const signName=flow.data.signName
const r=await purchaseService(sender,service,Number(flow.data.price))
if(service==='joke'){
setQuickFlow(chat,sender,'fun_after',{service:'joke'},5*60*1000)
await reply(
'😂 *PIADA DO ALPHA BOT*\n\n'+jokeText()+
'\n\n💸 Pago: *R$ '+fmt(r.price)+'*\n🪙 Carteira: *R$ '+fmt(r.cash)+'*'+
'\n\n1️⃣ 😂 Comprar outra — R$ '+fmt(FUN_PRICES.joke)+
'\n0️⃣ Sair'
)
}else{
setQuickFlow(chat,sender,'fun_after',{service:'horoscope'},5*60*1000)
await reply(
horoscopeText(signId,signName)+
'\n\n💸 Pago: *R$ '+fmt(r.price)+'*\n🪙 Carteira: *R$ '+fmt(r.cash)+'*'+
'\n\n1️⃣ 🔮 Comprar outro horóscopo — R$ '+fmt(FUN_PRICES.horoscope)+
'\n0️⃣ Sair'
)
}
return true
}
if(flow.stage==='fun_after'){
if(input!=='1'){
await reply('Escolha *1 Comprar outro* ou *0 Sair*.')
return true
}
if(flow.data.service==='joke'){
const r=await purchaseService(sender,'joke',FUN_PRICES.joke)
setQuickFlow(chat,sender,'fun_after',{service:'joke'},5*60*1000)
await reply(
'😂 *PIADA DO ALPHA BOT*\n\n'+jokeText()+
'\n\n💸 Pago: *R$ '+fmt(r.price)+'*\n🪙 Carteira: *R$ '+fmt(r.cash)+'*'+
'\n\n1️⃣ 😂 Comprar outra — R$ '+fmt(FUN_PRICES.joke)+
'\n0️⃣ Sair'
)
return true
}
await horoscopeSignMenu()
return true
}
if(flow.stage==='shop_category'){
if(input==='6'){
await funMenu()
return true
}
if(input==='7'){
setQuickFlow(chat,sender,'shop_car_select',{},90000)
let text='🚗 *LOJA DE CARROS*\n\n'
CARS.forEach((car,i)=>text+=`*${i+1}.* ${car.name} — *R$ ${fmt(car.price)}*\n`)
text+='\n👉 Responda só com o número para comprar.\n9️⃣ Voltar\n0️⃣ Sair'
await reply(text)
return true
}
if(input==='9'){
const shop=await getShop()
const keys=shop.filter(i=>/^chave_raid_(10|15|20|25|30|40|50)$/.test(i.id))
setQuickFlow(chat,sender,'shop_raid_key_select',{items:keys.map(i=>i.id)},90000)
let text='🔑 *CHAVES DE RAID*\n\n'
keys.forEach((i,idx)=>{
const level=Number(String(i.id).split('_').pop())
text+=`*${idx+1}.* ${rarityLabel(i.rarity)} — *${i.name}*\n💰 R$ ${fmt(i.price)} • 🔒 Nível ${level}+\n_${i.description}_\n\n`
})
text+='9️⃣ Voltar\n0️⃣ Sair'
await reply(text.trim())
return true
}
if(input==='8'){
setQuickFlow(chat,sender,'shop_delivery_select',{},90000)
let text='🚲🏍️ *DELIVERY — BICICLETAS E MOTOS*\n\n'
MOTORCYCLES.forEach((v,i)=>text+=`*${i+1}.* ${v.name} — *R$ ${fmt(v.price)}*\n`)
text+='\n👉 Responda só com o número para comprar.\n9️⃣ Voltar\n0️⃣ Sair'
await reply(text)
return true
}
if(!['1','2','3','4','5','12'].includes(input)){
await reply('🍀 Escolha uma opção válida do menu, incluindo *12 Escudos*.')
return true
}
const items=await getShop()
const filtered=shopCategoryItems(items,input)
if(!filtered.length){
await reply('Nenhum item disponível nesta categoria.')
return true
}
const backOption=filtered.length>=9?String(filtered.length+1):'9'
setQuickFlow(chat,sender,'shop_item',{
items:filtered.map(i=>i.id),
category:input,
backOption
},90000)
let text=`${shopCategoryLabel(filtered[0].category)}\n\n`
filtered.forEach((i,idx)=>{
text+=`*${idx+1}.* ${rarityLabel(i.rarity)} — *${i.name}*\n💰 R$ ${fmt(i.price)}\n_${i.description}_\n\n`
})
text+=(backOption==='9'?'9️⃣':`*${backOption}.*`)+' Voltar\n0️⃣ Sair'
await reply(text.trim())
return true
}
if(flow.stage==='shop_raid_key_select'){
if(input==='9'){ await shopCategoryMenu(); return true }
const itemId=flow.data.items?.[Number(input)-1]
if(!itemId){ await reply('🔑 Escolha uma chave pelo número.'); return true }
const level=Number(String(itemId).split('_').pop())
const p=await getProfile(sender)
if(Number(p?.level||1)<level){
await reply(`🔒 Essa chave exige *nível ${level}*. Seu nível atual é *${Number(p?.level||1)}*.`)
return true
}
const shop=await getShop()
const item=shop.find(i=>i.id===itemId)
setQuickFlow(chat,sender,'shop_raid_key_confirm',{itemId,level,name:item?.name||itemId,price:Number(item?.price||0)},90000)
await reply(`🔑 *${item?.name||itemId}*\n\n💰 Preço: *R$ ${fmt(item?.price||0)}*\n⚔️ Requisito: *Nível ${level}+*\n\n1️⃣ Comprar\n2️⃣ Cancelar\n9️⃣ Voltar`)
return true
}
if(flow.stage==='shop_raid_key_confirm'){
if(input==='9'){ await shopCategoryMenu(); return true }
if(input==='2'){ await shopCategoryMenu(); return true }
if(input!=='1'){ await reply('Escolha *1 Comprar*, *2 Cancelar* ou *9 Voltar*.'); return true }
const p=await getProfile(sender)
if(Number(p?.level||1)<Number(flow.data.level||0)){
await reply(`🔒 Você precisa estar no *nível ${flow.data.level}* para comprar esta chave.`)
return true
}
const r=await buyItem(sender,flow.data.itemId,1)
await progressDailyMission(sender,'shop')
clearQuickFlow(chat,sender)
await reply(`🔑 *CHAVE COMPRADA!*\n\n📦 ${r.item.name}\n💸 R$ ${fmt(r.total)}\n\nAgora use *!raid ${flow.data.level}* dentro do grupo.`)
return true
}
if(flow.stage==='shop_car_select'){
if(input==='9'){ await shopCategoryMenu(); return true }
if(!/^[1-5]$/.test(input)){ await reply('🚗 Escolha um carro de *1 a 5*.'); return true }
const car=CARS[Number(input)-1]
setQuickFlow(chat,sender,'shop_car_confirm',{id:car.id,name:car.name,price:car.price},90000)
await reply(`🚗 Comprar *${car.name}* por *R$ ${fmt(car.price)}*?\n\n1️⃣ Confirmar\n2️⃣ Cancelar`)
return true
}
if(flow.stage==='shop_car_confirm'){
if(input==='2'){ await shopCategoryMenu(); return true }
if(input!=='1'){ await reply('Escolha *1 Confirmar* ou *2 Cancelar*.'); return true }
const car=await buyCar(sender,flow.data.id)
clearQuickFlow(chat,sender)
await reply(`✅ *CARRO COMPRADO!*\n🚗 ${car.name}\n💰 R$ ${fmt(car.price)}\n\nUse *${prefix}uber* para trabalhar.`)
return true
}
if(flow.stage==='shop_delivery_select'){
if(input==='9'){ await shopCategoryMenu(); return true }
if(!/^[1-6]$/.test(input)){ await reply('🚲🏍️ Escolha um veículo de *1 a 6*.'); return true }
const v=MOTORCYCLES[Number(input)-1]
setQuickFlow(chat,sender,'shop_delivery_confirm',{id:v.id,name:v.name,price:v.price},90000)
await reply(`🚲🏍️ Comprar *${v.name}* por *R$ ${fmt(v.price)}*?\n\n1️⃣ Confirmar\n2️⃣ Cancelar`)
return true
}
if(flow.stage==='shop_delivery_confirm'){
if(input==='2'){ await shopCategoryMenu(); return true }
if(input!=='1'){ await reply('Escolha *1 Confirmar* ou *2 Cancelar*.'); return true }
const v=await buyMotorcycle(sender,flow.data.id)
clearQuickFlow(chat,sender)
await reply(`✅ *VEÍCULO COMPRADO!*\n🚲🏍️ ${v.name}\n💰 R$ ${fmt(v.price)}\n\nBike: *${prefix}ifoodbike* • Moto: *${prefix}ifood*`)
return true
}
if(flow.stage==='shop_item'){
const backOption=String(flow.data.backOption||((flow.data.items?.length||0)>=9?flow.data.items.length+1:9))
if(input===backOption){
await shopCategoryMenu()
return true
}
const index=Number(input)-1
const itemId=flow.data.items?.[index]
if(!itemId){
await reply('🛒 Escolha um item pelo número.')
return true
}
const shop=await getShop()
const item=shop.find(i=>i.id===itemId)
setQuickFlow(chat,sender,'shop_qty',{itemId,itemName:item?.name||itemId,price:Number(item?.price||0)},90000)
await reply(
`🛒 *${item?.name||itemId}*
1️⃣ 1 unidade
2️⃣ 2 unidades
3️⃣ 5 unidades
4️⃣ 10 unidades
5️⃣ Outra quantidade
0️⃣ Cancelar`
)
return true
}
if(flow.stage==='shop_qty'){
const qtyMap={1:1,2:2,3:5,4:10}
if(input==='5'){
setQuickFlow(chat,sender,'shop_qty_custom',flow.data,90000)
await reply('Digite apenas a quantidade desejada, de *1 a 99*.')
return true
}
const qty=qtyMap[input]
if(!qty){
await reply('Escolha de *1 a 5*.')
return true
}
const r=await buyItem(sender,flow.data.itemId,qty)
await progressDailyMission(sender,'shop')
clearQuickFlow(chat,sender)
await reply(`🛒 Compra concluída!\n📦 ${r.item.name} ×${r.qty}\n💸 R$ ${fmt(r.total)}`)
return true
}
if(flow.stage==='shop_qty_custom'){
const qty=parseInt(input,10)
if(!Number.isInteger(qty)||qty<1||qty>99){
await reply('Digite uma quantidade de *1 a 99*.')
return true
}
const r=await buyItem(sender,flow.data.itemId,qty)
await progressDailyMission(sender,'shop')
clearQuickFlow(chat,sender)
await reply(`🛒 Compra concluída!\n📦 ${r.item.name} ×${r.qty}\n💸 R$ ${fmt(r.total)}`)
return true
}
if(flow.stage==='trade_offer_item'){
const item=flow.data.items?.[Number(input)-1]
if(!item){ await reply('🤝 Escolha o item que você quer oferecer pelo número.'); return true }
const data={...flow.data,offerItemId:item.item_id,offerName:item.name,rarity:item.rarity,maxQty:Number(item.quantity||1)}
if(data.maxQty>1){
setQuickFlow(chat,sender,'trade_offer_qty',data,5*60*1000)
await reply(`🤝 *${item.name}*\n\n📦 Você possui: *${data.maxQty}*\nDigite a quantidade que quer oferecer.\n\n⚖️ Quem receber a proposta vai escolher qual item da mesma raridade dará em troca, na mesma quantidade.\n0️⃣ Cancelar`)
return true
}
try{
const t=await createItemTradeOffer(sender,data.targetJid,data.offerItemId,1)
clearQuickFlow(chat,sender)
await reply(`🤝 *PROPOSTA DE TROCA #${t.id}*\n\n📤 Você oferece: *${t.offer.name} ×1*\n🎨 Raridade: ${rarityLabel(t.rarity)}\n⏳ Expira em: *10 minutos*\n\nAgora a outra pessoa usa *!aceitartroca* e escolhe o que vai dar em troca.`,{mentions:[data.targetJid]})
}catch(err){ clearQuickFlow(chat,sender); await reply('❌ '+(err?.message||'Não foi possível criar a troca.')) }
return true
}
if(flow.stage==='trade_offer_qty'){
const qty=Number(input)
const maxQty=Number(flow.data.maxQty||1)
if(!Number.isInteger(qty)||qty<1||qty>maxQty){ await reply(`📦 Digite uma quantidade entre *1 e ${maxQty}*.`); return true }
try{
const t=await createItemTradeOffer(sender,flow.data.targetJid,flow.data.offerItemId,qty)
clearQuickFlow(chat,sender)
await reply(`🤝 *PROPOSTA DE TROCA #${t.id}*\n\n📤 Você oferece: *${t.offer.name} ×${t.quantity}*\n🎨 Raridade: ${rarityLabel(t.rarity)}\n⏳ Expira em: *10 minutos*\n\nAgora a outra pessoa usa *!aceitartroca* e escolhe o que vai dar em troca.`,{mentions:[flow.data.targetJid]})
}catch(err){ clearQuickFlow(chat,sender); await reply('❌ '+(err?.message||'Não foi possível criar a troca.')) }
return true
}
if(flow.stage==='trade_recipient_choose'){
const item=flow.data.items?.[Number(input)-1]
if(!item){
let out='🤝 *ESCOLHA O ITEM QUE VOCÊ VAI DAR*\n\n'
;(flow.data.items||[]).forEach((x,i)=>{out+=`*${i+1}.* ${rarityLabel(x.rarity)} — *${x.name}* ×${x.quantity}\n`})
out+='\n👉 Responda com um número válido.\n0️⃣ Cancelar'
await reply(out); return true
}
try{
const t=await acceptItemTradeOffer(sender,flow.data.tradeId,item.item_id)
clearQuickFlow(chat,sender)
await reply(`✅ *TROCA #${t.id} CONCLUÍDA!*\n\n📥 Você recebeu: *${t.offer.name} ×${t.quantity}*\n📤 Você entregou: *${t.request.name} ×${t.quantity}*\n🎨 Raridade: ${rarityLabel(t.rarity)}`,{mentions:[t.fromJid]})
}catch(err){ clearQuickFlow(chat,sender); await reply('❌ '+(err?.message||'Não foi possível concluir a troca.')) }
return true
}
if(flow.stage==='market_sell_select'){
if(input==='0'){
clearQuickFlow(chat,sender)
await reply('✅ Anúncio cancelado.')
return true
}
const item=flow.data.items?.[Number(input)-1]
if(!item){
await reply('🏪 Escolha um item pelo número.')
return true
}
const shopPrice=Number(item.price||0)
const sellUnit=Math.max(1,Number(item.sellUnit||0))
const suggestedUnit=shopPrice>0
? Math.max(sellUnit+1,Math.round(shopPrice*0.75))
: Math.max(1,Math.round(sellUnit*1.5))
const commonData={
itemId:item.item_id,
name:item.name,
maxQty:Number(item.quantity||1),
suggestedUnit
}
if(Number(item.quantity||1)>1){
setQuickFlow(chat,sender,'market_sell_quantity',commonData,5*60*1000)
await reply(`🏷️ *${item.name}*\n\n📦 Você possui: *${Number(item.quantity||0)}*\n\nDigite quantas unidades quer anunciar.\nEx.: *3*\n\n0️⃣ Cancelar`)
return true
}
const suggestedTotal=suggestedUnit
setQuickFlow(chat,sender,'market_sell_price',{...commonData,qty:1,suggestedTotal},5*60*1000)
await reply(`🏷️ *${item.name}* ×1\n\n💡 Preço sugerido: *R$ ${suggestedTotal.toLocaleString('pt-BR')}*\n\n1️⃣ Usar preço sugerido\n✍️ Ou digite outro valor total.\nEx.: *20000*\n\n0️⃣ Cancelar`)
return true
}
if(flow.stage==='market_sell_quantity'){
if(input==='0'){
clearQuickFlow(chat,sender)
await reply('✅ Anúncio cancelado.')
return true
}
const qty=Number(input)
const maxQty=Number(flow.data.maxQty||1)
if(!Number.isInteger(qty)||qty<1||qty>maxQty){
await reply(`📦 Digite uma quantidade de *1 a ${maxQty}*.`)
return true
}
const suggestedUnit=Math.max(1,Number(flow.data.suggestedUnit||1))
const suggestedTotal=classesOnlyRebootEnabled()?Math.min(V2_MARKET_MAX_PRICE,suggestedUnit*qty):suggestedUnit*qty
setQuickFlow(chat,sender,'market_sell_price',{...flow.data,qty,suggestedTotal},5*60*1000)
await reply(`🏷️ *${flow.data.name}* ×${qty}\n\n💡 Preço sugerido por unidade: *R$ ${suggestedUnit.toLocaleString('pt-BR')}*\n💰 Sugerido pelo lote: *R$ ${suggestedTotal.toLocaleString('pt-BR')}*\n\n1️⃣ Usar preço sugerido\n✍️ Ou digite outro valor *TOTAL* do anúncio.\nEx.: *20000*\n\n0️⃣ Cancelar`)
return true
}
if(flow.stage==='market_sell_price'){
if(input==='0'){
clearQuickFlow(chat,sender)
await reply('✅ Anúncio cancelado.')
return true
}
const qty=Math.max(1,Number(flow.data.qty||1))
const suggestedTotal=Math.max(1,Number(flow.data.suggestedTotal||1))
const price=input==='1'?suggestedTotal:parseAmount(rawInput)
if(!Number.isInteger(price)||price<1){
await reply('💰 Digite um valor válido maior que zero ou responda *1* para usar o sugerido.')
return true
}
if(classesOnlyRebootEnabled()&&price>V2_MARKET_MAX_PRICE){
await reply('💰 O limite por anúncio é R$ 5 milhões. Digite outro valor total.')
return true
}
try{
const x=await createMarketListing(sender,flow.data.itemId,qty,price)
clearQuickFlow(chat,sender)
const unitPrice=Math.round(Number(x.price)/qty)
await reply(`🏪 *ANÚNCIO CRIADO!*\n\n#${x.id} • *${flow.data.name}* ×${qty}\n💰 Valor total: *R$ ${Number(x.price).toLocaleString('pt-BR')}*${qty>1?`\n📦 Aproximadamente: *R$ ${unitPrice.toLocaleString('pt-BR')} por unidade*`:''}\n⏳ Expira em: *1 hora*\n\nQuem quiser comprar usa *!compraritem*.`)
}catch(err){
clearQuickFlow(chat,sender)
await reply('❌ '+(err?.message||'Não foi possível criar o anúncio.'))
}
return true
}
if(flow.stage==='market_cancel_select'){
if(input==='0'){
clearQuickFlow(chat,sender)
await reply('✅ Cancelamento fechado.')
return true
}
const listing=flow.data.items?.[Number(input)-1]
if(!listing){
await reply('↩️ Escolha um anúncio pelo número.')
return true
}
try{
const x=await cancelMarketListing(sender,listing.id)
clearQuickFlow(chat,sender)
await reply(`↩️ *ANÚNCIO CANCELADO!*\n\n#${x.id} • *${listing.name}* ×${listing.quantity}\n📦 Item devolvido ao inventário.`)
}catch(err){
clearQuickFlow(chat,sender)
await reply('❌ '+(err?.message||'Não foi possível cancelar o anúncio.'))
}
return true
}
if(flow.stage==='market_buy_select'){
const listing=flow.data.items?.[Number(input)-1]
if(!listing){
await reply('🛒 Escolha um anúncio pelo número.')
return true
}
setQuickFlow(chat,sender,'market_buy_confirm',{id:listing.id,name:listing.name,quantity:listing.quantity,price:listing.price,seller:listing.seller_name},90000)
await reply(`🛒 *CONFIRMAR COMPRA?*\n\n📦 *${listing.name}* ×${listing.quantity}\n👤 Vendedor: *${listing.seller_name||'Jogador'}*\n💰 Valor: *R$ ${Number(listing.price).toLocaleString('pt-BR')}*\n\n1️⃣ Sim\n2️⃣ Não`)
return true
}
if(flow.stage==='market_buy_confirm'){
if(input==='2'){
clearQuickFlow(chat,sender)
await reply('✅ Compra cancelada.')
return true
}
if(input!=='1'){
await reply('Escolha *1 Sim* ou *2 Não*.')
return true
}
try{
const x=await buyMarketListing(sender,flow.data.id)
clearQuickFlow(chat,sender)
await reply(`✅ *COMPRA CONCLUÍDA!*\n\n📦 ${x.name} ×${x.quantity}\n💰 R$ ${Number(flow.data.price||0).toLocaleString('pt-BR')}`)
}catch(err){
clearQuickFlow(chat,sender)
await reply('❌ '+(err?.message||'Não foi possível concluir a compra.'))
}
return true
}
if(flow.stage==='inventory_select'){
const item=flow.data.items?.[Number(input)-1]
if(!item){
await reply('🎒 Escolha um item pelo número.')
return true
}
if(['weapon','armor'].includes(item.category)){
setQuickFlow(chat,sender,'inventory_equip_confirm',{itemId:item.item_id,name:item.name},90000)
await reply(`⚙️ Equipar *${item.name}*?\n\n1️⃣ Sim\n2️⃣ Não`)
return true
}
if(item.category==='consumable'){
setQuickFlow(chat,sender,'inventory_use_confirm',{itemId:item.item_id,name:item.name},90000)
await reply(`🧪 Usar *${item.name}*?\n\n1️⃣ Sim\n2️⃣ Não`)
return true
}
if(BOX_IDS.includes(item.item_id)){
await boxQuantityMenu(item)
return true
}
clearQuickFlow(chat,sender)
await reply(`📦 *${item.name}* não possui ação direta no momento.`)
return true
}
if(flow.stage==='inventory_equip_confirm'){
if(input==='2'){
clearQuickFlow(chat,sender)
await reply('✅ Cancelado.')
return true
}
if(input!=='1'){
await reply('Escolha *1 Sim* ou *2 Não*.')
return true
}
const r=await equipItem(sender,flow.data.itemId)
clearQuickFlow(chat,sender)
await reply(`✅ *EQUIPADO!*\n${r.name} agora está ativo.`)
return true
}
if(flow.stage==='inventory_use_confirm'){
if(input==='2'){
clearQuickFlow(chat,sender)
await reply('✅ Cancelado.')
return true
}
if(input!=='1'){
await reply('Escolha *1 Sim* ou *2 Não*.')
return true
}
const itemId=flow.data.itemId
if(itemId===RAID_PET_VOUCHER_ID){
  await openRaidPetVoucherMenu(chat,sender,reply)
  return true
}
if(itemId==='energetico_pet'){
const r=await usePetEnergyItem(sender,itemId)
clearQuickFlow(chat,sender)
await reply(`⚡ *ENERGÉTICO PET USADO!*\n\n🐾 ${r.petName}\n🔋 Energia: *${r.before} → ${r.energy}/${r.max}*\n⚡ Recuperado: *+${r.recovered}*\n📦 Restam: *${r.remaining}*`)
return true
}
if(['pocao_pet_comum','pocao_pet_rara','pocao_pet_epica','pocao_pet_suprema','pocao_pet_full'].includes(itemId)){
const r=await usePetPotion(sender,itemId)
clearQuickFlow(chat,sender)
await reply(`🐾🧪 *${r.name} usada!*\n❤️ ${r.petName}: +${r.healed} HP\nHP atual: *${r.hp}/${r.maxHp}*\n📦 Restam: *${r.remaining}*`)
return true
}
const r=await usePotion(sender,itemId)
const heroAfterPotion=await getPlayableHeroCombatSheet(sender)
clearQuickFlow(chat,sender)
await reply(await potionReceiptForPlayer(sender,r,heroAfterPotion))
return true
}
if(flow.stage==='inventory_boxes_select'){
if(input==='9'){
await inventoryMenu()
return true
}
const box=flow.data.boxes?.[Number(input)-1]
if(!box){
await reply('🎁 Escolha uma caixa pelo número.')
return true
}
await boxQuantityMenu(box)
return true
}
if(flow.stage==='inventory_box_qty'){
if(input==='9'){
await inventoryMenu()
return true
}
const stock=Number(flow.data.stock||0)
const boxId=flow.data.boxId||'caixa_sorte'
if(input==='4'){
setQuickFlow(chat,sender,'inventory_box_all_confirm',{qty:stock,boxId,boxName:flow.data.boxName,requestKey:crypto.randomUUID()},90000)
await reply(
`⚠️ *ABRIR TODAS AS CAIXAS?*
Você vai abrir *${stock} ${flow.data.boxName||'caixa(s)'}* de uma vez.
1️⃣ Confirmar
2️⃣ Cancelar`
)
return true
}
if(input==='5'){
setQuickFlow(chat,sender,'inventory_box_custom',{stock,boxId,boxName:flow.data.boxName},90000)
await reply(`⌨️ Digite quantas caixas quer abrir.\nVocê possui *${stock}*.\n\n0️⃣ Sair`)
return true
}
const qtyMap={1:1,2:5,3:10}
const qty=qtyMap[input]
if(!qty){
await reply('🎁 Escolha *1, 2, 3, 4 ou 5*.')
return true
}
if(qty>stock){
await reply(`🎁 Você possui apenas *${stock}* caixa(s). Escolha outra quantidade.`)
return true
}
const r=await openLootBoxes(sender,boxId,qty)
clearQuickFlow(chat,sender)
await reply(luckyBoxSummary(r))
await beginLootDisposition(chat,sender,r,reply)
return true
}
if(flow.stage==='inventory_box_custom'){
const stock=Number(flow.data.stock||0)
const qty=parseInt(input,10)
if(!Number.isInteger(qty)||qty<1){
await reply('🎁 Digite uma quantidade válida maior que zero.')
return true
}
if(qty>stock){
await reply(`🎁 Você possui apenas *${stock}* caixa(s).`)
return true
}
const r=await openLootBoxes(sender,flow.data.boxId||'caixa_sorte',qty)
clearQuickFlow(chat,sender)
await reply(luckyBoxSummary(r))
await beginLootDisposition(chat,sender,r,reply)
return true
}
if(flow.stage==='inventory_box_all_confirm'){
if(input==='2'){
clearQuickFlow(chat,sender)
await reply('✅ Abertura cancelada.')
return true
}
if(input!=='1'){
await reply('Escolha *1 Confirmar* ou *2 Cancelar*.')
return true
}
const allRequestKey=flow.data.requestKey||createHash('sha256').update(JSON.stringify([chat,sender,flow.expiresAt,flow.data.boxId,flow.data.qty])).digest('hex')
const r=await openLootBoxes(sender,flow.data.boxId||'caixa_sorte',Number(flow.data.qty||0),{allRequestKey})
clearQuickFlow(chat,sender)
await reply(luckyBoxSummary(r))
await beginLootDisposition(chat,sender,r,reply)
return true
}
if(flow.stage==='nav_rpg'){
if(input==='1'){
const p=await getCombatProfile(sender)
clearQuickFlow(chat,sender)
await reply(
`⚔️ *STATUS RPG*
⭐ Nível: ${p.level}
❤️ HP: ${p.effective_hp}/${p.effective_max_hp}
⚔️ ATK: ${p.effective_atk}${Number(p.attack_pct_bonus||0)>0?'\n🔥 Selo de Potência Alpha: +5% ATK':''}
🛡️ DEF: ${p.effective_def}
🎯 CRIT: ${(Number(p.effective_crit||0)*100).toLocaleString('pt-BR',{maximumFractionDigits:1})}%
🗡️ ${p.weapon_name}
🥋 ${p.armor_name}`
)
return true
}
if(input==='2'){
const r=await dungeon(sender)
clearQuickFlow(chat,sender)
if(!r.ok) await reply(`⏳ Nova dungeon em ${duration(r.remaining)}.`)
else{
if(r.won) await creditDailyActivity(sender,'dungeon',1,null,reply)
if(r.won&&String(chat).endsWith('@g.us'))await progressGroupMission(chat,sender,'dungeon').catch(err=>console.warn('[GROUP MISSION DUNGEON]',err?.message||err))
if(r.won){
  await progressAlphaContract(sender,'dungeon').catch(err=>console.error('[Contratos] dungeon',err?.message||err))
  await recordAscensionVeteranActivity(db,sender,'dungeon')
    .catch(err=>console.error('[ASCENSAO] prova Dungeon',err?.message||err))
}
if(r.won) await reply(`🏆 Você venceu *${r.monster}*!\n💰 +R$ ${fmt(r.cash)}\n✨ +${r.exp} EXP\n❤️ HP: ${r.hp}/${r.maxHp}`)
else await reply(`💀 Você perdeu para *${r.monster}*.\n❤️ Recuperou para ${r.hp}/${r.maxHp} HP.`)
}
return true
}
if(input==='3'){
setQuickFlow(chat,sender,'battle_target',{},90000)
await reply('⚔️ Agora *marque a pessoa* que você quer desafiar.')
return true
}
if(input==='4'){
setQuickFlow(chat,sender,'rob_target',{},90000)
await reply('🥷 Agora *marque a pessoa* que você quer tentar roubar.')
return true
}
if(input==='5'){
const rows=await combatLeaderboard(10)
clearQuickFlow(chat,sender)
let text='⚔️ *RANKING RPG*\n\n'
rows.forEach((r,i)=>text+=`${i+1}. *${r.push_name || 'Jogador'}* — Nv.${r.level} | ${r.win}V/${r.loss}D\n`)
await reply(text.trim())
return true
}
if(input==='6'){
const active=await getRaidStatus(chat)
if(active && ['lobby','active'].includes(active.status) && Number(active.expiresAt||0)>Date.now()){
clearQuickFlow(chat,sender)
const players=Object.values(active.players||{})
let text=`⚔️ *RAID ${active.status==='lobby'?'AGUARDANDO':'EM ANDAMENTO'}*\n\n👹 *${active.name} — Lv.${active.level}*\n❤️ HP: *${Number(active.hp).toLocaleString('pt-BR')}/${Number(active.maxHp).toLocaleString('pt-BR')}*\n⚔️ ATK: *${active.atk}*\n🛡️ Resistência CRIT: *${critResistancePercent(raidBossCritResistance(active.level))} p.p.*\n👥 Jogadores: *${players.length}/5*`
if(active.status==='lobby') text+='\n\n✅ O host pode iniciar solo com *!go*.\n👥 Quem quiser participar usa *!entrar* antes do início.'
else text+='\n\nUse *!raid* para acompanhar o combate.'
await reply(text)
return true
}
const raids=getRaidCatalog()
setQuickFlow(chat,sender,'raid_select',{levels:raids.map(r=>r.level)},5*60*1000)
let text='⚔️ *RAIDS DO RPG*\n\n'
raids.forEach((r,i)=>{text+=`*${i+1}️⃣ Lv.${r.level} — ${r.name}*\n❤️ ${r.hp.toLocaleString('pt-BR')} HP • ⚔️ ${r.atk} ATK\n🛡️ Resistência CRIT: ${critResistancePercent(r.critResistance)} p.p.\n🧩 Drop: *${r.material?.name||'Material de Raid'}*\n🔑 Chave: R$ ${fmt(r.keyPrice)}\n\n`})
text+='👉 Responda apenas com o *número da Raid*.\n🔑 Chaves: *!loja → Chaves de Raid*\n0️⃣ Sair'
await reply(text)
return true
}
await reply('⚔️ Escolha de *1 a 6*.')
return true
}
if(flow.stage==='raid_select'){
const levels=flow.data?.levels||[]
const idx=Number(input)-1
const level=levels[idx]
if(!level){
await reply('⚔️ Escolha uma Raid de *1 a '+levels.length+'* ou *0* para sair.')
return true
}
try{
const r=await createRaid(chat,sender,msg.pushName||'Jogador',level)
await progressDailyMission(sender,'game')
clearQuickFlow(chat,sender)
await reply(`⚔️ *SALA DE RAID ABERTA!*\n\n👹 *${r.name} — Lv.${r.level}*\n❤️ HP: *${Number(r.maxHp||r.hp).toLocaleString('pt-BR')}*\n⚔️ ATK: *${r.atk}*\n🛡️ Resistência CRIT: *${critResistancePercent(raidBossCritResistance(r.level))} p.p.*\n👥 Participantes: *1/5*\n\n✅ Você já pode iniciar *solo* com *!go*.\n👥 Se quiser, outros jogadores ainda podem entrar antes de começar.\n🚀 Quando estiver pronto, use *!go*.`)
}catch(err){
await reply('❌ '+(err?.message||'Não foi possível abrir essa Raid.'))
}
return true
}
if(flow.stage==='battle_target'){
const targetMention=mentionsOf(msg)[0]
if(classesOnlyRebootEnabled()&&input==='alpha'){await showAlphaArenaMenu(chat,sender,reply);return true}
if(!targetMention){
await reply('⚔️ Marque uma pessoa usando @ ou digite alpha para enfrentar a Arena.')
return true
}
if(arenaOwnMention(sock,targetMention)){await showAlphaArenaMenu(chat,sender,reply);return true}
const targetIdentity=await resolvePlayerIdentity(sock,chat,targetMention,msg)
if(arenaOwnMention(sock,targetIdentity.jid,targetIdentity.aliases)){await showAlphaArenaMenu(chat,sender,reply);return true}
const target=targetIdentity.jid
if(!target?.endsWith('@s.whatsapp.net')){
await reply('⚠️ Não consegui identificar essa pessoa. Peça para ela enviar qualquer comando e tente novamente.')
return true
}
await consolidateUserIdentity(target,targetIdentity.aliases)
const r=await battle(sender,target)
if(!r.ok){
clearQuickFlow(chat,sender)
await reply(`⏳ Você poderá batalhar novamente em ${duration(r.remaining)}.`)
return true
}
await notifyDailyActivity(r.mission,reply)
if(String(chat).endsWith('@g.us')) await progressGroupMission(chat,sender,'battle')
clearQuickFlow(chat,sender)
await reply((classesOnlyRebootEnabled()?formatCompactPvpBattleReport(r):formatPvpBattleReport(r)),{mentions:[targetMention]})
return true
}
if(flow.stage==='rob_target'){
const targetMention=mentionsOf(msg)[0]
if(!targetMention){
await reply('🥷 Marque uma pessoa usando @.')
return true
}
const targetIdentity=await resolvePlayerIdentity(sock,chat,targetMention,msg)
const target=targetIdentity.jid
if(!target?.endsWith('@s.whatsapp.net')){
await reply('⚠️ Não consegui identificar essa pessoa. Peça para ela enviar qualquer comando e tente novamente.')
return true
}
await consolidateUserIdentity(target,targetIdentity.aliases)
const r=await robPlayer(sender,target)
clearQuickFlow(chat,sender)
if(!r.ok) await reply(`⏳ Tente roubar novamente em ${duration(r.remaining)}.`)
else if(r.success){
await progressAlphaContract(sender,'robbery').catch(err=>console.error('[Contratos] roubo',err?.message||err))
await reply(`🥷 Roubo bem-sucedido! Você levou *R$ ${fmt(r.amount)}*.`,{mentions:[targetMention]})
}
else {
await reply(`🚔 Você falhou e pagou multa de *R$ ${fmt(r.fine)}*.`,{mentions:[targetMention]})
}
return true
}
if(flow.stage==='ascension_final_select'){
  try{
    const outcome=await chooseAscensionTerritoryAction(db,sender,Number(input))
    clearQuickFlow(chat,sender)
    await reply('🏙️ *AÇÃO REGISTRADA!*\n\n'+
      (outcome.team==='veteranos'?'👑 Veteranos':'🌱 Ascendentes')+
      ' • Fase '+(outcome.phase+1)+'/3\n'+
      ['⚔️ Ataque','🥷 Infiltração','🛡️ Defesa'][outcome.action-1]+
      '\n⭐ Pontos conquistados: *'+outcome.points+'*\n\n'+
      '📋 Use *!progressao* → *8* para conferir a disputa e participar da próxima fase.')
  }catch(err){
    clearQuickFlow(chat,sender)
    await reply('⚠️ '+(err?.message||'Não foi possível participar da disputa.'))
  }
  return true
}
if(flow.stage==='nav_progress'){
if(input==='8'){
  const status=await ascensionStatusText(db,sender)
  if(ascensionTerritoryOpen()) setQuickFlow(chat,sender,'ascension_final_select',{},90000)
  else clearQuickFlow(chat,sender)
  await reply(status)
  return true
}
if(input==='1'){
const r=await getDailyMissions(sender)
clearQuickFlow(chat,sender)
await reply(dailyMissionsText(r,prefix))
return true
}
if(input==='2'){
const r=await claimDailyMissions(sender)
clearQuickFlow(chat,sender)
if(!r.claimed&&!r.drops?.length)await reply('📋 Nenhuma missão concluída para resgatar.')
else await reply('🎁 *MISSÕES RESGATADAS!*\n✅ Missões: '+r.claimed+
'\n💰 R$ '+fmt(r.cash)+' • ✨ +'+Number(r.exp||0)+' EXP'+
'\n🐾 EXP de pet: +'+Number(r.petXp||0)+'\n🎁 Caixas: '+Number(r.boxes||0)+
(r.drops?.length?'\n🏆 '+r.drops.join(' • '):''))
return true
}
if(input==='3'){
setQuickFlow(chat,sender,'house_select',{},90000)
await reply(homeCatalogText(HOUSES,'🏠 *ESCOLHA UM IMÓVEL*'))
return true
}
if(input==='4'){
setQuickFlow(chat,sender,'car_select',{},90000)
let text=await carCatalogText(sender,'🚗 *ESCOLHA UM CARRO*')
text+='\n0️⃣ Cancelar'
await reply(text)
return true
}
if(input==='5'){
const p=await getPatrimony(sender)
clearQuickFlow(chat,sender)
await reply(`💎 *SEU PATRIMÔNIO*\n\n🪙 Carteira: R$ ${fmt(p.cash)}\n🏦 Banco: R$ ${fmt(p.bank)}\n🎒 Itens: R$ ${fmt(p.inventory_value)}\n🏠 Imóvel: R$ ${fmt(p.home_value)}\n🚗 Veículos: R$ ${fmt(p.cars_value)}\n\n💰 *Total: R$ ${fmt(p.total)}*`)
return true
}
if(input==='6'){
const rows=await patrimonyLeaderboard(10)
clearQuickFlow(chat,sender)
let text='💎 *RANKING DE PATRIMÔNIO*\n\n'
rows.forEach((r,i)=>text+=`${i+1}. *${r.push_name||'Jogador'}* — R$ ${fmt(r.total)}\n`)
await reply(text.trim())
return true
}
if(input==='7'){
clearQuickFlow(chat,sender)
await reply(await alphaContractBoardMessage(sender))
return true
}
await reply('📋 Escolha uma opção de *1 a 7*.')
return true
}
if(flow.stage==='sleep_select'){
const selected={'1':1,'2':4,'3':8}[input]
if(!selected){
await reply('😴 Escolha *1* (1 hora), *2* (4 horas), *3* (8 horas) ou *0* para cancelar.')
return true
}
const result=await startPlayerSleep(sender,selected)
clearQuickFlow(chat,sender)
if(result.woke){
await reply('☀️ *VOCÊ ACORDOU!*\n\n✨ +'+fmt(result.xp_reward)+' XP.\nUse *!dormir* novamente para escolher outro período.')
}else if(!result.started){
await reply('😴 Você já está dormindo em *'+result.place+'*.\n⏳ Faltam *'+duration(result.remaining)+'*.')
}else{
await reply(sleepStartedMessage(result))
}
return true
}
if(flow.stage==='home_menu'){
if(input==='0'){
clearQuickFlow(chat,sender)
await reply('🏠 Menu da casa fechado.')
return true
}
if(!['1','2','3'].includes(input)){
await reply('🏠 Escolha *1 Treinar*, *2 Descansar pets*, *3 Dormir* ou *0 Sair*.')
return true
}
clearQuickFlow(chat,sender)
if(input==='1'){
const result=await trainAtHome(sender)
if(!result.ok){
if(result.maxLevel) await reply('🏆 Você já está no nível máximo. O treino foi preservado.')
else await reply('⏳ *TREINO INDISPONÍVEL*\n\nAguarde *'+duration(result.remaining)+'* para treinar novamente em casa.')
}else{
await reply('⚔️ *TREINO EM CASA CONCLUÍDO!*\n\n🏡 '+result.house.name+'\n✨ +'+fmt(result.exp)+' XP ('+fmt(result.baseExp)+' fixos + '+fmt(result.bonusExp)+' pelo nível)\n⭐ Nível: '+result.level+'\n⏱️ Próximo treino em 24 horas.')
}
return true
}
if(input==='2'){
const result=await restTeamPetsAtHome(sender)
if(!result.ok){
if(result.full){
await reply('🐾 *DESCANSO NÃO NECESSÁRIO*\n\n'+
(result.skipped||[]).map(p=>'• '+p.name+': '+p.reason).join('\n')+
'\n✅ A tentativa não gastou seu descanso diário.')
}else{
await reply('⏳ *DESCANSO INDISPONÍVEL*\n\nAguarde *'+duration(result.remaining)+'* para descansar os pets novamente.')
}
}else{
const lines=result.restored.map(p=>'🐾 *'+p.name+'*'+(p.reserve?' (reserva)':'')+' — ❤️ +'+p.gainedHp+' HP • ⚡ +'+p.gainedEnergy+' energia').join('\n')
const absent=result.skipped.length?'\n\n'+result.skipped.map(p=>'↪️ '+p.name+': '+p.reason).join('\n'):''
await reply('🐾 *PETS DESCANSADOS!*\n\n🏡 '+result.house.name+' — Recuperação '+result.house.petRestPercent+'%\n'+lines+absent+'\n\n⏱️ Próximo descanso em 24 horas.')
}
return true
}
const options=await getSleepOptions(sender)
setQuickFlow(chat,sender,'sleep_select',{},90000)
await reply(sleepOptionMessage(options))
return true
}
if(flow.stage==='house_select'){
const item=HOUSES[Number(input)-1]
if(!item){
await reply('🏠 Escolha um imóvel pelo número.')
return true
}
const current=await getHome(sender)
const tradeIn=current?Math.floor(current.price*.60):0
const cost=Math.max(0,item.price-tradeIn)
setQuickFlow(chat,sender,'house_confirm',{id:item.id,name:item.name,cost,tradeIn,current:current?.name||null},90000)
await reply(
`🏠 *CONFIRMAR COMPRA*
Imóvel: *${item.name}*
Valor: R$ ${fmt(item.price)}
${current?`Entrada da ${current.name}: R$ ${fmt(tradeIn)}\n`:''}💸 A pagar: *R$ ${fmt(cost)}*
${homeBenefitsText(item)}
1️⃣ Confirmar
2️⃣ Cancelar`
)
return true
}
if(flow.stage==='house_confirm'){
if(input==='2'){
clearQuickFlow(chat,sender)
await reply('✅ Compra cancelada.')
return true
}
if(input!=='1'){
await reply('Escolha *1 Confirmar* ou *2 Cancelar*.')
return true
}
const r=await buyHouse(sender,flow.data.id)
clearQuickFlow(chat,sender)
await reply(`🏠 *NOVA CASA!*\n🏡 ${r.house.name}\n💸 Pago: R$ ${fmt(r.cost)}`)
return true
}
if(flow.stage==='car_select'){
const item=CARS[Number(input)-1]
if(!item){
await reply('🚗 Escolha um carro pelo número.')
return true
}
setQuickFlow(chat,sender,'car_confirm',{id:item.id,name:item.name,price:item.price},90000)
await reply(
(await carCatalogText(sender,'🚗 *CONFIRMAR COMPRA*',item))+'\n1️⃣ Confirmar\n2️⃣ Cancelar'
)
return true
}
if(flow.stage==='car_confirm'){
if(input==='2'){
clearQuickFlow(chat,sender)
await reply('✅ Compra cancelada.')
return true
}
if(input!=='1'){
await reply('Escolha *1 Confirmar* ou *2 Cancelar*.')
return true
}
const c=await buyCar(sender,flow.data.id)
clearQuickFlow(chat,sender)
await reply(`🚗 *CARRO COMPRADO!*\n🔑 ${c.name}\n💰 R$ ${fmt(c.price)}`)
return true
}
if(flow.stage==='clan_menu'){
const clan=await getClanForUser(sender)
if(!clan){
if(input==='1'){
setQuickFlow(chat,sender,'clan_create_name',{},90000)
await reply('🏴 Digite agora o *nome do clã* que deseja criar.\n💰 Custo: R$ 10.000')
return true
}
if(input==='2'){
const r=await acceptClanInvite(sender,senderIdentity.aliases)
clearQuickFlow(chat,sender)
await reply(`🏴 Você entrou no clã *${r.name}*!`)
return true
}
if(input==='3'){
const rows=await listClans(10)
clearQuickFlow(chat,sender)
let text='🏴 *RANKING DE CLÃS*\n\n'
rows.forEach((c,i)=>text+=`${i+1}. *${c.name}* — Nv.${c.level} | ${c.members} membros\n`)
await reply(text.trim())
return true
}
if(input==='4'){
const [clans,donors]=await Promise.all([listClans(10),listClanDonors({limit:10})])
clearQuickFlow(chat,sender)
await reply(formatClanDonationOverview(clans,donors))
return true
}
await reply('🏴 Escolha *1, 2, 3 ou 4*.')
return true
}
const leader=clan.role==='leader'
if(input==='1'){
clearQuickFlow(chat,sender)
await reply(`🏴 *CLÃ ${clan.name}*\n⭐ Nível: ${clan.level}\n👥 Membros: ${clan.members}\n💰 Cofre: R$ ${fmt(clan.treasury)}\n👑 Cargo: ${leader?'Líder':'Membro'}`)
return true
}
if(input==='2'){
setQuickFlow(chat,sender,'clan_donate',{},90000)
await reply(
`💰 *QUANTO DOAR AO CLÃ?*
1️⃣ R$ 100
2️⃣ R$ 1.000
3️⃣ R$ 5.000
4️⃣ R$ 10.000
5️⃣ Outro valor
0️⃣ Cancelar`
)
return true
}
if(input==='3'){
setQuickFlow(chat,sender,'clan_invite_target',{},90000)
await reply('🏴 Agora *marque a pessoa* que deseja convidar.')
return true
}
if(input==='4'){
const rows=await listClans(10)
clearQuickFlow(chat,sender)
let text='🏴 *RANKING DE CLÃS*\n\n'
rows.forEach((c,i)=>text+=`${i+1}. *${c.name}* — Nv.${c.level} | ${c.members} membros\n`)
await reply(text.trim())
return true
}
if((leader && input==='8') || (!leader && input==='6')){
const rows=await listClanDonors({clanId:clan.id,limit:10})
clearQuickFlow(chat,sender)
await reply(formatOwnClanDonations(clan,rows))
return true
}
if(leader && input==='5'){
setQuickFlow(chat,sender,'clan_transfer_target',{},90000)
await reply('👑 Marque o membro que receberá a liderança.')
return true
}
if(leader && input==='6'){
setQuickFlow(chat,sender,'clan_kick_target',{},90000)
await reply('🚪 Marque o membro que deseja expulsar.')
return true
}
if((leader && input==='7') || (!leader && input==='5')){
const dissolve=leader&&Number(clan.members)===1
setQuickFlow(chat,sender,'clan_leave_confirm',{confirmedClanId:dissolve?String(clan.id):null},90000)
await reply(dissolve?'⚠️ Excluir o clã é irreversível e custa R$ 10.000.000 da sua carteira.\n\n1️⃣ Confirmar exclusão e pagamento\n2️⃣ Cancelar':'🏴 Tem certeza que deseja sair do clã?\n\n1️⃣ Sim\n2️⃣ Não')
return true
}
await reply('🏴 Escolha uma das opções exibidas.')
return true
}
if(flow.stage==='clan_create_name'){
const name=String(body||'').trim()
if(name.length<3){
await reply('O nome precisa ter pelo menos 3 caracteres.')
return true
}
const c=await createClan(sender,name)
clearQuickFlow(chat,sender)
await reply(`🏴 Clã *${c.name}* criado!\n👑 Você é o líder.\n💰 Custo: R$ 10.000`)
return true
}
if(flow.stage==='clan_donate'){
const values={1:100,2:1000,3:5000,4:10000}
if(input==='5'){
setQuickFlow(chat,sender,'clan_donate_custom',{},90000)
await reply('Digite apenas o valor da doação.')
return true
}
const amount=values[input]
if(!amount){
await reply('Escolha de *1 a 5*.')
return true
}
const r=await donateClan(sender,amount)
clearQuickFlow(chat,sender)
await reply(`🏴 Doação realizada: R$ ${fmt(r.amount)}\n🏦 Cofre: R$ ${fmt(r.treasury)}\n⭐ Nível: ${r.level}`)
return true
}
if(flow.stage==='clan_donate_custom'){
const amount=parseAmount(input)
if(amount<100){
await reply('Doação mínima: R$ 100.')
return true
}
const r=await donateClan(sender,amount)
clearQuickFlow(chat,sender)
await reply(`🏴 Doação realizada: R$ ${fmt(r.amount)}\n🏦 Cofre: R$ ${fmt(r.treasury)}`)
return true
}
if(flow.stage==='clan_invite_target'){
const target=mentionsOf(msg)[0]
if(!target){
await reply('🏴 Marque alguém usando @.')
return true
}
const resolvedTarget=await resolveClanInviteTarget(sock,chat,target,msg)
const r=await inviteToClan(sender,resolvedTarget)
clearQuickFlow(chat,sender)
await reply(`🏴 Convite enviado para entrar no clã *${r.clan.name}*.`,{mentions:[target]})
return true
}
if(flow.stage==='clan_transfer_target'){
const target=mentionsOf(msg)[0]
if(!target){
await reply('👑 Marque um membro usando @.')
return true
}
const r=await transferClanLeadership(sender,target)
clearQuickFlow(chat,sender)
await reply(`👑 Liderança do clã *${r.name}* transferida.`,{mentions:[target]})
return true
}
if(flow.stage==='clan_kick_target'){
const target=mentionsOf(msg)[0]
if(!target){
await reply('🚪 Marque um membro usando @.')
return true
}
const r=await kickClanMember(sender,target)
clearQuickFlow(chat,sender)
await reply(`🚪 Membro removido do clã *${r.name}*.`,{mentions:[target]})
return true
}
if(flow.stage==='clan_leave_confirm'){
if(input==='2'){
clearQuickFlow(chat,sender)
await reply('✅ Cancelado.')
return true
}
if(input!=='1'){
await reply('Escolha *1 Sim* ou *2 Não*.')
return true
}
const r=await leaveClan(sender,{confirmedClanId:flow.data?.confirmedClanId??null})
clearQuickFlow(chat,sender)
await reply(r.dissolved?`🏴 O clã *${r.name}* foi encerrado. Taxa paga: R$ ${fmt(r.fee)}.`:`🏴 Você saiu do clã *${r.name}*.`)
return true
}
if(flow.stage==='group_config'){
if(!chat.endsWith('@g.us')){
clearQuickFlow(chat,sender)
await reply('💚 Esta configuração só existe dentro de grupos.')
return true
}
if(!(await senderIsGroupAdmin(chat,sender))){
clearQuickFlow(chat,sender)
await reply('🔒 Apenas administradores deste grupo podem alterar estas configurações.')
return true
}
if(input==='9'){
setQuickFlow(chat,sender,'nav_group',{},90000)
await reply(
`💚 *GRUPO / ASSINATURA*
1️⃣ Status do grupo
2️⃣ Assinar / renovar
3️⃣ Termos
4️⃣ ⚙️ Configurações do grupo
0️⃣ Sair`
)
return true
}
const map={
'1':['economy_enabled','Economia'],
'2':['rpg_enabled','RPG'],
'3':['games_enabled','Minigames'],
'4':['progression_enabled','Progressão'],
'5':['welcome_enabled','Boas-vindas'],
'6':['antilink_enabled','Anti-link'],
'7':['antibadword_enabled','Anti-palavrão'],
'8':['antidelete_enabled','Anti-delete'],
'9':['antiflood_enabled','Antiflood']
}
const selected=map[input]
if(!selected){
await reply('⚙️ Escolha de *1 a 9* ou *0* para sair.')
return true
}
const [key,label]=selected
const current=await getGroupSettings(chat)
const next=!(current?.[key]!==false)
setQuickFlow(chat,sender,'group_config_confirm',{key,label,next},90000)
await reply(
`⚙️ *${label.toUpperCase()}*
Estado atual: *${current?.[key]!==false?'ATIVADO ✅':'DESATIVADO ❌'}*
Deseja *${next?'ATIVAR':'DESATIVAR'}* este módulo?
1️⃣ Confirmar
2️⃣ Cancelar
9️⃣ Voltar`
)
return true
}
if(flow.stage==='group_config_confirm'){
if(!chat.endsWith('@g.us')){
clearQuickFlow(chat,sender)
return true
}
if(!(await senderIsGroupAdmin(chat,sender))){
clearQuickFlow(chat,sender)
await reply('🔒 Apenas administradores deste grupo podem alterar estas configurações.')
return true
}
if(input==='9' || input==='2'){
const st=await getGroupSettings(chat)
setQuickFlow(chat,sender,'group_config',{},5*60*1000)
await reply(
`⚙️ *CONFIGURAÇÕES DO GRUPO*
1️⃣ Economia: *${st.economy_enabled?'ON ✅':'OFF ❌'}*
2️⃣ RPG: *${st.rpg_enabled?'ON ✅':'OFF ❌'}*
3️⃣ Minigames: *${st.games_enabled?'ON ✅':'OFF ❌'}*
4️⃣ Progressão: *${st.progression_enabled?'ON ✅':'OFF ❌'}*
5️⃣ Boas-vindas: *${st.welcome_enabled?'ON ✅':'OFF ❌'}*
6️⃣ Anti-link: *${st.antilink_enabled?'ON ✅':'OFF ❌'}*
7️⃣ Anti-palavrão: *${st.antibadword_enabled?'ON ✅':'OFF ❌'}*
8️⃣ Anti-delete: *${st.antidelete_enabled?'ON ✅':'OFF ❌'}*
9️⃣ Antiflood: *${st.antiflood_enabled?'ON ✅':'OFF ❌'}*
0️⃣ Sair`
)
return true
}
if(input!=='1'){
await reply('Escolha *1 Confirmar*, *2 Cancelar* ou *9 Voltar*.')
return true
}
const {key,label,next}=flow.data
const st=['welcome_enabled','antilink_enabled','antibadword_enabled','antidelete_enabled','antiflood_enabled'].includes(key) ? await setCommunitySetting(chat,key,next,sender) : await setGroupSetting(chat,key,next,sender)
setQuickFlow(chat,sender,'group_config',{},5*60*1000)
await reply(
`✅ *${label}* foi ${next?'ativado':'desativado'} neste grupo.
1️⃣ Economia: *${st.economy_enabled?'ON ✅':'OFF ❌'}*
2️⃣ RPG: *${st.rpg_enabled?'ON ✅':'OFF ❌'}*
3️⃣ Minigames: *${st.games_enabled?'ON ✅':'OFF ❌'}*
4️⃣ Progressão: *${st.progression_enabled?'ON ✅':'OFF ❌'}*
5️⃣ Boas-vindas: *${st.welcome_enabled?'ON ✅':'OFF ❌'}*
6️⃣ Anti-link: *${st.antilink_enabled?'ON ✅':'OFF ❌'}*
7️⃣ Anti-palavrão: *${st.antibadword_enabled?'ON ✅':'OFF ❌'}*
8️⃣ Anti-delete: *${st.antidelete_enabled?'ON ✅':'OFF ❌'}*
9️⃣ Antiflood: *${st.antiflood_enabled?'ON ✅':'OFF ❌'}*
9️⃣ Voltar
0️⃣ Sair`
)
return true
}
if(flow.stage==='nav_group'){
if(input==='1'){
if(!chat.endsWith('@g.us')){
clearQuickFlow(chat,sender)
await reply('💚 Esse status existe apenas dentro de grupos.')
return true
}
const lic=await getGroupLicense(chat)
clearQuickFlow(chat,sender)
await reply(groupLicenseStatusText(lic))
return true
}
if(input==='2'){
if(!chat.endsWith('@g.us')){
clearQuickFlow(chat,sender)
await reply('Use a assinatura dentro do grupo que deseja ativar.')
return true
}
const r=await createSubscriptionOrder(chat,sender)
const link=await getPaymentLink()
clearQuickFlow(chat,sender)
await reply(`💚 *ASSINATURA ALPHA BOT*\n💰 R$ ${Number(r.order.amount).toLocaleString('pt-BR',{minimumFractionDigits:2})}\n🧾 Pedido: *${r.order.code}*\n\n💳 ${link}`)
return true
}
if(input==='3'){
const price=await getLaunchPrice()
clearQuickFlow(chat,sender)
await reply(`📄 *TERMOS RESUMIDOS*\n\nPreço atual: R$ ${Number(price).toLocaleString('pt-BR',{minimumFractionDigits:2})} / 30 dias.\nO Alpha Bot utiliza integração não oficial com o WhatsApp e pode sofrer desconexões ou limitações da plataforma.`)
return true
}
if(input==='4'){
if(!chat.endsWith('@g.us')){
clearQuickFlow(chat,sender)
await reply('⚙️ Use esta opção dentro do grupo que deseja configurar.')
return true
}
if(!(await senderIsGroupAdmin(chat,sender))){
clearQuickFlow(chat,sender)
await reply('🔒 Apenas administradores deste grupo podem abrir as configurações.')
return true
}
const lic=await getGroupLicense(chat)
if(!lic || !groupLicenseIsActive(lic)){
clearQuickFlow(chat,sender)
await reply('🔒 As configurações ficam disponíveis quando o Alpha Bot está ativo neste grupo.')
return true
}
const st=await getGroupSettings(chat)
setQuickFlow(chat,sender,'group_config',{},5*60*1000)
await reply(
`⚙️ *CONFIGURAÇÕES DO GRUPO*
1️⃣ Economia: *${st.economy_enabled?'ON ✅':'OFF ❌'}*
2️⃣ RPG: *${st.rpg_enabled?'ON ✅':'OFF ❌'}*
3️⃣ Minigames: *${st.games_enabled?'ON ✅':'OFF ❌'}*
4️⃣ Progressão: *${st.progression_enabled?'ON ✅':'OFF ❌'}*
5️⃣ Boas-vindas: *${st.welcome_enabled?'ON ✅':'OFF ❌'}*
6️⃣ Anti-link: *${st.antilink_enabled?'ON ✅':'OFF ❌'}*
7️⃣ Anti-palavrão: *${st.antibadword_enabled?'ON ✅':'OFF ❌'}*
8️⃣ Anti-delete: *${st.antidelete_enabled?'ON ✅':'OFF ❌'}*
9️⃣ Antiflood: *${st.antiflood_enabled?'ON ✅':'OFF ❌'}*
9️⃣ Voltar
0️⃣ Sair`
)
return true
}
await reply('💚 Escolha *1, 2, 3 ou 4*.')
return true
}
clearQuickFlow(chat,sender)
return false
}
if(!hasPairedAuth() && !pairingNumber){
console.error('[WhatsApp] sessão sem login e PAIRING_NUMBER não configurado. Defina o novo número no Render e use um SESSION_ID novo.')
}
if(pairingNumber && !hasPairedAuth()){
setTimeout(async()=>{
try{
const raw=await sock.requestPairingCode(pairingNumber)
const code=raw?.match(/.{1,4}/g)?.join('-') || raw
console.log('\n====================================')
console.log('CÓDIGO DE PAREAMENTO WHATSAPP:',code)
console.log('Número:',pairingNumber)
console.log('====================================\n')
}catch(err){console.error('[WhatsApp] falha ao gerar pairing code',err)}
},3000)
}
// Entrega o kit automaticamente; anuncia no grupo apenas depois do crédito confirmado.
const bolsaFamiliaAlphaAuto=createBolsaFamiliaAlphaAutoRunner({
  claim:claimBolsaFamiliaAlpha,
  candidates:activeBolsaFamiliaAlphaCandidates,
  sendGroup:(chat,text,mentions)=>sock.sendMessage(chat,{text,mentions}),
  isConnected:()=>trevoHealth.whatsapp==='open'&&classesOnlyRebootEnabled(),
  logError:(stage,error)=>console.warn('[Bolsa Família Auto]',stage,String(error?.message||error).slice(0,160))
})
let bolsaFamiliaAlphaAutoTimer=null
sock.ev.on('connection.update',({connection,lastDisconnect})=>{
if(connection==='connecting') setWhatsAppHealth('connecting')
if(connection==='open'){
privateQrState.value=null
privateQrState.updatedAt=0
if(reconnectTimer){ clearTimeout(reconnectTimer); reconnectTimer=null }
reconnecting=false
reconnectAttempts=0
setWhatsAppHealth('open')
// Consolidar registered somente depois do handshake aceito pelo WhatsApp.
if(hasPairedAuth()){
  trevoHealth.authRegistered=true
  if(state.creds.registered!==true){
    state.creds.registered=true
    void saveCreds().catch(err=>console.error('[WhatsApp] falha ao consolidar vínculo',err?.code||'persist_failed'))
  }
}
offlineRecovery.onOpen()
if(trevoHealth.authRegistered)console.log('[WhatsApp] ALPHA BOT CONECTADO E AUTENTICADO')
else console.warn('[WhatsApp] socket aberto, mas pareamento pendente: sem autenticação válida')
// Targeted recovery for the verified temporary Owner's private Signal session.
if(tempSelfAdminMode()&&trevoHealth.authRegistered&&!tempOwnerDmRepairStarted){
 tempOwnerDmRepairStarted=true
 void (async()=>{
  const phone=String(process.env.ALPHA_TEMP_OWNER_JID||'').trim()
  if(!/^\d{10,15}@s\.whatsapp\.net$/.test(phone))return
  const marker='temp_owner_dm_repair_20261225_v1'
  const r=await db.query(`SELECT l.lid_jid FROM verified_whatsapp_lid_links l
    JOIN users u ON u.jid=l.phone_jid
    WHERE current_database()='alpha_reboot_temp_20261225' AND l.phone_jid=$1 AND NOT u.banned
    AND NOT EXISTS(SELECT 1 FROM trevo_settings WHERE key=$2)`,[phone,marker])
  if(r.rows.length!==1||!canonicalLid(r.rows[0].lid_jid))return
  const lid=canonicalLid(r.rows[0].lid_jid)
  if(typeof sock.assertSessions!=='function')throw Error('session assertion unavailable')
  let selected=null
  for(const target of [lid,phone]){
   try{
    await sock.assertSessions([target],true)
    const sent=await sock.sendMessage(target,{text:'🔧 Alpha Bot: sessão privada renovada. Envie !perfil novamente.'})
    if(sent?.key?.id){selected=target;break}
   }catch(err){
    console.warn('[WhatsApp DM Repair] sessão individual não renovada',target===lid?'lid':'phone',err?.data===400?'bad-request':err?.code||'transport-error')
   }
  }
  if(!selected)throw Error('private session refresh failed')
  await db.query("INSERT INTO trevo_settings(key,value,updated_at) VALUES($1,'true'::jsonb,EXTRACT(EPOCH FROM NOW())::bigint) ON CONFLICT(key) DO NOTHING",[marker])
  console.info('[WhatsApp DM Repair] renovação individual enviada',selected===lid?'lid':'phone')
 })().catch(()=>console.warn('[WhatsApp DM Repair] tentativa individual pendente; grupo preservado'))
}
if(tempSelfAdminMode()&&trevoHealth.authRegistered)void (async()=>{
 const s=(await db.query("SELECT state FROM trevo_games WHERE current_database()='alpha_reboot_temp_20261225' AND chat_jid='__alpha_global_boss_event__' AND game_type='boss_event'")).rows[0]?.state
 if(tempBossAvailable(s,s?.originChat))await sendScheduledGroupNotice(s.originChat,TEMP_BOSS_ID+':start',tempBossNotice())
})().catch(err=>console.error('[Boss temporário] aviso',err?.message||err))
if(classesOnlyRebootEnabled()){
  clearInterval(bolsaFamiliaAlphaAutoTimer)
  bolsaFamiliaAlphaAutoTimer=setInterval(()=>{void bolsaFamiliaAlphaAuto.scan()},5*60*1000)
  bolsaFamiliaAlphaAutoTimer.unref?.()
  setTimeout(()=>{void bolsaFamiliaAlphaAuto.scan()},15*1000).unref?.()
}
// Vincula automaticamente o grupo de nome EXATO "Alpha Bot" ao JID real.
// Nao supoe qual grupo e o certo a partir de IDs antigos ou nomes digitados.
void (async()=>{
if(await getSupportBlockedGroupJid())return
const licenses=await listGroupLicenses(100)
const matches=[]
for(const license of licenses){
const id=String(license?.chat_jid||'')
if(!id.endsWith('@g.us'))continue
const meta=await sock.groupMetadata(id).catch(()=>null)
if(isAlphaBotGroupSubject(meta?.subject))matches.push(id)
}
if(matches.length===1){
await registerSupportBlockedGroupJid(matches[0])
console.info('[suporte] grupo Alpha Bot identificado; restricao por JID pronta')
}else{
console.info('[suporte] nao foi possivel vincular grupo automaticamente; candidatos:',matches.length)
}
})().catch(err=>console.warn('[suporte] verificacao de grupo no login falhou',err?.message||err))
void refreshOwnerEventTimers().catch(err=>console.error('[Eventos Owner] inicialização',err?.message||err))
if(neonEcoMode)void flushRaidFinalNotices().catch(err=>console.warn('[Neon Eco] aviso final',err?.message||err))
// A Raid dos Sete Pecados substitui o antigo Boss temporário de fragmentos.
// O spawn do Boss de farm não é chamado: não duplicar recompensas/eventos.
void (async()=>{
  try{
    if(!getRaidCatalog().some(r=>r.collab))return
    const groups=await activeEventGroups()
    for(const group of groups) await sendScheduledGroupNotice(group.chat_jid,'raid-sete-pecados-20261024-v1',
      '🌈⚔️ *RAID DOS SETE PECADOS — ABERTA!*\n\n'+
      '👹 Mais difícil que a Raid 70: *1.150.000 HP* e *285 ATK*.\n'+
      '⏱️ Até *35 minutos* para derrotar.\n'+
      '👤 Você pode tentar solo, mas sem redução de HP: reunir aliados ajuda bastante.\n'+
      '🧩 A cada vitória: *'+COLLAB_RAID_FRAGMENTS_PER_WIN+' Fragmentos da Ascensão* por jogador com contribuição real (mínimo 25.000 de dano e 2,5% do total).\n'+
      '📅 Limite: *'+COLLAB_RAID_DAILY_CAP+' fragmentos por jogador/dia*, renovado à meia-noite (Brasília).\n'+
      '🌈 A collab acontece *25/10* e *01/11*, com tempo para farmar aos poucos.\n'+
      '✨ Receba também XP e XP de pets.\n'+
      '⚔️ Use *!raid pecados* para abrir, *!entrar pecados* para participar e *!go pecados* para começar.\n'+
      '🔧 *!7pecados fragmentos* para consultar evolução da collab.')
  }catch(err){console.error('[COLLAB RAID] anúncio',err?.message||err)}
})()
if(!classesOnlyRebootEnabled()){
startAuctionAlphaScheduler(sock)
startAuctionAlphaScheduler1500(sock)
startAuctionNotificationPilot(sock)
}
if(!classesOnlyRebootEnabled()){
scheduleSaturdayRaidHunt(sock)
void scheduleMimics(sock).catch(err=>console.error('[MIMIC HUNT] inicializacao',err?.message||err))
scheduleHalloweenAlpha(sock,activeEventGroups,{isConnected:()=>trevoHealth.whatsapp==='open'})
scheduleMadrugada(sock,{isConnected:()=>trevoHealth.whatsapp==='open'})
startGuerraAlmasScheduler(sock,{isConnected:()=>trevoHealth.whatsapp==='open'})
}
startGtAlphaScheduler(sock,{isConnected:()=>trevoHealth.whatsapp==='open'})
startPocoPreviewScheduler(sock)
startPocoLiveScheduler(sock)
// Quiz unico em dois grupos; retomada transacional apos reconexao e deploy.
pokemonQuizEngine?.stop()
pokemonQuizEngine=null
if(!classesOnlyRebootEnabled()){
pokemonQuizEngine=createPokemonQuizEngine({db,
  sendMessage:(group,text)=>sock.sendMessage(group,{text}),
  isConnected:()=>trevoHealth.whatsapp==='open',
  // Nunca reiniciar automaticamente uma edicao com falhas de entrega.
  autoStart:false
})
void pokemonQuizEngine.pause().then(()=>pokemonQuizEngine.start())
  .catch(err=>console.error('[QUIZ POKEMON] pausa de seguranca falhou; quiz nao iniciado',err?.message||err))
}
// Disputa unica nos dois grupos oficiais: estado e saldos compartilhados.
apostaEngine?.stop()
apostaEngine=null
if(!classesOnlyRebootEnabled()){
apostaEngine=createApostaEngine({db,
  sendMessage:(group,text)=>sock.sendMessage(group,{text}),
  isConnected:()=>trevoHealth.whatsapp==='open'
})
// Encerramento solicitado pelo proprietario em 30/10: usar cancel() transacional
// para devolver reservas pendentes e impedir novas perguntas nos dois grupos.
// A rotina e idempotente: no reinicio nao devolve nem paga duas vezes.
void apostaEngine.open().then(async()=>{
  const cancelled=await apostaEngine.cancel()
  console.log('[APOSTO] cancelamento solicitado pelo proprietario:',cancelled?'aplicado; reservas pendentes devolvidas':'edicao ja encerrada')
  // Enviar o aviso de cancelamento aos dois grupos, mesmo se a conexao
  // WhatsApp ainda estiver abrindo. Avisos sao persistidos por grupo.
  apostaEngine.start()
}).catch(err=>console.error('[APOSTO] cancelamento automatico falhou',err?.message||err))
}
// Rouba-Rouba: somente o grupo AlphaBot correto; edição anterior no outro grupo não é reativada.
roubaEngine?.stop()
roubaEngine=null
if(!classesOnlyRebootEnabled()){
roubaEngine=createRoubaRoubaEngine({db,
  sendMessage:(group,text)=>sock.sendMessage(group,{text}),
  isConnected:()=>trevoHealth.whatsapp==='open'
})
void roubaEngine.open().then(()=>roubaEngine.start())
  .catch(err=>console.error('[ROUBA] inicializacao',err?.message||err))
void startCofreEvent(sock).catch(err=>console.error('[COFRE] inicializacao',err?.message||err))
void startCofreDestinoScheduler(sock).catch(err=>console.error('[COFRE DESTINO] inicializacao',err?.message||err))
}
// A edição de Bingo de 31/10 usa chave isolada e pode rodar no dataset ativo
// mesmo no modo de recuperação, sem ressuscitar os eventos históricos.
if(!classesOnlyRebootEnabled()){
startBingoRebootScheduler(sock)
// Edição independente do Bingo de 15/11, às 19h30 de Brasília.
startBingoNov15Scheduler(sock)
// Edição de Bingo de 16/11 às 16h, independente e com prêmio de R$ 1 milhão.
startBingoNov16Scheduler(sock)
}
// C4i: agendador ÚNICO somente no cutover aprovado e no banco isolado.
// Sem as flags de aprovação, não cria timer, SQL, socket ou serviço.
startRebootEventsScheduler(db,{transport:{isConnected:()=>trevoHealth.whatsapp==='open',groups:async()=>[...new Set((await listGroupLicenses(500)).filter(groupLicenseIsActive).map(x=>x.chat_jid).filter(x=>String(x).endsWith('@g.us')))],send:(jid,text)=>sock.sendMessage(jid,{text})}})
if(!classesOnlyRebootEnabled()&&!temporaryRecoveryMode){
startLabirintoScheduler(sock)
void announceBauGolpeEvent(sock).catch(err=>console.error('[BAU GOLPE] scheduler',err?.message||err))
}else{
console.log('[TEMPORARY] Labirinto/Baú históricos bloqueados; Bingo Halloween isolado habilitado')
}
;(async()=>{
try{
if(classesOnlyRebootEnabled())return
const event=(await db.query(
"SELECT value FROM trevo_settings WHERE key='raid_fragment_double_20261012_30min_v1'"
)).rows[0]?.value
const now=Date.now()
if(!event || now<Number(event.startsAt||0) || now>=Number(event.endsAt||0))return
const ending=new Date(Number(event.endsAt)).toLocaleTimeString('pt-BR',{
timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit'
})
const message='🧩🔥 *EVENTO 2X FRAGMENTOS DE RAID ATIVO!*\n\n'+
'⏱️ *30 minutos* de duração\n'+
'📦 Materiais de todas as Raids: *2x*\n'+
'✅ Válido nas Raids concluídas durante o evento.\n'+
'💰 Dinheiro, ✨ XP, 🎁 caixas e ⚔️ equipamentos seguem normais.\n'+
'⏰ Termina às *'+ending+'* (Brasília).\n\n'+
'⚔️ Abram suas Raids e boa sorte!'
const groups=(await listGroupLicenses(500)).filter(groupLicenseIsActive)
let targeted=0
for(const lic of groups){
const chat=String(lic.chat_jid||'')
if(!chat.endsWith('@g.us'))continue
await sendScheduledGroupNotice(chat,'raid_fragment_double_20261012_30min_v1',message)
targeted++
}
console.log('[RAID FRAG 2X] anúncios processados em',targeted,'grupos licenciados')
}catch(err){console.error('[RAID FRAG 2X] falha no aviso',err?.message||err)}
})()
;(async()=>{
try{
if(classesOnlyRebootEnabled()||temporaryRecoveryMode)return // evento antigo não é reexecutado na V2 nem em recuperação temporária
const markerKey='admin_group_games_event:test-bot:2026-10-08-15x-v4'
const done=(await db.query('SELECT 1 FROM trevo_settings WHERE key=$1',[markerKey])).rowCount>0
if(!done){
const licenses=(await listGroupLicenses(500)).filter(groupLicenseIsActive)
let target=null
for(const lic of licenses){
const chatJid=String(lic.chat_jid||'')
if(!chatJid.endsWith('@g.us')) continue
const meta=await sock.groupMetadata(chatJid).catch(()=>null)
const subject=String(meta?.subject||'')
const normalized=subject.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
if(normalized.includes('teste')&&normalized.includes('bot')){
target={chatJid,subject:subject||'Grupo teste'}
break
}
}
if(target){
const startsAt=Date.now()
const endsAt=startsAt+30*60*1000
const state={
oneOffId:'test-bot-2026-10-08-15x-v4',
label:'GAMES 1,5X',
startsAt,endsAt,multiplier:1.5,
scope:'minigames',
groupName:target.subject
}
await db.query('BEGIN')
try{
await db.query(
`INSERT INTO trevo_settings(key,value,updated_at)
VALUES($1,$2::jsonb,EXTRACT(EPOCH FROM NOW())::BIGINT)
ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value,updated_at=EXCLUDED.updated_at`,
['group_games_event:'+target.chatJid,JSON.stringify(state)]
)
await db.query(
`INSERT INTO trevo_settings(key,value,updated_at)
VALUES($1,$2::jsonb,EXTRACT(EPOCH FROM NOW())::BIGINT)`,
[markerKey,JSON.stringify({chatJid:target.chatJid,groupName:target.subject,startsAt,endsAt,multiplier:1.5})]
)
await db.query('COMMIT')
await sock.sendMessage(target.chatJid,{text:
`🎮🔥 *EVENTO GAMES 1,5X ATIVO!*
⏱️ Duração: *30 minutos*
💰 Recompensas dos minigames: *1,5x*
✅ Roleta
✅ Cara ou Coroa
✅ Quiz
✅ Adivinhe o Número
👥 PvP fica fora do bônus.
⚖️ Chances continuam normais — o bônus aumenta só a recompensa.
🧪 Evento exclusivo deste grupo teste.`}).catch(()=>{})
console.log('[Eventos] games 1.5x ativado no grupo teste:',target.subject,target.chatJid)
}catch(err){
await db.query('ROLLBACK').catch(()=>{})
throw err
}
}else{
console.warn('[Eventos] grupo teste do bot não localizado; evento não ativado')
}
}
}catch(err){
console.error('[Eventos] falha no evento games 1.5x do grupo teste',err?.message||err)
}
})()
;(async()=>{
try{
const targetChat='120363429534634131@g.us'
if(classesOnlyRebootEnabled()||temporaryRecoveryMode)return // evento antigo não é reexecutado na V2 nem em recuperação temporária
const markerKey='admin_group_progression_event:test-bot:2026-10-08-tiered-v2'
const done=(await db.query('SELECT 1 FROM trevo_settings WHERE key=$1',[markerKey])).rowCount>0
if(!done){
const meta=await sock.groupMetadata(targetChat).catch(()=>null)
const subject=String(meta?.subject||'TESTE DO BOT')
const startsAt=Date.now()
const endsAt=startsAt+30*60*1000
const state={
oneOffId:'test-bot-2026-10-08-tiered-xp-v2',
label:'PROGRESSÃO TURBO',
startsAt,
endsAt,
lowLevelMax:50,
lowMultiplier:3,
highMultiplier:1.5,
scope:'player_xp',
groupName:subject
}
await db.query('BEGIN')
try{
await db.query(
`INSERT INTO trevo_settings(key,value,updated_at)
VALUES($1,$2::jsonb,EXTRACT(EPOCH FROM NOW())::BIGINT)
ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value,updated_at=EXCLUDED.updated_at`,
['group_progression_event:'+targetChat,JSON.stringify(state)]
)
await db.query(
`INSERT INTO trevo_settings(key,value,updated_at)
VALUES($1,$2::jsonb,EXTRACT(EPOCH FROM NOW())::BIGINT)`,
[markerKey,JSON.stringify({chatJid:targetChat,groupName:subject,startsAt,endsAt,lowLevelMax:50,lowMultiplier:3,highMultiplier:1.5})]
)
await db.query('COMMIT')
await sock.sendMessage(targetChat,{text:
`🚀✨ *EVENTO DE PROGRESSÃO ATIVO!*
⏱️ Duração: *30 minutos*
🌱 Jogadores *Lv.50 ou menos*: *3× XP*
🔥 Jogadores *acima do Lv.50*: *1,5× XP*
✅ Bônus exclusivo deste grupo.
🎮 Vale para XP de progressão conquistado jogando.
📜 Itens de XP/pergaminhos mantêm o valor normal.
Aproveitem para upar! 🔥`}).catch(()=>{})
console.log('[Eventos] progressao tiered ativada no grupo teste:',subject,targetChat)
}catch(err){
await db.query('ROLLBACK').catch(()=>{})
throw err
}
}
}catch(err){
console.error('[Eventos] falha no evento de progressao do grupo teste',err?.message||err)
}
})()
;(async()=>{
try{
const now=Date.now()
const {rows}=await db.query(
`SELECT chat_jid,game_type,state,updated_at FROM trevo_games
WHERE (game_type='raid' OR game_type LIKE 'raid:%') AND state->>'status'='active'
ORDER BY updated_at DESC`
)
// Retomar Raids existentes apos reconexao nao e evidencia de deadlock.
// NUNCA pagar compensacao aqui: a rotina pode rodar em cada reconexao do WhatsApp.
for(const row of rows){
const raid=row.state||{}
if(Number(raid.expiresAt||0)<=now){
const graceUntil=now+5*60*1000
// Alterar apenas expiresAt: sobrescrever o JSON salvo pode reverter rodadas
// ou marcadores escritos em paralelo pelo runner da Raid.
await db.query(
`UPDATE trevo_games
SET state=jsonb_set(state,'{expiresAt}',to_jsonb($1::bigint),true),
    updated_at=EXTRACT(EPOCH FROM NOW())::BIGINT
WHERE chat_jid=$2 AND game_type=$3 AND state->>'status'='active'
  AND COALESCE((state->>'expiresAt')::bigint,0)<=$4`,
[graceUntil,row.chat_jid,row.game_type,now]
)
}
const raidReply=(text)=>sock.sendMessage(row.chat_jid,{text})
const resumed=await runRaidCombat(row.chat_jid,Number(raid.level),raidReply)
if(resumed){
await sock.sendMessage(row.chat_jid,{text:`🔄 *RAID RETOMADA AUTOMATICAMENTE*\n\nO bot reconectou e continuou a luta da rodada *${Number(raid.round||0)}*.`}).catch(()=>{})
}
}
}catch(err){
console.error('[RaidResume]',err?.message||err)
}
})()
}
if(connection==='close'){
clearInterval(bolsaFamiliaAlphaAutoTimer)
bolsaFamiliaAlphaAutoTimer=null
privateQrState.value=null
privateQrState.updatedAt=0
offlineRecovery.stop()
clearInterval(deafWatchdog)
eventSchedulerClosed=true
clearInterval(doubleRewardEventScheduler)
clearInterval(luckyBoxEventScheduler)
clearInterval(setePecadosScheduler)
clearTimeout(doubleRewardStartupTimer)
clearTimeout(luckyBoxStartupTimer)
for(const stop of datedEventStops)stop()
groupMetadataCache.clear()
whatsappMediaCache.close()
setWhatsAppHealth('closed')
const code=lastDisconnect?.error?.output?.statusCode
const loggedOut=code===DisconnectReason.loggedOut
const replaced=code===440
if(replaced){
console.log('[WhatsApp] sessão assumida por outra instância; encerrando esta instância')
setTimeout(()=>process.exit(0),100)
return
}
if(loggedOut){
if(!pairingNumber && !hasPairedAuth()){
console.warn('[WhatsApp] QR não autenticado; aguardando reinicialização controlada para gerar novo QR')
return
}
if(pairingNumber && !hasPairedAuth()){
console.warn('[WhatsApp] pareamento não concluído; reiniciando sessão de conexão para solicitar novo código')
scheduleReconnect()
return
}
console.error('[WhatsApp] sessão autenticada deslogada; requer novo pareamento')
return
}
console.log('[WhatsApp] conexão fechada',code,'reconectando')
scheduleReconnect()
}
})
sock.ev.on('group-participants.update',async(event)=>{
try{
const chat=event?.id
if(!chat?.endsWith('@g.us')) return
const rawPeople=event?.participants||[]
const participantJids=(participant)=>{
if(typeof participant==='string') return [participant]
if(!participant || typeof participant!=='object') return []
return [participant.phoneNumber,participant.pn,participant.id,participant.jid,participant.lid].filter(Boolean)
}
const people=rawPeople.map(participant=>participantJids(participant)[0]).filter(Boolean)
const meIds=[sock.user?.id,sock.user?.lid,state.creds?.me?.id,state.creds?.me?.lid].filter(Boolean)
const normalizedSet=list=>new Set((list||[]).map(normalizedAddressJid).filter(Boolean))
const meSet=normalizedSet(meIds)
const meta=await sock.groupMetadata(chat).catch(()=>null)
const metaParticipants=meta?.participants||[]
const eventTouchesBot=rawPeople.some(participant=>{
const eventIds=participantJids(participant)
const eventSet=normalizedSet(eventIds)
if([...eventSet].some(jid=>meSet.has(jid))) return true
return metaParticipants.some(groupParticipant=>{
const groupIds=participantJids(groupParticipant)
const groupSet=normalizedSet(groupIds)
const matchesEvent=[...eventSet].some(jid=>groupSet.has(jid))
const matchesBot=[...meSet].some(jid=>groupSet.has(jid))
return matchesEvent&&matchesBot
})
})
if(event.action==='add' && eventTouchesBot){
await sendBotGroupIntro(chat,{force:true,reason:'participant-add'})
return
}
if(event.action==='remove' && eventTouchesBot){
await setBotGroupIntroState(chat,{sent:false,removedAt:Date.now(),reason:'participant-remove'}).catch(()=>{})
return
}
const st=await getCommunitySettings(chat)
if(!st?.welcome_enabled) return
if(event.action==='add'){
const meta=await sock.groupMetadata(chat).catch(()=>null)
for(const jid of people){
const tag='@'+String(jid).split('@')[0].split(':')[0]
const rules=String(st.rules_text||'').trim()
await sock.sendMessage(chat,{text:`👋 *BEM-VINDO(A) AO GRUPO!*\n\n${tag}, seja bem-vindo(a) ao *${meta?.subject||'grupo'}*! 🎉${rules?'\n\n📜 *REGRAS*\n'+rules:''}\n\n🍀 Digite *!comandos* para conhecer o Alpha Bot.`,mentions:[jid]})
}
}else if(event.action==='remove'){
for(const jid of people){
const tag='@'+String(jid).split('@')[0].split(':')[0]
await sock.sendMessage(chat,{text:`👋 ${tag} saiu do grupo. Até a próxima!`,mentions:[jid]}).catch(()=>{})
}
}
}catch(err){ console.error('[boas-vindas]',err?.message||err) }
})
// Jogadores diferentes no mesmo grupo são atendidos em paralelo.
// Menus, confirmações e transações de CADA jogador continuam sequenciais.
const enqueueIncomingByPlayer=createKeyedAsyncQueue()
sock.ev.on('messages.upsert',({messages,type,requestId})=>{
const diagnosis=trevoHealth.inboundDiagnostics||(trevoHealth.inboundDiagnostics={})
const tally=name=>{diagnosis[name]=Number(diagnosis[name]||0)+1}
for(let i=0;i<Math.max(1,messages?.length||0);i++)tally(type==='notify'?'notify':type==='append'?'append':'other')
if(messages?.length)offlineRecovery.onMessage()
const receivedAt=Date.now()
trevoHealth.lastUpsertAt=receivedAt
trevoHealth.messagesSeen=Number(trevoHealth.messagesSeen||0)+(messages?.length||0)
// Descarte antes da fila, usando os mesmos limites da recepcao original.
// PDO tambem recupera comandos recentes: jamais bloquear todo requestId.
trevoHealth.rawMessagesAtLastUpsert=Number(trevoHealth.rawMessagesSeen||0)
const fresh=[]
for(const msg of messages||[]){
  const reason=inboundRejection(msg,requestId?'append':type,receivedAt)
  if(reason){tally(reason);continue}
  fresh.push(msg)
}
for(const [playerKey,batch] of groupIncomingByPlayer(fresh)){
  void enqueueIncomingByPlayer(playerKey,()=>processIncomingMessages({messages:batch,type},receivedAt))
    .catch(err=>console.error('[WhatsApp Inbound] falha na fila por jogador',err?.message||err))
}
})
async function processIncomingMessages({messages,type},receivedAt){
trevoHealth.lastUpsertAt=receivedAt
trevoHealth.rawMessagesAtLastUpsert=Number(trevoHealth.rawMessagesSeen||0)
trevoHealth.lastUpsertType=type||null
const diagnosis=trevoHealth.inboundDiagnostics||(trevoHealth.inboundDiagnostics={})
const tally=name=>{diagnosis[name]=Number(diagnosis[name]||0)+1}
if(type!=='notify' && type!=='append'){tally('ignoredType');return}
for(const msg of messages){
const ts=Number(msg?.messageTimestamp?.toNumber?.()??msg?.messageTimestamp??0)*1000
if(type==='append'){
if(!ts || Math.abs(receivedAt-ts)>45000){tally('staleAppend');continue}
}else if(ts && (receivedAt-ts>120000 || ts-receivedAt>60000)){
tally('staleNotify')
console.warn('[WhatsApp Sync] mensagem antiga ignorada para evitar comandos repetidos')
continue
}
const ident=[msg?.key?.remoteJid,msg?.key?.participant||'',msg?.key?.id].join('|')
if(msg?.key?.id&&!acceptIncomingMessage(ident)){tally('duplicate');continue}
const messageProcessingStartedAt=Date.now()
const timingMarks={receivedAt,start:messageProcessingStartedAt}
try{
if(!msg?.message){tally('emptyMessage');continue}
if(msg?.key?.fromMe){tally('selfMessage');continue}
tally('accepted')
trevoHealth.lastInboundAt=Date.now()
const chat=msg.key.remoteJid
if(!chat || chat==='status@broadcast') continue
const rawSender=msg.key.participant || chat
const senderIdentity=await resolvePlayerIdentity(sock,chat,rawSender,msg)
timingMarks.identity=Date.now()
const sender=senderIdentity.jid
const body=textOf(msg).trim()
// Aplicar ANTES de ensureUser, consolidacao de identidade, saldo e consultas de perfil.
// Usa instante de recebimento para rejeitar rajadas que aguardaram na fila por jogador.
const commandGuard=globalCommandAntispam.inspect({sender,body,prefix,receivedAt})
if(!commandGuard.allowed){
  const notice=commandAntispamNotice(commandGuard)
  if(notice) void sock.sendMessage(chat,{text:notice},{quoted:msg})
    .catch(err=>console.warn('[CommandAntiSpam] aviso nao enviado',err?.message||err))
  continue
}
let firstReplyTimed=false
const reply=(text,extra={})=>{
const first=!firstReplyTimed
if(first){
firstReplyTimed=true
const preSendMs=Date.now()-messageProcessingStartedAt
if(preSendMs>=1250){
  const timing={
    phase:'before-send',ms:preSendMs,kind:body.startsWith(prefix)?'command':'menu',
    inboundQueueMs:messageProcessingStartedAt-receivedAt,
    identityMs:timingMarks.identity?timingMarks.identity-messageProcessingStartedAt:null,
    preflightMs:timingMarks.preflight&&timingMarks.identity?timingMarks.preflight-timingMarks.identity:null,
    ensureMs:timingMarks.ensured&&timingMarks.preflight?timingMarks.ensured-timingMarks.preflight:null,
    loansMs:timingMarks.loans&&timingMarks.ensured?timingMarks.loans-timingMarks.ensured:null,
    actionMs:timingMarks.loans?Date.now()-timingMarks.loans:null
  }
  console.warn('[CommandLatency]',JSON.stringify(timing))
}
}
const sentAt=Date.now()
const destination=routePrivateReply(chat,sender)
if(destination.normalized) console.warn('[WhatsApp Reply] LID privado normalizado para PN; sem quoted cruzado')
return Promise.resolve().then(()=>sock.sendMessage(destination.jid,{text,...extra},destination.quoted&&!extra?.edit?{quoted:msg}:undefined))
.catch(err=>{
  // A venda ou ação pode JÁ TER sido confirmada pelo banco: nunca dizer
  // "operação falhou" por causa de transporte nem executá-la uma segunda vez.
  console.error('[WhatsApp Reply] confirmação não enviada',JSON.stringify({
    messageId:String(msg?.key?.id||'').slice(0,80),
    kind:body.startsWith(prefix)?'command':'menu',
    cause:String(err?.message||err).slice(0,160)
  }))
  const sendError=new Error('A confirmação WhatsApp não pôde ser enviada')
  sendError.alphaReplySendFailed=true
  throw sendError
}).finally(()=>{
const sendMs=Date.now()-sentAt
if(sendMs>=1250) console.warn('[CommandLatency]',JSON.stringify({phase:'whatsapp-send',ms:sendMs,kind:body.startsWith(prefix)?'command':'menu'}))
})
}
const isGroup=chat.endsWith('@g.us')
if(canonicalLid(sender)){
console.warn('[Identity] unresolved LID blocked')
await reply('🔐 Não consegui confirmar sua identidade WhatsApp. Nenhuma conta nova será criada. Envie *!perfil* no grupo AlphaBot e tente novamente no privado.')
continue
}
setPlayerGroupContext(sender,isGroup?chat:null)
// Caminho rapido do Quiz Pokemon: nenhuma consulta de missao, emprestimo,
// licenca, menu ou perfil antes de registrar a resposta.
// Respostas erradas nao geram spam no WhatsApp; resultado vai aos dois grupos.
const pokemonAnswerTokens=body.startsWith(prefix)
  ?body.slice(prefix.length).trim().toLowerCase().split(/\s+/):[]
if(!classesOnlyRebootEnabled()&&isGroup && ['120363410230588690@g.us','120363429534634131@g.us'].includes(chat)
   && pokemonAnswerTokens[0]==='pk' && pokemonAnswerTokens.length===2
   && /^[1-4]$/.test(pokemonAnswerTokens[1])){
  const now=Date.now()
  const last=Number(pokemonQuizReplyThrottle.get(sender)||0)
  trevoHealth.quizAnswersSeen=Number(trevoHealth.quizAnswersSeen||0)+1
  trevoHealth.quizLastAnswerAt=now
  if(now-last>=600){
    if(pokemonQuizReplyThrottle.size>5000)pokemonQuizReplyThrottle.clear()
    pokemonQuizReplyThrottle.set(sender,now)
    const result=await pokemonQuizEngine.answer({chat,sender,
      name:msg.pushName||'Jogador',choice:pokemonAnswerTokens[1],quotedMessageId:getPokemonQuotedMessageId(msg.message)})
    const key='quiz'+result.kind.replace(/(^|-)([a-z])/g,(_m,_sep,ch)=>ch.toUpperCase())
    trevoHealth[key]=Number(trevoHealth[key]||0)+1
    if(result.kind==='winner')void pokemonQuizEngine.tick()
    if(result.kind==='unregistered')await reply('⚠️ Carteira nao localizada. Use *!perfil* antes de participar.')
  }else{
    trevoHealth.quizThrottled=Number(trevoHealth.quizThrottled||0)+1
  }
  continue
}
// Rouba-Rouba: SOMENTE grupo AlphaBot. !tomar N e !tomar #N são exclusivos do
// evento, preservando !roubar normal do RPG sem qualquer interceptação.
const roubaWords=body.startsWith(prefix)?body.slice(prefix.length).trim().split(/\s+/):[]
const roubaCmd=String(roubaWords[0]||'').toLowerCase()
const roubaNumbered=roubaCmd==='tomar' && /^#?\d+$/.test(String(roubaWords[1]||''))
const roubaNamed=['participar','abrirpresente','tomar','tomarpremio'].includes(roubaCmd)
const roubaOpen=isGroup&&chat===ROUBA_GROUP_JID&&roubaCmd==='abrir'&&roubaEngine&&await roubaEngine.isActive()
if(!classesOnlyRebootEnabled()&&isGroup&&chat===ROUBA_GROUP_JID&&(roubaNumbered||roubaNamed||roubaOpen)){
  if(!roubaEngine){await reply('⏳ Evento inicializando.');continue}
  if(roubaCmd==='participar'){
    await ensureUser(sender,msg.pushName||'Jogador')
    const out=await roubaEngine.join({chat,sender,name:msg.pushName||'Jogador'})
    if(out.kind==='joined'){
      await reply('✅ *ROUBA-ROUBA: INSCRITO!* '+out.count+' jogador(es). Voce tera *3 jogadas*.'+(out.late?' Entrada tardia aceita.':''))
      void roubaEngine.tick()
    }else if(out.kind==='full')await reply('⚠️ Inscricoes cheias (6 jogadores).')
    else if(out.kind==='closed')await reply('⌛ Esta edicao ja terminou.')
    continue
  }
  const kind=['tomar','tomarpremio'].includes(roubaCmd)?'steal':'open'
  const target=roubaWords.slice(1).join(' ')
  const out=await roubaEngine.act({chat,sender,action:kind,target})
  if(out.kind==='accepted')void roubaEngine.tick()
  else if(out.kind==='bad-target')await reply('🎁 Premio indisponivel. Escolha o numero #N da lista do turno, exemplo *!tomar #2*.')
  else if(out.kind==='not-turn')await reply('⏳ Aguarde sua vez. O bot mostrara quem pode jogar.')
  else if(out.kind==='late')await reply('⌛ Sua vez expirou. O bot abre o bau automaticamente.')
  continue
}
// Respostas e inscricoes do desafio precisam escapar do preflight custoso.
// Um comando por acao: nenhuma mensagem automatica para repeticao ou voto invalido.
const apostaTokens=body.startsWith(prefix)
  ?body.slice(prefix.length).trim().split(/\s+/):[]
const apostaCommand=String(apostaTokens[0]||'').toLowerCase()
if(!classesOnlyRebootEnabled() && isGroup && APOSTA_GROUPS.includes(chat) &&
   ['participar','confio','duvido','resposta'].includes(apostaCommand)){
  if(!apostaEngine){await reply('⏳ Evento inicializando. Tente novamente.');continue}
  if(apostaCommand==='participar'){
    await ensureUser(sender,msg.pushName||'Jogador')
    const out=await apostaEngine.join({chat,sender,name:msg.pushName||'Jogador'})
    if(out.kind==='joined'){
      await reply('✅ *INSCRICAO CONFIRMADA!* '+out.count+' jogador(es) inscritos. Voce tera *4 perguntas* (2 medias e 2 dificeis).'+
        (out.late?' Entrou depois do inicio e continua com quatro perguntas.':''))
      void apostaEngine.tick()
    }else if(out.kind==='full')await reply('⚠️ O limite de 8 participantes foi atingido.')
    else if(out.kind==='closed')await reply('⌛ Esta edicao ja foi encerrada.')
    else if(out.kind==='already')await reply('✅ Sua inscricao ja esta confirmada. Progresso: '+out.done+'/4.')
    continue
  }
  if(apostaCommand==='confio'||apostaCommand==='duvido'){
    const out=await apostaEngine.vote({chat,sender,choice:apostaCommand})
    if(out.kind==='insufficient')await reply('⚠️ Para duvidar, mantenha R$ 50.000 somados na carteira e no banco.')
    else if(out.kind==='unregistered')await reply('⚠️ Cadastre seu jogador usando *!perfil*.')
    else if(out.kind==='not-eligible')await reply('⚠️ Apenas os outros participantes inscritos antes desta rodada podem apostar.')
    if(out.kind==='voted')void apostaEngine.tick()
    continue
  }
  if(apostaCommand==='resposta'){
    const answer=apostaTokens.slice(1).join(' ')
    const out=await apostaEngine.answer({chat,sender,answer})
    if(out.kind==='invalid')await reply('🧠 Use *!resposta* seguido da resposta completa.')
    if(out.kind==='answered'||out.kind==='late')void apostaEngine.tick()
    continue
  }
  continue
}
const flashPolicy=groupFlashPolicy({isGroup,temporaryRecoveryMode})
if(flashPolicy.allowFlashEvent){
if(flashPolicy.allowGroupIntro){
const introState=await getBotGroupIntroState(chat)
if(!introState?.sent){
const license=await getGroupLicense(chat)
const nowSec=Math.floor(Date.now()/1000)
const trialStartedAt=Number(license?.trial_started_at||0)
const recentGroup=!license || (trialStartedAt>0 && nowSec-trialStartedAt<=6*60*60)
if(recentGroup) await sendBotGroupIntro(chat,{reason:'first-message-recovery'})
}
}
const spawned=await maybeSpawnGroupEvent(chat)
if(spawned) await sock.sendMessage(chat,{text:`${spawned.text}\n\n💰 Dinheiro possível: *R$ ${fmt(spawned.reward)}*\n🎁 ${spawned.hint||'Pode haver recompensa extra.'}\n⚡ Primeiro a mandar *${prefix}pegar* leva!\n⏳ Some em 2 minutos.`}).catch(()=>{})
}
const ownerCanonical=canonicalPlayerJid(ownerJid)
const senderCanonical=canonicalPlayerJid(sender)
const senderDigits=String(senderCanonical||'').split('@')[0].replace(/\D/g,'')
const ownerDigits=String(ownerCanonical||'').split('@')[0].replace(/\D/g,'')
const altDigits=[msg.key?.participantAlt,msg.key?.remoteJidAlt,...(senderIdentity.aliases||[])]
.filter(Boolean)
.map(v=>String(canonicalPlayerJid(v)).split('@')[0].replace(/\D/g,''))
const configuredOwnerDigits=ownerDigits || pairingNumber
const tempOwnerJid=String(process.env.ALPHA_TEMP_OWNER_JID||'').trim()
const tempOwnerMode=classesOnlyRebootEnabled()&&tempSelfAdminMode()&&/^\d{10,15}@s\.whatsapp\.net$/.test(tempOwnerJid)
const isOwner=classesOnlyRebootEnabled()
?(tempOwnerMode
 ?verifiedRebootOwner({sender,rawSender,ownerJid:tempOwnerJid})&&await tempSelfAdminAuthorized(db,{actor:sender,isGroup,chat})
 :verifiedRebootOwner({sender,rawSender,ownerJid,ownerNumber,ownerLid,pairingNumber}))
:Boolean(configuredOwnerDigits) && (
sender===ownerJid ||
senderCanonical===ownerCanonical ||
senderDigits===configuredOwnerDigits ||
(pairingNumber && senderDigits===pairingNumber) ||
altDigits.includes(configuredOwnerDigits) ||
(pairingNumber && altDigits.includes(pairingNumber)) ||
(!isGroup && String(chat||'').endsWith('@s.whatsapp.net') &&
String(canonicalPlayerJid(chat)).split('@')[0].replace(/\D/g,'')===configuredOwnerDigits)
)
// Reutiliza somente a consolidacao bem-sucedida da MESMA identidade verificada.
// A verificacao LID/PN e de administrador continua em cada mensagem.
const identityCacheMs=neonEcoMode?30*60*1000:classesOnlyRebootEnabled()?60*1000:0
const identityKey=JSON.stringify([sender,[...new Set(senderIdentity.aliases||[])].sort(),msg.pushName||''])
const identityAt=alphaIdentityMergeChecked.get(identityKey)||0
if(!identityCacheMs || Date.now()-identityAt>identityCacheMs){
try{
await consolidateUserIdentity(sender,senderIdentity.aliases,msg.pushName||'')
if(identityCacheMs){
if(alphaIdentityMergeChecked.size>5000)alphaIdentityMergeChecked.clear()
alphaIdentityMergeChecked.set(identityKey,Date.now())
}
}catch(err){console.error('[identidade] falha ao consolidar cadastro',err?.message||err)}
}
// A contagem de atividade é independente da leitura de admin/configuração.
const activityRecorded=isGroup
  ? recordGroupActivity(chat,sender,body.startsWith(prefix)).catch(err=>console.error('[atividade grupo]',err?.message||err))
  : Promise.resolve()
const shouldModerate=isGroup && !isOwner && !(await senderIsGroupAdmin(chat,sender))
const moderationSettings=shouldModerate ? await getCommunitySettings(chat).catch(()=>null) : null
await activityRecorded
if(shouldModerate){
try{
const cs=moderationSettings
if(cs?.antiflood_enabled){
const fk=chat+'|'+sender, now=Date.now()
const recent=(floodTracker.get(fk)||[]).filter(t=>now-t<12000)
recent.push(now); floodTracker.set(fk,recent)
if(recent.length>=7){
floodTracker.set(fk,[])
const n=await addGroupWarning(chat,sender)
await sock.sendMessage(chat,{delete:msg.key}).catch(()=>{})
await reply(`🚦 *ANTIFLOOD:* muitas mensagens em sequência. Avisos: *${n}/3*.`)
continue
}
}
}catch(err){ console.error('[antiflood]',err?.message||err) }
}
if(shouldModerate){
try{
const cs=moderationSettings
const lowerBody=body.toLowerCase()
const linkHit=/(https?:\/\/|www\.|chat\.whatsapp\.com\/|wa\.me\/)/i.test(body)
const badHit=/\b(porra|caralho|fdp|filho da puta|vai se foder|vsf)\b/i.test(lowerBody)
if((cs?.antilink_enabled && linkHit) || (cs?.antibadword_enabled && badHit)){
await sock.sendMessage(chat,{delete:msg.key}).catch(()=>{})
const reason=cs?.antilink_enabled && linkHit?'link não permitido':'palavra bloqueada'
const n=await addGroupWarning(chat,sender)
await reply(`🛡️ Mensagem removida: *${reason}*. Avisos: *${n}/3*.`)
if(n>=3){
await reply('⚠️ Limite de avisos atingido. Um administrador pode usar *!limparavisos @pessoa* após revisar o caso.')
}
continue
}
}catch(err){ console.error('[moderacao]',err?.message||err) }
}
// Sem comando especial: no grupo, o jogador elegível recebe o kit e o anúncio após o COMMIT.
// Só dispara em comandos; uma varredura leve cobre quem não usa comandos.
if(classesOnlyRebootEnabled()&&body.startsWith(prefix)&&
  !/^!(?:bolsafamilia|bolsaalpha)(?:\s|$)/i.test(body) &&
  sender.endsWith('@s.whatsapp.net')){
  if(isGroup)void bolsaFamiliaAlphaAuto.check(sender,{chat})
}
timingMarks.preflight=Date.now()
const possibleQuizChoice=!body.startsWith(prefix)&&/^[12]$/.test(body)&&quizPending.has(chat)
// Durante uma decisão ativa do Poço, 1–4 pertencem ao combate do
// próprio jogador e grupo. Menus e quizzes usam números apenas quando
// não existe decisão ativa; menus anteriores não podem roubar o turno.
if(!body.startsWith(prefix)&&/^[1-4]$/.test(body)){
  const route=await pocoNumericRoute({db,sender,chat,body})
  if(route){
    const betaMeta=route==='beta'&&isGroup
      ? await sock.groupMetadata(chat).catch(()=>null) : null
    const betaAllowed=route==='beta'
      ? pocoBetaGroupAllowed({chat,subject:betaMeta?.subject}) : false
    if(route==='beta'&&!betaAllowed)continue
    const params={cmd:'poco',args:[body],sender,name:msg.pushName||'Jogador',
      reply,chat,messageId:String(msg?.key?.id||''),betaAllowed}
    const handled=route==='live'
      ? await handlePocoLiveCommand(params) : await handlePocoCommand(params)
    if(handled)continue
  }
}
// Fora de uma tentativa ativa, preservar prioridade do menu do jogador
// sobre os quizzes globais, inclusive após reinício.
const activeNumericMenu=!body.startsWith(prefix)&&/^[1-4]$/.test(body)
  ? (getQuickFlow(chat,sender)||await recoverQuickFlow(chat,sender)) : null
if(shouldRouteQuizContinuation({body,hasPlayerMenu:Boolean(activeNumericMenu),quizPending:quizPending.has(chat),prefix})){
  if(await quizHandleChoice(chat,sender,body,reply))continue
}
if(!body.startsWith(prefix)){
let flow=activeNumericMenu||getQuickFlow(chat,sender)
if(!flow) flow=await recoverQuickFlow(chat,sender)
if(!flow && /^[1-4]$/.test(body)){
try{await quizAnswerRequested(chat,sender,Number(body),reply,isGroup);continue}
catch(err){if(!/Não há quiz ativo|expirou/.test(String(err?.message||'')))throw err}
}
if(!flow){
  // A seleção isolada não deve desaparecer silenciosamente quando o menu expirou,
  // houve reinício ou uma resposta anterior cancelou o fluxo.
  if(/^[1-5]$/.test(body)) await reply('⌛ Não encontrei um menu ativo para essa escolha. Abra *!inventario* e selecione sua caixa novamente. Nenhum item foi consumido por esta resposta.')
  continue
}
if(isGroup && eventTrafficActiveNow()) await staggerEventGroupAction(chat)
await ensureUser(sender,msg.pushName || '')
timingMarks.ensured=Date.now()
const supportFlow=String(flow.stage||'').startsWith('support_')
if(isGroup && !isOwner && !supportFlow){
const license=await getGroupLicense(chat)
if(!license || !groupLicenseIsActive(license)){
clearQuickFlow(chat,sender)
await reply('🔒 O acesso deste grupo terminou. Use *!statusgrupo*, *!assinar* ou *!suporte*.')
continue
}
}
await handleQuickGameFlow({sock,chat,sender,body,reply,msg,isOwner,isGroup})
continue
}
await ensureUser(sender,msg.pushName || '')
timingMarks.ensured=Date.now()
const [rawCmd,...args]=body.slice(prefix.length).trim().split(/\s+/)
const rawCmdLower=(rawCmd||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
const compactMarketBuy=rawCmdLower.match(/^comprar#(\d+)$/)
const spacedMarketBuy=rawCmdLower==='comprar' && /^#\d+$/.test(String(args[0]||''))
if(compactMarketBuy) args.unshift('#'+compactMarketBuy[1])
const cmd=(compactMarketBuy||spacedMarketBuy)?'compraritem':rawCmdLower
if(classesOnlyRebootEnabled()&&cmd==='caixaeclipse'){
 if(!miningRuntimeEnabled()) {await reply('Abertura temporariamente indisponível. Sua caixa foi preservada.');continue}
 const r=await openEclipseBox(db,sender,msg?.key?.id?chat+':'+msg.key.id:null)
 await reply('🎁 *CAIXA DO ECLIPSE*\n✨ Você recebeu *'+r.name+'*!\n'+(r.prize==='pickaxe'?'Use !picaretas.':'Use !coleiras.'))
 continue
}
// As atividades incompatíveis são bloqueadas nas transações de Raid, Raidlote, Carpinar e Dormir.
let ownerTarget=sender
// A menção crua do WhatsApp pode ser @lid; nunca passar isso ao financeiro.
if(isOwner && (['reset','resetsaldo','resetxp','resetinventario','resettotal','set','setsaldo','addsaldo','remsaldo','addexp','setnivel'].includes(cmd)||(classesOnlyRebootEnabled()&&cmd==='daritem'))){
  const ownerMention=mentionsOf(msg)[0]
  if(ownerMention){
    ownerTarget=await resolveVerifiedAdminTarget(sock,chat,ownerMention,msg)
    if(!ownerTarget){
      await reply('⚠️ Não foi possível verificar o número da pessoa marcada. Peça *!saldo* no grupo e marque novamente. Nenhuma alteração realizada.')
      continue
    }
  }
}
await collectOverdueLoansForBorrower(sender).catch(err=>console.error('[Empréstimos] cobrança ao comando falhou',err?.message||err))
timingMarks.loans=Date.now()
if(['escolherpet','resgatarvale','usardomador'].includes(cmd)){
  await openRaidPetVoucherMenu(chat,sender,reply,args[0]??null)
  continue
}
// Piloto somente no grupo cujo título atual é confirmado pela API de grupos do Baileys.
// Com POCO_BETA_GROUP_PREVIEW=true os demais grupos não recebem o comando Poço.
// O controlador de pagamento real fica desabilitado enquanto houver piloto.
if(process.env.POCO_BETA_GROUP_PREVIEW==='true'&&['poco','pocorank'].includes(cmd)){
  const betaMeta=isGroup?await sock.groupMetadata(chat).catch(()=>null):null
  const betaAllowed=pocoBetaGroupAllowed({chat,subject:betaMeta?.subject})
  if(!betaAllowed)continue
  if(await handlePocoCommand({cmd,args,sender,name:msg.pushName||'Jogador',reply,chat,messageId:String(msg?.key?.id||''),betaAllowed}))continue
  continue
}
if(await handlePocoLiveCommand({cmd,args,sender,name:msg.pushName||'Jogador',reply,chat,messageId:String(msg?.key?.id||'')})) continue
if(await handlePocoCommand({cmd,args,sender,name:msg.pushName||'Jogador',reply,chat,messageId:String(msg?.key?.id||'')})) continue
if(!classesOnlyRebootEnabled()&&await handleLabirintoCommand({cmd,args,sender,name:msg.pushName||'Jogador',reply})) continue
if(await handleRebootEventsCommand({cmd,args,sender,chat,reply,name:msg.pushName||'Jogador'})) continue
if(!classesOnlyRebootEnabled()){
if(await handleBingoNov16Command({cmd,sender,name:msg.pushName||'Jogador',chat,reply})) continue
if(await handleBingoNov15Command({cmd,sender,name:msg.pushName||'Jogador',chat,reply})) continue
if(await handleBingoRebootCommand({cmd,sender,name:msg.pushName||'Jogador',chat,reply})) continue
}
if(!classesOnlyRebootEnabled()&&await handleBauGolpeCommand({cmd,sender,chat,reply})) continue
if(['habilidades','habilidade','skills'].includes(cmd)&&isGroup&&!isOwner&&!(await groupModuleEnabled(chat,'rpg_enabled'))){await reply('🔒 RPG desativado neste grupo.');continue}
if(await handlePlayableHeroCommand({cmd,args,sender,reply})) continue
if(classesOnlyRebootEnabled()&&['7pecados','setepecados','pecados7'].includes(cmd)){
 await reply(REBOOT_HERO_MESSAGE)
 continue
}
if(await handleSetePecadosCollabCommand({cmd,args,sender,reply,messageId:msg?.key?.id?chat+':'+msg.key.id:null})) continue
if(!classesOnlyRebootEnabled()){
if(await handleAuctionNotificationPilotCommand({cmd,args,sender,name:msg.pushName||'Jogador',chat,reply:message=>sock.sendMessage(chat,{text:message})})) continue
if(await handleAuction15RewardCommand({cmd,args,sender,reply})) continue
if(await handleAuctionAlphaCommand1500({cmd,args,sender,name:msg.pushName||'Jogador',chat,reply})) continue
if(await handleAuctionAlphaCommand({cmd,args,sender,name:msg.pushName||'Jogador',chat,reply})) continue
}
if(!classesOnlyRebootEnabled()&&await handleCofreDestinoCommand({cmd,args,sender,chat,isGroup,reply:message=>sock.sendMessage(chat,{text:message})})) continue
if(!classesOnlyRebootEnabled()&&await handleCofreCommand({cmd,args,sender,chat,isGroup,reply:message=>sock.sendMessage(chat,{text:message})})) continue
if(!classesOnlyRebootEnabled()&&await handleMimicCommand({cmd,args,sender,name:msg.pushName||'Jogador',chat,reply:message=>sock.sendMessage(chat,{text:message})})) continue
if(!classesOnlyRebootEnabled()&&await handleHalloweenCommand({cmd,args,sender,name:msg.pushName||'Jogador',chat,reply})) continue
if(!classesOnlyRebootEnabled()&&await handleMadrugadaCommand({cmd,args,sender,name:msg.pushName||'Jogador',chat,reply})) continue
if(await handleGtAlphaCommand({cmd,args,sender,reply,
 openSponsorFlow:()=>setQuickFlow(chat,sender,'gt_sponsor_choose',{},5*60*1000),
 closeSponsorFlow:()=>{if(getQuickFlow(chat,sender)?.stage==='gt_sponsor_choose')clearQuickFlow(chat,sender)}
})) continue
if(await handleRacingAlphaCommand({cmd,args,sender,name:msg.pushName||'Piloto',chat,mentions:cmd==='desafiocorrida'&&mentionsOf(msg)[0]?[await resolvePlayerJid(sock,chat,mentionsOf(msg)[0],msg)]:[],reply})) continue
if(!classesOnlyRebootEnabled()&&await handleGuerraAlmasCommand({cmd,args,sender,name:msg.pushName||'Jogador',chat,reply})) continue
if(['roubarouba','roubaroubaalpha','roubapremios'].includes(cmd)){
  if(classesOnlyRebootEnabled()){await reply('Esta edição histórica está encerrada.');continue}
  const option=String(args[0]||'').toLowerCase()
  if(['cancelar','off','parar'].includes(option)){
    if(!isOwner){await reply('⛔ Somente o proprietario pode cancelar esta edicao.');continue}
    const cancelled=await roubaEngine.cancel()
    await reply(cancelled?'🛑 Rouba-Rouba cancelado. Nenhum premio foi creditado.':'⚪ Edicao ja encerrada.')
    if(cancelled)void roubaEngine.tick()
  }else await reply(await roubaEngine.status())
  continue
}
if(['aposto','apostoq','apostoquenao'].includes(cmd)){
  if(classesOnlyRebootEnabled()){await reply('Esta edição histórica está encerrada.');continue}
  const option=String(args[0]||'').toLowerCase()
  if(['cancelar','parar','off'].includes(option)){
    if(!isOwner){await reply('⛔ Somente o proprietario pode cancelar este evento.');continue}
    const cancelled=await apostaEngine.cancel()
    await reply(cancelled?'🛑 Evento cancelado. Apostas pendentes devolvidas.':'⚪ Evento nao estava em andamento.')
    if(cancelled)void apostaEngine.tick()
    continue
  }
  await reply(await apostaEngine.status())
  continue
}
if(classesOnlyRebootEnabled()&&['quizpokemon','pokemonquiz','pk','respostapokemon'].includes(cmd)){
  await reply('🧠 O evento histórico Quiz Pokémon não faz parte da nova temporada. Os minijogos originais continuam disponíveis.')
  continue
}
if(['quizpokemon','pokemonquiz'].includes(cmd)){
  const sub=String(args[0]||'').toLowerCase()
  if(['retomar','resume','continuar'].includes(sub)){
    if(!isOwner){await reply('⛔ Apenas o proprietario pode retomar o Quiz Pokemon.');continue}
    const resumed=await pokemonQuizEngine.resume()
    await reply(resumed?'✅ Quiz Pokemon retomado. A pergunta da rodada pausada sera reenviada aos dois grupos.':'⚪ Nao ha rodada pausada para retomar.')
    if(resumed)void pokemonQuizEngine.tick()
    continue
  }
  if(['off','cancelar','parar'].includes(sub)){
    if(!isOwner){await reply('⛔ Apenas o proprietario pode cancelar o Quiz Pokemon.');continue}
    const cancelled=await pokemonQuizEngine.cancel()
    await reply(cancelled?'🛑 Quiz Pokemon cancelado; as proximas rodadas foram bloqueadas.':'⚪ Nenhum Quiz Pokemon em andamento.')
    continue
  }
  await reply(await pokemonQuizEngine.status())
  continue
}
if(['pk','respostapokemon'].includes(cmd)){
  const result=await pokemonQuizEngine.answer({
    chat,sender,name:msg.pushName||'Jogador',choice:args[0],quotedMessageId:getPokemonQuotedMessageId(msg.message)
  })
  if(result.kind==='winner'){
    void pokemonQuizEngine.tick()
  }else if(['wrong','limit','not-open','late','unquoted'].includes(result.kind)){
    // Sem respostas automaticas: o anti-spam pode afetar outras funcoes.
  }else if(result.kind==='invalid'){
    await reply('🧠 Responda *!pk 1*, *!pk 2*, *!pk 3* ou *!pk 4*.')
  }else if(result.kind==='other-group'){
    await reply('🧠 O Quiz Pokemon esta disponivel apenas nos dois grupos oficiais.')
  }else{
    await reply('⏳ As respostas ainda nao estao abertas ou a rodada ja terminou. Use *!quizpokemon* para ver o status.')
  }
  continue
}
if(await handleEnchantCommand({cmd,args,sender,reply,
setFlow:(next,values,ttl)=>setQuickFlow(chat,sender,next,values,ttl),
clearFlow:()=>clearQuickFlow(chat,sender)})) continue
if(cmd==='garimpar'){
const start=Date.parse('2026-10-18T20:30:00-03:00')
const end=Date.parse('2026-10-18T21:00:00-03:00')
const now=Date.now()
if(now<start){await reply('⛏️ *CORRIDA DO OURO* começa às 20h30 (Brasília)!');continue}
if(now>=end){await reply('⛏️ *CORRIDA DO OURO ENCERRADA!* As 15 rodadas terminaram às 21h.');continue}
const round=Math.floor((now-start)/120000)+1
const prizeRoll=Math.random()
const prize=prizeRoll<.45?20000:prizeRoll<.75?50000:prizeRoll<.95?100000:300000
const label=prize===20000?'🪨 Pedra comum':prize===50000?'🥈 Veio de prata':prize===100000?'🥇 Veio de ouro':'💎 Diamante raro'
const claimKey='garimpo-20261018-'+round+'-'+sender
const client=await db.connect()
let awarded=false
let total=0
try{
await client.query('BEGIN')
const claim=await client.query("INSERT INTO trevo_settings(key,value) VALUES($1,$2::jsonb) ON CONFLICT(key) DO NOTHING RETURNING key",[claimKey,JSON.stringify({jid:sender,round,prize})])
if(claim.rowCount){
await client.query('UPDATE wallets SET cash=cash+$1,updated_at=EXTRACT(EPOCH FROM NOW())::BIGINT WHERE jid=$2',[prize,sender])
await client.query("INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES('event',$1,$2,'event_reward',$3)",[sender,prize,'garimpo-20261018-rodada-'+round])
awarded=true
}
const sum=await client.query("SELECT COALESCE(SUM((value->>'prize')::bigint),0)::bigint AS total FROM trevo_settings WHERE key LIKE $1",['garimpo-20261018-%-'+sender])
total=Number(sum.rows[0]?.total||0)
await client.query('COMMIT')
}catch(err){await client.query('ROLLBACK').catch(()=>{});console.error('[GARIMPO] falha',err?.message||err);await reply('⛏️ Não foi possível processar seu garimpo. Tente novamente.');continue}
finally{client.release()}
if(!awarded){await reply('🔒 Você já garimpou nesta rodada ('+round+'/15). Aguarde a próxima janela de 2 minutos.\n💰 Total no evento: R$ '+fmt(total));continue}
await reply('⛏️ *GARIMPO CONCLUÍDO!*\n\n'+label+'\n💰 Ganhou: *R$ '+fmt(prize)+'*\n🎯 Rodada: *'+round+'/15*\n💵 Acumulado: *R$ '+fmt(total)+'*\n⏳ Próxima rodada no próximo horário par até 21h.')
continue
}
if(cmd==='azarousorte' || cmd==='caixapegadinha'){
const pick=String(args[0]||'').toLowerCase()
const choices={'1':'🔵 Azul','2':'🔴 Vermelha','3':'⚫ Preta','azul':'🔵 Azul','vermelha':'🔴 Vermelha','preta':'⚫ Preta'}
const event=(await db.query("SELECT value FROM trevo_settings WHERE key='trick_boxes_event'")).rows[0]?.value||{}
const now=Date.now()
if(!(Number(event.startsAt||0)<=now && now<Number(event.endsAt||0))){
await reply('🎭 *AZAR OU SORTE?* O evento não está ativo.')
continue
}
if(!choices[pick]){
await reply('🎭 *AZAR OU SORTE?*\n\nEscolha uma caixa:\n1️⃣ 🔵 Azul\n2️⃣ 🔴 Vermelha\n3️⃣ ⚫ Preta\n\n🎁 30% de chance de ganhar *R$ 90.000*\n💸 70% de chance de perder até *R$ 30.000* da carteira.\n⏳ Uma jogada a cada 5 minutos.\n\nUse *!azarousorte 1*, *2* ou *3*.')
continue
}
const client=await db.connect()
let outcome
try{
await client.query('BEGIN')
await client.query('SELECT pg_advisory_xact_lock(hashtext($1))',['trick_box:'+sender])
const live=(await client.query("SELECT value FROM trevo_settings WHERE key='trick_boxes_event'")).rows[0]?.value||{}
const time=Date.now()
if(time<Number(live.startsAt||0)||time>=Number(live.endsAt||0)){outcome={error:'⏱️ O evento acabou.'}}
else{
const key='trick_box_play:'+String(live.eventId)+':'+sender
const last=(await client.query('SELECT value FROM trevo_settings WHERE key=$1',[key])).rows[0]?.value||{}
const wait=300000-(time-Number(last.playedAt||0))
if(wait>0) outcome={error:'⏳ Aguarde '+Math.ceil(wait/60000)+' minuto(s) para jogar novamente.'}
else{
const win=Math.random()<0.30
const wallet=await client.query('SELECT cash FROM wallets WHERE jid=$1 FOR UPDATE',[sender])
const balance=Number(wallet.rows[0]?.cash||0)
const delta=win?90000:-Math.min(30000,Math.max(0,balance))
const updated=await client.query('UPDATE wallets SET cash=cash+$2,updated_at=EXTRACT(EPOCH FROM NOW())::BIGINT WHERE jid=$1 RETURNING cash',[sender,delta])
await client.query('INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES($1,$2,$3,$4,$5)',[win?'system':sender,win?sender:'system',Math.abs(delta),'trick_boxes',String(live.eventId)+'|'+pick+'|'+(win?'win':'lose')])
await client.query("INSERT INTO trevo_settings(key,value) VALUES($1,$2::jsonb) ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value,updated_at=EXTRACT(EPOCH FROM NOW())::BIGINT",[key,JSON.stringify({playedAt:time,chat})])
outcome={win,delta,balance:Number(updated.rows[0]?.cash||0)}
}
}
await client.query('COMMIT')
}catch(err){await client.query('ROLLBACK');console.error('[TrickBoxes]',err);outcome={error:'⚠️ Não foi possível processar a caixa. Tente novamente.'}}
finally{client.release()}
if(outcome.error) await reply(outcome.error)
else await reply('🎭 *AZAR OU SORTE?*\n📦 Você abriu a caixa *'+choices[pick]+'*!\n\n'+(outcome.win?'🍀 *SORTE! Você encontrou R$ 90.000!*':'💀 *AZAR! A caixa era uma armadilha!*\n💸 Perdeu *R$ '+Math.abs(outcome.delta).toLocaleString('pt-BR')+'*')+'\n💰 Carteira: *R$ '+outcome.balance.toLocaleString('pt-BR')+'*\n⏳ Próxima tentativa em 5 minutos.')
continue
}
if(cmd==='sacrificar'){
try{
const position=Number(args[0])
if(!Number.isSafeInteger(position)||position<1){
const state=await getPetCollectionState(sender)
if(!state.pets.length){ await reply('🐾 Você ainda não tem pets. Use *!invocarpet* para invocar um lendário.'); continue }
setQuickFlow(chat,sender,'pet_collection_categories',{mode:'sacrifice'},5*60*1000)
await reply(petCollectionMenuText(state.pets,{mode:'sacrifice',isLegendary:isCollectionLegendary}))
continue
}
if(String(args[1]||'').toLowerCase()==='confirmar'){
await reply('🛡️ Por segurança, não é mais possível sacrificar diretamente por comando.\nUse *!sacrificar* → categoria → pet → *2* → *1* para confirmar.')
continue
}
const state=await getPetCollectionState(sender)
const pet=state.pets[position-1]
if(!pet?.id){
await reply('🐾 Número inválido. Use *!sacrificar* para escolher pela categoria, ou *!pets* para ver os números antigos.')
continue
}
if(pet.active||state.teamIds.has(Number(pet.id))||state.expeditionIds.has(Number(pet.id))){
await reply('🔒 *PET PROTEGIDO*\n\n*'+pet.name+'* não pode ser sacrificado enquanto estiver equipado, no time ou em expedição.\nUse *!sacrificar* para ver a coleção por categoria.')
continue
}
setQuickFlow(chat,sender,'pet_collection_sacrifice_confirm',{
petId:pet.id,category:10,mode:'sacrifice',species:pet.species,petName:pet.name
},90*1000)
await reply(petCollectionSacrificeText(pet,{money:fmt,isLegendary:isCollectionLegendary}))
}catch(err){
await reply('⚠️ *Não foi possível abrir o sacrifício.*\n'+String(err?.message||'Tente novamente.'))
}
continue
}
if(['reliquias','reliquia','insignias','insignia'].includes(cmd)){
try{
const selection=String(args[0]||'').trim().toLowerCase()
const cleanEffect=value=>String(value||'').replace(/\s*\(sem PvP\)/gi,'').trim()
if(selection){
const before=await relicStatus(sender)
const chosen=selection==='0'||selection==='nenhuma'?null:before.items[Number(selection)-1]
if(!chosen&&selection!=='0'&&selection!=='nenhuma')throw Error('Escolha o número de uma insígnia sua.')
const activated=await selectRelic(sender,chosen?.id||'nenhuma')
await reply(activated?[
'✅ *INSÍGNIA EQUIPADA*',
'',
'⚜️ *'+activated.name+'*',
'   '+cleanEffect(activated.effect),
'',
'🔒 Uma ativa por vez • Sem bônus no PvP.'
].join('\n'):'✅ *INSÍGNIA DESEQUIPADA*')
}else{
const state=await relicStatus(sender)
const lines=[
'⚜️ *MINHAS INSÍGNIAS*',
'🔒 Uma ativa por vez • Sem bônus no PvP',
''
]
if(!state.items.length){
lines.push('📭 Você ainda não possui insígnias.','')
}else{
state.items.forEach((item,n)=>{
const active=state.active?.id===item.id
lines.push((active?'🟢':'⚪')+' *'+(n+1)+'. '+item.name+'*'+(active?' ✅ *EQUIPADA*':''))
lines.push('   '+cleanEffect(item.effect))
lines.push('')
})
}
lines.push('──────────────')
lines.push('🎯 *Equipar:* !reliquias NÚMERO')
lines.push('🚫 *Desequipar:* !reliquias 0')
await reply(lines.join('\n'))
}
}catch(err){await reply('⚠️ Relíquias: '+String(err?.message||err))}
continue
}
if(['despertar','despertares','evoluirpersonagem'].includes(cmd)){
const sub=String(args[0]||'').toLowerCase()
if(['evoluir','confirmar'].includes(sub)){
try{
const result=await awakenCharacter(sender)
await reply(`🌟 *DESPERTAR ${result.tier.roman} CONCLUÍDO!*
🧙 ${result.className} — ${result.path}
❤️ +${result.tier.hp} HP máximo
⚔️ +${result.tier.atk} ATK base
🛡️ +${result.tier.def} DEF base
💰 Custo: R$ ${fmt(result.tier.cost)}
🏦 Saldo restante: R$ ${fmt(result.balance)}
⚜️ Sua passiva original continua ativa.
🌟 ${getAwakeningSkillDescriptions(result.classId||'')[result.tier.stage-1]||'Aprimoramento de atributos confirmado.'}
${result.tier.stage===5?'🏆 Sua jornada de cinco despertares está completa.':''}
📜 Use *!despertar* para ver o próximo estágio.`)
}catch(err){
await reply('⚠️ *Despertar não concluído.*\n\n'+String(err?.message||'Verifique nível, missões e saldo.'))
}
}else{
const prog=await getAwakeningStatus(sender)
if(!prog.tier){
await reply(`🌌 *DESPERTAR MÁXIMO*
🏆 ${prog.className} — ${prog.path}
✨ Todas as cinco etapas concluídas.
⚜️ Passiva original preservada.
🌟 *HABILIDADES DESBLOQUEADAS (BOSS/RAID)*
${getAwakeningSkillDescriptions(prog.classId).slice(0,prog.stage).map((desc,i)=>'✅ Despertar '+['I','II','III','IV','V'][i]+': '+desc).join('\n')}
📖 Use *!habilidades* para consultar também os efeitos em PvP.`)
}else{
const t=prog.tier
let msg=`🌌 *JORNADA DO DESPERTAR*
🧙 Classe: *${prog.className}*
⚜️ Caminho: *${prog.path}*
🏅 Concluídos: *${prog.stage}/5*
✨ Próximo: *DESPERTAR ${t.roman}*
🔓 Nível exigido: *${t.level}* • Seu nível: *${prog.level}*
📜 *MISSÕES DA CLASSE*
`
for(const m of prog.quests) msg+=`• ${m.done===m.target?'✅':'⬜'} ${m.label}: *${m.done}/${m.target}*\n`
const skills=getAwakeningSkillDescriptions(prog.classId)
const unlocked=skills.slice(0,Math.min(5,prog.stage))
if(unlocked.length){
msg+='\n🌟 *HABILIDADES DESBLOQUEADAS (BOSS/RAID)*\n'
unlocked.forEach((desc,i)=>msg+=`✅ Despertar ${['I','II','III','IV','V'][i]}: ${desc}\n`)
}
if(prog.stage<5&&skills[prog.stage])msg+=`\n🔒 Próxima habilidade: ${skills[prog.stage]}\n`
msg+=`
🏆 *EVOLUÇÃO DO ESTÁGIO*
❤️ +${t.hp} HP • ⚔️ +${t.atk} ATK • 🛡️ +${t.def} DEF
💰 Custo apenas ao despertar: *R$ ${fmt(t.cost)}*
🏦 Seu saldo total: *R$ ${fmt(prog.balance)}*
${prog.ready?'✅ Missões e nível completos!':'⏳ Complete os requisitos para evoluir.'}
${prog.ready?'👉 Use *!despertar evoluir* para confirmar.':'📈 As missões não expiram e ficam acumuladas.'}
⚖️ Passivas originais preservadas. As habilidades possuem efeitos específicos em PvP e PvE. Use *!habilidades* para conferir.
🔁 Trocar de classe preserva os estágios concluídos e reinicia apenas as missões do estágio pendente.
${t.stage===5?'🤝 Despertar V: as Raids cooperativas exigem pelo menos 2 jogadores com 2%+ do dano cada.':''}`
await reply(msg)
}
}
continue
}
if(cmd==='classe'||cmd==='class'){
const classes=Object.values(SELECTABLE_PLAYER_CLASSES)
const raw=String(args[0]||'').trim().toLowerCase()
if(!raw){
const lines=classes.map((c,n)=>`${n+1}. ${c.name} — ${c.role} | HP ${c.hp>=0?'+':''}${c.hp} | ATK ${c.atk>=0?'+':''}${c.atk} | DEF ${c.def>=0?'+':''}${c.def} | SPD ${c.spd>=0?'+':''}${c.spd}\n⚜️ ${getClassPassive(c.id)?.name}: ${getClassPassive(c.id)?.description}`)
await reply('🧙 *CLASSES DO ALPHA*\n\n'+lines.join('\n')+'\n\n🎁 A primeira escolha é grátis.\n📜 Depois, cada troca exige *1 Pergaminho de Reclassificação*.\n🔓 Sem tempo de espera entre trocas; cada nova classe consome 1 Pergaminho.\n\nUse *!classe número* ou *!classe id*.')
continue
}
let chosen=/^\d+$/.test(raw)?classes[Number(raw)-1]:classes.find(c=>c.id===raw||c.name.toLowerCase()===raw)
if(!chosen){await reply('❌ Classe inválida. Use *!classe*.');continue}
const result=await setPlayerClass(sender,chosen.id)
await reply(`🧙 *${chosen.name.toUpperCase()} ATIVO*\n❤️ ${result.stats.hp}/${result.stats.maxHp} HP (com equipamentos) • ⚔️ ${result.stats.atk} ATK base • 🛡️ ${result.stats.def} DEF base • 💨 ${result.stats.spd} SPD base\n⚜️ *${getClassPassive(chosen.id)?.name}* — ${getClassPassive(chosen.id)?.description}\n📋 Use *!status* para ver todos os atributos com itens.`)
continue
}
if(cmd==='web'){
// O pedido no grupo vincula o contexto, mas não dispara DM proativa:
// somente responder a !web recebido no privado, que usa o fluxo de resposta
// já confirmado funcional e evita mensagens com "Aguardando mensagem".
if(isGroup){
  if(!String(sender||'').endsWith('@s.whatsapp.net')){
    await reply('🔐 Por segurança, não consegui confirmar seu contato privado. Envie *!web* diretamente ao bot. Nenhum código foi publicado no grupo.')
    continue
  }
  const pending=await prepareWebGroupLink(sender,chat)
  const remainingMinutes=Math.max(1,Math.ceil((Number(pending.expiresAt)-Date.now())/60000))
  await reply('🔐 Para receber o código do Alpha RPG, abra a conversa privada com o Alpha Bot e envie *!web*.\n✅ O vínculo com este grupo foi reservado por *'+remainingMinutes+' minutos*.\n🔒 Nenhum código ou link de acesso será mostrado no grupo.')
  continue
}
const linkedGroup=await consumePendingWebGroupLink(sender)
const link=await createWebLinkCode(sender,linkedGroup)
const expiresMin=Math.max(1,Math.ceil((Number(link.expiresAt)-Date.now())/60000))
const groupLine=link.chatJid
? '🔗 Seu acesso foi vinculado ao grupo onde você solicitou o link.'
: 'ℹ️ Código gerado no privado. Para vincular Bosses/Raids do grupo, use *!web* no grupo e depois *!web* aqui no privado.'
const urlLine=link.url
? `\n🌐 *TOQUE AQUI PARA ENTRAR DIRETO:*\n${link.url}`
: '\n🌐 Abra o RPG Web e informe este código na tela de conexão.'
const privateMessage=`🌐 *CONECTAR ALPHA RPG WEB*\n\n🔐 Código: *${link.code}*\n⏳ Expira em: *${expiresMin} min*\n\n${groupLine}${urlLine}\n\n✅ *Primeiro acesso:* abra o link e crie uma senha para seu telefone confirmado pelo WhatsApp.\n🔑 *Já tem senha?* Entre no site com telefone e senha. Este código também permite recuperar o acesso.\n⚠️ Código de uso único. Não compartilhe.`
await reply(privateMessage)
continue
}
const carp=await resolvePlayerCarpinar(sender)
if(carp?.completed){
if(Number(carp.hours||0)>=1) await progressAlphaContract(sender,'carpinar').catch(err=>console.error('[Contratos] carpinar',err?.message||err))
await reply(`🌾 *SERVIÇO CONCLUÍDO!*
⏱️ Jornada: *${Number(carp.hours||0)}h*
✨ XP recebido: *+${Number(carp.xp||0)}*
💰 Dinheiro recebido: *R$ ${fmt(Number(carp.cash||0))}*
${carp.found?(carp.found.type==='cash'?`🍀 Enquanto carpia você encontrou: *R$ ${fmt(carp.found.cash)} extras!*`:`🍀 Enquanto carpia você encontrou: *${carp.found.qty}x ${carp.found.label}!*`):'🌿 Nenhum achado extra desta vez.'}
${carp.rareBoxDrop?'🎁 *ACHOU UMA CAIXA RARA ENQUANTO CARPINAVA!* Ela foi para seu inventário.':'🎁 Nenhuma Caixa Rara apareceu desta vez.'}
✅ Você voltou e já pode usar os comandos normalmente.`)
}
if(carp?.active){
if(cmd==='carpinar'){
return await reply(`🌾 *VOCÊ ESTÁ CARPINANDO*
⏳ Falta: *${duration(carp.remaining)}*
✨ XP ao concluir: *+${Number(carp.xp_reward||0)}*
💰 Dinheiro ao concluir: *R$ ${fmt(Number(carp.cash_reward||0))}*
🎁 Chance de Caixa Rara: *${Math.round(Number(CARPINAR_MENU.find(x=>x.hours===Number(carp.hours))?.boxChance||0))}%*
🚪 Para sair antes: *!carpinarsair*`)
}
if(cmd==='carpinarsair'){
const total=Math.max(1,Number(carp.ends_at)-Number(carp.started_at))
const ratio=Math.min(1,Number(carp.remaining||0)/total)
const fee=Math.max(1500,Math.ceil((1500+13500*ratio)/100)*100)
setQuickFlow(chat,sender,'carpinar_exit_confirm',{quotedFee:fee},90000)
return await reply(`🚪 *SAIR DO CARPINAR?*
⏳ Ainda faltam: *${duration(carp.remaining)}*
💸 Taxa para sair agora: *R$ ${fmt(fee)}*
✨ Você recebe XP proporcional ao tempo já trabalhado.
💰 O dinheiro também será proporcional.
🎁 Saindo antes, você *perde a chance da Caixa Rara*.
1️⃣ *Sair agora*
2️⃣ *Continuar carpindo*`)
}
return await reply(`🌾 Você está carpindo e não pode usar outros comandos agora.
⏳ Falta: *${duration(carp.remaining)}*
✨ Ao concluir: *+${Number(carp.xp_reward||0)} XP*
💰 Ao concluir: *R$ ${fmt(Number(carp.cash_reward||0))}*
Use *!carpinar* para ver o status ou *!carpinarsair* para encerrar antes.`)
}
if(cmd==='carpinarsair'){
await reply('🌾 Você não está carpindo.')
continue
}
if(cmd==='carpinar'){
const bossBusy=[...bossSessions.keys()].some(key=>key.endsWith('|'+sender))
if(bossBusy){
await reply('👹 Você está em uma sessão automática de Boss. Espere ela terminar antes de carpinar.')
continue
}
const activeLote=await getRaidLoteJob(db,sender)
if(activeLote&&['queued','running'].includes(activeLote.status)){
await reply('⚔️ Você já está no Raidlote. Aguarde o término ou cancele o pacote antes de carpinar.')
continue
}
const option=Number(args[0]||0)
if(option){
const choice=CARPINAR_MENU.find(x=>x.option===option)
if(!choice){
await reply('🌾 Opções válidas: *1, 2, 3, 4, 5 ou 6*. Use *!carpinar* para ver os tempos.')
continue
}
clearQuickFlow(chat,sender)
const r=await startPlayerCarpinar(sender,choice.hours)
await reply(`🌾 *VOCÊ FOI CARPINAR!*
⏳ Jornada: *${r.hours}h*
✨ XP ao concluir: *+${r.xp_reward}*
💰 Dinheiro ao concluir: *R$ ${fmt(r.cash_reward)}*
🎁 Chance de Caixa Rara: *${Math.round(Number(r.rare_box_chance||0)*100)}%*
🕒 Tempo restante: *${duration(r.remaining)}*
🔒 Até terminar, nenhum outro comando poderá ser usado e você não poderá ser roubado ou atacado.
🚪 Saída antecipada: *!carpinarsair*`)
continue
}
setQuickFlow(chat,sender,'carpinar_select',{},5*60*1000)
await reply(
`🌾 *CARPINAR — TRABALHO AFK*
Escolha quanto tempo vai trabalhar:
1️⃣ *1 hora* — +140 XP • R$ 300 • 🎁 1%
2️⃣ *2 horas* — +300 XP • R$ 650 • 🎁 2%
3️⃣ *4 horas* — +650 XP • R$ 1.400 • 🎁 4%
4️⃣ *6 horas* — +1.000 XP • R$ 2.200 • 🎁 6%
5️⃣ *8 horas* — +1.450 XP • R$ 3.200 • 🎁 8%
6️⃣ *12 horas* — +2.200 XP • R$ 5.000 • 🎁 12%
🎁 A porcentagem é a chance de encontrar *1 Caixa Rara* durante a jornada.
🔒 Durante o serviço você não poderá usar outros comandos e ficará protegido de roubo/ataque.
🚪 Se sair antes com *!carpinarsair*, paga uma taxa, recebe XP/dinheiro proporcional e não concorre à caixa.
0️⃣ Cancelar`
)
continue
}
const EVENT_ACTION_CMDS=new Set([
'daily','diario','trabalhar','work','trampo','all','tudo',
'uber','cltuber','centraluber','coletauber','vendermotorista','trocarmotorista','ifood','ifoodbike','coletar',
'dungeon','batalhar','battle','roubar','atacar','attack',
'boss','raid','lojaraid','entrar','go','iniciarraid',
'comprar','buy','compraritem','vender','sell',
'curar','usar','petaventura','descansar',
'depositar','deposit','dep','sacar','withdraw','saque','transferir','transfer',
'emprestimo','emprestar','aceitaremprestimo','recusaremprestimo','pagar','pagaremprestimo'
])
if(EVENT_ACTION_CMDS.has(cmd)){
const allowed=await allowEventPlayerAction(chat,sender,isOwner)
if(!allowed) continue
}
const sleep=await resolvePlayerSleep(sender)
if(sleep?.woke) await reply(`☀️ *VOCÊ ACORDOU!*\n🏠 Descanso: *${sleep.place}*\n✨ XP recebido: *+${sleep.xp_reward}*`)
const sleepAllowed=new Set(['dormir','sono','acordar','saldo','balance','bal','perfil','profile','menu','comandos','commands','atalhos','atalho','ping','meupet','statuspet','credito','dividas','emprestimos','pagar','pagaremprestimo','aceitaremprestimo','recusaremprestimo'])
// Administração não é ação de RPG: Owner pode comandar eventos enquanto dorme,
// exclusivamente no privado do Alpha; grupos e jogadores seguem bloqueados.
const ownerPrivateAdmin= isOwner && !isGroup &&
  (['admin','ownermenu','adminmenu','donocomandos','eventoadm','eventodobro','dobroevento','ativar2x','eventoboss','bossevento','superbossevento'].includes(cmd) ||
   Object.hasOwn(ownerEventAliases,cmd))
if(sleep?.active&&!sleepAllowed.has(cmd)&&!ownerPrivateAdmin) return await reply(`😴 Você está dormindo em *${sleep.place}*.\n⏳ Acorda em *${duration(sleep.remaining)}*.\n🛡️ Enquanto dorme, não pode jogar, ser roubado ou atacado.`)
if(cmd==='acordar'){
if(sleep?.woke) continue
if(!sleep?.active){
await reply('😴 Você não está dormindo.')
continue
}
const total=Math.max(1,Number(sleep.ends_at)-Number(sleep.started_at))
const ratio=Math.min(1,Number(sleep.remaining||0)/total)
const fee=Math.max(1500,Math.ceil((1500+13500*ratio)/100)*100)
setQuickFlow(chat,sender,'wake_confirm',{quotedFee:fee},90000)
await reply(`⏰ *ACORDAR AGORA?*\n\n🏠 Local: *${sleep.place}*\n⏳ Falta: *${duration(sleep.remaining)}*\n💸 Custo para acordar agora: *R$ ${fmt(fee)}*\n\n1️⃣ *Sim, acordar*\n2️⃣ *Não, continuar dormindo*\n\n_O valor cai conforme o horário normal de acordar se aproxima._`)
continue
}
if(['dormir','sono'].includes(cmd)){
if(sleep?.woke) continue
if(sleep?.active){
await reply('😴 Você já está dormindo em *'+sleep.place+'*.\n⏳ Falta *'+duration(sleep.remaining)+'*.')
continue
}
const hours=Number(args[0]||0)
if(hours&&![1,4,8].includes(hours)){
await reply('😴 Durações disponíveis: *1, 4 ou 8 horas*. Use *!dormir* para escolher pelo menu.')
continue
}
if(!hours){
const options=await getSleepOptions(sender)
setQuickFlow(chat,sender,'sleep_select',{},90000)
await reply(sleepOptionMessage(options))
continue
}
const r=await startPlayerSleep(sender,hours)
if(r.woke){
await reply('☀️ *VOCÊ ACORDOU!*\n\n✨ +'+fmt(r.xp_reward)+' XP. Use *!dormir* novamente para descansar.')
}else if(!r.started){
await reply('😴 Você já está dormindo em *'+r.place+'*.\n⏳ Falta *'+duration(r.remaining)+'*.')
}else{
clearQuickFlow(chat,sender)
await reply(sleepStartedMessage(r))
}
continue
}
if(isGroup && !isOwner && !['termos','statusgrupo','assinar','plano','preco','pedido','configgrupo','configuragrupo','suporte','support','ajuda','chamado'].includes(cmd)){
let license=await getGroupLicense(chat)
if(!license) license=await ensureGroupTrial(chat)
if(!groupLicenseIsActive(license)){
// Temporary, zero-cost pilot only; no normal gameplay is unlocked.
if(!classesOnlyRebootEnabled()&&['leilao','lance','leilaoteste','lanceteste'].includes(cmd) &&
  await handleAuctionNotificationPilotCommand({cmd,args,sender,name:msg.pushName||'Jogador',chat,reply:message=>sock.sendMessage(chat,{text:message})})) continue
return await reply(
`🔒 *ALPHA BOT BLOQUEADO NESTE GRUPO*
O período de acesso terminou ou este grupo foi bloqueado.
💚 Plano simbólico: *R$ 2 por 30 dias*
📄 Leia: *${prefix}termos*
📅 Consulte: *${prefix}statusgrupo*
Fale com o responsável pelo Alpha Bot para ativação.`
)
}
}
if(isGroup && !isOwner){
const ECONOMY_CMDS=new Set(['economia','eco','saldo','balance','bal','daily','diario','streak','sequencia','sequência','trabalhar','work','trampo','all','tudo','uber','ifood','ifoodbike','depositar','deposit','dep','sacar','withdraw','saque','pix','transferir','transfer','ranking','rank','top','loja','shop','comprar','buy','vender','sell','troca','aceitartroca','recusartroca','piada','joke','horoscopo','horóscopo','npcs','mercadores','comerciantes','mercadoalpha','lojanpc','npc','falarnpc','comprarnpc','npccomprar'])
const RPG_CMDS=new Set(['dano','perfil','profile','fazol','fazol','setfoto','fotoperfil','avatar','removerfoto','resetfoto','fotowpp','rpg','status','compare','comparar','nivel','nível','batalhar','batalha','battle','duelo','rankingrpg','rankrpg','toprpg','dungeon','masmorra','roubar','roubo','raid','raidstatus','chaveraid','lojaraid','entrar','go','entrarraide','iniciarraide','cancelarraide','cancelarraid','raidcancelar','raidcancel','coleiras','comprarcoleira','fabricarcoleira','equiparcoleira','removercoleira'])
const GAME_CMDS=new Set(['games','jogos','minigames','minigame','roleta','cara','coroa','ppt','forca','letra','palavra','quiz','resposta','numero','adivinhar','chute','boss','atacar'])
const PROGRESS_CMDS=new Set(['progressao','progressão','progresso','missoes','missões','missions','resgatarmissoes','resgatarmissao','claimmissions','cla','clã','clacofre','claajuda','clãajuda','criarcla','criarclã','claconvidar','clãconvidar','convidarcla','claaceitar','clãaceitar','aceitarcla','clapromover','clãpromover','claexpulsar','clãexpulsar','cladoar','clãdoar','doarcla','saircla','sairclã','clas','clãs','rankingclas','topclas','rankdoacoes','rankingdoacoes','topdoadores','cladoadores','rankdoacoesclas','casas','imoveis','imóveis','comprarcasa','minhacasa','casa','carros','concessionaria','concessionária','comprarcarro','garagem','meuscarros','motos','motocicletas','comprarmoto','minhasmotos','garagemmotos','negocios','negócios','comprarnegocio','comprarnegócio','meusnegocios','meusnegócios','coletar','vendercarro','vendermoto','venderbike','venderbicicleta','patrimonio','patrimônio','rankingpatrimonio','rankingpatrimônio','toppatrimonio','carpinar','carpinarsair','minerar','picaretas','comprarpicareta','repararpicareta','contratos','quadro','quadrocontratos','missoeshora','missoesdahora','aceitarcontrato','contratoaceitar','resgatarcontrato','contratoresgatar','karma','honra','reputacao','reputação','buffxp','bonusxp','expbuff','experiencia','usarxp','ativarxp','natal','ampulhetas','natalrank','ranknatal'])
let key=null,label=null
if(ECONOMY_CMDS.has(cmd)){ key='economy_enabled'; label='Economia' }
else if(RPG_CMDS.has(cmd)){ key='rpg_enabled'; label='RPG' }
else if(GAME_CMDS.has(cmd)){ key='games_enabled'; label='Minigames' }
else if(PROGRESS_CMDS.has(cmd)){ key='progression_enabled'; label='Progressão' }
if(key && !(await groupModuleEnabled(chat,key))){
return await reply(`🔒 *${label}* foi desativado pelo administrador deste grupo.`)
}
}
if(miningRuntimeEnabled()&&await handleMiningCommand({
  db,cmd,args,sender,chat,messageId:String(msg?.key?.id||''),reply,
  setFlow:(next,values,ttl)=>setQuickFlow(chat,sender,next,values,ttl),clearFlow:()=>clearQuickFlow(chat,sender)
}))continue
if(['sticker','s','stiker','fig','figurinha'].includes(cmd)){
const source=stickerMediaOf(msg)
if(!source){
return await reply(
`🖼️ *CRIAR FIGURINHA*
Responda uma *foto*, *vídeo* ou *figurinha* com *${prefix}sticker*.
Também funciona enviando uma foto/vídeo com *${prefix}sticker* na legenda.
🎬 Vídeos usam os primeiros segundos automaticamente.`
)
}
const stickerNode=source.raw?.message?.[source.type]
const stickerLength=stickerNode?.fileLength
const stickerBytes=Number(stickerLength?.toString?.() || stickerLength || 0)
const stickerMaxBytes=source.type==='videoMessage' ? 3*1024*1024 : 2*1024*1024
if(!Number.isSafeInteger(stickerBytes)||stickerBytes<=0||stickerBytes>stickerMaxBytes){
return await reply('❌ Mídia sem tamanho válido ou muito grande. Para figurinha, envie imagem até 2 MB ou vídeo até 3 MB.')
}
declaredMediaBytes(stickerNode,stickerMaxBytes)
if(stickerCommandBusy)return await reply('⏳ Há uma figurinha em processamento. Tente novamente quando ela terminar.')
if(commandMediaUploads.remaining===0 || !commandMediaDownloads.reserve(stickerBytes)){
return await reply('⏳ O limite de mídia desta hora foi atingido. Os comandos RPG continuam disponíveis normalmente.')
}
stickerCommandBusy=true
try{
await sock.sendMessage(chat,{react:{text:'⏳',key:msg.key}})
}catch{}
try{
const media=await downloadBoundedMedia(signal=>downloadMediaMessage(
source.raw,
'stream',
{options:{timeout:30000,signal}},
{
logger,
reuploadRequest:sock.updateMediaMessage
}
),Math.min(stickerBytes,stickerMaxBytes),{
onBytes:bytes=>countBandwidth('mediaDownloaded',bytes)
})
const customPack=args.join(' ').trim().slice(0,64)
const sticker=await toStickerBuffer(media,{
packName:customPack || 'Alpha Bot',
packPublish:'Alpha Bot'
})
if(sticker.length>COMMAND_MEDIA_OUTPUT_LIMIT)throw new Error('A figurinha gerada excedeu 512 KB. Use uma imagem mais simples ou um vídeo menor.')
if(!commandMediaUploads.reserve(sticker.length))throw new Error('O limite de envio de mídia desta hora foi atingido. Tente novamente mais tarde.')
countBandwidth('mediaUploadPayloadSubmitted',sticker.length)
await sock.sendMessage(
chat,
{
sticker,
mimetype:'image/webp',
contextInfo:{forwardingScore:0,isForwarded:false}
},
{quoted:msg}
)
try{
await sock.sendMessage(chat,{react:{text:'✅',key:msg.key}})
}catch{}
}catch(err){
console.error('[sticker] erro',err?.message||'conversion_failed')
try{
await sock.sendMessage(chat,{react:{text:'❌',key:msg.key}})
}catch{}
const reason=String(err?.message||'')
await reply('❌ '+(/tamanho|limite|512 KB|30 segundos|Mídia|mídia/.test(reason)?reason:'Não consegui criar a figurinha. Tente outra foto ou um vídeo menor.'))
}finally{stickerCommandBusy=false}
} else if(['suporte','support','ajuda'].includes(cmd)){
if(await isSupportRestrictedInGroup(chat)){
await reply(SUPPORT_ONLY_PAGANTES_MESSAGE)
continue
}
setQuickFlow(chat,sender,'support_menu',{},10*60*1000)
await reply(
`🆘 *SUPORTE ALPHA BOT*
Como podemos ajudar?
1️⃣ 💳 Pagamento / assinatura
2️⃣ 🛠️ Problema técnico
3️⃣ ❓ Dúvida sobre comandos
4️⃣ 🐞 Reportar erro / bug
5️⃣ 💬 Outro assunto
0️⃣ Sair`
)
} else if(['chamado'].includes(cmd)){
const code=String(args[0]||'').toUpperCase()
if(!code) return await reply(`Uso: *${prefix}chamado SUP-XXXXXX*`)
const ticket=await getSupportTicket(code)
if(!ticket || (!isOwner && ticket.requester_jid!==sender)){
return await reply('❌ Chamado não encontrado.')
}
const statusLabel={open:'ABERTO',answered:'RESPONDIDO'}[ticket.status]||String(ticket.status||'').toUpperCase()
await reply(
`🆘 *${ticket.code}*
Status: *${statusLabel}*
Categoria: *${ticket.category}*
Criado: *${fmtDate(ticket.created_at)}*
${ticket.answer?'\n💬 Resposta:\n'+ticket.answer:''}`
)
} else if(['responder','responderchamado'].includes(cmd)){
if(!isOwner) return await reply('⛔ Comando não disponível para Beta.')
const code=String(args[0]||'').toUpperCase()
const answer=args.slice(1).join(' ').trim()
if(!code || !answer) return await reply(`Uso: *${prefix}responder SUP-XXXXXX sua resposta*`)
const ticket=await answerSupportTicket(code,sender,answer)
let delivered=false
try{
await sock.sendMessage(ticket.requester_jid,{text:
`🆘 *RESPOSTA DO SUPORTE ALPHA BOT*
Protocolo: *${ticket.code}*
💬 ${answer}
Se precisar de mais ajuda, use *!suporte*.`
})
delivered=true
}catch(err){
console.error('[suporte] falha ao enviar resposta',err?.message||err)
}
await reply(`✅ Chamado *${ticket.code}* respondido. ${delivered?'Resposta entregue.':'Não foi possível entregar automaticamente.'}`)
} else if(['regras','rules'].includes(cmd)){
if(!isGroup) return await reply('📜 Use este comando em um grupo.')
const st=await getCommunitySettings(chat)
await reply(st.rules_text ? `📜 *REGRAS DO GRUPO*\n\n${st.rules_text}` : '📜 Este grupo ainda não definiu regras.')
} else if(['setregras'].includes(cmd)){
if(!isGroup || !(await senderIsGroupAdmin(chat,sender))) return await reply('🔒 Apenas administradores do grupo podem definir as regras.')
const rules=args.join(' ').trim()
if(!rules) return await reply(`Uso: *${prefix}setregras texto das regras*`)
await setGroupRules(chat,rules,sender)
await reply('✅ Regras do grupo atualizadas.')
} else if(['advertir','aviso','avisos','limparavisos'].includes(cmd)){
if(!isGroup) return await reply('🛡️ Use este comando em um grupo.')
const targetRaw=mentionsOf(msg)[0]
if(!targetRaw) return await reply(`Uso: *${prefix}${cmd} @pessoa*`)
const target=await resolvePlayerJid(sock,chat,targetRaw,msg)
if(cmd==='avisos'){
const n=await getGroupWarnings(chat,target)
return await reply(`⚠️ Esta pessoa possui *${n} aviso(s)*.`,{mentions:[targetRaw]})
}
if(!(await senderIsGroupAdmin(chat,sender))) return await reply('🔒 Apenas administradores podem alterar avisos.')
if(cmd==='limparavisos'){
await clearGroupWarnings(chat,target)
return await reply('✅ Avisos zerados.',{mentions:[targetRaw]})
}
const n=await addGroupWarning(chat,target)
await reply(`⚠️ Advertência registrada. Total: *${n}/3*.`,{mentions:[targetRaw]})
} else if(['abrirgrupo','fechargrupo'].includes(cmd)){
if(!isGroup || !(await senderIsGroupAdmin(chat,sender))) return await reply('🔒 Apenas administradores podem alterar o grupo.')
try{
await sock.groupSettingUpdate(chat,cmd==='fechargrupo'?'announcement':'not_announcement')
await reply(cmd==='fechargrupo'?'🔒 Grupo fechado. Apenas administradores podem enviar mensagens.':'🔓 Grupo aberto para mensagens.')
}catch{ await reply('🤖 Preciso ser administrador para alterar essa configuração.') }
} else if(['pet','pets','adotar','nomepet','petnome','meupet','meuspets','usarpet','equiparpet','timepet','sinergia','sinergias','statuspet','alimentar','banho','descansar','passear','treinarpet','aventurapet','petaventura','rankpet','duelopet','expedicaopet','expedicoespet','expedicaopetsair','coleiras','comprarcoleira','fabricarcoleira','equiparcoleira','removercoleira'].includes(cmd)){
try{
const expeditionTraitText=t=>{
const itemNames={pocao_pet_comum:'Poção de Pet Comum',pocao_pet_rara:'Poção de Pet Rara',pocao_p:'Poção Pequena',caixa_sorte:'Caixa da Sorte',caixa_rara:'Caixa Rara'}
const parts=[]
if(Number(t?.xp||0)>0) parts.push(`+${Math.round(Number(t.xp)*100)}% XP`)
if(Number(t?.cash||0)>0) parts.push(`+${Math.round(Number(t.cash)*100)}% dinheiro`)
if(t?.item&&Number(t?.itemChance||0)>0) parts.push(`${Math.round(Number(t.itemChance)*100)}% chance de ${itemNames[t.item]||t.item}`)
return parts.length?parts.join(' • '):'sem bônus extra'
}
if(cmd==='expedicaopetsair'){
const requested=String(args[0]||'').trim()
if(requested.toLowerCase()==='todos'){
const out=await cancelAllPetExpeditions(sender)
clearQuickFlow(chat,sender)
const count=out.cancelled.length
let text=count
  ? `✅ *EXPEDIÇÕES CANCELADAS*\n\n🐾 *${count} pet(s)* retornaram imediatamente.`
  : '🧭 Nenhuma expedição em andamento para cancelar.'
if(count){
for(const pet of out.cancelled)text+=`\n• *${pet.petName}* (ID ${pet.petId})`
text+='\n\n⚠️ Canceladas sem XP, dinheiro ou itens. Pets liberados para uso.'
}
if(out.completedPending>0)text+=`\n\n🎁 *${out.completedPending} expedição(ões) já concluída(s)* preservadas. Use *!expedicoespet* para receber as recompensas.`
return await reply(text)
}
if(requested){
if(!/^[0-9]+$/.test(requested))return await reply('🐾 Use *!expedicaopetsair* para escolher um pet, *!expedicaopetsair ID* para retirar um ou *!expedicaopetsair todos* para cancelar todos.')
const out=await cancelPetExpedition(sender,Number(requested))
return await reply(`✅ *PET RETIRADO DA EXPEDIÇÃO*\n\n🐾 *${out.petName}* (ID ${out.petId}) está disponível novamente.\n⏱️ Restavam *${duration(out.secondsRemaining)}*.\n⚠️ A viagem foi cancelada sem XP, dinheiro ou itens.\n🧭 Os outros pets continuam em suas expedições.`)
}
const nowSec=Math.floor(Date.now()/1000)
const all=await getPetExpeditions(sender)
const active=all.filter(x=>Number(x.ends_at)>nowSec)
const finished=all.length-active.length
if(!active.length){
return await reply(finished?'🧭 Nenhuma expedição em andamento para interromper. Há expedição(ões) concluída(s): use *!expedicoespet* para coletar os prêmios.':'🧭 Você não tem pets em expedição. Use *!expedicaopet* para enviar suas reservas.')
}
setQuickFlow(chat,sender,'pet_expedition_exit_select',{petIds:active.map(x=>Number(x.pet_id))},5*60*1000)
let text='🧭 *RETIRAR PET DA EXPEDIÇÃO*\n\n'
active.forEach((x,i)=>{text+=`${i+1}️⃣ *${x.pet_name}* — ID ${x.pet_id}\n   ⏱️ Restam *${duration(Math.max(0,Number(x.ends_at)-nowSec))}*\n`})
text+='\n⚠️ Retirar antes do prazo libera o pet, mas *cancela XP, dinheiro e itens* desta viagem. Outros pets não são afetados.\n\n👉 *Responda somente o número* do pet que deseja retirar.\n0️⃣ Cancelar • Menu válido por 5 minutos.'
if(finished)text+='\n\n🎁 Você também tem retorno(s) concluído(s). Use *!expedicoespet* para receber.'
return await reply(text)
}
if(cmd==='expedicoespet'){
const done=await resolvePetExpeditions(sender)
const active=await getPetExpeditions(sender)
let text='🧭 *EXPEDIÇÕES DE PETS*\n'
if(done.length){
text+='\n🎉 *RETORNOS E RECOMPENSAS RECEBIDAS*\n'
for(const x of done) text+=`• *${x.name}* — ✨ +${x.xp} XP • 💰 R$ ${fmt(x.cash)}${x.item?` • 🎁 ${x.item.name}`:''}\n`
}
if(active.length){
text+='\n⏳ *EM ANDAMENTO*\n'
for(const x of active){
text+=`\n• ID *${x.pet_id}* — *${x.pet_name}* — ${x.trait.label}\n  ⏱️ ${duration(Math.max(0,Number(x.ends_at)-Math.floor(Date.now()/1000)))} restantes\n  🎯 Garantido: *+${Number(x.pet_xp||0)} XP* • *R$ ${fmt(x.cash_reward)}*\n  🎁 Extra: ${expeditionTraitText(x.trait)}\n`
}
}else text+='\nNenhum pet está fora agora.'
text+='\n\n📌 Quando o tempo acabar, use *!expedicoespet* para receber e ver o resultado.\n💡 Enviar reservas: *!expedicaopet todos 8* (ou *!expedicaopet ID 8*).\n🧭 Retirar um pet antes do prazo: *!expedicaopetsair*.\n🧭 Retirar todos de uma vez: *!expedicaopetsair todos*.'
return await reply(text)
}
if(cmd==='expedicaopet'){
const done=await resolvePetExpeditions(sender)
const hours=Number(args[1]||4)
if(String(args[0]||'').toLowerCase()==='todos'){
const r=await startAllPetExpeditions(sender,hours)
let text=`🧭 *EXPEDIÇÕES INICIADAS!*
✅ *${r.started.length} pet(s)* reserva(s) enviados por *${r.hours}h*.
🐾 Pets do time e pet ativo protegidos.
`
for(const p of r.started) text+=`• *${p.pet_name}* (ID ${p.pet_id}) — +${p.pet_xp} XP • R$ ${fmt(p.cash_reward)}
`
text+=`
📌 Limite simultâneo: *${r.limit} pets*. A partir do 4º, o dinheiro diminui para proteger a economia, mas o XP de pet continua integral.
${r.remaining>0?`⚠️ ${r.remaining} reserva(s) ainda aguardam vaga.\n`:''}⏳ Consulte e colete com *!expedicoespet*.`
return await reply(text)
}
const petId=Number(args[0])
if(!petId){
const activeExpeditions=await getPetExpeditions(sender)
const busyIds=new Set(activeExpeditions.map(x=>Number(x.pet_id)))
const teamIds=new Set((await getPetTeam(sender)).map(p=>Number(p.id)))
const reservePets=(await listPets(sender)).filter(p=>!p.active&&!teamIds.has(Number(p.id)))
const pets=reservePets.filter(p=>!busyIds.has(Number(p.id)))
let text='🧭 *MANDAR PET EM EXPEDIÇÃO*\n\n'
if(done.length) text+=`🎉 ${done.length} pet(s) retornaram e as recompensas já foram creditadas.\n\n`
if(pets.length){
text+='🐾 *PETS DISPONÍVEIS*\n'
for(const p of pets){
const t=petExpeditionTrait(p.species)
text+=`• ID *${p.id}* — *${p.name}* Nv.${p.level} — ${t.label}\n  🎁 ${expeditionTraitText(t)}\n`
}
}else{
text+='🐾 *PETS DISPONÍVEIS*\nNenhum pet reserva livre no momento.\n'
}
if(activeExpeditions.length){
text+='\n⏳ *JÁ ESTÃO EM EXPEDIÇÃO*\n'
for(const x of activeExpeditions){
text+=`• ID *${x.pet_id}* — *${x.pet_name}* — volta em *${duration(Math.max(0,Number(x.ends_at)-Math.floor(Date.now()/1000)))}*\n`
}
}
text+='\n🎯 *RECOMPENSAS BASE GARANTIDAS*\n'+Object.entries(effectiveExpeditionPlans()).map(([h,p])=>'• *'+h+'h* — +'+p.xp+' XP • R$ '+fmt(p.cash)).join('\n')+'\n\n⭐ Bônus da espécie e chances de item são extras.'+(classesOnlyRebootEnabled()?'':' Dinheiro reduzido em 50% para o 4º–6º pet e em 75% do 7º em diante; XP integral.')+'\n\n👉 Individual: *!expedicaopet 4 8*\n🚀 Todos: *!expedicaopet todos 8*\n📌 Até *'+PET_EXPEDITION_MAX_CONCURRENT+' pets* simultâneos. Pets do time e ativo não podem ir.'
return await reply(text)
}
const r=await startPetExpedition(sender,petId,hours)
return await reply(`🧭 *EXPEDIÇÃO INICIADA!*\n\n🐾 *${r.pet_name}* — ${r.trait.label}\n⏱️ Tempo: *${r.hours}h*\n\n🎯 *GARANTIDO NO RETORNO*\n✨ Pet XP: *+${r.pet_xp}*\n💰 Dinheiro: *R$ ${fmt(r.cash_reward)}*\n\n🎁 *BÔNUS DA ESPÉCIE*\n${expeditionTraitText(r.trait)}\n\n📌 O pet fica indisponível durante a expedição. Quando o tempo acabar, use *!expedicoespet* para receber e conferir as recompensas.`)
}
if(['coleiras','comprarcoleira','fabricarcoleira','equiparcoleira','removercoleira'].includes(cmd)){
const catalog=getPetCollarCatalog()
if(!catalog.length)return await reply('Coleiras disponíveis somente na V2.')
if(cmd==='coleiras'){
 return await openCollarMenu(chat,sender,reply,'main',{petId:args[0]})
}
const selected=n=>catalog[Number(n)-1]?.id
if(cmd==='comprarcoleira'){
 const id=selected(args[0]);if(!id)return await reply('Escolha o número da coleira na loja de !coleiras.')
 const r=await buyPetCollar(sender,id);return await reply('✅ '+r.message)
}
if(cmd==='fabricarcoleira'){
 if(args[0]!=='confirmar')return await reply('A fabricação custa R$ 500.000 e os materiais de !coleiras. Confirme com !fabricarcoleira confirmar.')
 const r=await craftPetCollar(sender);return await reply('✅ '+r.message)
}
const petId=Number(args[0])
const id=cmd==='removercoleira'?null:selected(args[1])
if(!Number.isSafeInteger(petId)||petId<1||id===undefined)return await reply('Use !coleiras para equipar pelo menu, ou informe o ID do pet e o número da loja.')
const r=await equipPetCollar(sender,petId,id);return await reply('✅ '+r.message)
}
if(cmd==='pet'){
return await reply('🐾 *PETS DO ALPHA*\n\n🔮 *!invocarpet* — Altar de Pets Lendários\n🐾 *!meuspets* — sua coleção\n⚔️ *!equiparpet* — montar o time\n🧬 *!sinergia* — bônus dos times\n🛡️ *!coleiras* — equipamentos defensivos\n\n🔒 A adoção de pets comuns foi desativada. Pets existentes foram preservados.')
}
if(cmd==='pets'){
const pets=await listPets(sender)
if(!pets.length) return await reply('🐾 Você ainda não tem pets. Use *!invocarpet* para invocar um lendário.')
setQuickFlow(chat,sender,'pet_select',{pets},5*60*1000)
let text='🐾 *ESCOLHA SEU PET*\n\n'
pets.forEach((p,i)=>{
const bonus=petStatusBonus(p)
text+=`*${i+1}.* ${p.active?'🟢':'⚪'} *${p.name}* — ${p.species}\n   ${petIdentityTag(p.species)}\n   ⭐ Nv.${p.level} • ⚔️ ${p.power} • ✨ ${bonus.text}\n`
})
text+='\n🟢 = pet equipado agora\n\n👉 Mande apenas o *número* do pet que quer escolher.\n0️⃣ Cancelar'
return await reply(text)
}
if(cmd==='adotar'){
clearQuickFlow(chat,sender)
return await reply('🐾 *ADOÇÃO COMUM DESATIVADA*\n\nNão é mais possível comprar pets comuns.\n✅ Seus pets atuais continuam disponíveis.\n🔮 Use *!invocarpet* para invocar pets lendários com materiais de Raid.')
}
if(cmd==='duelopet'){
const targetRaw=mentionsOf(msg)[0]; if(!targetRaw) return await reply('Uso: *!duelopet @pessoa*')
const target=await resolvePlayerJid(sock,chat,targetRaw,msg)
const r=await petDuel(sender,target)
return await reply(`🐾⚔️ *DUELO DE PETS*\n\n🏆 ${r.winner.name} venceu ${r.loser.name} em *${r.rounds} rodada(s)*!\n❤️ ${r.winner.name}: *${r.winner.hp}/${r.winner.max_hp}*\n💔 ${r.loser.name}: *${r.loser.hp}/${r.loser.max_hp}*\n\n+25 XP para o vencedor • +10 XP para o derrotado.`,{mentions:[targetRaw]})
}
if(cmd==='sinergia'||cmd==='sinergias'){
const team=await getPetTeam(sender)
const active=petTeamSynergy(team)
let text='🧬 *SINERGIAS DE TIME PET*\n\n'
text+='Monte o time com *3 espécies diferentes do mesmo estilo*. 🃏 Coringas completam somente sinergias de um único estilo, com bônus proporcional: 2 originais + 1 Coringa = 2/3; 1 original + 2 Coringas = 1/3.\n\n'
text+='🪽 *ESQUADRÃO AÉREO — Voador*\n🎯 *+8 VEL +2% ATK*\n'
text+='Papagaio • Coruja • Águia • Gavião • Dragão • Corvo Abissal • Dragão Vulcânico • Fênix de Fogo • Fênix de Gelo • Grifo Celestial • Fênix Celestial • Dragão Corrompido • Fênix Alpha\n\n'
text+='🛡️ *MURALHA VIVA — Guardião*\n🎯 *+4% DEF* no Boss/Raid\n'
text+='Cachorro • Tartaruga • Panda • Cavalo de Guerra • Orca de Guerra • Baleia Colossal • Golem Ancestral • Colosso de Cristal • Rinoceronte Titânico • Guardião de Obsidiana • Leviatã de Gelo\n\n'
text+='🐾 *CAÇADA COORDENADA — Predador*\n🎯 *+2% ATK +2% CRIT* no Boss/Raid\n'
text+='Gato • Raposa • Lobo • Guepardo • Tigre • Leão • Moreia Sombria • Tubarão Abissal • *Urso Rúnico* • Lobo do Abismo • Cérbero Carmesim • Tigre Lunar • Leão Solar\n\n'
text+='✨ *ELO ARCANO — Místico*\n🎯 *+2% DEF +2,5% CRIT* no Boss/Raid\n'
text+='Coelho • Hamster • Gazela Mística • Cervo Místico • Unicórnio • Golfinho Celestial • Polvo Arcano • Salamandra Infernal • Imperador Abissal • Serpente Cósmica\n\n'
text+='💚 *VÍNCULO VITAL — Vital*\n🎯 *+8% HP máximo, -2% dano recebido e Coração Eterno (cura 5% HP uma vez por combate)*\n'
text+='Cervo da Aurora Viva • Guardião do Núcleo Vital • Quimera Rubra • Serafim da Vida Abissal • Leviatã da Eternidade\n\n'
if(active) text+='✅ *SUA SINERGIA ATUAL*\n'+active.label+' — *'+active.text+'*\n\n'
else text+='⚪ *Seu time atual não possui sinergia ativa.*\n\n'
text+='🃏 *LINCE ASTRAL — CORINGA DO LEILÃO*\n✅ Dois pets do mesmo estilo + Coringa: 2/3 do bônus da categoria.\n✅ Um pet de um estilo + dois Coringas: 1/3 do bônus daquela categoria.\n❌ Estilos diferentes, três Coringas ou espécies repetidas não ativam sinergia.\n\n💡 A ordem de Principal / Suporte / Reserva não altera a sinergia.\n👉 Use *!equiparpet* para montar e *!timepet* para conferir.'
return await reply(text)
}
if(cmd==='timepet'){
const team=await getPetTeam(sender)
const bySlot=s=>team.find(x=>Number(x.slot)===s)
const p1=bySlot(1),p2=bySlot(2),p3=bySlot(3)
let text='🐾 *SEU TIME PET*\n\n'
text+='1️⃣ *PRINCIPAL*\n'+(p1?`🐾 ${p1.name} — ${p1.species}\n🏷️ ${petStyleLabel(p1.species)}\n⭐ Nv.${p1.level} • ❤️ ${p1.hp}/${petMaxHp(p1.level,p1.xp,p1.species)}`:'— Vazio')+'\n\n'
text+='2️⃣ *SUPORTE*\n'+(p2?`🐾 ${p2.name} — ${p2.species}\n🏷️ ${petStyleLabel(p2.species)}\n⭐ Nv.${p2.level} • ❤️ ${p2.hp}/${petMaxHp(p2.level,p2.xp,p2.species)}`:'— Vazio')+'\n\n'
text+='3️⃣ *RESERVA*\n'+(p3?`🐾 ${p3.name} — ${p3.species}\n🏷️ ${petStyleLabel(p3.species)}\n⭐ Nv.${p3.level} • ❤️ ${p3.hp}/${petMaxHp(p3.level,p3.xp,p3.species)}`:'— Vazio')+'\n\n'
const synergy=petTeamSynergy(team)
if(synergy) text+=`✨ *SINERGIA — ${synergy.label}*\n${synergy.text}\n\n`
else if(team.length===3) text+='🧩 *Sinergia:* nenhuma ativa — combine 3 espécies distintas do mesmo estilo ou complete o mesmo estilo com um ou dois Coringas.\n\n'
if(classesOnlyRebootEnabled()){
const reward=profileCombatPetBonuses(p1,team).active
const percent=n=>Number((Number(n||0)*100).toFixed(2)).toLocaleString('pt-BR')
text+=`📊 *BÔNUS PASSIVOS DA EQUIPE — BOSS/RAID*\n⚔️ Dano: +${percent(reward.damage)}% • 🛡️ Defesa: +${percent(reward.defense)}%\n❤️ HP: +${percent(reward.hp)}% • 🎯 CRIT: +${percent(reward.crit)} p.p.\n🌀 Esquiva: +${percent(reward.dodge)} p.p.\n🍀 Lucky Drop: +${percent(reward.drop)}%\n✨ XP do personagem: +${percent(reward.xp)}%\nPrincipal 100% • Suporte 50% • Reserva 25% (sem exigir sinergia).\n\n`
}
text+='⚔️ Se o Principal cair no Boss/Raid, o Reserva entra automaticamente.\n🛟 O Suporte concede bônus passivos.\n👉 Use *!equiparpet* para montar o time.'
return await reply(text)
}
if(cmd==='equiparpet'){
const pets=await listPets(sender)
if(!pets.length) return await reply('🐾 Você ainda não tem pets.')
const pickTokens=String(args.join(' ')||'').trim().split(/[\s,;]+/).filter(Boolean)
const picks=pickTokens.map(Number).filter(Number.isInteger)
if(picks.length){
if(picks.length>3||new Set(picks).size!==picks.length||picks.some(n=>n<1||n>pets.length)) return await reply('🐾 Escolha de *1 a 3 pets*. Ex.: *!equiparpet 1,2,5*.')
const ids=picks.map(n=>pets[n-1].id)
const team=await setPetTeam(sender,ids,picks.length>1)
const bySlot=s=>team.find(x=>Number(x.slot)===s)
const synergy=petTeamSynergy(team)
return await reply('🐾 *TIME PET EQUIPADO!*\n\n1️⃣ Principal: *'+(bySlot(1)?.name||'Vazio')+'*\n2️⃣ Suporte: *'+(bySlot(2)?.name||'Vazio')+'*\n3️⃣ Reserva: *'+(bySlot(3)?.name||'Vazio')+'*'+(synergy?'\n\n✨ *'+synergy.label+'*\n🎯 Bônus: *'+synergy.text+'*':'')+'\n\n💡 O Reserva entra se o Principal cair; o Suporte participa das sinergias.')
}
const team=await getPetTeam(sender)
const bySlot=n=>team.find(x=>Number(x.slot)===n)
const synergy=petTeamSynergy(team)
if(team.length===3){
setQuickFlow(chat,sender,'pet_team_manage',{pets},5*60*1000)
let text='🐾 *GERENCIAR TIME PET*\n\n'
text+='1️⃣ Principal: *'+bySlot(1).name+'* — '+petStyleLabel(bySlot(1).species)+'\n'
text+='2️⃣ Suporte: *'+bySlot(2).name+'* — '+petStyleLabel(bySlot(2).species)+'\n'
text+='3️⃣ Reserva: *'+bySlot(3).name+'* — '+petStyleLabel(bySlot(3).species)+'\n'
if(synergy) text+='\n✨ *'+synergy.label+'*\n🎯 Bônus: *'+synergy.text+'*\n'
else text+='\n🧩 Sem sinergia ativa.\n'
text+='\n🔄 Qual slot deseja trocar?\n1️⃣ Principal\n2️⃣ Suporte\n3️⃣ Reserva\n4️⃣ Remontar o time inteiro\n0️⃣ Sair'
return await reply(text)
}
const slotById=new Map(team.map(x=>[Number(x.id),Number(x.slot)]))
setQuickFlow(chat,sender,'pet_team_select',{pets,replaceAll:true},5*60*1000)
let text='🐾 *MONTAR TIME PET*\n\n'
text+='1️⃣ Principal: *'+(bySlot(1)?.name||'— Vazio')+'*\n'
text+='2️⃣ Suporte: *'+(bySlot(2)?.name||'— Vazio')+'*\n'
text+='3️⃣ Reserva: *'+(bySlot(3)?.name||'— Vazio')+'*\n\n'
text+='*Seus pets disponíveis:*\n'
pets.forEach((p,i)=>{
const slot=slotById.get(Number(p.id))
const tag=slot===1?' 👑':slot===2?' 🛟':slot===3?' 🔄':''
const bonus=petStatusBonus(p)
text+='*'+(i+1)+'.* *'+p.name+'* — '+p.species+' • '+petStyleLabel(p.species)+' • Nv.'+p.level+tag+'\n'
text+='   '+petIdentityTag(p.species)+'\n   ✨ '+bonus.text+'\n'
})
text+='\n👉 Envie até *3 números de uma vez*, na ordem dos slots. Ex.: *1,2,3*\n1º Principal • 2º Suporte • 3º Reserva\n0️⃣ Cancelar'
return await reply(text)
}
if(cmd==='meuspets'){
const pets=await listPets(sender)
if(!pets.length) return await reply('🐾 Você ainda não tem pets. Use *!invocarpet* para invocar um lendário.')
setQuickFlow(chat,sender,'pet_collection_categories',{mode:'manage'},5*60*1000)
return await reply(petCollectionMenuText(pets,{mode:'manage',isLegendary:isCollectionLegendary}))
}
if(cmd==='usarpet'){
if(!args[0]) return await reply('🐾 Use *!meuspets* e depois *!usarpet ID*.')
const p=await selectPet(sender,args[0])
return await reply(p.already?`🐾 *${p.name}* já é seu pet ativo.`:`🐾 *PET ATIVO ALTERADO!*\n\n${p.name} (${p.species}) agora é seu companheiro ativo.\n⭐ Nv.${p.level} • ⚔️ ${p.power}\n❤️ ${p.hp}/${petMaxHp(p.level,p.xp,p.species)} • ⚡ ${p.energy}/${petMaxEnergy(p.level,p.species)}`)
}
if(cmd==='nomepet'||cmd==='petnome'){
const newName=args.join(' ').trim()
if(!newName) return await reply(`🐾 Uso: *${prefix}nomepet NovoNome* ou *${prefix}petnome NovoNome*\n💰 Custo: *R$ 1.000*`)
const p=await renamePet(sender,newName)
return await reply(`🐾 *NOME ALTERADO!*\n\n${p.oldName} agora se chama *${p.name}*.\n💰 Custo: *R$ ${fmt(p.fee)}*`)
}
if(cmd==='rankpet'){
const rows=await petLeaderboard(10)
return await reply('🏆 *RANKING DE PETS*\n\n'+rows.map((p,i)=>`${i+1}º ${p.name} — Nv.${p.level} • ⚔️ ${p.power} (${p.push_name||'Jogador'})`).join('\n'))
}
if(cmd==='meupet'||cmd==='statuspet'){
const p=await getPet(sender); if(!p) return await reply('🐾 Você ainda não tem pet. Use *!invocarpet* para invocar um lendário.')
const bonus=petStatusBonus(p)
return await reply(`🐾 *STATUS DO PET — ${p.name.toUpperCase()}*\n\n🧬 Espécie: *${p.species}*\n🎯 Perfil: *${petIdentityTag(p.species)}*\n🏷️ Tipo: *${petHpType(p.species)}*\n⭐ Nível: *${p.level}* • XP: *${p.xp}*\n⚔️ Poder: *${p.power}*\n❤️ HP: *${p.hp}/${petMaxHp(p.level,p.xp,p.species)}*\n🍖 Fome: *${p.hunger}/100*\n⚡ Energia: *${p.energy}/${petMaxEnergy(p.level,p.species)}*\n🏆 Duelos: *${p.wins}V / ${p.losses}D*${getPetCollarCatalog().length?'\n🛡️ Coleira: '+(petCollar(p.collar_id)?.name||'Consulte a coleção')+' • !coleiras':''}\n🧭 Especialidade de expedição: *${petExpeditionTrait(p.species).label}*\n\n👹 *BÔNUS NO BOSS*\n${bonus.label}\n✨ ${bonus.text}\n\nℹ️ Poder influencia duelos de pets, mas não aumenta o dano no Boss/Raid.\n💡 HP cresce conforme *espécie + nível + XP*. Se zerar, o pet sai da luta. *!descansar* recupera energia e 35% do HP.`)
}
if(cmd==='petaventura'){
const p=await petAdventure(sender)
return await reply(`🌍 *PET AVENTURA CONCLUÍDA!*\n\n🐾 *${p.name}* explorou até ficar sem energia.\n⚡ Energia gasta: *${p.energySpent}*\n💰 Dinheiro encontrado: *R$ ${fmt(p.cash)}*\n✨ XP do pet: *+${p.xpGain}*${p.powerGain?`\n⚔️ Poder: *+${p.powerGain}*`:''}\n\n❤️ HP: *${p.hp}/${petMaxHp(p.level,p.xp,p.species)}*\n⚡ Energia atual: *${p.energy}/${petMaxEnergy(p.level,p.species)}*. Use *!descansar*.`)
}
const action={alimentar:'alimentar',banho:'banho',descansar:'descansar',passear:'passear',treinarpet:'treinar',aventurapet:'aventura'}[cmd]
const p=await petAction(sender,action)
if(cmd==='treinarpet'){
 await creditDailyActivity(sender,'pet_train',1,'pet_train:'+p.last_action,reply)
 if(isGroup)await progressGroupMission(chat,sender,'pet_train',1,{sourceKey:'pet_train:'+sender+':'+p.last_action}).catch(err=>console.warn('[GROUP MISSION PET]',err?.message||err))
}
const actionResult=cmd==='descansar'?'descansou e recuperou energia e HP!':cmd==='banho'?'tomou banho!':'completou a ação!'
const petVitals=cmd==='descansar'
? `❤️ ${p.hp}/${petMaxHp(p.level,p.xp,p.species)} • ⚡ ${p.energy}/${petMaxEnergy(p.level,p.species)}`
: `❤️ ${p.hp}/${petMaxHp(p.level,p.xp,p.species)} • 🍖 ${p.hunger}/100 • ⚡ ${p.energy}/${petMaxEnergy(p.level,p.species)}`
await reply(`🐾 *${p.name}* ${actionResult}\nNível ${p.level} • XP ${p.xp} • Poder ${p.power}\n${petVitals}`)
}catch(err){ await reply('❌ '+(err?.message||'Não foi possível cuidar do pet.')) }
} else if(['conquistas','achievements'].includes(cmd)){
const rows=await getAchievements(sender)
await reply(rows.length?'🏆 *SUAS CONQUISTAS*\n\n'+rows.map((x,i)=>`${i+1}. ${x}`).join('\n'):'🏆 Você ainda não desbloqueou conquistas. Continue jogando!')
} else if(['topativo','atividade'].includes(cmd)){
if(!isGroup) return await reply('📊 Use este comando em um grupo.')
const rows=await weeklyActivityLeaderboard(chat,10)
await reply('📊 *TOP ATIVIDADE — ÚLTIMOS 7 DIAS*\n\n'+(rows.map((x,i)=>`${i+1}º ${x.push_name} — ${x.messages} msgs • ${x.commands} cmds`).join('\n')||'Sem atividade registrada ainda.'))
} else if(['casar','aceitarcasamento','divorciar','casal'].includes(cmd)){
try{
if(cmd==='casal'){
const r=await getRelationship(sender)
return await reply(r?`💍 Você está em um relacionamento com *${r.partner_name||'seu par'}*.`:'💔 Você está solteiro(a).')
}
if(cmd==='divorciar'){
const partner=await divorceRelationship(sender)
return await reply('💔 Relacionamento encerrado.',{mentions:[partner]})
}
const targetRaw=mentionsOf(msg)[0]
if(!targetRaw) return await reply(`Uso: *${prefix}${cmd} @pessoa*`)
const target=await resolvePlayerJid(sock,chat,targetRaw,msg)
if(cmd==='casar'){
await proposeRelationship(sender,target)
return await reply('💍 Pedido de casamento enviado! A pessoa pode responder com *!aceitarcasamento @você*.',{mentions:[targetRaw]})
}
await acceptRelationship(sender,target)
await reply('💍 *CASAMENTO CONFIRMADO!* 🎉',{mentions:[targetRaw]})
}catch(err){ await reply('❌ '+(err?.message||'Não foi possível concluir.')) }
} else if(['troca','aceitartroca','recusartroca'].includes(cmd)){
try{
if(cmd==='troca'){
const targetRaw=mentionsOf(msg)[0]
if(!targetRaw) return await reply(`Uso: *${prefix}troca @pessoa*`)
const target=await resolvePlayerJid(sock,chat,targetRaw,msg)
if(target===sender) return await reply('❌ Você não pode trocar item consigo mesmo.')
const items=await listTradeableItems(sender)
if(!items.length) return await reply('🎒 Você não possui itens negociáveis para troca.')
setQuickFlow(chat,sender,'trade_offer_item',{targetJid:target,items:items.map(x=>({item_id:x.item_id,name:x.name,quantity:Number(x.quantity||0),rarity:x.rarity}))},5*60*1000)
let out=`🤝 *TROCA COM @${String(targetRaw).split('@')[0]}*\n\nEscolha o item que você quer oferecer:\n\n`
items.forEach((x,i)=>{out+=`*${i+1}.* ${rarityLabel(x.rarity)} — *${x.name}* ×${x.quantity}\n`})
out+='\n🔒 A outra pessoa vai escolher o item dela. Só vale *mesma raridade* e *mesma quantidade*.\n0️⃣ Cancelar'
return await reply(out,{mentions:[targetRaw]})
}
let id=Number(args[0])
if(!Number.isSafeInteger(id)||id<1){
const pending=await getLatestPendingTradeOffer(sender)
if(!pending) return await reply('🤝 Você não possui proposta de troca pendente.')
id=Number(pending.id)
}
if(cmd==='aceitartroca'){
const pending=await getLatestPendingTradeOffer(sender)
if(!pending || Number(pending.id)!==id) return await reply('🤝 Essa proposta não está mais pendente.')
const items=(await listTradeableItems(sender,pending.rarity,Number(pending.quantity||1))).filter(x=>x.item_id!==pending.offer_item_id)
if(!items.length) return await reply(`❌ Você não possui item ${rarityLabel(pending.rarity)} compatível na quantidade *${pending.quantity}* para essa troca.`)
setQuickFlow(chat,sender,'trade_recipient_choose',{tradeId:id,items:items.map(x=>({item_id:x.item_id,name:x.name,quantity:Number(x.quantity||0),rarity:x.rarity}))},5*60*1000)
let out=`🤝 *ACEITAR TROCA #${id}*\n\n📥 Você vai receber: *${pending.offer_name} ×${pending.quantity}*\n🎨 Raridade: ${rarityLabel(pending.rarity)}\n\nEscolha o item que você quer dar em troca:\n\n`
items.forEach((x,i)=>{out+=`*${i+1}.* ${rarityLabel(x.rarity)} — *${x.name}* ×${x.quantity}\n`})
out+='\n⚖️ A quantidade entregue será a mesma da proposta.\n0️⃣ Cancelar'
return await reply(out)
}
const t=await rejectItemTradeOffer(sender,id)
return await reply(`❌ Proposta de troca *#${t.id}* recusada.`)
}catch(err){ await reply('❌ '+(err?.message||'Não foi possível concluir a troca.')) }
} else if(['mercado','anunciar','compraritem','comprarmercado','cancelarvenda','cancelaranuncio'].includes(cmd)){
try{
if(cmd==='mercado'){
const rows=await listMarket(15)
if(!rows.length) return await reply('🏪 O mercado está vazio.')
return await reply('🏪 *MERCADO ENTRE JOGADORES*\n\n'+rows.map(x=>{ const sec=Number(x.remaining_seconds||0); const min=Math.max(1,Math.ceil(sec/60)); return `#${x.id} • ${x.name} ×${x.quantity} — R$ ${Number(x.price).toLocaleString('pt-BR')}\n👤 ${x.seller_name||'Jogador'}\n⏳ Expira em: *${min} min*` }).join('\n\n')+`\n\n🕐 Anúncios duram *1 hora*. Ao expirar, o item volta ao inventário.\n↩️ Cancelar: *!cancelarvenda ID*\n🛒 Comprar: *!comprar#ID*`)
}
if(cmd==='anunciar'){
const items=(await getInventory(sender)).filter(i=>Number(i.market_max_quantity||0)>0).map(i=>({...i,quantity:i.market_max_quantity}))
if(!items.length) return await reply('🎒 Você não possui itens disponíveis para anunciar.')
setQuickFlow(chat,sender,'market_sell_select',{items:items.map(i=>({item_id:i.item_id,name:i.name,quantity:Number(i.quantity||0),rarity:i.rarity,price:Number(i.price||0),sellUnit:Number(i.sell_unit||0)}))},5*60*1000)
let text='🏪 *ANUNCIAR ITEM*\n\n'
items.forEach((i,idx)=>{text+=`*${idx+1}.* ${rarityLabel(i.rarity)} — *${i.name}* ×${i.quantity}\n`})
text+='\n👉 Responda apenas com o *número do item*.\n0️⃣ Cancelar'
return await reply(text)
}
if(cmd==='compraritem'){
const rows=await listMarket(50)
if(!rows.length) return await reply('🏪 Não há anúncios disponíveis agora.')
const directRaw=String(args[0]||'').replace(/^#/,'')
const directId=Number(directRaw)
if(Number.isInteger(directId)&&directId>0){
const x=rows.find(r=>Number(r.id)===directId)
if(!x) return await reply(`❌ O anúncio *#${directId}* não existe ou já foi vendido/cancelado.`)
if(x.seller_jid===sender || x.seller===sender) return await reply('⚠️ Você não pode comprar o seu próprio anúncio.')
const item={id:x.id,name:x.name,quantity:Number(x.quantity||1),price:Number(x.price||0),seller_name:x.seller_name||'Jogador'}
setQuickFlow(chat,sender,'market_buy_confirm',item,90000)
return await reply(`🛒 *COMPRAR ANÚNCIO #${item.id}?*\n\n📦 *${item.name}* ×${item.quantity}\n👤 Vendedor: *${item.seller_name}*\n💰 Valor: *R$ ${item.price.toLocaleString('pt-BR')}*\n\n1️⃣ Sim\n2️⃣ Não`)
}
const ownFiltered=rows.filter(x=>x.seller_jid!==sender && x.seller!==sender)
const available=ownFiltered.length?ownFiltered:rows
const items=available.map(x=>({id:x.id,name:x.name,quantity:Number(x.quantity||1),price:Number(x.price||0),seller_name:x.seller_name||'Jogador'}))
if(items.length===1){
const x=items[0]
setQuickFlow(chat,sender,'market_buy_confirm',x,90000)
return await reply(`🛒 *CONFIRMAR COMPRA?*\n\n📦 *${x.name}* ×${x.quantity}\n👤 Vendedor: *${x.seller_name}*\n💰 Valor: *R$ ${x.price.toLocaleString('pt-BR')}*\n\n1️⃣ Sim\n2️⃣ Não`)
}
setQuickFlow(chat,sender,'market_buy_select',{items},5*60*1000)
let text='🛒 *ITENS À VENDA*\n\n'
items.forEach((x,i)=>{text+=`*${i+1}.* #${x.id} • *${x.name}* ×${x.quantity}\n👤 ${x.seller_name} • 💰 R$ ${x.price.toLocaleString('pt-BR')}\n\n`})
text+='👉 Use *!comprar#ID* para ir direto. Ex.: *!comprar#3*\n0️⃣ Cancelar'
return await reply(text)
}
if(cmd==='comprarmercado'){
const x=await buyMarketListing(sender,args[0])
return await reply(`✅ Compra concluída: *${x.name} ×${x.quantity}*.`)
}
const directId=Number(String(args[0]||'').replace(/^#/,''))
if(Number.isSafeInteger(directId)&&directId>0){
const x=await cancelMarketListing(sender,directId)
return await reply(`↩️ Anúncio #${x.id} cancelado e item devolvido ao inventário.`)
}
const mine=await listMyMarketListings(sender,30)
if(!mine.length) return await reply('🏪 Você não possui anúncios ativos para cancelar.')
const items=mine.map(x=>({
id:Number(x.id),
name:x.name,
quantity:Number(x.quantity||1),
price:Number(x.price||0),
remaining_seconds:Number(x.remaining_seconds||0)
}))
setQuickFlow(chat,sender,'market_cancel_select',{items},5*60*1000)
let text='↩️ *CANCELAR ANÚNCIO*\n\n'
items.forEach((x,i)=>{
const min=Math.max(1,Math.ceil(x.remaining_seconds/60))
text+=`*${i+1}.* #${x.id} • *${x.name}* ×${x.quantity}\n💰 R$ ${x.price.toLocaleString('pt-BR')} • ⏳ ${min} min\n\n`
})
text+='👉 Responda somente com o *número do anúncio* da lista.\n0️⃣ Sair'
await reply(text.trim())
}catch(err){ await reply('❌ '+(err?.message||'Erro no mercado.')) }
} else if(['dado','chance','escolher','ship','verdade','desafio'].includes(cmd)){
if(cmd==='dado') return await reply(`🎲 Caiu *${1+Math.floor(Math.random()*6)}*.`)
if(cmd==='chance') return await reply(`🎯 Chance: *${Math.floor(Math.random()*101)}%*.`)
if(cmd==='escolher'){
const opts=args.join(' ').split('|').map(x=>x.trim()).filter(Boolean)
if(opts.length<2) return await reply('Uso: *!escolher pizza | hambúrguer | sushi*')
return await reply('🤖 Eu escolho: *'+opts[Math.floor(Math.random()*opts.length)]+'*')
}
if(cmd==='ship'){
const m=mentionsOf(msg); if(m.length<2) return await reply('Uso: *!ship @pessoa1 @pessoa2*')
return await reply(`💘 Compatibilidade: *${Math.floor(Math.random()*101)}%* 💞`,{mentions:m.slice(0,2)})
}
const truths=['Qual foi a última mentira que você contou?','Quem do grupo você levaria para uma viagem?','Qual hábito seu quase ninguém conhece?','Qual foi sua maior vergonha?']
const dares=['Mande um áudio cantando por 10 segundos.','Troque sua foto por 10 minutos.','Elogie alguém do grupo sem ironia.','Mande o último emoji usado 5 vezes.']
return await reply((cmd==='verdade'?'🤔 *VERDADE*\n':'🔥 *DESAFIO*\n')+(cmd==='verdade'?truths:dares)[Math.floor(Math.random()*4)])
} else if(['banir','kick','expulsar','promover','rebaixar'].includes(cmd)){
if(!isGroup) return await reply('⚙️ Use este comando dentro de um grupo.')
if(!(await senderIsGroupAdmin(chat,sender))) return await reply('🔒 Apenas administradores do grupo podem usar este comando.')
const targetRaw=mentionsOf(msg)[0]
if(!targetRaw) return await reply(`Uso: *${prefix}${cmd} @pessoa*`)
const meta=await sock.groupMetadata(chat)
const target=await resolvePlayerJid(sock,chat,targetRaw,msg)
const findParticipant=(jid)=>meta.participants?.find(p=>{
const ids=[p.id,p.jid,p.lid,p.phoneNumber].filter(Boolean)
return ids.includes(jid) || ids.map(canonicalPlayerJid).includes(canonicalPlayerJid(jid))
})
const meRaw=sock.user?.id
const me=canonicalPlayerJid(meRaw)
const botPart=findParticipant(meRaw)||findParticipant(me)
if(!botPart?.admin) return await reply('🤖 Eu também preciso ser administrador do grupo para fazer isso.')
const targetPart=findParticipant(targetRaw)||findParticipant(target)
if(!targetPart) return await reply('⚠️ Não encontrei essa pessoa entre os participantes do grupo.')
const targetId=targetPart.id || targetPart.jid || targetRaw
if(canonicalPlayerJid(targetId)===me || targetId===sock.user?.lid) return await reply('🤖 Não vou aplicar esse comando em mim mesmo.')
if(cmd==='banir'||cmd==='kick'||cmd==='expulsar'){
if(targetPart.admin) return await reply('🔒 Por segurança, não removo outro administrador. Rebaixe-o primeiro.')
await sock.groupParticipantsUpdate(chat,[targetId],'remove')
return await reply('👢 Participante removido do grupo.',{mentions:[targetRaw]})
}
if(cmd==='promover'){
if(targetPart.admin) return await reply('ℹ️ Essa pessoa já é administradora.')
await sock.groupParticipantsUpdate(chat,[targetId],'promote')
return await reply('👑 Participante promovido a administrador.',{mentions:[targetRaw]})
}
if(!targetPart.admin) return await reply('ℹ️ Essa pessoa não é administradora.')
await sock.groupParticipantsUpdate(chat,[targetId],'demote')
return await reply('⬇️ Administrador rebaixado para participante.',{mentions:[targetRaw]})
} else if(['xingar','arrogante','gado','burro'].includes(cmd)){
if(!isGroup) return await reply('😂 Use esse comando em um grupo.')
const target=mentionsOf(msg)[0]
if(!target) return await reply(`Uso: *${prefix}${cmd} @pessoa*`)
const tag='@'+String(target).split('@')[0]
const fixed={
arrogante:`${tag} tá com 99 de confiança e 3 de humildade. 🗿`,
gado:`${tag} ouviu um “oi” e já escolheu o nome dos filhos. 🐂`,
burro:`${tag} tentou pensar duas vezes e deu timeout. 🧠💀`
}
const memes=[
`${tag} fala muito e entrega pouco. 📢`,
`${tag} foi refutado pelo próprio Wi-Fi. 📶`,
`${tag} tem 99 de confiança e 3 de habilidade. 🗿`,
`${tag} entrou na discussão sem argumento e saiu sem dignidade. 😂`,
`${tag} está jogando no modo tutorial e ainda pediu ajuda. 🎮`,
`${tag} é a prova de que o botão “tentar novamente” existe por um motivo. 🔄`,
`${tag} acordou e escolheu passar vergonha no grupo. 🤡`,
`${tag} tem opinião premium com argumento versão grátis. 💀`
]
const text=fixed[cmd] || memes[Math.floor(Math.random()*memes.length)]
await reply(text,{mentions:[target]})
} else if(['configgrupo','configuragrupo'].includes(cmd)){
if(!isGroup) return await reply('⚙️ Use este comando dentro do grupo que deseja configurar.')
if(!(await senderIsGroupAdmin(chat,sender))) return await reply('🔒 Apenas administradores deste grupo podem abrir as configurações.')
const lic=await getGroupLicense(chat)
if(!lic || !groupLicenseIsActive(lic)) return await reply('🔒 As configurações ficam disponíveis quando o Alpha Bot está ativo neste grupo.')
const st=await getGroupSettings(chat)
setQuickFlow(chat,sender,'group_config',{},5*60*1000)
await reply(
`⚙️ *CONFIGURAÇÕES DO GRUPO*
1️⃣ Economia: *${st.economy_enabled?'ON ✅':'OFF ❌'}*
2️⃣ RPG: *${st.rpg_enabled?'ON ✅':'OFF ❌'}*
3️⃣ Minigames: *${st.games_enabled?'ON ✅':'OFF ❌'}*
4️⃣ Progressão: *${st.progression_enabled?'ON ✅':'OFF ❌'}*
5️⃣ Boas-vindas: *${st.welcome_enabled?'ON ✅':'OFF ❌'}*
6️⃣ Anti-link: *${st.antilink_enabled?'ON ✅':'OFF ❌'}*
7️⃣ Anti-palavrão: *${st.antibadword_enabled?'ON ✅':'OFF ❌'}*
8️⃣ Anti-delete: *${st.antidelete_enabled?'ON ✅':'OFF ❌'}*
9️⃣ Antiflood: *${st.antiflood_enabled?'ON ✅':'OFF ❌'}*
9️⃣ Voltar
0️⃣ Sair`
)
} else if(['economia','eco'].includes(cmd)){
setQuickFlow(chat,sender,'nav_economy',{},90000)
await reply(
`💰 *ECONOMIA*
1️⃣ Ver saldo
2️⃣ Daily + sequência 🔥
3️⃣ Trabalhar
4️⃣ Depositar
5️⃣ Sacar
6️⃣ Ranking dos mais ricos
7️⃣ PIX para jogador
0️⃣ Sair`
)
} else if(['itens','item','mochila'].includes(cmd)){
setQuickFlow(chat,sender,'nav_items',{},90000)
await reply(
`🛒 *ITENS E INVENTÁRIO*
1️⃣ Loja
2️⃣ Inventário
3️⃣ Equipar
4️⃣ Usar poção
5️⃣ Abrir caixas
0️⃣ Sair`
)
} else if(['rpg'].includes(cmd)){
setQuickFlow(chat,sender,'nav_rpg',{},90000)
await reply(
`⚔️ *RPG*
1️⃣ Status
2️⃣ Dungeon
3️⃣ Batalhar com alguém
4️⃣ Roubar alguém
5️⃣ Ranking RPG
6️⃣ ⚔️ Raids cooperativas
0️⃣ Sair`
)
} else if(['progressao','progressão','progresso'].includes(cmd)){
setQuickFlow(chat,sender,'nav_progress',{},90000)
await reply(
`📋 *PROGRESSÃO*
1️⃣ Missões diárias
2️⃣ Resgatar missões
3️⃣ Casas
4️⃣ Carros
5️⃣ Patrimônio
6️⃣ Ranking de patrimônio
7️⃣ 📜 Quadro de Contratos Alpha
8️⃣ 🚀 Semana da Ascensão Alpha
0️⃣ Sair`
)
} else if(['grupo','assinatura'].includes(cmd)){
setQuickFlow(chat,sender,'nav_group',{},90000)
await reply(
`💚 *GRUPO / ASSINATURA*
1️⃣ Status do grupo
2️⃣ Assinar / renovar
3️⃣ Termos
4️⃣ ⚙️ Configurações do grupo
0️⃣ Sair`
)
} else if(['clans','clanes','clãsmenu'].includes(cmd)){
const clan=await getClanForUser(sender)
setQuickFlow(chat,sender,'clan_menu',{},90000)
if(!clan){
await reply(
`🏴 *CLÃS*
1️⃣ Criar um clã
2️⃣ Aceitar convite
3️⃣ Ranking de clãs
4️⃣ Ranking de doações
0️⃣ Sair`
)
}else{
const leader=clan.role==='leader'
await reply(
`🏴 *CLÃ ${clan.name}*
1️⃣ Ver informações
2️⃣ Doar ao cofre
3️⃣ Convidar pessoa
4️⃣ Ranking de clãs
${leader?'5️⃣ Transferir liderança\n6️⃣ Expulsar membro\n7️⃣ Sair do clã\n8️⃣ Ranking de doações':'5️⃣ Sair do clã\n6️⃣ Ranking de doações'}
0️⃣ Sair`
)
}
} else if(['minigames','minigame'].includes(cmd)){
setQuickFlow(chat,sender,'main',{},90000)
await reply(
`🎮 *MINIGAMES DO ALPHA BOT*
1️⃣ 🎰 Roleta
2️⃣ 🪙 Cara ou Coroa
3️⃣ ✊ Pedra, Papel e Tesoura
4️⃣ 🔤 Forca
5️⃣ 🧠 Quiz
6️⃣ 🔢 Adivinhe o Número
7️⃣ 👹 Boss
0️⃣ Sair`
)
} else if(['comandos','comando','commands','cmds'].includes(cmd)){
await showCommandsMainMenu(chat,sender,reply)
} else if(['ping','p'].includes(cmd)){
await reply('🍀 Pong! Alpha Bot online e conectado ao Neon.')
} else if(['saldo','balance','bal'].includes(cmd)){
const p=await getProfile(sender)
await reply(`💰 *Saldo*\n\n🪙 Carteira: R$ ${fmt(p.cash)}\n🏦 Banco: R$ ${fmt(p.bank)}\n📊 Total: R$ ${fmt(Number(p.cash)+Number(p.bank))}`)
} else if(['bolsafamilia','bolsaalpha'].includes(cmd)){
const r=await claimBolsaFamiliaAlpha(sender)
if(r.ok){
  await reply(`🏛️ *BOLSA FAMÍLIA ALPHA — APROVADO!*
💰 R$ ${fmt(r.cash)} creditados na carteira
🧪 ${r.potions} Poções Médias (auxílio) entregues no inventário
🔒 Poções vinculadas: podem ser usadas para curar, mas não vendidas nem trocadas.
⏳ Próximo pedido em 72 horas (máximo 2 vezes em 7 dias).
❤️ Use *!curar* quando precisar.`)
}else if(r.status==='balance'){
  await reply(`🏛️ *BOLSA FAMÍLIA ALPHA*
💰 Seu saldo disponível (carteira + banco): R$ ${fmt(r.balance)}.
🔒 O auxílio é reservado para jogadores com até R$ 500.`)
}else if(r.status==='cooldown'||r.status==='weekly'){
  const horas=Math.max(1,Math.ceil(Number(r.remainingMs||0)/3600000))
  await reply(`⏳ *BOLSA FAMÍLIA ALPHA* — você já recebeu o auxílio.
🕒 Nova tentativa em aproximadamente *${horas} hora(s)*.
📌 Intervalo de 72h e até dois resgates por período de 7 dias.`)
}else if(r.status==='pix'){
  await reply(`🏛️ *BOLSA FAMÍLIA ALPHA*
🔒 Após um PIX de R$ 500 ou mais, aguarde apenas 30 minutos para que o benefício automático possa ser concedido.
Esta proteção curta evita transferências feitas imediatamente antes do auxílio.`)
}else{
  await reply('🏛️ Bolsa Família Alpha disponível apenas para jogadores com conta válida na temporada 2.0.')
}
} else if(cmd==='dano'){
  const mentioned=mentionsOf(msg)[0];
  const identity=mentioned?await resolvePlayerIdentity(sock,chat,mentioned,msg):{jid:sender};
  const target=identity.jid||sender;
  const historical=args.some(x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()==='historico');
  const profile=await getProfile(target);
  const heroId=historical?null:await getActivePlayableHero(db,target);
  const combatant=historical?'HISTÓRICO LEGADO':heroId?heroId.replace(/^pecado_/,'').toUpperCase():'CLASSE';
  const stats=await getPlayerDamageStats(target,heroId,{historical});
  const boss=stats.boss||null,raid=stats.raid||null;
  const combined=combineDamageStats(boss,raid);
  const split=damageReportBreakdown(boss,raid);
  const label=String(profile?.push_name||profile?.name||'Jogador').replace(/[\r\n*_~]/g,' ').slice(0,60);
  if(!combined.count){
    await reply('⚔️ *ANÁLISE DE DANO — '+label+'*\n\n🎭 Combatente: *'+combatant+'*\n\nAinda não há ataques de Boss ou Raid registrados para este combatente na janela atual.\n📚 Os registros anteriores continuam disponíveis em *!dano historico*.');
  }else{
    const windowSize=historical?100:DAMAGE_SAMPLE_LIMIT;
    const footer=historical
      ?'_Dados anteriores sem identificação de herói, preservados para consulta; não representam o personagem atual._'
      :'_Apenas golpes deste combatente após a atualização. Os dados anteriores estão preservados em !dano historico._';
    const modeLine=part=>{
      if(!part)return 'sem registros';
      const detail=damageReportBreakdown(part);
      return '*'+fmt(part.average)+'* ('+part.count+' ataques)\n'+
        '   ⚔️ Normal: *'+(detail.normalCount?fmt(detail.normalAverage):'—')+'* ('+detail.normalCount+')'+
        ' • 🎯 CRIT: *'+(detail.critCount?fmt(detail.critAverage):'—')+'* ('+detail.critCount+')';
    };
    await reply('⚔️ *ANÁLISE DE DANO — '+label+'*\n\n'+
      '🎭 Combatente: *'+combatant+'*\n'+
      '💥 Média por ataque: *'+fmt(combined.average)+'*\n'+
      '⚔️ Média normal: *'+(split.normalCount?fmt(split.normalAverage):'—')+'* ('+split.normalCount+' golpes)\n'+
      '🎯 Média crítica: *'+(split.critCount?fmt(split.critAverage):'—')+'* ('+split.critCount+' golpes)\n'+
      '📈 Taxa CRIT observada: *'+(split.critPercent===null?'—':split.critPercent.toLocaleString('pt-BR',{maximumFractionDigits:1})+'%')+'*\n'+
      '🔥 Maior dano: *'+fmt(combined.max)+'*\n'+
      '📊 Ataques analisados: *'+combined.count+'* (até '+windowSize+' Boss + '+windowSize+' Raid)\n\n'+
      '👹 Boss: '+modeLine(boss)+'\n'+
      '🐉 Raid: '+modeLine(raid)+'\n\n'+
      'ℹ️ Compare médias dentro da mesma modalidade; Raid e Boss usam multiplicadores diferentes.\n\n'+footer);
  }
} else if(['perfil','profile'].includes(cmd)){
const mentioned=mentionsOf(msg)[0]
const profileIdentity=await resolvePlayerIdentity(sock,chat,mentioned || sender,msg)
const profileTarget=profileIdentity.jid
try{
if(!mentioned) await ensureUser(profileTarget,msg.pushName||'')
if(mentioned && !profileTarget?.endsWith('@s.whatsapp.net')){
return await reply('⚠️ Não consegui identificar o número dessa pessoa no grupo. Peça para ela enviar qualquer comando do bot e tente novamente.')
}
if(mentioned){
await consolidateUserIdentity(profileTarget,profileIdentity.aliases)
}
const existing=await getProfile(profileTarget)
if(!existing){
return await reply('⚠️ Não encontrei o cadastro dessa pessoa. Peça para ela enviar qualquer comando do bot e tente novamente.')
}
await sendAlphaProfile(sock,chat,profileTarget,msg,profileIdentity.aliases)
}catch(err){
console.error('[perfil] erro ao carregar perfil',profileTarget,err)
await reply('⚠️ Não consegui carregar esse perfil agora. Tente novamente em alguns segundos.')
}
} else if(['setfoto','fotoperfil','avatar','removerfoto','resetfoto','fotowpp'].includes(cmd)){
await reply(`ℹ️ O card de perfil foi desativado. Agora o *${prefix}perfil* é exibido somente em texto.`)
} else if(['daily','diario'].includes(cmd)){
const r=await claimDaily(sender)
if(!r.ok) await reply(`⏳ Daily já coletado hoje.\n🔥 Sequência atual: *${r.streak} dia${r.streak===1?'':'s'}*.\n🌙 Volte em aproximadamente ${duration(r.remaining)}.`)
else {
await progressDailyMission(sender,'daily')
await reply(dailyResultText(r))
}
} else if(['streak','sequencia','sequência'].includes(cmd)){
const s=await getDailyStreak(sender)
const status=s.claimedToday?'✅ Daily de hoje já coletado.':'🎁 Daily de hoje disponível.'
await reply(
`🔥 *SEQUÊNCIA DAILY*
🔥 Atual: *${s.streak} dia${s.streak===1?'':'s'}*
🏅 Recorde: *${s.bestStreak} dia${s.bestStreak===1?'':'s'}*
${status}
🎯 Próxima recompensa: *Dia ${s.next.day} — ${s.next.label}*
⏳ Faltam *${s.next.days} dia${s.next.days===1?'':'s'}* mantendo a sequência.`
)
} else if(['all','tudo'].includes(cmd)){
const results=[]
let grossTotal=0,taxTotal=0,operatingTotal=0,netTotal=0
const add=async(label,icon,fn)=>{
try{
const r=await fn()
if(!r?.ok){
results.push(`${icon} *${label}:* ⏳ cooldown — ${duration(r?.remaining||0)}`)
return
}
grossTotal+=Number(r.gross||0); taxTotal+=Number(r.tax||0); operatingTotal+=Number(r.operating||0); netTotal+=Number(r.amount??r.total??0)
results.push(`${icon} *${label}:* R$ ${fmt(r.gross)} bruto • TAXADE ${r.taxRate}%: -R$ ${fmt(r.tax)}${Number(r.operating||0)>0?` • operação: -R$ ${fmt(r.operating)}`:''} • *R$ ${fmt(r.amount??r.total??0)} líquido*${Number(r.eventMultiplier||1)>1?` 🔥 *×${eventMultLabel(r.eventMultiplier)} (+${Math.round((Number(r.eventMultiplier)-1)*100)}%)*`:''}`)
await creditDailyActivity(sender,'work',1,null,reply)
if(isGroup) await progressGroupMission(chat,sender,'work')
}catch(err){
results.push(`${icon} *${label}:* ⚠️ ${String(err?.message||'indisponível')}`)
}
}
await add('Trabalho','💼',()=>work(sender,3))
await add('Uber','🚗',()=>driveUber(sender,3))
await add('iFood','🍔',()=>deliverIfood(sender,3))
await reply(
`⚡ *ALL — ATIVIDADES EM LOTE*
${results.join('\n')}
💵 Bruto executado: *R$ ${fmt(grossTotal)}*
🧾 ${rebootEconomyEnabled()?'TAXADE das atividades':'TAXADE te pegou 3×'}: *-R$ ${fmt(taxTotal)}*
${operatingTotal>0?`🔧 Custo operacional: *-R$ ${fmt(operatingTotal)}*\n`:''}💰 Líquido recebido: *R$ ${fmt(netTotal)}*
🏪 *!coletar* não faz parte do !all.`
)
} else if(['trabalhar','work','trampo'].includes(cmd)){
const r=await work(sender)
if(!r.ok) await reply(`⏳ Você já trabalhou. Tente novamente em ${duration(r.remaining)}.`)
else {
await creditDailyActivity(sender,'work',1,null,reply)
if(isGroup) await progressGroupMission(chat,sender,'work')
await reply(workResultText(r))
}
} else if(['carreira','emprego','profissao','profissão'].includes(cmd)){
const r=await getCareer(sender)
let text=`💼 *MINHA CARREIRA*\n\n🏷️ Cargo: *${r.rank.name}*\n📈 XP profissional: *${r.career_xp}*\n🧾 Expedientes: *${r.total_shifts}*\n💵 Multiplicador salarial: *x${(rebootEconomyEnabled()?v2CareerRoleFactor(r.rank.mult):r.rank.mult).toFixed(2)}*`
if(r.next) text+=`\n🎯 Próximo: *${r.next.name}* — faltam ${Math.max(0,r.next.xp-Number(r.career_xp))} XP.`
else text+='\n🏆 Cargo máximo alcançado!'
await reply(text)
} else if(['vendercarro','trocarcarro'].includes(cmd)){
const garage=await getGarage(sender)
if(!garage.length) return await reply('🚗 Sua garagem está vazia. Veja *!carros*.')
if(args.length){
const index=Number(args[0])
const selected=/^\d+$/.test(args[0])?garage[index-1]:garage.find(c=>c.id===args.join(' ').toLowerCase())
if(!selected)return await reply('❌ Carro não encontrado. Use *!vendercarro* para listar os seus veículos.')
const paid=Number(selected.price_paid??selected.price),credit=carTradeInCredit(paid)
setQuickFlow(chat,sender,'car_resale_action',{id:selected.id},90000)
return await reply('🚗 *O QUE DESEJA FAZER?*\n\n🔑 *'+selected.name+'*\n'+
'💰 Valor pago: R$ '+fmt(paid)+'\n'+
'💵 Revenda/entrada (70%): *R$ '+fmt(credit)+'*\n\n'+
'1️⃣ Vender e receber o dinheiro\n2️⃣ Usar como entrada em outro carro\n0️⃣ Cancelar')
}
setQuickFlow(chat,sender,'car_resale_select',{ids:garage.map(car=>car.id)},90000)
let out='🚗 *REVENDA E TROCA DE CARROS*\n\n'
garage.forEach((car,n)=>{
const paid=Number(car.price_paid??car.price),credit=carTradeInCredit(paid)
out+='*'+(n+1)+'.* *'+car.name+'*\n'+
'   💰 Valor pago: R$ '+fmt(paid)+'\n'+
'   ♻️ Revenda/entrada: *R$ '+fmt(credit)+'* (70%)\n'
})
out+='\n👉 Escolha *1, 2, 3...* para vender ou trocar.\n0️⃣ Sair'
await reply(out)
} else if(['vendermoto','venderbike','venderbicicleta'].includes(cmd)){
if(!args.length) return await reply(`🚲🏍️ Use *${prefix}vendermoto número* conforme *${prefix}minhasmotos*.\n⚠️ Revenda: *70% do valor pago*.`)
const garage=await getMotorcycleGarage(sender)
const idx=Number(args[0])
const selected=/^\d+$/.test(args[0]||'') ? garage[idx-1] : garage.find(x=>x.id===args.join(' ').toLowerCase())
if(!selected) return await reply(`❌ Veículo não encontrado. Use *${prefix}minhasmotos*.`)
setQuickFlow(chat,sender,'confirm_sell_motorcycle',{id:selected.id,name:selected.name,resale:Math.floor(Number(selected.price_paid||selected.price)*0.70)},90000)
await reply(`⚠️ *CONFIRMAR VENDA*\n\n🚲🏍️ ${selected.name}\n💰 Você recebe: *R$ ${fmt(Math.floor(Number(selected.price_paid||selected.price)*0.70))}*\n📉 Desvalorização: *30%*\n\nResponda *SIM* para vender ou *NÃO* para cancelar.`)
} else if(['negocios','negócios'].includes(cmd)){
const owned=await getBusinesses(sender)
setQuickFlow(chat,sender,'business_buy_select',{},90000)
let text='🏪 *NEGÓCIOS — RENDA PASSIVA*\n\n'
BUSINESSES.map(b=>candidateBusinessCatalog(b)).forEach((b,i)=>{
const has=owned.some(x=>x.id===b.id)
text+=businessV3Enabled()
 ?`*${i+1}.* *${b.name}* — R$ ${fmt(b.price)}${has?' ✅':''}\n   💵 Líquido/h ~R$ ${fmt(b.netHour)} • ciclo ref. ${b.cycleHours}h • acumula 24h\n   📊 Retorno ~${b.paybackDays24} dias (produção contínua)\n`
 :`*${i+1}.* *${b.name}* — R$ ${fmt(b.price)}\n   💵 R$ ${fmt(b.profitHour)}/h • acumula ${b.capacityHours}h${has?' ✅':''}\n`
})
text+=`\n🕒 *!coletar*: a cada 5 minutos, sem esperar o ciclo de referência.\n`
text+=`\n🧾 *TAXADE:* 10% sobre o lucro no momento da coleta.${rebootEconomyEnabled()?'\n🏭 Operação V2: outros 10% do lucro bruto.':''}\n👉 Responda *só com o número* para comprar.\n🛒 Ou use *${prefix}comprarnegocio N*\n💰 Lucros: *${prefix}coletar*\n🏢 Seus negócios: *${prefix}meusnegocios*\n0️⃣ Cancelar`
await reply(text)
} else if(['comprarnegocio','comprarnegócio'].includes(cmd)){
if(!args.length) return await reply(`🏪 Veja *${prefix}negocios* e use *${prefix}comprarnegocio número*.`)
const b=await buyBusiness(sender,args.join(' '))
await reply(`🏪 *NEGÓCIO COMPRADO!*\n\n*${b.name}*\n💰 Investimento: R$ ${fmt(b.price)}\n📈 Lucro: R$ ${fmt(b.profitHour)}/h\n⏳ Acumula até ${b.capacityHours}h.\n\nUse *${prefix}coletar* para receber os lucros.`)
} else if(['meusnegocios','meusnegócios'].includes(cmd)){
const rows=await getBusinesses(sender)
if(!rows.length) return await reply(`🏪 Você ainda não possui negócios. Veja *${prefix}negocios*.`)
setQuickFlow(chat,sender,'business_manage_select',{ids:rows.map(b=>b.id)},90000)
let text='🏢 *MEUS NEGÓCIOS*\n\n'
rows.forEach((b,i)=>{
const level=Math.max(1,Number(b.level||1))
const mult=1+(level-1)*(businessV3Enabled()?BUSINESS_V3_LEVEL_GROWTH_PERCENT/100:(rebootEconomyEnabled()?V2_BUSINESS_ECONOMY.levelBonus:.25))
const gross=Math.floor(b.profitHour*mult)
text+=businessV3Enabled()
 ?`*${i+1}.* *${b.name}* — Nv. ${level}/5\n   💵 Líquido/h ~R$ ${fmt(Math.floor(gross*.8))} • ciclo ref. ${b.cycleHours}h • acumula 24h\n`
 :`*${i+1}.* *${b.name}* — Nv. ${level}/5\n   💵 R$ ${fmt(gross)}/h • ⏳ ${b.capacityHours+(rebootEconomyEnabled()?0:level-1)}h\n`
})
if(businessV3Enabled())text+='\n🕒 Coleta a cada 5 min, com lucro proporcional ao tempo e acúmulo até 24h, inclusive offline. Ciclos são apenas referência.'
text+='\n🔧 Responda com o número para fazer upgrade.\n0️⃣ Sair'
await reply(text.trim())
} else if(['missaogrupo','missãogrupo','missaocoletiva','missãocoletiva','missao','missão','missaostatus','missãostatus','statusmissao','statusmissão'].includes(cmd)){
if(!isGroup) return await reply('👥 Esse comando funciona somente em grupos.')
const b=await getGroupMissionLeaderboard(chat), m=b.mission
const unit=({quiz:'acertos',battle:'duelos',raid_coop:'Raids',boss_damage:'dano',dungeon:'dungeons',pet_train:'treinos'})[m.mission_type]||'ações'
const how=m.mission_type==='battle'?`⚔️ *Como fazer:* use *${prefix}batalhar*, marque outro jogador do grupo e conclua a batalha. Cada batalha concluída soma *+1*.`:m.mission_type==='quiz'?`🧠 *Como fazer:* responda corretamente aos quizzes do grupo. Cada acerto soma *+1*.`:`💼 *Como fazer:* conclua trabalhos/entregas válidos no grupo. Cada ação concluída soma *+1*.`
const howNew=({raid_coop:'🐉 *Como fazer:* vença Raids manuais no grupo com pelo menos dois participantes válidos. Cada vitória soma 1 Raid.',boss_damage:'👹 *Como fazer:* cause dano efetivo ao Boss pelo grupo.',dungeon:'🏰 *Como fazer:* vença dungeons pelo grupo.',pet_train:'🐾 *Como fazer:* treine seu pet pelo grupo com !treinarpet.'})[m.mission_type]||how
let out=`🤝 *MISSÃO COLETIVA DA SEMANA*\n\n🎯 ${m.title}\n${howNew}\n\n📊 Meta: *${m.target} ${unit}*\n📈 Progresso: *${m.progress}/${m.target}*\n💰 Prêmio total: *R$ ${fmt(m.reward_cash)}*\n\n🏆 *CONTRIBUIÇÕES*\n`
if(!b.rows.length) out+='Ninguém contribuiu ainda.\n'
else b.rows.forEach((x,i)=>out+=`${i===0?'🥇':i===1?'🥈':i===2?'🥉':(i+1)+'.'} *${x.push_name||'Jogador'}* — ${x.contribution} ${unit}${m.completed?' • R$ '+fmt(x.share):''}\n`)
out+=m.completed?`\n✅ Concluída! Use *${prefix}resgatarmissao*.`:`\n💡 Quanto mais você contribuir, maior será sua parte do prêmio.`+(Number(m.reward_cash)>=100000?'\n👥 Mínimo de dois contribuintes para concluir.':'')
await reply(out)
} else if(['resgatarmissao','resgatarmissão'].includes(cmd)){
if(!isGroup) return await reply('👥 Esse comando funciona somente em grupos.')
const r=await claimGroupMission(chat,sender)
const unit=({quiz:'acertos',battle:'duelos',raid_coop:'Raids',boss_damage:'dano',dungeon:'dungeons',pet_train:'treinos'})[r.mission.mission_type]||'ações'
let out=`🎉 *RECOMPENSA COLETIVA!*\nSua contribuição: *${r.contribution} ${unit}*\n💰 Você recebeu: *R$ ${fmt(r.share)}*\n\n🏆 *RESULTADO DA MISSÃO*\n`
r.leaderboard.forEach((x,i)=>out+=`${i===0?'🥇':i===1?'🥈':i===2?'🥉':(i+1)+'.'} *${x.push_name||'Jogador'}* — ${x.contribution} ${unit} • *R$ ${fmt(x.share)}*\n`)
await reply(out)
} else if(['contratos','quadro','quadrocontratos','missoeshora','missoesdahora'].includes(cmd)){
await reply(await alphaContractBoardMessage(sender))
} else if(['aceitarcontrato','contratoaceitar'].includes(cmd)){
const r=await acceptAlphaContract(sender,args[0])
await reply(`📜 *CONTRATO ACEITO!*\n\n🎯 *${r.contract.title}*\n${r.contract.description}\n📈 Progresso: 0/${r.target}\n🎁 R$ ${fmt(r.reward_cash)} + ${fmt(r.reward_xp)} XP${r.reward_item?' + '+(r.reward_item==='caixa_rara'?'Caixa Rara':'Caixa Épica'):''}\n⏳ Conclua antes da renovação do quadro.\n\nUse *!contratos* para acompanhar.`)
} else if(['resgatarcontrato','contratoresgatar'].includes(cmd)){
const r=await claimAlphaContract(sender)
await reply(`🎉 *CONTRATO ALPHA CONCLUÍDO!*\n\n💰 +R$ ${fmt(r.reward_cash)}\n✨ +${fmt(r.reward_xp)} XP${r.reward_item?'\n🎁 +1 '+(r.reward_item==='caixa_rara'?'Caixa Rara':'Caixa Épica'):''}\n✅ Prêmios creditados na sua conta!`)
} else if(['pegar'].includes(cmd)){
if(!isGroup) return
const r=await claimGroupEvent(chat,sender)
await reply(`⚡ *VOCÊ FOI O MAIS RÁPIDO!*\n\n💰 Dinheiro: *R$ ${fmt(r.reward_cash)}*${r.bonusItem?`\n🎁 Item bônus: *${r.bonusItem.name}* (${r.bonusItem.rarity})`:''}\n\n🏃 A próxima pode aparecer a qualquer momento.`)
} else if(['coletar'].includes(cmd)){
const r=await collectBusinesses(sender)
if(!r.total && !r.recoveryRetained) return await reply(r.cooldownRemaining
? '⏳ *COLETA EM ESPERA*\n\nSeus negócios continuam produzindo. Próxima coleta em *'+Math.ceil(r.cooldownRemaining/60)+' min*.'
: '⏳ Seus negócios ainda não geraram pelo menos R$ 1 de lucro.')
let text='💰 *LUCROS COLETADOS!*\n\n'
const collectionTime=formatBusinessCollectionElapsed(r.collectionElapsedSeconds)
if(collectionTime) text+=`⏱️ ${r.firstBusinessCollection?'Tempo desde a compra do primeiro negócio':'Tempo sem coletar'}: *${collectionTime}*\n\n`
r.details.forEach(x=>text+=`🏪 ${x.name}: *R$ ${fmt(Number(x.earned)*(Number(r.eventMultiplier||1)>1?Number(r.eventMultiplier):1))}*${Number(r.eventMultiplier||1)>1?` _(base R$ ${fmt(x.earned)} ×${eventMultLabel(r.eventMultiplier)})_`:''}\n`)
text+=`${Number(r.eventMultiplier||1)>1?`\n🔥 *EVENTO x${eventMultLabel(r.eventMultiplier)} APLICADO*`:''}\n💵 Bruto: *R$ ${fmt(r.gross)}*\n🧾 *TAXADE te pegou* (${r.taxRate}%): *-R$ ${fmt(r.tax)}*${r.operating?'\n🏭 Custos operacionais V2: *-R$ '+fmt(r.operating)+'*':''}\n💰 Líquido recebido: *R$ ${fmt(r.total)}*${r.recoveryRetained?`\n⚖️ Recuperação após auditoria: *-R$ ${fmt(r.recoveryRetained)}*\n📋 Ajuste restante: *R$ ${fmt(r.recoveryRemaining)}*`:''}${r.recoveryCashSettled?`\n✅ Ajuste antigo quitado pelo saldo que já estava na carteira: *-R$ ${fmt(r.recoveryCashSettled)}* (separado do lucro da coleta).\n💵 As próximas coletas serão creditadas normalmente.`:''}`
await reply(text)
} else if(['motos','motocicletas'].includes(cmd)){
const owned=await getMotorcycleGarage(sender)
let text='🚲🏍️ *DELIVERY — BICICLETAS E MOTOS*\n\n'
MOTORCYCLES.forEach((m,i)=>{
const has=owned.some(x=>x.id===m.id)
text+=`${i+1}️⃣ *${m.name}* — R$ ${fmt(m.price)}${has?' ✅':''}\n`
})
text+=`\n🛒 *Responda só com o número* para comprar.\n⌨️ Ou use *${prefix}comprarmoto número ou nome*.\n🍔 Moto: *${prefix}ifood* • Bicicleta: *${prefix}ifoodbike*.`
setQuickFlow(chat,sender,'delivery_vehicle_buy',{},90000)
await reply(text)
} else if(['comprarmoto'].includes(cmd)){
if(!args.length) return await reply(`🏍️ Use *${prefix}motos* para ver as opções e depois *${prefix}comprarmoto número ou nome*.`)
const m=await buyMotorcycle(sender,args.join(' '))
await reply(`🚲🏍️ *Veículo comprado!*\n\n${m.name}\n💰 R$ ${fmt(m.price)}\n\n🍔 Agora você pode usar *${prefix}ifood*.`)
} else if(['minhasmotos','garagemmotos'].includes(cmd)){
const rows=await getMotorcycleGarage(sender)
if(!rows.length) return await reply(`🚲🏍️ Sua garagem de delivery está vazia. Veja *${prefix}motos*.`)
let text='🚲🏍️ *MEUS VEÍCULOS DE DELIVERY*\n\n'
rows.forEach((m,i)=>text+=`${i+1}. *${m.name}* — R$ ${fmt(m.price)}\n`)
await reply(text.trim())
} else if(['ifood','ifoodbike'].includes(cmd)){
const r=await deliverIfood(sender)
if(!r.ok){
await reply(`🍔 Sua frota já trabalhou. Próxima rodada em *${duration(r.remaining)}*.`)
}else{
await creditDailyActivity(sender,'work',1,null,reply)
await progressAlphaContract(sender,'ifood').catch(err=>console.error('[Contratos] ifood',err?.message||err))
if(isGroup) await progressGroupMission(chat,sender,'work')
let text='🍔 *IFOOD — FROTA EM ROTA*\n\n'
r.details.forEach(x=>{
text+=`${x.vehicle.id==='bicicleta'?'🚲':'🏍️'} *${x.vehicle.name}* — R$ ${fmt(Number(x.total)*(classesOnlyRebootEnabled()?1:Number(r.eventMultiplier||1)))}${!classesOnlyRebootEnabled()&&Number(r.eventMultiplier||1)>1?` _(base R$ ${fmt(x.total)} ×${eventMultLabel(r.eventMultiplier)})_`:''}${x.tip?` (gorjeta base R$ ${fmt(x.tip)})`:''}\n`
})
text+=`${Number(r.eventMultiplier||1)>1?`\n🔥 *EVENTO ×${eventMultLabel(r.eventMultiplier)} APLICADO (+${Math.round((Number(r.eventMultiplier)-1)*100)}%)*`:''}${Number(r.levelIncomeBonus||0)>0?`\n📈 Bônus de nível: *+R$ ${fmt(r.levelIncomeBonus)}*`:''}\n💵 Bruto da frota: *R$ ${fmt(r.gross)}*\n🧾 *TAXADE te pegou* (${r.taxRate}%): *-R$ ${fmt(r.tax)}*${Number(r.operating||0)>0?`\n🔧 *Operação/desgaste:* -R$ ${fmt(r.operating)}`:''}\n💰 *LÍQUIDO RECEBIDO: R$ ${fmt(r.total)}*\n⏳ Nova rodada em ${Math.ceil(r.cooldown/60)} minutos.`
await reply(text)
}
} else if(['cltifood'].includes(cmd)){
if(args[0]){
const d=await hireCltIfoodDriver(sender,args[0])
await reply('✅ *MOTOBOY CONTRATADO*\n\n🏍️ '+d.name+' — vaga '+d.slot+
'\n💸 R$ '+fmt(d.price)+'\n⏱️ Entrega a cada '+d.intervalMin+' min'+
'\n📉 Comissão '+Math.round(d.commission*100)+'% • eficiência '+Math.round(d.efficiency*100)+'%'+
'\n\nUse *!centralifood todos* para iniciar turnos.')
}else{
let out='🏍️ *CLT IFOOD — CONTRATAÇÃO*\n\n'
CLT_IFOOD_TYPES.forEach((d,n)=>{out+=(n+1)+'. *'+d.name+'* — R$ '+fmt(d.price)+
'\n   ⏱️ '+d.intervalMin+' min/entrega • comissão '+Math.round(d.commission*100)+'%\n'})
out+='\n👥 Até 3 motoboys • turnos de 8h.\n👉 *!cltifood 1*, *2* ou *3*.'
await reply(out)
}
} else if(['centralifood'].includes(cmd)){
const status=await getCltIfoodStatus(sender)
if(!status.drivers.length)return await reply('🏍️ Contrate motoboys com *!cltifood*.')
if(args.length){
const result=await startCltIfoodShifts(sender,args.join(' '))
let out='🏍️ *CENTRAL IFOOD — TURNOS INICIADOS*\n\n'
for(const d of result.started)out+=d.slot+'. '+d.type.name+' → '+d.motorcycle.name+
'\n💰 Estimativa 8h: R$ '+fmt(d.estimated8h)+'\n'
if(result.withoutMoto)out+='\n⚠️ '+result.withoutMoto+' motoboy(s) sem veículo livre.'
out+='\n⏱️ Encerramento automático após 8h.\n💵 Saque: *!coletaifood*.'
return await reply(out)
}
let out='🏢 *CENTRAL IFOOD*\n\n'
for(const d of status.drivers){
out+=d.slot+'. *'+d.type.name+'* — '+(d.active?'🟢 Em turno ('+duration(d.remaining)+')':d.finished?'🟡 Encerrado':'⚪ Disponível')+
'\n   🏍️ '+(d.motorcycle?.name||'sem moto')+' • 💵 R$ '+fmt(Number(d.accrued||0))+' a coletar\n'
}
out+='\n🏍️ *Garagem:* '+status.garage.map(x=>x.name).join(', ')+
'\n\n*!centralifood todos* — iniciar todos disponíveis'+
'\n*!centralifood 1 3* — iniciar selecionados'+
'\n*!coletaifood* — sacar ganhos acumulados'
await reply(out)
} else if(['coletaifood'].includes(cmd)){
const r=await collectCltIfood(sender)
if(!r.total)return await reply('💵 A Central iFood ainda não tem saldo para coletar.')
let out='💰 *CENTRAL IFOOD — COLETA CONCLUÍDA*\n\n'
for(const d of r.details)out+=d.slot+'. '+d.driver?.name+' — '+(d.motorcycle?.name||'Moto')+
'\n   💵 R$ '+fmt(d.amount)+'\n'
out+='\n💰 *TOTAL RECEBIDO: R$ '+fmt(r.total)+'*'+
'\n🧾 Líquido após comissão e TAXADE. Coletas anteriores não são pagas novamente.'
await reply(out)
} else if(['cltuber'].includes(cmd)){
if(args[0]){
const r=await hireCltUberDriver(sender,args[0])
await reply(
`✅ *CLT UBER CONTRATADO!*
👨‍✈️ Motorista ${r.slot}: *${r.name}*
💸 Contratação: *R$ ${fmt(r.price)}*
⏱️ Corrida automática: a cada *${r.intervalMin} min*
📉 Comissão do motorista: *${Math.round(r.commission*100)}%*
⚙️ Eficiência automática: *${Math.round(r.efficiency*100)}%*
🚗 Agora use *!centraluber* para escolher o carro e iniciar um turno de até *8 horas*.`
)
}else{
let text='👨‍✈️ *CLT UBER — MOTORISTAS*\n\n'
CLT_UBER_TYPES.forEach((d,i)=>{
text+=`${i+1}. *${d.name}* — R$ ${fmt(d.price)}\n   ⏱️ ${d.intervalMin} min/corrida • eficiência ${Math.round(d.efficiency*100)}% • comissão ${Math.round(d.commission*100)}%\n`
})
text+='\n🛑 Cada turno dura no máximo *8 horas* e depois para sozinho.\n👥 Limite: *3 motoristas*.\n\n👉 Contrate com *!cltuber 1*, *2* ou *3*.'
await reply(text)
}
} else if(['vendermotorista','vendermotoristas','trocar motorista','trocarmotorista'].includes(cmd)){
const status=await getCltUberStatus(sender)
if(!status.drivers.length)return await reply('👨‍✈️ Você não possui motoristas. Use *!cltuber*.')
const chosen=args.length?status.drivers[Number(args[0])-1]:null
if(args.length&&!chosen)return await reply('👨‍✈️ Motorista não encontrado. Use !vendermotorista sem número.')
if(chosen){
setQuickFlow(chat,sender,'driver_sale_action',{id:chosen.id},90000)
return await reply('👨‍✈️ *REVENDA OU TROCA?*\n\n'+chosen.type.name+
'\n💰 Valor pago: R$ '+fmt(chosen.paid)+
'\n♻️ Revenda/entrada (70%): *R$ '+fmt(chosen.resale)+'*\n\n'+
'1️⃣ Vender e receber\n2️⃣ Usar como entrada em um motorista superior\n0️⃣ Cancelar')
}
setQuickFlow(chat,sender,'driver_sale_select',{ids:status.drivers.map(d=>d.id)},90000)
let out='👨‍✈️ *REVENDA E TROCA — MOTORISTAS*\n\n'
status.drivers.forEach(d=>{
out+='*'+d.slot+'.* '+d.type.name+(d.active?' 🔒 em turno':'')+
'\n   💰 Pago: R$ '+fmt(d.paid)+'\n   ♻️ Revenda/entrada: *R$ '+fmt(d.resale)+'*'+
(Number(d.accrued||0)>0?'\n   💵 A coletar: R$ '+fmt(Number(d.accrued)):'')+'\n'
})
out+='\n📌 Para vender ou trocar, finalize o turno e colete o saldo com *!coletauber*.\n'+
'👉 Escolha *1, 2 ou 3*.\n0️⃣ Sair'
await reply(out)
} else if(['centraluber'].includes(cmd)){
const s=await getCltUberStatus(sender)
if(!s.drivers.length) return await reply('👨‍✈️ Você ainda não contratou motorista. Use *!cltuber*.')
if(args.length){
const selection=args.join(' ')
const r=await startCltUberShiftsAuto(sender,selection)
let text='🚕 *CENTRAL UBER — DESPACHO AUTOMÁTICO*\n\n'
r.started.forEach((x,i)=>{
text+=`${i+1}. 👨‍✈️ *${x.type.name}* → 🚗 *${x.car.name}*\n   💰 Estimativa 8h: *R$ ${fmt(x.estimated8h)}*\n`
})
if(r.withoutCar) text+=`\n⚠️ ${r.withoutCar} motorista(s) ficaram parados por falta de carro livre.\n`
text+='\n🏆 Pareamento automático: *motorista mais caro → carro mais caro*.\n⏱️ Turnos de *8 horas*.'
return await reply(text)
}
setQuickFlow(chat,sender,'cltuber_driver_select',{},90000)
let text='🏢 *CENTRAL UBER*\n\n'
s.drivers.forEach(d=>{
const state=d.active?`🟢 EM TURNO • falta ${duration(d.remaining)}`:d.finished?'🟡 TURNO ENCERRADO':'⚪ DISPONÍVEL'
text+=`${d.slot}. *${d.type.name}* — ${state}\n   🚗 ${d.car?.name||'sem carro'} • 💰 R$ ${fmt(Number(d.accrued||0))} disponível p/ saque\n`
})
text+='\n🚗 *Sua garagem:*\n'
s.garage.forEach((car,i)=>{
const busy=s.drivers.some(d=>d.active&&d.car?.id===car.id)
text+=`${i+1}. ${car.name}${busy?' 🔒':''}\n`
})
text+='\n⚡ *DESPACHO RÁPIDO*\n*!centraluber todos* — envia todos os disponíveis\n*!centraluber 1 3* — envia somente os motoristas escolhidos\n🏆 Automático: motorista mais caro → carro mais caro.\n\n👉 Ou responda com *1, 2 ou 3* para escolher motorista e carro manualmente.\n💵 Para sacar tudo: *!coletauber*\n0️⃣ Sair'
await reply(text)
} else if(['coletauber'].includes(cmd)){
const r=await collectCltUber(sender)
if(!r.total) await reply('💵 A Central Uber ainda não tem valor disponível para coleta.')
else{
let text='💰 *CENTRAL UBER — COLETA CONCLUÍDA!*\n\n'
for(const d of (r.details||[])){
text+=`${d.slot}. *${d.driver?.name||'Motorista'}* — ${d.car?.name||'carro'}\n   💵 Disponível desde a última coleta: *R$ ${fmt(d.amount)}*\n`
}
text+=`\n💰 *TOTAL SACADO: R$ ${fmt(r.total)}*\n🧾 Valores líquidos, após comissão do motorista e TAXADE${rebootEconomyEnabled()?' e custo operacional':''}.\n\nℹ️ *Importante:* este saque mostra apenas o saldo gerado *desde a última !coletauber*. Valores coletados antes no mesmo turno não aparecem novamente aqui.\n\n🛑 Motoristas cujo turno de 8h terminou continuam parados até você iniciar outro em *!centraluber*.`
await reply(text)
}
} else if(['uber'].includes(cmd)){
const r=await driveUber(sender)
if(!r.ok){
await reply(`🚗 Sua frota já trabalhou. Próxima rodada em *${duration(r.remaining)}*.`)
}else{
await creditDailyActivity(sender,'work',1,null,reply)
await progressAlphaContract(sender,'uber').catch(err=>console.error('[Contratos] uber',err?.message||err))
if(isGroup) await progressGroupMission(chat,sender,'work')
let text='🚗 *UBER — FROTA NA RUA*\n\n'
r.details.forEach(x=>{
text+=`🚘 *${x.car.name}* (${x.category}) — R$ ${fmt(Number(x.total)*(classesOnlyRebootEnabled()?1:Number(r.eventMultiplier||1)))}${!classesOnlyRebootEnabled()&&Number(r.eventMultiplier||1)>1?` _(base R$ ${fmt(x.total)} ×${eventMultLabel(r.eventMultiplier)})_`:''}${x.tip?` (gorjeta base R$ ${fmt(x.tip)})`:''}\n`
})
text+=`${Number(r.eventMultiplier||1)>1?`\n🔥 *EVENTO ×${eventMultLabel(r.eventMultiplier)} APLICADO (+${Math.round((Number(r.eventMultiplier)-1)*100)}%)*`:''}${Number(r.levelIncomeBonus||0)>0?`\n📈 Bônus de nível: *+R$ ${fmt(r.levelIncomeBonus)}*`:''}\n💵 Bruto da frota: *R$ ${fmt(r.gross)}*\n🧾 *TAXADE te pegou* (${r.taxRate}%): *-R$ ${fmt(r.tax)}*${Number(r.operating||0)>0?`\n🔧 *Operação/desgaste:* -R$ ${fmt(r.operating)}`:''}\n💰 *LÍQUIDO RECEBIDO: R$ ${fmt(r.total)}*\n⏳ Nova rodada em ${Math.ceil(r.cooldown/60)} minutos.`
await reply(text)
}
} else if(['depositar','deposit','dep'].includes(cmd)){
const depositAll=['total','tudo'].includes(normalizeItemText(args[0]||''))
const amount=depositAll?'total':parseAmount(args[0])
if(!amount){
setQuickFlow(chat,sender,'deposit_amount',{},90000)
return await reply(
`🏦 *DEPOSITAR*
1️⃣ R$ 100
2️⃣ R$ 500
3️⃣ R$ 1.000
4️⃣ R$ 5.000
5️⃣ Máximo possível
6️⃣ Outro valor
0️⃣ Cancelar`
)
}
const r=await deposit(sender,amount)
await reply(`🏦 Depósito concluído.\n🪙 Carteira: R$ ${fmt(r.cash)}\n🏦 Banco: R$ ${fmt(r.bank)}`)
} else if(['sacar','withdraw','saque'].includes(cmd)){
const withdrawAll=['tudo','total'].includes(normalizeItemText(args[0]||''))
let amount=parseAmount(args[0])
if(withdrawAll){
const p=await getProfile(sender)
amount=Number(p?.bank||0)
if(amount<1) return await reply('🏦 Você não tem saldo no banco para sacar.')
}
if(!amount){
setQuickFlow(chat,sender,'withdraw_amount',{},90000)
return await reply(
`💵 *SACAR*
1️⃣ R$ 100
2️⃣ R$ 500
3️⃣ R$ 1.000
4️⃣ R$ 5.000
5️⃣ Todo o saldo do banco
6️⃣ Outro valor
0️⃣ Cancelar`
)
}
const r=await withdraw(sender,amount)
await reply(`💵 Saque concluído.\n🪙 Carteira: R$ ${fmt(r.cash)}\n🏦 Banco: R$ ${fmt(r.bank)}`)
} else if(['pix','transferir','transfer'].includes(cmd)){
const mention=mentionsOf(msg)[0]
const amount=parseAmount(args.find(a=>/^\d[\d.,]*$/.test(a)))
if(!mention){
setQuickFlow(chat,sender,'pix_target',{},90000)
return await reply('💸 Marque agora a pessoa que vai receber o PIX.')
}
const target=await resolvePixRecipient(sock,chat,mention,msg)
if(!target) return await reply('⚠️ Não consegui identificar o número desta pessoa. Peça para ela enviar um comando e tente novamente. Nenhum valor foi debitado.')
if(!amount){
setQuickFlow(chat,sender,'pix_amount',{target},90000)
return await reply(
`💸 *VALOR DO PIX*
1️⃣ R$ 100
2️⃣ R$ 500
3️⃣ R$ 1.000
4️⃣ R$ 5.000
5️⃣ Outro valor
0️⃣ Cancelar`
)
}
const r=await transfer(sender,target,amount)
await reply(`💸 *PIX realizado!*\n\n➡️ Enviado: R$ ${fmt(r.amount)}\n🧾 Taxa: R$ ${fmt(r.fee)}\n💰 Total debitado: R$ ${fmt(r.total)}`,{mentions:[target]})
} else if(['emprestimo','emprestar'].includes(cmd)){
const targetMention=mentionsOf(msg)[0]
const amount=parseAmount(args.find(a=>/^\d[\d.,]*$/.test(a)))
if(!targetMention||!amount) return await reply('💳 Use: *!emprestimo @pessoa valor*\nExemplo: *!emprestimo @João 10000*')
const targetIdentity=await resolvePlayerIdentity(sock,chat,targetMention,msg)
const target=targetIdentity.jid
if(!target?.endsWith('@s.whatsapp.net')) return await reply('⚠️ Não consegui identificar essa pessoa. Peça para ela enviar qualquer comando e tente novamente.')
await consolidateUserIdentity(target,targetIdentity.aliases)
const r=await createLoanOffer(sender,target,amount)
setQuickFlow(chat,target,'loan_offer_response',{loanId:r.id},10*60*1000)
await reply(
`💳 *PROPOSTA DE EMPRÉSTIMO #${r.id}*
💰 Valor: *R$ ${fmt(r.principal)}*
⏳ Prazo após o aceite: *30 minutos sem juros*
📈 Após 30 minutos: *2% por hora de atraso*
🛡️ Juros máximos: *100% do valor original*
⚠️ Se não pagar no vencimento, a cobrança automática pode deixar a conta *negativa*.
💳 Limite do devedor: *R$ ${fmt(r.credit.limit)}*
⌛ Expira em *10 minutos*.
👤 @${String(target).split('@')[0]}, responda apenas:
1️⃣ *Aceitar*
2️⃣ *Recusar*
_O dinheiro só sai de quem empresta quando a proposta for aceita._
_Os comandos !aceitaremprestimo e !recusaremprestimo continuam funcionando._`,
{mentions:[targetMention]}
)
} else if(cmd==='aceitaremprestimo'){
const id=Number(args[0]||0)||null
const r=await acceptLoan(sender,id)
await reply(`✅ *EMPRÉSTIMO ACEITO #${r.id}*\n\n💰 Recebido: *R$ ${fmt(r.principal)}*\n🕛 Sem juros até: *${fmtDate(r.due_at)}*\n📈 Depois: *2% por hora de atraso*\n🤖 Após o vencimento o Alpha cobra automaticamente. Se faltar saldo, o banco pode ficar *negativo*.`)
} else if(cmd==='recusaremprestimo'){
const id=Number(args[0]||0)||null
const r=await rejectLoan(sender,id)
await reply(`❌ Proposta de empréstimo *#${r.id}* recusada.`)
} else if(['pagar','pagaremprestimo'].includes(cmd)){
const input=normalizeItemText(args[0]||'')
if(!input) return await reply('💳 Use *!pagar total* ou *!pagar 5000*.')
const amount=['total','tudo'].includes(input)?'total':parseAmount(args[0])
if(!amount) return await reply('💳 Informe um valor válido ou *total*.')
const r=await payLoan(sender,amount)
const rest=Number(r.loan?.principal_remaining||0)+Number(r.loan?.interest_due||0)
const lateLine=Number(r.lateHours||0)>0
? `\n⏰ Atraso computado: *${r.lateHours}h* • taxa *${Math.round(Number(r.interestRatePerHour||0)*100)}%/h*`
: '\n🕛 Pagamento dentro dos 30 minutos sem juros.'
await reply(`💸 *PAGAMENTO DO EMPRÉSTIMO*\n\n✅ Pago agora: *R$ ${fmt(r.paid)}*\n📈 Juros pagos: *R$ ${fmt(r.interestPaid)}*${lateLine}\n💰 Principal pago: *R$ ${fmt(r.principalPaid)}*\n🧾 Restante: *R$ ${fmt(rest)}*\n${r.settled?'🎉 *Empréstimo quitado!*':'⏳ A dívida continua ativa.'}`)
} else if(cmd==='credito'){
const r=await getLoanCredit(sender)
await reply(`💳 *SEU CRÉDITO*\n\n💎 Patrimônio considerado: *R$ ${fmt(r.patrimony)}*\n🏦 Limite total: *R$ ${fmt(r.limit)}*\n🧾 Dívida ativa: *R$ ${fmt(r.debt)}*\n✅ Disponível: *R$ ${fmt(r.available)}*\n\n_O limite é 25% do patrimônio, mínimo de R$ 5.000 e máximo de R$ 250.000._`)
} else if(['dividas','emprestimos'].includes(cmd)){
const o=await getLoanOverview(sender)
let text=`💳 *EMPRÉSTIMOS*\n\n🏦 Limite: *R$ ${fmt(o.credit.limit)}* • Disponível: *R$ ${fmt(o.credit.available)}*\n`
if(o.borrowed.length){
text+='\n📥 *VOCÊ DEVE / PROPOSTAS RECEBIDAS*\n'
for(const l of o.borrowed){
const due=Number(l.principal_remaining||0)+Number(l.interest_due||0)
if(l.status==='pending') text+=`• #${l.id} — proposta de *R$ ${fmt(l.principal)}* — expira ${fmtDate(l.offer_expires_at)}\n`
else text+=`• #${l.id} — deve *R$ ${fmt(due)}* (juros: R$ ${fmt(l.interest_due)}) — vence ${fmtDate(l.due_at)}\n`
}
}else text+='\n📥 Você não possui dívida ou proposta recebida.\n'
if(o.lent.length){
text+='\n📤 *VOCÊ EMPRESTOU / OFERECEU*\n'
for(const l of o.lent){
const due=Number(l.principal_remaining||0)+Number(l.interest_due||0)
const who=l.borrower_name||'Jogador'
text+=l.status==='pending'
?`• #${l.id} — ${who}: proposta *R$ ${fmt(l.principal)}*\n`
:`• #${l.id} — ${who}: falta *R$ ${fmt(due)}*\n`
}
}
await reply(text.trim())
} else if(['piada','joke'].includes(cmd)){
setQuickFlow(chat,sender,'fun_confirm',{service:'joke',price:FUN_PRICES.joke},90000)
await reply('😂 Comprar uma *Piada do Alpha Bot* por *R$ '+fmt(FUN_PRICES.joke)+'*?\n\n1️⃣ Comprar\n2️⃣ Cancelar')
} else if(['horoscopo','horóscopo'].includes(cmd)){
setQuickFlow(chat,sender,'horoscope_sign',{},90000)
let text='🔮 *ESCOLHA SEU SIGNO*\n\n'
SIGNS.forEach((sg,i)=>text+='*'+(i+1)+'.* '+sg[1]+'\n')
text+='\n0️⃣ Sair'
await reply(text)
} else if(['natal','ampulhetas','natalrank','ranknatal'].includes(cmd)){
await handleNatalCommand({db,jid:sender,cmd,args,requestKey:msg?.key?.id?chat+':'+msg.key.id:null,reply})
} else if(['buffxp','bonusxp','expbuff','experiencia'].includes(cmd)){
const r=await getXpBuffStatus(sender)
let text='✨ *EXPERIÊNCIA — ELIXIRES & TOMOS*\n\n'
text+=r.active?`🧪 Elixir ativo: *+${r.percent}% XP*\n⏳ Restam *${Math.ceil(r.remainingSeconds/60)} minutos*\n🎯 XP extra ainda disponível: *${r.bonusRemaining.toLocaleString('pt-BR')}*\n\n`:'🧪 Nenhum elixir ativo.\n\n'
if(r.items.length){
text+='🎒 *Itens de XP no seu inventário:*\n'
r.items.forEach((item,i)=>{text+=`*${i+1}.* ${item.name} ×${item.quantity}\n`})
text+='\n👉 Use *!usarxp NOME* ou *!usar NOME* para ativar.'
}else text+='✨ Você não possui itens de bônus de XP no inventário.'
await reply(text)
} else if(['usarxp','ativarxp'].includes(cmd)){
if(!args.length) return await reply('✨ Use *!buffxp* para ver seus itens de XP e depois *!usarxp Nome do item*.')
const owned=await getInventory(sender)
const item=resolveOwnedItem(owned,args.join(' '),['consumable'])
if(!item||!XP_SPECIAL_ITEM_IDS.has(item.item_id)) return await reply('❌ Item de XP não localizado. Use *!buffxp* para conferir.')
const result=await useXpConsumable(sender,item.item_id)
await reply(xpItemReceipt(result))
} else if(['atalhos','atalho'].includes(cmd)){
const shop=await getShop()
const available=new Map(shop.filter(item=>SHOP_IDS.includes(item.id)).map(item=>[item.id,item]))
const shopCommand=(number,quantity)=>{
 const id=SHOP_IDS[number-1]
 const item=id?available.get(id):null
 return item
  ? '*!comprar '+number+' '+quantity+'* — compra *'+quantity+'× '+item.name+'* (R$ '+fmt(Number(item.price)*quantity)+').'
  : '*!comprar '+number+' '+quantity+'* — item indisponível na loja atual; consulte *!atalhos loja*.'
}
if(['loja','compras','comprar','itens'].includes(String(args[0]||'').toLowerCase())){
 let text='🛒 *ATALHOS DA LOJA — NÚMEROS FIXOS*\n\n'
 let lastCategory=''
 let listed=0
 SHOP_IDS.forEach((id,index)=>{
  const item=available.get(id)
  if(!item) return
  const label=shopCategoryLabel(item.category)
  if(label!==lastCategory){
   text+='\n'+label+'\n'
   lastCategory=label
  }
  text+='*'+(index+1)+'.* '+item.name+' — R$ '+fmt(item.price)+'\n'
  listed++
 })
 if(!listed) return await reply('🛒 Nenhum item da loja comum está disponível para compra agora.')
 text+='\n📌 Esses números são os do comando *!comprar*, não os números do menu por categoria.\n'
 text+='✍️ Exemplo: *!comprar 9 99* — número do item + quantidade (1 a 99).\n'
 text+='⚠️ Enviar *!comprar* efetua a compra imediatamente, se houver saldo. Esta lista não compra nada.'
 return await reply(text)
}
return await reply(
 '⚡ *ATALHOS — ALPHA BOT*\n\n'
 +'💼 *AÇÕES EM LOTE*\n'
 +'*!all* — executa Trabalho, Uber e iFood disponíveis em uma única mensagem; respeita os cooldowns.\n'
 +'*!centraluber todos* — inicia turnos de todos os motoristas elegíveis com os carros livres.\n'
 +'*!coletar* — recebe a renda acumulada dos seus negócios.\n'
 +'*!coletauber* — recolhe a renda dos motoristas da Central Uber.\n\n'
 +'🛒 *COMPRAS RÁPIDAS*\n'
 +shopCommand(9,99)+'\n'
 +shopCommand(35,99)+'\n'
 +'*!comprar N Q* — compra Q unidades do item N na loja. Limite de 99 por compra.\n'
 +'*!atalhos loja* — mostra todos os números, nomes e preços dos itens vendidos.\n\n'
 +'🎒 *INVENTÁRIO E EQUIPAMENTOS*\n'
 +'*!curarpet* — usa automaticamente a poção adequada para curar o pet.\n'
 +'*!forja5* — calcula e confirma a forja automática da loja até ★5 Lv.10.\n'
 +'*!venderrepetidos* — vende equipamentos duplicados elegíveis, mantendo uma cópia de cada; executa a venda ao enviar o comando.\n\n'
 +'⚠️ Os atalhos de compra e venda fazem transações reais. Este guia é apenas informativo.\n'
 +'📖 Use *!comandos* para consultar todas as funções.'
)
} else if(['loja','shop'].includes(cmd)){
await showShopCategoryMenu(chat,sender,reply)
} else if(['comprar','buy'].includes(cmd)){
const id=resolveShopItem(args[0])
const qty=parseInt(args[1]||'1',10)
if(!id){
await showShopCategoryMenu(chat,sender,reply)
return
}
const r=await buyItem(sender,id,qty)
await progressDailyMission(sender,'shop')
await reply(`🛒 Compra concluída!\n📦 ${r.item.name} ×${r.qty}\n💸 R$ ${fmt(r.total)}`)
} else if(BOX_IDS.includes(cmd)){
const items=await getInventory(sender)
const box=items.find(i=>i.item_id===cmd)
if(!box) return await reply('🎁 Você não possui essa caixa.')
await showBoxQuantityMenu(chat,sender,reply,box)
} else if(SHOP_IDS.includes(cmd) && !BOX_IDS.includes(cmd)){
const r=await buyItem(sender,cmd,1)
await progressDailyMission(sender,'shop')
await reply(`🛒 Compra rápida concluída!\n📦 ${r.item.name} ×1\n💸 R$ ${fmt(r.total)}`)
} else if(['caixas','boxes','abrircaixas'].includes(cmd)){
const items=await getInventory(sender)
const boxes=items.filter(i=>BOX_IDS.includes(i.item_id))
if(!boxes.length) return await reply('🎁 Você não possui nenhuma caixa.')
if(boxes.length===1){
await showBoxQuantityMenu(chat,sender,reply,boxes[0])
return
}
setQuickFlow(chat,sender,'inventory_boxes_select',{boxes},90000)
let text='🎁 *QUAL CAIXA QUER ABRIR?*\n\n'
boxes.forEach((b,idx)=>text+=`*${idx+1}.* ${rarityLabel(b.rarity)} — *${b.name}* ×${b.quantity}\n`)
text+='\n👉 Responda só com o número.\n0️⃣ Sair'
await reply(text)
} else if(['inventario','inventory','inv'].includes(cmd)){
await showInventoryMenu(chat,sender,reply)
} else if(['vender','sell'].includes(cmd)){
await showSellMenu(chat,sender,reply)
} else if(classesOnlyRebootEnabled()&&['venderpedras','sellstones'].includes(cmd)){
await showStoneSaleMenu(chat,sender,reply)
} else if(['venderraid','sellraid'].includes(cmd)){
await showSellItemsMenu(chat,sender,reply,'raid')
} else if(['venderpocoes','venderpocoes','sellpotions'].includes(cmd)){
await showSellItemsMenu(chat,sender,reply,'potions')
} else if(['venderequipamentos','venderequip','sellequipment'].includes(cmd)){
await showSellItemsMenu(chat,sender,reply,'equipment')
} else if(['venderrepetidos','venderduplicados'].includes(cmd)){
const r=await sellDuplicateEquipment(sender)
if(!r.types) return await reply('💰 Você não tem equipamentos repetidos vendáveis agora.\n\nO Alpha mantém *1 cópia de cada arma/armadura*. Itens lendários não são vendidos automaticamente.')
let text='💰 *REPETIDOS VENDIDOS!*\n\n'
r.sold.forEach(i=>{ text+='• *'+i.name+'* ×'+i.qty+' — R$ '+fmt(i.total)+'\n' })
text+='\n🧮 Unidades vendidas: *'+r.totalUnits+'*'
text+='\n💵 Total recebido: *R$ '+fmt(r.total)+'*'
text+='\n🪙 Carteira: *R$ '+fmt(r.cash)+'*'
text+='\n\n🛡️ 1 cópia de cada equipamento foi preservada.'
await reply(text)
} else if(cmd==='autoforja'){
 const available=await listAutoForgeInventoryOptions(sender)
 if(!available.length)return await reply('⚒️ *AUTOFORJA*\n\nNão há equipamentos do seu inventário que possam ganhar uma nova estrela com as cópias e fragmentos disponíveis.\n\nEste comando não compra equipamentos nem usa cópias protegidas.')
 setQuickFlow(chat,sender,'autoforge_select',{items:available.map(p=>p.itemId)},5*60*1000)
 let out='⚒️ *AUTOFORJA — SEU INVENTÁRIO*\n\n'
 available.forEach((p,i)=>{
   out+='*'+(i+1)+'.* '+(['armor','shield'].includes(p.category)?'🛡️':'⚔️')+' *'+p.name+'*\n'
   out+='   🌟 '+forgeStarsIcon(p.starsBefore)+' → '+forgeStarsIcon(p.canExecute?p.starsAfter:p.starsBefore+1)+' • ⭐ Lv.10\n'
   out+='   '+(p.canExecute?'✅':'🔒')+' Custo com taxa: R$ '+fmt(p.total)
     +(p.canExecute?'':' • faltam R$ '+fmt(p.shortage))+'\n'
 })
 out+='\n⚙️ Taxa extra: R$ 25.000 por fusão + 10% dos custos em dinheiro, arredondados para cima ao milhar.\n'
 out+='🧩 Usa apenas fragmentos e cópias existentes; nunca compra novas peças.\n'
 out+='🔒 Itens equipados/vinculados nunca são consumidos como doadores.\n'
 out+='📋 Escolha o número para ver todas as etapas e confirmar.\n0️⃣ Cancelar'
 return await reply(out)
} else if(cmd==='forja5'){
 const choices=await listShopForge5Equipment()
 if(!choices.length)return await reply('⚒️ Nenhuma arma, armadura ou escudo elegivel na loja comum.')
 setQuickFlow(chat,sender,'shopforge5_select',{items:choices.map(i=>i.id)},5*60*1000)
 let text='⚒️ *FORJA5 — FORJA AUTOMATICA*\n\nEscolha um equipamento da loja para finalizar em *★★★★★ Lv.10*:\n\n'
 choices.forEach((i,n)=>{
  text+='*'+(n+1)+'.* '+(i.category==='shield'?'🛡️':i.category==='armor'?'🛡️':'⚔️')
   +' '+i.name+' • R$ '+fmt(i.price)+'/copia\n'
 })
 text+='\n💰 O bot calcula as copias e upgrades que faltam, compra o necessario e cobra *R$ '+fmt(shopForge5ServiceFee())+'* pela automacao.\n'
 text+='🛑 Raids, eventos, collab e botas nao fazem parte desta forja.\n'
 text+='📋 Escolha um numero para ver a proposta. *Nenhuma cobranca sem confirmar.*\n0️⃣ Cancelar'
 return await reply(text)
} else if(['forjar','forja','forjaestelar'].includes(cmd)){
const list=await listStarForgeEquipment(sender)
if(!list.length)return await reply(classesOnlyRebootEnabled()
 ?'⚒️ *FORJA ESTELAR*\n\nVocê não possui equipamentos elegíveis.\n🛡️ Escudos exigem cópias idênticas. Equipamentos de Raid mantêm suas regras de forja.'
 :'⚒️ *FORJA ESTELAR*\n\nVocê não possui equipamentos elegíveis.\n🛡️ Escudos exigem cópias idênticas. Sete Pecados usam Fragmentos da Ascensão; outras Raids mantêm suas regras.')
setQuickFlow(chat,sender,'starforge_select',{items:list.map(r=>r.item_id)},5*60*1000)
let result='⚒️ *FORJA ESTELAR*\n\nEscolha o equipamento:\n\n'
for(const [i,r] of list.entries()){
const lvl=r.stars>1?r.forged_level:0,need=Math.max(0,r.requiredCopies-(r.shieldForge?r.basicCopies:r.level10_copies)),missing=[]
if(r.stars>1&&lvl<10)missing.push('elevar a peça 🌟 ao Lv.10')
if(need)missing.push(r.shieldForge?'obter '+need+' escudo(s) idêntico(s) comum(ns) Lv.1':'upar '+need+' cópia(s) comum(ns) ao Lv.10')
  if(r.shieldForge&&r.shieldDonorCopies<1)missing.push('ter 1 escudo comum Lv.1 livre como doador')
if(!r.collab&&(r.quantity<2||r.free<1))missing.push('obter cópia extra livre')
if(r.shieldForge&&Number(r.cash)<r.fee)missing.push('R$ '+fmt(r.fee-Number(r.cash))+' em carteira')
if(!r.shieldForge&&r.materials<r.needed)missing.push('obter '+(r.needed-r.materials)+' fragmentos')
result+='*'+(i+1)+'.* '+(r.category==='boots'?'👢':r.category==='helmet'?'🪖':['armor','shield'].includes(r.category)?'🛡️':'⚔️')+' *'+r.name+'*\n'
result+='   🌟 '+forgeStarsIcon(r.stars)+' • bônus '+forgeBonusText(r.stars)+(lvl?' • ⭐ Lv.'+lvl:'')+'\n'
if(r.stars===5){result+='   🏆 Evolução máxima\n\n';continue}
if(r.shieldForge){
  result+='   🛡️ Escudos idênticos comuns Lv.1: '+r.basicCopies+'/'+r.requiredCopies+' • doadores livres: '+r.shieldDonorCopies+'\n'
  result+='   💰 Custo da forja: R$ '+fmt(r.fee)+' (carteira: R$ '+fmt(r.cash)+')\n'
  result+='   📌 A partir de ★★, a peça forjada precisa estar no Lv.10.\n'
}else{
  result+='   ⚔️ '+(r.collab?(r.stars===1?'Base comum Lv.10: '+r.level10_copies+'/1':'Base forjada: Lv.'+r.forged_level+'/10'):'Cópias comuns Lv.10: '+r.level10_copies+'/'+r.requiredCopies)+'\n'
  result+=r.shopStandard?'   🧩 Sem custo em fragmentos.\n':'   🧩 '+r.origin.materialName+': '+r.materials+'/'+r.needed+' (Raid '+r.origin.raidLevel+')\n'
  if(r.collab)result+='   ✨ Fragmentos substituem cópias extras; nenhuma será consumida.\n'
}
result+='   '+(r.canForge?'✅ *PRONTO PARA FORJAR*':'🔒 Falta: '+missing.join('; '))+'\n\n'
}
result+='📌 Cada nova estrela começa no *Lv.1*, já com o bônus percentual.\n👉 Envie o número ou 0 para cancelar.\n'
return await reply(result)
} else if(['uparitem','upgradeitem','melhoraritem','uparelmo','melhorarelmo','upgradeelmo'].includes(cmd)){
const [items,profile]=await Promise.all([listUpgradeableCopies(sender),getCombatProfile(sender)])
const categoryInput=String(args[0]||'').toLowerCase()
const helmetOnly=['uparelmo','melhorarelmo','upgradeelmo'].includes(cmd) ||
['elmo','elmos','helmet','capacete'].includes(categoryInput)
const filtered=helmetOnly?items.filter(i=>i.category==='helmet'):items
if(!filtered.length){
return await reply(helmetOnly
? '🪖 *UPAR ELMO*\n\nNão encontrei elmo no seu inventário. Confira em *!inventario* → *Elmos*. Se o elmo estiver equipado mas não aparecer, informe qual é para conferirmos o cadastro.'
: '⬆️ Você ainda não possui equipamentos para aprimorar.')
}
const available=filtered.filter(i=>i.next)
if(!available.length) return await reply(helmetOnly?'🏆 Seus elmos já estão no *Lv.10*.':'🏆 Todos os seus equipamentos já estão no *Lv.10*.')
setQuickFlow(chat,sender,'upgrade_select',{items:available.map(i=>({itemId:i.item_id,sourceLevel:i.sourceLevel,sourceKind:i.sourceKind}))},5*60*1000)
const gearEnchants=await equipmentEnchantmentsByItem(db,sender,available.map(i=>i.item_id))
let text=helmetOnly?'🪖 *UPAR ELMO*\n\n':'⬆️ *UPAR EQUIPAMENTO*\n\n'
available.forEach((i,n)=>{
const stat=gearStatsChanges(gearStatsWithEnchants(i.current,gearEnchants.get(i.item_id)||[],STONES),gearStatsWithEnchants(i.next,gearEnchants.get(i.item_id)||[],STONES),i.category).replaceAll('\n',' • ')
const equipped=(i.category==='weapon'&&profile?.weapon_id===i.item_id)||(i.category==='armor'&&profile?.armor_id===i.item_id)||(i.category==='boots'&&profile?.boot_id===i.item_id)||(i.category==='helmet'&&profile?.helmet_id===i.item_id)
text+='*'+(n+1)+'.* '+(i.category==='armor'?'🛡️ ':i.category==='weapon'?'⚔️ ':i.category==='helmet'?'🪖 ':'👢 ')+rarityLabel(i.rarity)+' — *'+i.name+'*\n'
text+='   '+equipmentCopyLabel(i)+(equipped?' • 📌 modelo equipado':'')+'\n'
text+='   ⭐ *Lv.'+i.level+' → Lv.'+(Number(i.level)+1)+'*\n'
text+='   📊 '+stat+'\n'
text+='   💰 *R$ '+fmt(i.cost)+'*\n\n'
})
text+='📌 *⭐ Lv.* é o nível da cópia; *🌟 ★★* são as estrelas. ★★ concede *+4%* desde o Lv.1 da peça forjada.\n'
text+='⚠️ Cada cópia mantém seus atributos: o bônus da forja não passa para cópias comuns.\n👉 Responda apenas com o número.\n0️⃣ Cancelar'
if(!helmetOnly) text+='\n\n🪖 Para ver apenas os elmos: *!uparelmo*'
await reply(text)
} else if(['equipar','equip'].includes(cmd)){
const items=await getInventory(sender)
const equipables=items.filter(i=>['weapon','armor','boots','helmet','shield'].includes(i.category))
if(!equipables.length) return await reply('⚙️ Você não possui armas, armaduras, elmos, botas ou escudos para equipar.')
const query=args.join(' ').trim()
if(!query){
await showEquipmentMenu(chat,sender,reply)
return
}
const anyItem=resolveOwnedItem(items,query)
if(anyItem && !['weapon','armor','boots','helmet','shield'].includes(anyItem.category)){
if(BOX_IDS.includes(anyItem.item_id)){
return await reply(`🎁 *${anyItem.name}* não é equipamento.\nAbra pelo *${prefix}inventario*.`)
}
return await reply(`❌ *${anyItem.name}* não pode ser equipado.`)
}
const item=resolveOwnedItem(items,query,['weapon','armor','boots','helmet','shield'])
if(!item){
return await reply(`❌ Não encontrei esse equipamento no seu inventário.\nUse *${prefix}equipar* para escolher pela lista.`)
}
const r=await equipItem(sender,item.item_id)
const tipo=r.category==='weapon'?'arma':r.category==='armor'?'armadura':r.category==='helmet'?'elmo':r.category==='shield'?'escudo':'bota'
await reply(`✅ *EQUIPADO!*\n\n${r.name} agora é sua ${tipo} ativa.`)
} else if(['usar','use'].includes(cmd)){
const items=await getInventory(sender)
const usable=[...items.filter(isUsableConsumable),...items.filter(i=>i.item_id===RAID_PET_VOUCHER_ID)]
const query=args.join(' ').trim()
if(!query){
if(!usable.length) return await reply('🧪 Você não possui poções utilizáveis no momento.')
setQuickFlow(chat,sender,'use_select',{items:usable.map(i=>i.item_id)},90000)
let text='🧪 *QUAL ITEM QUER USAR?*\n\n'
usable.forEach((i,idx)=>text+=`*${idx+1}.* ${i.name} ×${i.quantity}\n`)
text+='\n👉 Responda apenas com o número.\n0️⃣ Cancelar'
return await reply(text)
}
const item=resolveOwnedItem(usable,query)
if(!item){
const anyItem=resolveOwnedItem(items,query)
if(anyItem?.item_id==='caixa_sorte'){
return await reply(`🎁 Para abrir a Caixa da Sorte, use *${prefix}caixa_sorte*.`)
}
if(isEnchantStone(anyItem)){
return await reply(`💎 *${anyItem.name}* é um encantamento, não uma poção. Use *${prefix}encantar* para aplicá-la.`)
}
return await reply(`❌ Não encontrei uma poção com esse nome.\nUse *${prefix}usar* para ver as opções.`)
}
if(item.item_id===RAID_PET_VOUCHER_ID){
  await openRaidPetVoucherMenu(chat,sender,reply)
}else if(XP_SPECIAL_ITEM_IDS.has(item.item_id)){
const r=await useXpConsumable(sender,item.item_id)
await reply(xpItemReceipt(r))
}else if(item.item_id==='energetico_pet'){
const r=await usePetEnergyItem(sender,item.item_id)
await reply(`⚡ *ENERGÉTICO PET USADO!*\n\n🐾 ${r.petName}\n🔋 Energia: *${r.before} → ${r.energy}/${r.max}*\n⚡ Recuperado: *+${r.recovered}*\n📦 Restam: *${r.remaining}*`)
}else if(['pocao_pet_comum','pocao_pet_rara','pocao_pet_epica','pocao_pet_suprema','pocao_pet_full'].includes(item.item_id)){
const r=await usePetPotion(sender,item.item_id)
await reply(`🐾🧪 *${r.name} usada!*\n❤️ ${r.petName}: +${r.healed} HP\nHP atual: *${r.hp}/${r.maxHp}*\n📦 Restam: *${r.remaining}*`)
}else{
const r=await usePotion(sender,item.item_id)
const heroAfterPotion=await getPlayableHeroCombatSheet(sender)
await reply(await potionReceiptForPlayer(sender,r,heroAfterPotion))
}
} else if(['curarpet','curapet','petcura'].includes(cmd)){
const aliases={
comum:'pocao_pet_comum',common:'pocao_pet_comum',
rara:'pocao_pet_rara',raro:'pocao_pet_rara',rare:'pocao_pet_rara',
epica:'pocao_pet_epica','épica':'pocao_pet_epica',epico:'pocao_pet_epica','épico':'pocao_pet_epica',epic:'pocao_pet_epica',
suprema:'pocao_pet_suprema',supremo:'pocao_pet_suprema',legendaria:'pocao_pet_suprema','lendária':'pocao_pet_suprema',
full:'pocao_pet_full',completa:'pocao_pet_full',total:'pocao_pet_full'
}
const requested=normalizeItemText(args.join(' '))
let itemId=aliases[requested]||null
if(requested && !itemId){
const items=await getInventory(sender)
const petPotions=items.filter(i=>['pocao_pet_comum','pocao_pet_rara','pocao_pet_epica','pocao_pet_suprema','pocao_pet_full'].includes(i.item_id))
itemId=resolveOwnedItem(petPotions,requested,['consumable'])?.item_id||null
if(!itemId) return await reply(`❌ Não encontrei essa poção de pet.\nUse *${prefix}curarpet comum*, *rara*, *epica* ou *suprema* ou *full*.`)
}
const r=await usePetPotion(sender,itemId)
await reply(`🐾🧪 *${r.name} usada!*\n\n🐾 ${r.petName}\n❤️ HP: *${r.before} → ${r.hp}/${r.maxHp}*\n💚 Recuperado: *+${r.healed}*\n📦 Restam: *${r.remaining}*\n\n💡 Sem escolher raridade, *!curarpet* usa a menor poção suficiente disponível.`)
} else if(['energiapet','energia_pet','petenergia'].includes(cmd)){
const r=await usePetEnergyItem(sender,'energetico_pet')
await reply(`⚡ *ENERGÉTICO PET USADO!*\n\n🐾 ${r.petName}\n🔋 Energia: *${r.before} → ${r.energy}/${r.max}*\n⚡ Recuperado: *+${r.recovered}*\n📦 Restam: *${r.remaining}*`)
} else if(['nivel','nível'].includes(cmd)){
const r=await claimLevelRewards(sender)
const itemLabels={
pocao_m:'Poção Média',
pocao_g:'Poção Grande',
elixir_supremo:'Elixir Supremo',
pocao_pet_rara:'Poção de Pet Rara',
pocao_pet_epica:'Poção de Pet Épica',
pocao_pet_suprema:'Poção de Pet Suprema',
pocao_pet_full:'Poção Full de Pet',
energetico_pet:'Energético Pet',
caixa_sorte:'Caixa da Sorte',
caixa_rara:'Caixa Rara',
caixa_epica:'Caixa Épica',
chave_raid_50:'Chave de Raid Lv.50'
}
let text=`⭐ *NÍVEL — PROGRESSÃO*
🏅 Nível atual: *${r.level}*
✨ EXP: *${r.exp}/${r.exp_required??r.level*100}*`
if(r.claimed.length){
text+='\n\n🎁 *RECOMPENSAS RESGATADAS AGORA*'
for(const reward of r.claimed){
text+=`\n\n🏆 *Lv.${reward.milestone}*\n💰 R$ ${fmt(reward.cash)}`
for(const item of reward.items||[]) text+=`\n📦 ${item.name} ×${item.qty}`
}
}else{
text+='\n\n✅ Você não tem recompensa de nível pendente.'
}
const next=r.nextReward
if(next){
text+=`\n\n🎯 *PRÓXIMO MARCO — Lv.${r.nextMilestone}*\n💰 R$ ${fmt(next.cash)}`
for(const [itemId,qty] of next.items||[]){
text+=`\n📦 ${itemLabels[itemId]||itemId} ×${qty}`
}
}
text+=`\n\n💡 A cada *5 níveis* há uma nova recompensa. O *!nível* resgata automaticamente tudo que estiver liberado e ainda não tiver sido recebido.`
await reply(text)
} else if(['compare','comparar'].includes(cmd)){
 if(!classesOnlyRebootEnabled())return await reply('❌ Comparativo indisponível nesta temporada.')
 const marked=mentionsOf(msg)
 if(marked.length!==1)return await reply('⚔️ Use *'+prefix+'compare @jogador* e marque exatamente uma pessoa.')
 const target=await resolvePlayerJid(sock,chat,marked[0],msg)
 if(!target?.endsWith('@s.whatsapp.net')||arenaOwnMention(sock,target))return await reply('❌ Marque um jogador cadastrado no RPG.')
 if(target===sender)return await reply('⚔️ Marque outro jogador para comparar.')
 const [mine,theirs]=await Promise.all([getPvpComparisonSheet(sender),getPvpComparisonSheet(target)])
 if(!mine||!theirs)return await reply('❌ Perfil RPG não encontrado ou indisponível.')
 await reply(formatPvpComparison(mine,theirs))
} else if(['status'].includes(cmd)){
const mentioned=mentionsOf(msg)[0]
const statusTarget=await resolvePlayerJid(sock,chat,mentioned || sender,msg)
const p=await getCombatProfile(statusTarget)
if(!p) return await reply('❌ Perfil RPG não encontrado.')
const heroSheetStatus=await getPlayableHeroCombatSheet(statusTarget,p)
let statusPet=null
try{
statusPet=await getPet(statusTarget)
}catch(err){
console.warn('[status] falha ao carregar pet; exibindo status sem bônus de pet',err?.message||err)
}
const statusPetBonus=statusPet?petStatusBonus(statusPet):{critPct:0}
const gearCritPct=Number(p.equipment_crit||0)*100
const statusContext=(await db.query(`SELECT COALESCE(a.stage,0)::int AS awakening_stage,
 COALESCE((SELECT json_agg(json_build_object('slot',pt.slot,'species',pc.species,
 'level',pc.level,'hp',pc.hp,'energy',pc.energy) ORDER BY pt.slot)
 FROM pet_team pt JOIN pet_collection pc ON pc.id=pt.pet_id
 WHERE pt.jid=$1),'[]'::json) AS team
 FROM (SELECT $1::text AS jid) u LEFT JOIN player_awakenings a ON a.jid=u.jid`,[statusTarget])).rows[0]||{}
const statusSynergy=petTeamSynergy(statusContext.team||[])||{}
const statusPetCrit=statusPet&&Number(statusPet.hp)>0&&Number(statusPet.energy)>0
 ?Number(petPvpSpecialty(statusPet.species,statusPet.level).crit||0):0
const pvpCritPct=pvpCritChance({equipmentCrit:p.equipment_crit,classId:p.class_id,
 classApplied:p.class_applied,awakeningStage:Number(statusContext.awakening_stage||0),
 heroActive:Boolean(heroSheetStatus),collabCrit:statusSynergy.collabCrit,petCrit:statusPetCrit})*100
const bossCritPct=Math.max(0,10+gearCritPct+Number(statusPetBonus.critPct||0))
await reply(
`⚔️ *STATUS RPG — ${p.push_name || 'Jogador'}*
⭐ Nível: ${p.level}
✨ EXP: ${p.exp}/${p.exp_required??p.level*100}${p.daily_xp?'\n📊 XP hoje: '+fmt(p.daily_xp.used)+' • sem teto diário\n🕓 Ganho atual: '+Math.round(p.daily_xp.rate*100)+'% (00h–05h59: 80%, 06h–23h59: 100%) • RaidLote: 60%':''}
${heroSheetStatus?formatPlayableHeroCombatSheet(heroSheetStatus,{compact:true}):`🧙 Classe: ${p.class_info?.name||'Sem classe'}
⚜️ Passiva: ${p.class_passive?.name||'Ainda não selecionada'}${p.class_passive?' — '+p.class_passive.description:''}
❤️ HP: ${profileInteger(p.effective_hp)}/${profileInteger(p.effective_max_hp)} (${profileInteger(p.base_max_hp)} base + ${profileInteger(p.equipment_hp)} equipamento)\n⚔️ ATK: ${profileInteger(p.effective_atk)} (${profileInteger(p.base_atk)} base + ${profileInteger(p.equipment_atk||0)} equipamentos)${Number(p.attack_pct_bonus||0)>0?'\n🔥 Selo de Potência Alpha: +5% ATK':''}\n🛡️ DEF: ${profileInteger(p.effective_def)} (${profileInteger(p.base_def)} base + ${profileInteger(p.equipment_def||0)} equipamentos)\n👢 VEL: ${profileInteger(p.effective_spd||p.spd)} (${profileInteger(p.spd)} base + ${profileInteger(p.equipment_spd||0)} equipamento)`}
🎯 CRIT PvP: ${profilePercent(pvpCritPct)}% (base + equipamento + classe/herói ativo + sinergia + pet apto; sem teto artificial)
👹 CRIT Boss/Raid: ${profilePercent(bossCritPct)}% (${profilePercent(gearCritPct)}% equipamento + ${profilePercent(Number(statusPetBonus.critPct||0))}% pet)
🗡️ Arma: ${p.weapon_name} *Lv.${p.weapon_level||1}*
🥋 Armadura: ${p.armor_name} *Lv.${p.armor_level||1}*
👢 Botas: ${p.boot_name||'Nenhuma'}${p.boot_id?' *Lv.'+Number(p.boot_level||1)+'*'+(Number(p.boot_stars||1)>1?' • 🌟 '+Number(p.boot_stars)+'/5':''):''}
🪖 Elmo: *${p.helmet_name||'Nenhum'}*${p.helmet_id?' Lv.'+Number(p.helmet_level||1)+(Number(p.helmet_stars||1)>1?' • 🌟 '+Number(p.helmet_stars)+'/5':''):''}
🛡️ Escudo: *${p.shield_name||'Nenhum'}*${p.shield_id?' Lv.'+p.shield_level+' • -'+profilePercent(Number(p.shield_crit_resist*100))+' p.p. CRIT adversário':''}
🏆 Vitórias: ${p.win}
💀 Derrotas: ${p.loss}`
)
} else if(['batalhar','batalha','battle','duelo'].includes(cmd)){
const targetMention=mentionsOf(msg)[0]
if(classesOnlyRebootEnabled()&&['alpha','npc','arena'].includes(String(args[0]||'').toLowerCase()))return await showAlphaArenaMenu(chat,sender,reply)
if(!targetMention){
setQuickFlow(chat,sender,'battle_target',{},90000)
return await reply(classesOnlyRebootEnabled()?'⚔️ Marque uma pessoa ou o próprio Alpha Bot. Também pode digitar alpha.':'⚔️ Marque agora a pessoa que você quer desafiar.')
}
if(arenaOwnMention(sock,targetMention))return await showAlphaArenaMenu(chat,sender,reply)
const targetIdentity=await resolvePlayerIdentity(sock,chat,targetMention,msg)
if(arenaOwnMention(sock,targetIdentity.jid,targetIdentity.aliases))return await showAlphaArenaMenu(chat,sender,reply)
const target=targetIdentity.jid
if(!target?.endsWith('@s.whatsapp.net')){
return await reply('⚠️ Não consegui identificar essa pessoa. Peça para ela enviar qualquer comando e tente novamente.')
}
await consolidateUserIdentity(target,targetIdentity.aliases)
const r=await battle(sender,target)
if(!r.ok) return await reply(`⏳ Você poderá batalhar novamente em ${duration(r.remaining)}.`)
const text=(classesOnlyRebootEnabled()?formatCompactPvpBattleReport(r):formatPvpBattleReport(r))
await notifyDailyActivity(r.mission,reply)
if(isGroup) await progressGroupMission(chat,sender,'battle')
await reply(text,{mentions:[target]})
} else if(['rankingrpg','rankrpg','toprpg'].includes(cmd)){
const rows=await combatLeaderboard(10)
if(!rows.length) return await reply('⚔️ Ainda não há jogadores no ranking RPG.')
let text='⚔️ *RANKING RPG*\n\n'
rows.forEach((r,i)=>{
const medal=i===0?'🥇':i===1?'🥈':i===2?'🥉':`${i+1}º`
text+=`${medal} *${r.push_name || 'Jogador'}* — Nv.${r.level} | ${r.win}V/${r.loss}D\n`
})
await reply(text.trim())
} else if(['ranking','rank','top'].includes(cmd)){
const rows=await leaderboard(10,await currentGroupPlayerJids(chat))
if(!rows.length) return await reply('🏆 Ainda não há jogadores no ranking.')
let text='🏆 *RANKING — MAIS RICOS*\n\n'
rows.forEach((r,i)=>{
const medal=i===0?'🥇':i===1?'🥈':i===2?'🥉':`${i+1}º`
text+=`${medal} *${r.push_name || 'Jogador'}* — R$ ${fmt(r.total)}\n`
})
await reply(text.trim())
} else if(['missoes','missões','missions'].includes(cmd)){
const r=await getDailyMissions(sender)
await reply(dailyMissionsText(r,prefix))
} else if(['resgatarmissoes','resgatarmissao','claimmissions'].includes(cmd)){
const r=await claimDailyMissions(sender)
if(!r.claimed&&!r.drops?.length)return await reply('📋 Você não tem missão concluída e não resgatada agora.')
await reply('🎁 *MISSÕES RESGATADAS!*\n\n✅ Missões: '+r.claimed+
'\n💰 Dinheiro: R$ '+fmt(r.cash)+
'\n✨ EXP: +'+Number(r.exp||0)+
'\n🐾 EXP de pet: +'+Number(r.petXp||0)+
'\n🎁 Caixas: '+Number(r.boxes||0)+
(r.drops?.length?'\n🏆 '+r.drops.join(' • '):''))
} else if(['cla','clã','clacofre'].includes(cmd)){
const c=await getClanForUser(sender)
setQuickFlow(chat,sender,'clan_menu',{},90000)
if(!c){
return await reply(
`🏴 *CLÃS*
1️⃣ Criar um clã
2️⃣ Aceitar convite
3️⃣ Ranking de clãs
4️⃣ Ranking de doações
0️⃣ Sair`
)
}
const leader=c.role==='leader'
await reply(
`🏴 *CLÃ ${c.name}*
1️⃣ Ver informações
2️⃣ Doar ao cofre
3️⃣ Convidar pessoa
4️⃣ Ranking de clãs
${leader?'5️⃣ Transferir liderança\n6️⃣ Expulsar membro\n7️⃣ Sair do clã\n8️⃣ Ranking de doações':'5️⃣ Sair do clã\n6️⃣ Ranking de doações'}
0️⃣ Sair`
)
} else if(['claajuda','clãajuda'].includes(cmd)){
await reply(
`🏴 *COMANDOS DE CLÃ*
${prefix}cla — informações do seu clã
${prefix}criarcla Nome — criar por R$ 10.000
${prefix}claconvidar @pessoa — convidar
${prefix}claaceitar — aceitar convite
${prefix}cladoar 1000 — doar ao cofre
${prefix}clapromover @pessoa — transferir liderança
${prefix}claexpulsar @pessoa — expulsar membro
${prefix}saircla — sair do clã (excluir como último líder custa R$ 10.000.000)
${prefix}clas — ranking de clãs
${prefix}rankdoacoes — ranking histórico dos clãs + doadores recentes
${prefix}rankdoacoes cla — doações do seu clã
${prefix}rankdoacoes clas — histórico por clã
${prefix}rankdoacoes jogadores — top doadores individuais`
)
} else if(['criarcla','criarclã'].includes(cmd)){
const name=args.join(' ')
if(!name){
setQuickFlow(chat,sender,'clan_create_name',{},90000)
return await reply('🏴 Digite agora o nome do clã.\n💰 Custo: R$ 10.000')
}
const c=await createClan(sender,name)
await reply(`🏴 Clã *${c.name}* criado!\n👑 Você é o líder.\n💰 Custo: R$ 10.000`)
} else if(['claconvidar','clãconvidar','convidarcla'].includes(cmd)){
const target=mentionsOf(msg)[0]
if(!target){
setQuickFlow(chat,sender,'clan_invite_target',{},90000)
return await reply('🏴 Marque agora a pessoa que deseja convidar.')
}
const resolvedTarget=await resolveClanInviteTarget(sock,chat,target,msg)
const r=await inviteToClan(sender,resolvedTarget)
await reply(
`🏴 Convite enviado para entrar no clã *${r.clan.name}*.\nA pessoa deve usar *${prefix}claaceitar* em até 24h.`,
{mentions:[target]}
)
} else if(['claaceitar','clãaceitar','aceitarcla'].includes(cmd)){
const r=await acceptClanInvite(sender,senderIdentity.aliases)
await reply(`🏴 Você entrou no clã *${r.name}*!`)
} else if(['clapromover','clãpromover'].includes(cmd)){
const target=mentionsOf(msg)[0]
if(!target){
setQuickFlow(chat,sender,'clan_transfer_target',{},90000)
return await reply('👑 Marque agora o membro que receberá a liderança.')
}
const r=await transferClanLeadership(sender,target)
await reply(`👑 Liderança do clã *${r.name}* transferida.`,{mentions:[target]})
} else if(['claexpulsar','clãexpulsar'].includes(cmd)){
const target=mentionsOf(msg)[0]
if(!target){
setQuickFlow(chat,sender,'clan_kick_target',{},90000)
return await reply('🚪 Marque agora o membro que deseja expulsar.')
}
const r=await kickClanMember(sender,target)
await reply(`🚪 Membro removido do clã *${r.name}*.`,{mentions:[target]})
} else if(['cladoar','clãdoar','doarcla'].includes(cmd)){
const amount=parseAmount(args[0])
if(!amount){
setQuickFlow(chat,sender,'clan_donate',{},90000)
return await reply(
`💰 *QUANTO DOAR AO CLÃ?*
1️⃣ R$ 100
2️⃣ R$ 1.000
3️⃣ R$ 5.000
4️⃣ R$ 10.000
5️⃣ Outro valor
0️⃣ Cancelar`
)
}
const r=await donateClan(sender,amount)
await reply(
`🏴 *DOAÇÃO AO CLÃ*
💰 Doado: R$ ${fmt(r.amount)}
🏦 Cofre: R$ ${fmt(r.treasury)}
⭐ Nível do clã: ${r.level}`
)
} else if(['saircla','sairclã'].includes(cmd)){
const clan=await getClanForUser(sender)
if(clan?.role==='leader'&&Number(clan.members)===1){
setQuickFlow(chat,sender,'clan_leave_confirm',{confirmedClanId:String(clan.id)},90000)
return await reply('⚠️ Excluir o clã é irreversível e custa R$ 10.000.000 da sua carteira.\n\n1️⃣ Confirmar exclusão e pagamento\n2️⃣ Cancelar')
}
const r=await leaveClan(sender)
await reply(`🏴 Você saiu do clã *${r.name}*.`)
} else if(['rankdoacoes','rankingdoacoes','topdoadores','cladoadores','rankdoacoesclas'].includes(cmd)){
const mode=cmd==='cladoadores'?'cla':cmd==='rankdoacoesclas'?'clas':cmd==='topdoadores'?'jogadores':String(args[0]||'').trim().toLowerCase()
if(['clas','clãs','todosclas','geralclas'].includes(mode)){
const rows=await listClans(10)
await reply(formatClanDonationTotals(rows))
}else if(['cla','clã','meu','meucla'].includes(mode)){
const clan=await getClanForUser(sender)
if(!clan) return await reply('🏴 Você precisa pertencer a um clã para consultar os doadores dele. Use *!rankdoacoes* para o ranking dos clãs.')
const rows=await listClanDonors({clanId:clan.id,limit:10})
await reply(formatOwnClanDonations(clan,rows))
}else if(['jogadores','doadores','individual','pessoas'].includes(mode)){
// Mesmo o ranking individual deve exibir o histórico dos clãs se não houver
// doações identificadas. Inclui os atalhos !topdoadores e !rankdoacoes jogadores.
const [rows,clans]=await Promise.all([listClanDonors({limit:10}),listClans(10)])
await reply(formatClanDonors(rows,{clans}))
}else{
const [clans,donors]=await Promise.all([listClans(10),listClanDonors({limit:10})])
await reply(formatClanDonationOverview(clans,donors))
}
} else if(['clas','clãs','rankingclas','topclas'].includes(cmd)){
const rows=await listClans(10)
if(!rows.length) return await reply('🏴 Ainda não existem clãs.')
let text='🏴 *RANKING DE CLÃS*\n\n'
rows.forEach((c,i)=>{
const medal=i===0?'🥇':i===1?'🥈':i===2?'🥉':`${i+1}º`
text+=`${medal} *${c.name}* — Nv.${c.level} | ${c.members} membros | R$ ${fmt(c.treasury)}\n`
})
await reply(text.trim())
} else if(['casas','imoveis','imóveis'].includes(cmd)){
setQuickFlow(chat,sender,'house_select',{},90000)
await reply(homeCatalogText(HOUSES))
} else if(['comprarcasa'].includes(cmd)){
const input=args[0]
if(!input){
setQuickFlow(chat,sender,'house_select',{},90000)
return await reply(homeCatalogText(HOUSES,'🏠 *QUAL IMÓVEL QUER COMPRAR?*'))
}
const r=await buyHouse(sender,input)
let text=`🏠 *NOVA CASA!*\n\n🏡 ${r.house.name}\n💰 Valor: R$ ${fmt(r.house.price)}\n`
if(r.previous) text+=`🔁 Entrada da ${r.previous.name}: R$ ${fmt(r.tradeIn)}\n`
text+=`💸 Pago agora: R$ ${fmt(r.cost)}`
await reply(text)
} else if(['minhacasa','casa'].includes(cmd)){
const activity=await getHomeActivities(sender)
if(!activity) return await reply(`🏠 Você ainda não possui imóvel. Veja *${prefix}casas*.`)
const h=activity.house
const trainStatus=activity.trainingRemaining
? '⏳ Em '+duration(activity.trainingRemaining)
: '✅ Disponível'
const restStatus=activity.petsRemaining
? '⏳ Em '+duration(activity.petsRemaining)
: '✅ Disponível'
setQuickFlow(chat,sender,'home_menu',{},90000)
await reply(`🏠 *MINHA CASA — ${h.name.toUpperCase()}*
💰 Valor patrimonial: R$ ${fmt(h.price)}
⚔️ *1. Treinar* — +${fmt(activity.trainingReward.total)} XP (${h.trainingXp} fixos + ${fmt(activity.trainingReward.bonus)} pelo nível)
${trainStatus}
🐾 *2. Descansar pets* — +${h.petRestPercent}% HP e energia
${restStatus}
_(${homeRestDescription(h)}; pets em expedição não participam)_
😴 *3. Dormir* — +${h.sleepXpPercent}% do XP para o próximo nível em 8h
⏱️ Treino e descanso: 1 vez a cada 24 horas.
0️⃣ Sair`)
} else if(['treinar'].includes(cmd)){
const r=await trainAtHome(sender)
if(!r.ok) await reply(r.maxLevel?'🏆 Você já está no nível máximo. O treino foi preservado.':'⏳ *TREINO INDISPONÍVEL*\n\nAguarde *'+duration(r.remaining)+'* para treinar novamente em casa.')
else await reply('⚔️ *TREINO EM CASA CONCLUÍDO!*\n\n🏡 '+r.house.name+'\n✨ +'+fmt(r.exp)+' XP ('+fmt(r.baseExp)+' fixos + '+fmt(r.bonusExp)+' pelo nível)\n⭐ Nível: '+r.level+'\n⏱️ Próximo treino em 24 horas.')
} else if(['descansarpets'].includes(cmd)){
const r=await restTeamPetsAtHome(sender)
if(!r.ok){
if(r.full) await reply('🐾 *DESCANSO NÃO NECESSÁRIO*\n\n'+r.skipped.map(p=>'• '+p.name+': '+p.reason).join('\n')+'\n✅ O descanso diário foi preservado.')
else await reply('⏳ *DESCANSO INDISPONÍVEL*\n\nAguarde *'+duration(r.remaining)+'* para recuperar os pets novamente.')
}else{
const lines=r.restored.map(p=>'🐾 *'+p.name+'*'+(p.reserve?' (reserva)':'')+' — ❤️ +'+p.gainedHp+' HP • ⚡ +'+p.gainedEnergy+' energia').join('\n')
const skipped=r.skipped.length?'\n\n'+r.skipped.map(p=>'↪️ '+p.name+': '+p.reason).join('\n'):''
await reply('🐾 *PETS DESCANSADOS!*\n\n🏡 '+r.house.name+' — +'+r.house.petRestPercent+'%\n'+lines+skipped+'\n\n⏱️ Próximo descanso em 24 horas.')
}
} else if(['carros','concessionaria','concessionária'].includes(cmd)){
setQuickFlow(chat,sender,'car_select',{},90000)
let text=await carCatalogText(sender,'🚗 *CONCESSIONÁRIA DO ALPHA BOT*')
text+='\n🚗 Garagem atual comporta até 5 carros.\n♻️ Para trocar usando um carro de entrada, utilize *!vendercarro*.\n👉 *Responda com o número do carro.*\n0️⃣ Cancelar'
await reply(text)
} else if(['comprarcarro'].includes(cmd)){
const input=args[0]
if(!input){
setQuickFlow(chat,sender,'car_select',{},90000)
let text=await carCatalogText(sender,'🚗 *QUAL CARRO QUER COMPRAR?*')
text+='\n0️⃣ Cancelar'
return await reply(text)
}
const c=await buyCar(sender,input)
await reply(`🚗 *CARRO COMPRADO!*\n\n🔑 ${c.name}\n💰 R$ ${fmt(c.price)}`)
} else if(['garagem','meuscarros'].includes(cmd)){
const cars=await getGarage(sender)
if(!cars.length) return await reply(`🚗 Sua garagem está vazia. Veja *${prefix}carros*.`)
let text=`🚗 *SUA GARAGEM* — ${cars.length}/5\n\n`
cars.forEach((c,i)=>text+=`${i+1}. *${c.name}* — R$ ${fmt(c.price)}\n`)
await reply(text.trim())
} else if(['patrimonio','patrimônio'].includes(cmd)){
const p=await getPatrimony(sender)
await reply(
`💎 *SEU PATRIMÔNIO*
🪙 Carteira: R$ ${fmt(p.cash)}
🏦 Banco: R$ ${fmt(p.bank)}
🎒 Itens: R$ ${fmt(p.inventory_value)}
🏠 Imóvel: R$ ${fmt(p.home_value)}
🚗 Carros: R$ ${fmt(p.cars_value)}
🏍️ Motos/Bike: R$ ${fmt(p.motorcycles_value)}
🏪 Negócios: R$ ${fmt(p.businesses_value)}
💰 *Total: R$ ${fmt(p.total)}*`
)
} else if(['rankingpatrimonio','rankingpatrimônio','toppatrimonio'].includes(cmd)){
const rows=await patrimonyLeaderboard(10)
if(!rows.length) return await reply('💎 Ainda não há dados de patrimônio.')
let text='💎 *RANKING DE PATRIMÔNIO*\n\n'
rows.forEach((r,i)=>{
const medal=i===0?'🥇':i===1?'🥈':i===2?'🥉':`${i+1}º`
text+=`${medal} *${r.push_name||'Jogador'}* — R$ ${fmt(r.total)}\n`
})
await reply(text.trim())
} else if(['futebol','fut'].includes(cmd)){
await reply('⚽ *ALPHA FUTEBOL*\n\n*!partidas* — jogos brasileiros de hoje\n*!partidas amanha* — jogos de amanhã\n*!tabela* — Brasileirão Série A\n*!time Corinthians* — último e próximo jogo\n\n💡 *!jogos* continua sendo o menu de minigames.')
} else if(['partidas','jogoshoje'].includes(cmd)){
const tomorrow=['amanha','amanhã'].includes((args[0]||'').toLowerCase()); const fs=await footballToday(tomorrow?1:0)
await reply('⚽ *JOGOS '+(tomorrow?'DE AMANHÃ':'DE HOJE')+' — BRASIL*\n\n'+formatFixtures(fs))
} else if(['tabela','brasileirao','brasileirão'].includes(cmd)){
const rows=await brazilStandings(); if(!rows.length)return await reply('📊 Classificação indisponível agora.'); let out='🇧🇷 *BRASILEIRÃO SÉRIE A — TABELA*\n\n'; rows.slice(0,20).forEach(r=>out+=(r.position||r.rank)+'. *'+r.team.name+'* — '+r.points+' pts | '+(r.playedGames??r.all?.played??0)+'J | '+(r.won??r.all?.win??0)+'V '+(r.draw??r.all?.draw??0)+'E '+(r.lost??r.all?.lose??0)+'D\n'); await reply(out.trim())
} else if(['time','clube'].includes(cmd)){
const q=args.join(' ').trim(); if(!q)return await reply('Uso: *'+prefix+'time Corinthians*'); const r=await teamSummary(q); await reply('⚽ *'+r.team.name.toUpperCase()+'*\n\n⬅️ *Último jogo*\n'+formatTeamFixture(r.last)+'\n\n➡️ *Próximo jogo*\n'+formatTeamFixture(r.next))
} else if(['games','jogos','minigames','minigame'].includes(cmd)){
setQuickFlow(chat,sender,'main',{},90000)
await reply(
`🎮 *MINIGAMES DO ALPHA BOT*
1️⃣ 🎰 Roleta
2️⃣ 🪙 Cara ou Coroa
3️⃣ ✊ Pedra, Papel e Tesoura
4️⃣ 🔤 Forca
5️⃣ 🧠 Quiz
6️⃣ 🔢 Adivinhe o Número
7️⃣ 👹 Boss
👉 *Responda apenas com o número do jogo.*
Você não precisa usar ! enquanto estiver neste menu.
0️⃣ Sair
_Os comandos antigos continuam funcionando normalmente._`
)
} else if(['roleta','roletagrupo'].includes(cmd)){
const sub=(args[0]||'').toLowerCase()
const tempOdds=tempSelfAdminMode()?'\n⚠️ Temporária: 1% de chance de prêmio por rodada; 99% casa.':''
if(cmd==='roletagrupo' || ['grupo','galera','multi'].includes(sub)){
const offset=cmd==='roletagrupo'?0:1
const amount=parseAmount(args[offset]); const choice=(args[offset+1]||'').toLowerCase()
if(!amount||!choice) return await reply(`Uso: *${prefix}roleta grupo 1000 vermelho*${tempOdds}${tempOdds?'\nCom todas as cores apostadas, pode haver rodada sem prêmio.':''}`)
const player=await resolvePlayerJid(sock,chat,sender,msg)
await createGroupRoulette(chat,player,amount,choice)
return await reply(`🎰 *ROLETA COLETIVA ABERTA!*\n\nSua aposta: *R$ ${fmt(amount)} — ${choice}*\n\n👥 Quem quiser jogar tem *2 minutos* para mandar:\n*${prefix}apostar 500 preto*\n\nQuando todos entrarem, você pode usar *${prefix}girar*.`)
}
const amount=parseAmount(args[0])
const choice=(args[1]||'').toLowerCase()
if(!amount||!choice) return await reply(`Uso: *${prefix}roleta 100 vermelho*\nColetiva: *${prefix}roleta grupo 1000 vermelho*${tempOdds}`)
const player=await resolvePlayerJid(sock,chat,sender,msg)
const r=await roulette(player,amount,choice,chat)
const result=r.payout>0
? `🎉 Você ganhou R$ ${fmt(r.payout)}! Lucro: R$ ${fmt(r.profit)}`
: `💸 Você perdeu R$ ${fmt(r.amount)}.`
await progressDailyMission(player,'game')
await reply(`🎰 *ROLETA*\n\nNúmero: *${r.number}*\nCor: *${r.color}*\nSua escolha: *${r.choice}*\n\n${result}`)
} else if(['apostar','entrarroleta'].includes(cmd)){
const amount=parseAmount(args[0]); const choice=(args[1]||'').toLowerCase()
if(!amount||!choice) return await reply(`Uso: *${prefix}apostar 500 preto*`)
const player=await resolvePlayerJid(sock,chat,sender,msg)
await joinGroupRoulette(chat,player,amount,choice)
await reply(`✅ Você entrou na roleta coletiva com *R$ ${fmt(amount)}* no *${choice}*.`)
} else if(['girar','girarroleta'].includes(cmd)){
const player=await resolvePlayerJid(sock,chat,sender,msg)
const r=await spinGroupRoulette(chat,player)
let out=`🎰 *ROLETA COLETIVA*\n\n🎯 Número: *${r.number}*\n🎨 Cor: *${r.color.toUpperCase()}*\n\n${r.allColorsNoPrize?'Rodada sem prêmio.\n\n':''}`
for(const x of r.results){
out+=`@${String(x.jid).split('@')[0]} — R$ ${fmt(x.amount)} no ${x.choice}: ${x.payout>0?`🏆 ganhou R$ ${fmt(x.payout)}`:'💸 perdeu'}\n`
}
await reply(out.trim(),{mentions:r.results.map(x=>x.jid)})
} else if(['cara','coroa'].includes(cmd)){
const choice=cmd
const targetRaw=mentionsOf(msg)[0]
const amount=parseAmount(args.find(a=>/^\d[\d.,]*$/.test(a)))
if(targetRaw){
if(!amount) return await reply(`Uso: *${prefix}${choice} @pessoa 5000*`)
const target=await resolvePlayerJid(sock,chat,targetRaw,msg)
const challenger=await resolvePlayerJid(sock,chat,sender,msg)
const r=await createCoinDuel(chat,challenger,target,amount,choice)
return await reply(`🪙 *DESAFIO — CARA OU COROA*\n\n💰 Aposta de cada jogador: *R$ ${fmt(r.amount)}*\n🪙 Você escolheu: *${r.choice}*\n💵 Prêmio total: *R$ ${fmt(r.amount*2)}*\n\nA pessoa marcada tem *2 minutos* para usar *${prefix}aceitar*.`,{mentions:[targetRaw]})
}
if(!amount) return await reply(`Uso: *${prefix}${choice} 100*\nPvP: *${prefix}${choice} @pessoa 5000*`)
const player=await resolvePlayerJid(sock,chat,sender,msg)
const r=await coinFlip(player,amount,choice,chat)
await progressDailyMission(player,'game')
await reply(`🪙 *CARA OU COROA*\n\nResultado: *${r.result}*\nVocê escolheu: *${r.choice}*\n${r.payout>0?`🎉 Ganhou R$ ${fmt(r.payout)}!`:`💸 Perdeu R$ ${fmt(r.amount)}.`}`)
} else if(['aceitar'].includes(cmd)){
const player=await resolvePlayerJid(sock,chat,sender,msg)
const r=await acceptCoinDuel(chat,player)
await progressDailyMission(player,'game')
await progressDailyMission(r.challenger,'game')
await reply(`🪙 *CARA OU COROA — PvP*\n\nResultado: *${r.result.toUpperCase()}*\n💰 Pote: *R$ ${fmt(r.pot)}*\n🏆 Vencedor: @${String(r.winner).split('@')[0]}\n\nO prêmio foi creditado automaticamente.`,{mentions:[r.winner]})
} else if(['ppt'].includes(cmd)){
const targetRaw=mentionsOf(msg)[0]
if(targetRaw){
const amount=parseAmount(args.find(a=>/^\d[\d.,]*$/.test(a)))
const choice=args.map(x=>String(x).toLowerCase()).find(x=>['pedra','papel','tesoura'].includes(x))
if(!amount||!choice) return await reply(`Uso PvP: *${prefix}ppt @pessoa 5000 pedra*`)
const target=await resolvePlayerJid(sock,chat,targetRaw,msg), challenger=await resolvePlayerJid(sock,chat,sender,msg)
const r=await createRpsDuel(chat,challenger,target,amount,choice)
return await reply(`✊ *DESAFIO PPT*\n\n💰 Cada jogador: R$ ${fmt(r.amount)}\n💵 Pote: R$ ${fmt(r.amount*2)}\n\nA pessoa marcada tem 2 minutos para usar *${prefix}aceitarppt pedra|papel|tesoura*.`,{mentions:[targetRaw]})
}
const choice=(args[0]||'').toLowerCase()
if(!choice) return await reply(`Uso: *${prefix}ppt pedra*\nPvP: *${prefix}ppt @pessoa 5000 pedra*`)
const r=rps(choice), emoji=r.result==='vitoria'?'🏆':r.result==='empate'?'🤝':'💀'
await progressDailyMission(sender,'game')
await reply(`✊ *PEDRA, PAPEL E TESOURA*\n\nVocê: *${r.choice}*\nAlpha Bot: *${r.bot}*\n\n${emoji} *${r.result.toUpperCase()}*`)
} else if(cmd==='aceitarppt'){
const player=await resolvePlayerJid(sock,chat,sender,msg), r=await acceptRpsDuel(chat,player,args[0])
await reply(r.winner?`✊ *PPT PvP*\n\n🏆 Vencedor: @${String(r.winner).split('@')[0]}\n💰 Pote: R$ ${fmt(r.pot)}`:`🤝 *EMPATE!* As apostas foram devolvidas.`,{mentions:r.winner?[r.winner]:[r.challenger,player]})
} else if(cmd==='torneio'){
if(!isGroup) return await reply('🏆 Torneios funcionam em grupos.')
const amount=parseAmount(args[0])||0, host=await resolvePlayerJid(sock,chat,sender,msg)
const r=await createTournament(chat,host,amount)
await reply(`🏆 *TORNEIO ABERTO!*\n\n💰 Entrada: R$ ${fmt(r.amount)}\n⏱️ Inscrições por 5 minutos.\n\nUse *${prefix}entrartorneio*.\nO criador inicia com *${prefix}iniciartorneio*.`)
} else if(cmd==='entrartorneio'){
const player=await resolvePlayerJid(sock,chat,sender,msg),r=await joinTournament(chat,player)
await reply(`🏆 Você entrou no torneio! Participantes: *${r.players.length}*.`)
} else if(cmd==='iniciartorneio'){
const player=await resolvePlayerJid(sock,chat,sender,msg),r=await startTournament(chat,player)
await reply(`🏆 *TORNEIO ENCERRADO!*\n\n👥 Participantes: ${r.players.length}\n🏆 Campeão: @${String(r.winner).split('@')[0]}\n💰 Prêmio: R$ ${fmt(r.pot)}`,{mentions:[r.winner]})
} else if(['forca'].includes(cmd)){
const r=await startHangman(chat)
if(r.already) return await reply(`🔤 Já existe uma forca ativa.\nDica: *${r.hint}*\nPalavra: ${r.word.split('').map(ch=>r.letters.includes(ch)?ch:'_').join(' ')}\n❤️ Vidas: ${r.lives}`)
await progressDailyMission(sender,'game')
await reply(`🔤 *FORCA INICIADA!*\n\nDica: *${r.hint}*\nPalavra: ${r.word.split('').map(()=> '_').join(' ')}\n❤️ Vidas: 6\n\nUse *${prefix}letra a* ou *${prefix}palavra resposta*`)
} else if(['letra'].includes(cmd)){
const r=await hangmanLetter(chat,args[0])
if(r.repeat) return await reply(`🔁 Essa letra já foi usada.\n${r.masked}\n❤️ Vidas: ${r.lives}`)
if(r.won) return await reply(`🎉 *FORCA VENCIDA!*\nA palavra era *${r.word}*.`)
if(r.lost) return await reply(`💀 *FORCA ENCERRADA!*\nA palavra era *${r.word}*.`)
await reply(`🔤 ${r.masked}\n❤️ Vidas: ${r.lives}\n❌ Erros: ${r.wrong.join(', ')||'nenhum'}`)
} else if(['palavra'].includes(cmd)){
const guess=args.join(' ')
if(!guess) return await reply(`Uso: *${prefix}palavra resposta*`)
const r=await hangmanWord(chat,guess)
if(r.won) return await reply(`🎉 *ACERTOU!* A palavra era *${r.word}*.`)
if(r.lost) return await reply(`💀 Acabaram as vidas. A palavra era *${r.word}*.`)
await reply(`❌ Não é essa.\n${r.masked}\n❤️ Vidas: ${r.lives}`)
} else if(['quiz'].includes(cmd)){
const q=await quizStartRequested(chat,sender,reply)
if(!q.already)await progressDailyMission(sender,'game')
} else if(['resposta'].includes(cmd)){
const n=Number(args[0]||0)
if(![1,2,3,4].includes(n))return await reply('Responda apenas com *1, 2, 3 ou 4*.')
await quizAnswerRequested(chat,sender,n,reply,isGroup)
} else if(['numero','adivinhar'].includes(cmd)){
const r=await startNumberGame(chat)
if(r.already) return await reply(`🔢 Já existe um número secreto ativo de 1 a 100.\nUse *${prefix}chute 50*.`)
await progressDailyMission(sender,'game')
await reply(`🔢 *ADIVINHE O NÚMERO*\n\nEscolhi um número de *1 a 100*.\nVocês têm até *10 tentativas*.\nUse *${prefix}chute 50*.`)
} else if(['chute'].includes(cmd)){
const guess=parseInt(args[0]||'0',10)
const r=await guessNumber(chat,sender,guess)
if(r.won) return await reply(`🎉 *ACERTOU!* O número era *${r.number}*.\nTentativas: ${r.attempts}\n${r.rewardCooldown?'⏳ Prêmio em recarga (30 min entre Quiz e Número).':'💰 Prêmio: R$ '+fmt(r.reward)}`)
if(r.lost) return await reply(`💀 Acabaram as tentativas. O número era *${r.number}*.`)
await reply(`❌ Não foi dessa vez. O número é *${r.hint}* que ${guess}.\nTentativas restantes: ${r.left}`)
} else if(['invocarpet','altarpets','altarpets','lojalendaria'].includes(cmd)){
const inv=await getInventory(sender)
const materialQty=id=>Number(inv.find(i=>i.item_id===id)?.quantity||0)
const choice=Number(args[0]||0)
if(!choice){
const pages=[]
let text='🔮 *ALTAR DE PETS LENDÁRIOS*\n\n'
for(const [i,a] of LEGENDARY_PET_SUMMONS.entries()){
if(i===5){
pages.push(text)
text='🔮 *ALTAR LENDÁRIO — PARTE 2/2*\n\n'
}
const cost=Math.max(1,Number(a.summonCost||100))
text+=`*${i+1}.* Raid Lv.${a.raidLevel} — *${a.materialName}*\n`
text+=`   Você possui: *${materialQty(a.materialId)}/${cost}*\n`
a.pets.forEach(p=>{ text+=`   • ${p.name} — *${p.chance}%* • ${petStyleLabel(p.species)}\n` })
text+='\n'
}
text+=(classesOnlyRebootEnabled()?'💠 Cada altar indica seu custo. Pets nascem no Lv.1. Exige nível e vitória manual na Raid.':'💠 Raid Lv.10 custa *50 materiais*; as demais custam *100*. Cada invocação entrega *1 pet lendário*.')+'\n♻️ Espécie de Raid repetida vira *dinheiro + parte dos fragmentos de volta*.\n\n👉 Responda só com o *número do altar* ou use *!invocarpet N*.\n🚀 Para invocar em lote: *!invocarpet 10 todos* (Raid 70) ou *!invocarpet 10 5* (cinco invocações).'
pages.push(text)
setQuickFlow(chat,sender,'legendary_pet_altar_select',{},5*60*1000)
for(const page of pages) await reply(page)
continue
}
const altar=LEGENDARY_PET_SUMMONS[choice-1]
if(!altar) return await reply(`🔮 Escolha um altar de *1 a ${LEGENDARY_PET_SUMMONS.length}*.`)
const owned=materialQty(altar.materialId)
const universal=materialQty('fragmento_universal_raid')
const summonCost=Math.max(1,Number(altar.summonCost||100))
let text=`🔮 *ALTAR — RAID Lv.${altar.raidLevel}*\n\n🧩 Material: *${altar.materialName}*\n📦 Você possui: *${owned}/${summonCost}*\n💠 Custo: *${summonCost}*\n\n🎲 *CHANCES*\n`
altar.pets.forEach(p=>{ text+=`• ${p.name} — *${p.chance}%* • ${petStyleLabel(p.species)}\n` })
const guarantee=altar.materialId==='nucleo_alpha_corrompido'?await raid50DragonGuaranteeStatus(sender):null
if(guarantee?.active){
text+='\n🎯 *GARANTIA ATIVA: DRAGÃO CORROMPIDO 100% nesta invocação!*\n'
if(guarantee.alreadyOwned)text+='⚠️ Você JÁ POSSUI Dragão Corrompido: o pet repetido vira dinheiro + fragmentos. Não receberá uma segunda cópia.\n'
text+='\n'
}
if(owned+universal<summonCost) return await reply(text+'\n❌ Faltam *'+(summonCost-owned-universal)+'* materiais para invocar.')
const request=String(args[1]||'').trim().toLowerCase()
if(request){
const requestedCount=request==='todos'?LEGENDARY_PET_BULK_LIMIT:Number(request)
if(request!=='todos' && (!/^[0-9]+$/.test(request)||!Number.isSafeInteger(requestedCount)||requestedCount<1||requestedCount>LEGENDARY_PET_BULK_LIMIT))
  return await reply('🔮 Quantidade inválida. Use *!invocarpet '+choice+' todos* ou um número de *1 a '+LEGENDARY_PET_BULK_LIMIT+'*.')
setQuickFlow(chat,sender,'legendary_pet_bulk_confirm',{materialId:altar.materialId,amount:request},90000)
const basePossible=Math.floor((owned+universal)/summonCost)
return await reply(text+'\n📦 '+altar.materialName+': *'+owned+'* • Universais: *'+universal+'*'+
  '\n🎲 Invocações possíveis sem contar devoluções: *'+Math.min(requestedCount,basePossible)+'*.'+
  '\n♻️ Espécies repetidas devolvem dinheiro e fragmentos e podem aumentar o número de tentativas.'+
  '\n⚠️ O lote usa primeiro o material desta Raid e depois os Fragmentos Universais, se necessário.'+
  '\n🛡️ Limite por operação: *'+LEGENDARY_PET_BULK_LIMIT+'*. Nenhum material será consumido antes de confirmar.'+
  '\n\n1️⃣ *Confirmar invocações em lote*\n2️⃣ Cancelar')
}
setQuickFlow(chat,sender,'legendary_pet_summon_confirm',{materialId:altar.materialId},90000)
return await reply(text+'\n🧩 Universais: *'+universal+'* (usados caso os fragmentos desta Raid acabem).'+
  '\n\n1️⃣ *Invocar 1 pet*\n3️⃣ *Invocar tudo* (até '+LEGENDARY_PET_BULK_LIMIT+')\n2️⃣ Cancelar')
} else if(cmd==='lojaraid'){
const choice=Number(args[0]||0)
const qty=Number(args[1]||1)
if(!choice){
return await reply(
`🏪 *LOJA DE RAID*
*1️⃣ Caixa de Fragmentos — Raid 1*
💰 Preço: *R$ 30.000*
🧩 Contém de *1 a 5 Fragmentos do Núcleo de Pedra*
🎲 A quantidade é aleatória; as chances exatas ficam ocultas.
🔮 O Altar da Raid 1 exige *50 fragmentos* para uma invocação.
👉 Comprar 1: *!lojaraid 1*
👉 Comprar várias: *!lojaraid 1 5*
⚠️ Máximo de *10 caixas* por compra.
_A caixa é aberta automaticamente na compra._`
)
}
if(choice!==1) return await reply('🏪 Por enquanto a Loja de Raid possui apenas a opção *1 — Caixa de Fragmentos da Raid 1*.')
if(!Number.isInteger(qty)||qty<1||qty>10) return await reply('📦 Escolha de *1 a 10 caixas*. Ex.: *!lojaraid 1 5*.')
const r=await buyRaidFragmentBoxes(sender,qty)
await reply(
`📦 *CAIXA DE FRAGMENTOS — RAID 1*
🛒 Caixas compradas: *${r.qty}*
💸 Pago: *R$ ${fmt(r.totalPrice)}*
🧩 Fragmentos obtidos: *+${r.fragments}*
💠 Total no inventário: *${r.owned}/50*
${r.owned>=50?'🔮 Você já tem fragmentos suficientes para usar *!invocarpet 1*.':'⚔️ Continue na Raid 1 ou compre mais caixas para completar o altar.'}`
)
} else if(['chaveraid'].includes(cmd)){
const level=collabRaidNumber(args[0])
const cfg=getRaidCatalog().find(r=>r.level===level)
if(!cfg) return await reply('🔑 Níveis de chave disponíveis: *10, 15, 20, 25, 30, 40 e 50*.\nEx.: *!chaveraid 20*')
const p=await getProfile(sender)
if(Number(p?.level||1)<level) return await reply(`🔒 Você precisa estar no *nível ${level}* para comprar essa chave.`)
const r=await buyItem(sender,cfg.keyId,1)
await reply(`🔑 *CHAVE DE RAID COMPRADA!*\n\n⚔️ Raid: *${cfg.name} — Lv.${level}*\n💸 Pago: *R$ ${fmt(r.total)}*\n\nUse *!raid ${level}* para abrir uma sala.`)
} else if(['raidlote'].includes(cmd)||(classesOnlyRebootEnabled()&&cmd==='loteraid')){
if(!raidLoteV1Enabled)return await reply('⚔️ *RAIDLOTE V1 EM HOMOLOGAÇÃO*\nA compra está indisponível até a certificação do sistema.')
const action=String(args[0]||'').toLowerCase()
if(['painel','ativos','todos'].includes(action)){
  const rows=await getRaidLotePublicBoard(db,12)
  return await reply(formatRaidLotePublicBoard(rows))
}
if(action==='status'){
  // Quando alguém é marcado no grupo, exibimos o progresso DELE, nunca alteramos o pacote.
  // Sem marcação, o comando continua mostrando somente o pacote do autor.
  const requestedMention=isGroup?mentionsOf(msg)[0]:null
  const resolved=requestedMention?await resolvePlayerIdentity(sock,chat,requestedMention,msg):null
  const target=resolved?.jid||sender
  if(requestedMention&&!String(target).endsWith('@s.whatsapp.net'))
    return await reply('🔎 Não consegui identificar a conta marcada. Use *!raidlote painel* para ver todos os pacotes ativos.')
  const job=await getRaidLoteJob(db,target)
  if(!job)return await reply(requestedMention
    ?'⚔️ A pessoa marcada ainda não possui pacote de Raids.'
    :'⚔️ Você ainda não comprou nenhum pacote de Raids. Consulte *!raidlote painel* para acompanhar os jogadores.')
  const reports=await getRaidLoteAttemptReports(db,target,job.id)
  const totalCash=reports.reduce((n,x)=>n+(x.reward_summary?.rewards||[]).reduce((m,p)=>m+Number(p.cash||0),0),0)
  const {totalXp:totalExp,bonusXp:totalBoostXp}=summarizeRaidLoteXp(reports)
  const totalPetXp=reports.filter(x=>x.status==='won').reduce((n,x)=>n+(x.reward_summary?.rewards||[]).reduce((m,p)=>m+Number(p.petXp||0),0),0)
  // Contabilizar somente o consumo automatico comprovado nas tentativas deste pacote.
  // A tentativa ativa ainda nao tem recibo, por isso lemos seu contador na sala.
  const closedPotions=reports.reduce((sum,attempt)=>sum+Math.max(0,Number(attempt.reward_summary?.abortedPotionUses||0))+
    (attempt.reward_summary?.rewards||[]).reduce((n,reward)=>n+Math.max(0,Number(reward.potionUses||0)),0),0)
  let activePotions=0
  if(job.current_attempt_id){
    const {rows}=await db.query(`
      SELECT COALESCE((g.state->'players'->j.jid->>'heals')::integer,0) AS used
      FROM raid_lote_jobs j JOIN raid_lote_attempts a ON a.id=j.current_attempt_id
      JOIN trevo_games g ON g.chat_jid=a.raid_chat AND g.game_type=('raid:'||j.level::text)
      WHERE j.id=$1 AND j.jid=$2 AND a.status='active' AND g.state->>'status'='active'
    `,[job.id,target])
    activePotions=Math.max(0,Number(rows[0]?.used||0))
  }
  const totalAutoPotions=closedPotions+activePotions
  const progress=await getRaidLoteCurrentProgress(db,job)
  const label=requestedMention?(await db.query('SELECT push_name FROM users WHERE jid=$1',[target])).rows[0]?.push_name:null
  const displayName=label?'\n👤 '+String(label).replace(/[\r\n*_~]/g,' ').slice(0,45):''
  const timed=job.billing_mode==='per_attempt'
  const states={queued:'AGUARDANDO INÍCIO',running:'EM ANDAMENTO',won:'CONCLUÍDO',lost:'MORTE/DERROTA',cancelled:'CANCELADO',failed:'FALHA',completed:'TEMPO ENCERRADO',funds_exhausted:'SALDO INSUFICIENTE'}
  return await reply('⚔️ *RAIDLOTE — STATUS*'+displayName+'\n🎯 Lv.'+job.level
    +' • '+(states[job.status]||job.status.toUpperCase())+'\n🏆 Vitórias: '+job.won_count+(timed?'':'/'+job.requested)
    +'\n⚔️ Tentativas iniciadas: '+job.started
    +'\n🐾 '+(job.use_pet===false?'Sem pets durante todo o pacote':'Com pets')
    +(raidLoteScheduleText(job)?'\n'+raidLoteScheduleText(job):'')
    +(progress?'\n'+formatRaidLoteProgress(progress):'')
    +'\n💰 Prêmios: R$ '+Math.floor(totalCash).toLocaleString('pt-BR')
    +'\n✨ XP jogador: +'+Math.floor(totalExp).toLocaleString('pt-BR')
    +'\n🐾 XP pets: +'+Math.floor(totalPetXp).toLocaleString('pt-BR')
    +'\n🧪 Poções automáticas usadas: '+Math.floor(totalAutoPotions).toLocaleString('pt-BR')
    +(totalBoostXp>0?'\n⏳ Bônus XP: +'+Math.floor(totalBoostXp).toLocaleString('pt-BR')+' (incluso)':'')
    +formatRaidLoteMaterials(reports)
    +'\n💳 Pago antecipadamente: R$ '+Number(job.total_paid).toLocaleString('pt-BR')
    +'\n🔑 Chaves próprias usadas: '+Number(job.owned_keys_spent||0)
    +'\n\n*No grupo:* !raidlote painel • !raidlote status @jogador'
    +'\n*Seu pacote:* !raidlote historico • !raidlote cancelar')
}
if(['recibo','comprovante'].includes(action)){
  const job=await getRaidLoteJob(db,sender)
  if(!job)return await reply('📜 Você ainda não tem pacote de Raids.')
  if(!['won','lost','cancelled','completed','funds_exhausted'].includes(job.status))
    return await reply('⏳ Seu pacote ainda está em andamento. Use *!raidlote status* para acompanhar.')
  const reports=await getRaidLoteAttemptReports(db,sender,job.id)
  const receipt=formatRaidLotePrivateReceipt(job,reports)
  if(!isGroup)return await reply(receipt)
  try{
    await sock.sendMessage(sender,{text:receipt})
    return await reply('✅ Recibo detalhado enviado ao seu privado. Nenhuma recompensa foi creditada novamente.')
  }catch(err){
    console.warn('[RAIDLOTE RECIBO] envio sob demanda falhou',String(err?.message||err).slice(0,130))
    return await reply('⚠️ Não consegui entregar no privado agora. Abra a conversa do Alpha Bot e use *!raidlote recibo*. As recompensas já foram registradas.')
  }
}
if(action==='historico'){
  const rows=await getRaidLoteHistory(db,sender,5)
  if(!rows.length)return await reply('📜 Nenhum pacote registrado.')
  return await reply('📜 *RAIDLOTE — HISTÓRICO*\n\n'+rows.map((x,i)=>(
    (i+1)+'. Lv.'+x.level+' • '+x.status+'\n'
    +'🏆 '+x.won_count+(x.billing_mode==='per_attempt'?' vitórias':'/'+x.requested)+' • 💳 R$ '+Number(x.total_paid).toLocaleString('pt-BR')+(x.auction_pass_manual_rewards===true?' • 🎟️ Supremo':'')
  )).join('\n\n'))
}
if(action==='encerrar'&&classesOnlyRebootEnabled()){
  if(args.length!==2||String(args[1]).toLowerCase()!=='agora')return await reply('⚠️ Encerra apenas o seu pacote após o prazo, abandona a tentativa pendente sem reembolso e preserva as vitórias. Para confirmar: *!raidlote encerrar agora*.')
  const r=await endExpiredRaidLoteNow(db,sender)
  if(r.status==='not_expired')return await reply('⏳ O prazo do pacote ainda não acabou. Use *!raidlote cancelar* se deseja impedir novas tentativas.')
  if(r.status==='inactive')return await reply('ℹ️ Você não possui pacote ativo.')
  if(r.status==='settled')return await reply('✅ A última Raid já havia terminado. Resultado preservado e personagem liberado. Use *!raidlote recibo*.')
  return await reply('✅ *RAIDLOTE ENCERRADO*\n🏆 '+r.wins+' vitórias preservadas.\n'+(r.status==='cancelled'?'Última tentativa abandonada, sem prêmio ou estorno.\n':'')+'Seu personagem está liberado. Use *!raidlote recibo*.')
}
if(action==='cancelar'){
  const pending=getQuickFlow(chat,sender)||await recoverQuickFlow(chat,sender)
  const hadPreview=pending?.stage===RAID_LOTE_NUMERIC_CONFIRM_STAGE
  if(hadPreview)clearQuickFlow(chat,sender)
  const cancelled=await cancelRaidLote(db,sender)
  return await reply(cancelled
    ?'🛑 Cancelamento solicitado. A tentativa já iniciada poderá concluir; nenhuma próxima tentativa começará. O valor pago não é devolvido.'
    :hadPreview?'❌ Prévia do Raidlote cancelada. Nenhum valor ou chave consumido.'
    :'ℹ️ Você não possui pacote ativo para cancelar.')
}
const confirmation=action==='confirmar'
const hasStartKeyword=action==='iniciar'
const level=collabRaidNumber(confirmation||hasStartKeyword?args[1]:args[0])
const durationArg=confirmation||hasStartKeyword?args[2]:args[1]
const timedRaidLote=classesOnlyRebootEnabled()
const petArgs=args.slice(confirmation||hasStartKeyword?3:2).map(arg=>normalizeItemText(arg))
if(petArgs.some(arg=>!['sempet','sozinho'].includes(arg)))return await reply('⚠️ Opção inválida. Exemplo: !raidlote 50 8h sempet')
const usePet=!petArgs.some(arg=>['sempet','sozinho'].includes(arg))
if(!timedRaidLote&&!usePet)return await reply('⚠️ A opção sempet está disponível somente no Raidlote 2.0 contínuo.')
let durationPlan=null
if(timedRaidLote){
  try{durationPlan=raidLoteDurationPlan(durationArg)}catch{
    return await reply('⚔️ *RAIDLOTE 2.0 — AUTOMÁTICO CONTÍNUO*\n!raidlote 10 4h — automático por 4 horas\n!raidlote 10 8h — automático por 8 horas\n!raidlote 10 12h — automático por 12 horas\n!raidlote 50 8h sempet — sem pets durante o pacote\nA primeira Raid começa assim que confirmado. Ao terminar, inicia outra.\nCada tentativa paga sua chave + taxa. O prazo bloqueia novas tentativas; a última pode concluir. Após o prazo, use *!raidlote encerrar agora* para abandonar a última Raid sem estorno.\n!raidlote confirmar 10 4h • !raidlote status • !raidlote cancelar')
  }
}
const count=timedRaidLote?null:Number(durationArg)
const cfg=getRaidCatalog().find(x=>Number(x.level)===level)
if(classesOnlyRebootEnabled()&&level===70)
  return await reply('⚔️ A Raid 70 é exclusivamente manual no Alpha Bot 2.0, inclusive solo. RaidLote Lv.70 indisponível.')
if(!cfg||(!timedRaidLote&&(!Number.isInteger(count)||count<1||count>RAID_LOTE_V1.maxAttempts)))
  return await reply('⚔️ *RAIDLOTE V1*\nComprar: !raidlote 75 10\nConfirmar: !raidlote confirmar 75 10\nAcompanhar: !raidlote status • !raidlote painel • !raidlote recibo\nVer outro jogador no grupo: !raidlote status @jogador\nTodos os comandos funcionam no grupo e no privado.'
    .replaceAll('75',classesOnlyRebootEnabled()?'65':'75'))
if(confirmation&&timedRaidLote){
  const messageId=String(msg?.key?.id||'')
  if(!messageId)throw new Error('Identificador indisponível; ativação bloqueada')
  const pending=getQuickFlow(chat,sender)||await recoverQuickFlow(chat,sender)
  const samePreview=pending?.stage===RAID_LOTE_NUMERIC_CONFIRM_STAGE&&Number(pending.data?.level)===level&&Number(pending.data?.hours)===durationPlan.hours
  if(samePreview&&petArgs.length&&pending.data?.usePet!==false)return await reply('⚠️ Abra uma nova prévia sempet antes de alterar o modo confirmado.')
  const requestKey=samePreview?pending.data.requestKey:'wa:'+createHash('sha256').update(sender+':'+chat+':'+messageId).digest('hex')
  const activated=await startTimedRaidLoteSession(db,
    {jid:sender,level,durationHours:durationPlan.hours,requestKey,confirmed:true,usePet:samePreview?pending.data?.usePet!==false:usePet,quotedPlayerLevel:samePreview?pending.data?.rewardPlayerLevel??null:null},
    {getCatalog:getRaidCatalog})
  if(getQuickFlow(chat,sender)?.stage===RAID_LOTE_NUMERIC_CONFIRM_STAGE)clearQuickFlow(chat,sender)
  return await reply((activated.alreadyPurchased?'✅ *SESSÃO JÁ REGISTRADA*':'✅ *RAIDLOTE AUTOMÁTICO ATIVADO*')
    +'\n⚔️ Raid Lv.'+level+' • '+durationPlan.hours+' horas'
    +'\n🐾 '+(activated.job?.use_pet===false?'Sem pets durante todo o pacote':'Com pets')
    +'\n'+raidLoteRelativeText(raidLoteRelativePolicy(activated.job?.reward_player_level,level,activated.job?.reward_rule_version??null))
    +'\n⚡ Primeira Raid: imediata, na próxima verificação do bot (até 8s)'
    +'\n🔄 Ao terminar uma Raid, começa outra sem espera de 80 minutos'
    +'\n💳 Chave e taxa cobradas apenas ao iniciar CADA tentativa'
    +'\n🛑 Encerra por tempo, morte, falta de saldo ou cancelamento'
    +'\n📊 Acompanhe: !raidlote status')
}
if(confirmation){
  const messageId=String(msg?.key?.id||'')
  if(!messageId)throw new Error('Identificador da mensagem indisponível; compra bloqueada para evitar duplicidade.')
  const requestKey='wa:'+createHash('sha256').update(sender+':'+chat+':'+messageId).digest('hex')
  const bought=await purchaseRaidLote(db,{jid:sender,level,attempts:count,durationHours:durationPlan?.hours??null,requestKey,confirmed:true},{getCatalog:getRaidCatalog})
  return await reply((bought.alreadyPurchased?'✅ *COMPRA JÁ PROCESSADA*':'✅ *PACOTE RAIDLOTE COMPRADO*')
    +'\n⚔️ Raid Lv.'+level+' • '+count+' tentativas'
    +(durationPlan?'\n⏱️ '+durationPlan.hours+'h previstas • uma tentativa a cada 80 minutos. A primeira após 80 min.':'')
    +'\n🔑 Chaves próprias consumidas: '+bought.quote.ownedKeysUsed
    +'\n🛒 Chaves compradas: '+bought.quote.keysToBuy
    +'\n💳 Total debitado: R$ '+bought.quote.totalPrice.toLocaleString('pt-BR')
    +'\n🏛️ Taxa Prefeitura: R$ '+bought.quote.serviceTotal.toLocaleString('pt-BR')
    +(bought.job?.auction_pass_manual_rewards===true?'\n🎟️ *PASSE SUPREMO:* 100% das recompensas-base de Raid manual e chances normais de drop.':'\n💰 Dinheiro por vitória: chave + taxa de automação + 50% do lucro líquido da Raid manual. Demais recompensas seguem reduzidas.')
    +'\n⚠️ Se morrer/perder, o pacote acaba sem reembolso.'
    +'\n📊 Acompanhe: !raidlote status ou !raidlote painel')
}
const owned=(await db.query('SELECT quantity FROM inventories WHERE jid=$1 AND item_id=$2',[sender,cfg.keyId])).rows[0]
if(timedRaidLote){
  // O Poço tem prioridade nos números 1–4. Não abrir uma prévia 1/2
  // enquanto a pessoa precisa decidir uma ação do combate no mesmo chat.
  const activePoco=await pocoNumericRoute({db,sender,chat,body:'1'})
  if(activePoco)return await reply('⚠️ Finalize sua decisão ativa no *Poço do Abismo* antes de iniciar um Raidlote. Os números 1 e 2 estão reservados ao combate.')
  const each=raidLoteQuote(cfg.keyPrice,1,Math.max(0,Number(owned?.quantity||0)))
  const quotedLevel=Number((await db.query('SELECT level FROM users WHERE jid=$1',[sender])).rows[0]?.level||1)
  const rewardPolicy=raidLoteRelativePolicy(quotedLevel,level)
  const quoteMessageId=String(msg?.key?.id||'')
  if(!quoteMessageId)return await reply('⚠️ Não foi possível identificar a prévia do Raidlote. Tente o comando novamente. Nenhuma sessão foi iniciada.')
  setQuickFlow(chat,sender,RAID_LOTE_NUMERIC_CONFIRM_STAGE,{
    level,hours:durationPlan.hours,usePet,rewardPlayerLevel:quotedLevel,
    requestKey:'wa:'+createHash('sha256').update('raidlote2:quote:'+sender+':'+chat+':'+quoteMessageId).digest('hex')
  },RAID_LOTE_NUMERIC_CONFIRM_TTL_MS)
  return await reply('⚔️ *RAIDLOTE 2.0 — AUTOMÁTICO CONTÍNUO*'
    +'\n🎯 Raid Lv.'+level
    +'\n⏱️ Duração: '+durationPlan.hours+' horas'
    +'\n🐾 '+(usePet?'Com pets':'Sem pets durante todo o pacote')
    +'\n⚡ Primeira Raid imediata; as próximas começam ao terminar cada combate'
    +'\n💳 Custo de CADA tentativa: chave da Raid + taxa 10%'
    +'\n'+raidLoteRelativeText(rewardPolicy)
    +'\n💰 Primeira tentativa estimada: R$ '+each.totalPrice.toLocaleString('pt-BR')
    +(each.ownedKeysUsed?' (usará sua chave existente)':'')
    +'\n💀 Se morrer, ficar sem saldo ou acabar o tempo, encerra automaticamente'
    +'\n🚫 Nenhuma compra antecipada nem quantidade fixa de tentativas'
    +'\n\n1️⃣ *Confirmar*'
    +'\n2️⃣ *Cancelar*'
    +'\n_Responda somente 1 ou 2 em até 90 segundos._')
}
const quote=raidLoteQuote(cfg.keyPrice,count,Math.max(0,Number(owned?.quantity||0)))
const nextPassPackage=!timedRaidLote&&await isNextRaidLotePassPackage(sender)
return await reply('⚔️ *RAIDLOTE '+(timedRaidLote?'2.0':'V1')+' — RESUMO DA COMPRA*'
  +'\n👹 '+cfg.name+' • '+count+' tentativas'
  +(durationPlan?'\n⏱️ '+durationPlan.hours+'h previstas • uma tentativa a cada 80 minutos. A primeira após 80 min; atrasos podem estender o período.':'')
  +'\n🔑 Chaves próprias: '+quote.ownedKeysUsed+' (serão consumidas na compra)'
  +'\n🛒 Chaves a comprar: '+quote.keysToBuy
  +'\n💰 Custo das chaves: R$ '+quote.keysTotal.toLocaleString('pt-BR')
  +'\n🏛️ Automação 10%: R$ '+quote.serviceTotal.toLocaleString('pt-BR')
  +'\n💳 *TOTAL A DEBITAR: R$ '+quote.totalPrice.toLocaleString('pt-BR')+'*'
  +'\n\n'+(nextPassPackage?'🎟️ *PASSE SUPREMO:* 100% das recompensas-base da Raid manual: dinheiro, EXP, maestria, pets, fragmentos e chances normais de equipamentos e caixas.':'💰 Em cada vitória: custo da chave + taxa de automação + 50% do lucro líquido da Raid manual.\n✨ 60% XP • 50% maestria • 40% fragmentos • 25% chance equipamentos')
  +'\n💀 Derrota/morte encerra o lote; não há devolução das tentativas restantes.'
  +'\n\n✅ Confirme aqui ou no privado: *!raidlote confirmar '+level+' '+(durationPlan?durationPlan.hours+'h':count)+'*')
} else if(['raid','raidstatus'].includes(cmd)){
if(!isGroup) return await reply('⚔️ As Raids funcionam dentro de grupos.')
const raidCatalog=getRaidCatalog()
const resolveRaidLevel=value=>{
const n=collabRaidNumber(value)
if(!n) return 0
if(raidCatalog.some(r=>Number(r.level)===n)) return n
if(n>=1&&n<=raidCatalog.length) return Number(raidCatalog[n-1].level)
return 0
}
const requested=resolveRaidLevel(args[0])
const raidOptions=args.slice(1).map(arg=>normalizeItemText(arg))
const quickStart=cmd==='raid'&&raidOptions.includes('go')
const usePet=!raidOptions.some(arg=>['sempet','sozinho'].includes(arg))
if(args[0]&&!requested) return await reply(classesOnlyRebootEnabled()
 ?'⚔️ Raid inválida. Consulte *!raid* para ver os níveis disponíveis.'
 :'⚔️ Raid inválida. Use *!raid pecados* ou consulte *!raid* para ver a lista.')
const rooms=await getRaidStatuses(chat)
const requestedRoom=requested?rooms.find(r=>Number(r.level)===requested):null
if(requestedRoom){
if(quickStart&&requestedRoom.status==='lobby'){
if(requestedRoom.host!==sender)return await reply('⚠️ Somente o host pode iniciar esta Raid. Use !entrar '+requestedRoom.level+' para participar.')
const r=await startRaid(chat,sender,requested,{usePet})
return await announceStartedRaid(chat,sender,r,raidCatalog,reply)
}
const players=Object.values(requestedRoom.players||{})
let text=`⚔️ *RAID ${requestedRoom.status==='lobby'?'AGUARDANDO':'EM ANDAMENTO'}*\n\n👹 *${requestedRoom.name} — Lv.${requestedRoom.level}*\n❤️ HP: *${Number(requestedRoom.hp).toLocaleString('pt-BR')}/${Number(requestedRoom.maxHp).toLocaleString('pt-BR')}*\n⚔️ ATK: *${requestedRoom.atk}*\n🛡️ Resistência CRIT: *${critResistancePercent(raidBossCritResistance(requestedRoom.level))} p.p.*\n👥 Jogadores: *${players.length}/5*\n👑 Host: *${String(requestedRoom.hostName||'Jogador').replace(/[\r\n*]/g,' ').slice(0,60)}*\n`
if(requestedRoom.status==='lobby'){
const remaining=Math.max(1,Math.ceil((Number(requestedRoom.expiresAt||0)-Date.now())/60000))
text+='\n⏳ Sala expira em aproximadamente *'+remaining+' min* se não iniciar.'
text+=requestedRoom.host===sender
 ?'\n✅ Você é o host desta sala. Inicie com *!go '+requestedRoom.level+'*.'
 :'\n👥 Esta sala já foi aberta por '+String(requestedRoom.hostName||'outro jogador').replace(/[\r\n*]/g,' ').slice(0,60)+'. Use *!entrar '+requestedRoom.level+'* para participar; somente o host pode iniciar.'
}else{
text+='\n📊 Dano atual:\n'+players.sort((a,b)=>Number(b.damage||0)-Number(a.damage||0)).map(p=>`• ${p.alive?'🟢':'💀'} *${p.name}* — ${Number(p.damage||0).toLocaleString('pt-BR')}`).join('\n')
runRaidCombat(chat,Number(requestedRoom.level),text=>raidAutoReply?raidAutoReply(chat,text):false)
}
return await reply(text)
}
if(!requested){
let text='⚔️ *RAIDS DO ALPHA*\n\n'
if(rooms.length){
text+='🏠 *SALAS ABERTAS*\n'
for(const room of rooms.sort((a,b)=>Number(a.level)-Number(b.level))){
const n=raidCatalog.findIndex(r=>Number(r.level)===Number(room.level))+1
text+=`• *Raid ${n} — Lv.${room.level}* • ${room.status==='lobby'?'⏳ aguardando':'⚔️ em andamento'} • ${Object.keys(room.players||{}).length}/5 jogadores • Host: ${String(room.hostName||'Jogador').replace(/[\r\n*]/g,' ').slice(0,40)}\n`
}
text+='\n'
}
text+='➕ *RAIDS DISPONÍVEIS PARA ABRIR*\n'
let available=0
raidCatalog.forEach((r,i)=>{
const alreadyOpen=rooms.some(room=>Number(room.level)===Number(r.level))
if(alreadyOpen) return
available++
text+=`• *${i+1}.* Lv.${r.level} — ${r.name}\n  🧩 *${r.material?.name||'Material de Raid'}*\n  🔑 R$ ${fmt(r.keyPrice)} • ⏱️ ${r.durationMinutes} min • 🛡️ CRIT -${critResistancePercent(r.critResistance)} p.p.\n`
})
if(!available) text+='Nenhuma — já existe uma sala de cada Raid neste grupo.\n'
text+='\n👉 *Abrir:* !raid NÚMERO ou !raid NÍVEL\nEx.: *!raid 2* ou *!raid 15*\n'
if(rooms.length) text+='👉 *Entrar:* !entrar NÚMERO ou !entrar NÍVEL\n'
text+='\n⚡ Abrir e iniciar: !raid 50 go ou !raid 50 go sempet.\n🐾 Sem pets nesta Raid: !raid 30 sempet, !entrar 30 sempet ou !go 30 sempet (host). Troque 30 pelo nível desejado.\n🔑 Se faltar chave, o Alpha tenta comprar automaticamente.'
return await reply(text)
}
const r=await createRaid(chat,sender,msg.pushName||'Jogador',requested,{usePet})
await progressDailyMission(sender,'game')
if(quickStart){
let started
try{started=await startRaid(chat,sender,requested,{usePet})}
catch(err){return await reply('⚠️ Sala aberta, mas não foi possível iniciar automaticamente. '+String(err?.message||err)+'\nA chave não foi consumida pelo início rejeitado. Use !go '+requested+' quando estiver pronto, ou !cancelarraid '+requested+'.')}
return await announceStartedRaid(chat,sender,started,raidCatalog,reply)
}
const raidNo=raidCatalog.findIndex(x=>Number(x.level)===Number(r.level))+1
await reply(`⚔️ *SALA DA RAID ${raidNo} ABERTA!*\n\n👹 *${r.name} — Lv.${r.level}*\n❤️ HP: *${r.maxHp.toLocaleString('pt-BR')}*\n⚔️ ATK: *${r.atk}*\n🛡️ Resistência CRIT: *${critResistancePercent(raidBossCritResistance(r.level))} p.p.*\n🧩 Drop: *${raidCatalog.find(x=>Number(x.level)===Number(r.level))?.material?.name||'Material de Raid'}*${r.autoKeyPurchased?`\n🔑 Chave comprada automaticamente: *R$ ${fmt(r.keyPrice)}*`:''}\n🔑 A chave só será consumida quando essa sala iniciar.\n👥 Participantes: *1/5*${usePet?'':'\n🛡️ Você entrou sem pets nesta Raid.'}\n⏳ Sala aberta por *15 minutos*.\n\n✅ Pode iniciar solo com *!go ${r.level}*, embora formar equipe seja recomendado para a collab.\n👥 Outros jogadores podem entrar com *!entrar ${r.level}* se quiserem.\n📌 Outras Raids podem ter salas próprias ao mesmo tempo.`)
} else if(['entrar','entrarraide'].includes(cmd)){
if(!isGroup) return await reply('⚔️ Entre em uma Raid dentro do grupo.')
const catalog=getRaidCatalog()
const raw=collabRaidNumber(args[0])
const level=raw?(catalog.some(x=>Number(x.level)===raw)?raw:(raw>=1&&raw<=catalog.length?Number(catalog[raw-1].level):0)):0
if(raw&&!level) return await reply(classesOnlyRebootEnabled()
 ?'⚔️ Escolha uma Raid válida no menu *!raid*.'
 :'⚔️ Escolha uma Raid válida com *!raid*, incluindo *!entrar pecados*.')
const usePet=!args.some(arg=>['sempet','sozinho'].includes(normalizeItemText(arg)))
const r=await joinRaid(chat,sender,msg.pushName||'Jogador',level||null,{usePet})
const keyLine=r.autoKeyPurchased?`\n🔑 Chave comprada automaticamente: *R$ ${fmt(r.keyPrice)}*`:''
const raidNo=catalog.findIndex(x=>Number(x.level)===Number(r.level))+1
const petModeLine=r.players?.[sender]?.usePet===false?'\n🛡️ Você está sem pets nesta Raid.':''
await reply(r.already?`⚔️ Você já está na *Raid ${raidNo} — Lv.${r.level}*.${petModeLine}`:(r.lateJoin?`⚔️ *ENTROU NA RAID ${raidNo} EM ANDAMENTO!*\n\n👹 ${r.name} — Lv.${r.level}\n👥 Jogadores: *${Object.keys(r.players||{}).length}/5*${keyLine}${petModeLine}\n🔑 Sua chave foi consumida agora.\n📊 Seu dano começa em *0* daqui para frente.`:`✅ *ENTROU NA RAID ${raidNo}!*\n\n👹 ${r.name} — Lv.${r.level}\n👥 Jogadores: *${Object.keys(r.players||{}).length}/5*${keyLine}${petModeLine}\n🔑 A chave só será consumida quando essa sala iniciar.\n\n✅ O host já pode usar *!go ${r.level}*. Todas as Raids aceitam início solo, mas a Raid dos Sete Pecados é difícil e recomenda equipe.`))
} else if(['cancelarraide','cancelarraid','raidcancelar','raidcancel'].includes(cmd)){
if(!isGroup) return await reply('⚔️ Use dentro do grupo.')
const catalog=getRaidCatalog()
const raw=collabRaidNumber(args[0])
const level=raw?(catalog.some(x=>Number(x.level)===raw)?raw:(raw>=1&&raw<=catalog.length?Number(catalog[raw-1].level):0)):0
const r=await cancelRaid(chat,sender,level||null)
await reply(`✅ Raid Lv.${r.level} cancelada. Como a luta não começou, as chaves foram preservadas.`)
} else if(['desistir','sairraid','abandonarraide'].includes(cmd)){
if(!isGroup) return await reply('⚔️ Use *!desistir* dentro do grupo da Raid.')
const catalog=getRaidCatalog()
const raw=collabRaidNumber(args[0])
const level=raw?(catalog.some(x=>Number(x.level)===raw)?raw:(raw>=1&&raw<=catalog.length?Number(catalog[raw-1].level):0)):null
if(raw&&!level) return await reply('⚠️ Nível de Raid inválido. Exemplo: *!desistir 70*.')
const r=await withdrawRaid(chat,sender,level)
await reply(`🏳️ *DESISTÊNCIA DA RAID Lv.${r.level}*\n\n👤 *${r.playerName}* saiu da batalha.\n🧪 Nenhuma nova poção será usada automaticamente por este jogador.\n🔑 ${r.lobby?'A chave não foi consumida.':'A chave já utilizada não será devolvida.'}\n🎁 Sem recompensas por desistência.\n${r.ended?'🛑 Raid encerrada: nenhum participante restante.':`👥 ${r.remaining} participante(s) continuam na Raid.`}`)
} else if(['go','iniciarraide'].includes(cmd)){
if(!isGroup) return await reply('⚔️ Use dentro do grupo.')
const catalog=getRaidCatalog()
const raw=collabRaidNumber(args[0])
const level=raw?(catalog.some(x=>Number(x.level)===raw)?raw:(raw>=1&&raw<=catalog.length?Number(catalog[raw-1].level):0)):0
const usePet=!args.some(arg=>['sempet','sozinho'].includes(normalizeItemText(arg)))
const r=await startRaid(chat,sender,level||null,{usePet})
await announceStartedRaid(chat,sender,r,catalog,reply)
} else if(['eventoboss','bossevento','superbossevento'].includes(cmd)){
if(!isOwner) return await reply('⛔ Comando não disponível para Beta.')
if(classesOnlyRebootEnabled())return await reply('🌘 O Imperador do Eclipse foi desativado na temporada V2. O dano legado é migrado uma única vez para o Golem semanal; não é possível reativá-lo.')
// O Boss é global; o Owner também pode controlá-lo pelo contato privado.
const action=normalizeItemText(args[0]||'status')
if(['ativar','on','iniciar','start'].includes(action)){
const r=await activateBossEvent(chat)
if(r.already) return await reply(`🌘 *BOSS UNIVERSAL DE EVENTO JÁ ESTÁ ATIVO*\n\n👹 *${r.name}*\n❤️ HP global: *${Number(r.hp).toLocaleString('pt-BR')}/${Number(r.maxHp).toLocaleString('pt-BR')}*\n⚔️ ATK: *${r.atk}*\n\n🌐 É o mesmo Boss em todos os grupos. Trocar de grupo não libera ataque extra.\nUse *!boss* para ver e *!atacar* para lutar.`)
await sendEventToGroups(`🌘 *BOSS UNIVERSAL DE EVENTO ATIVADO!*\n\n👹 *${r.name}*\n❤️ HP GLOBAL: *${Number(r.maxHp).toLocaleString('pt-BR')}*\n⚔️ ATK: *${r.atk}*\n\n🌐 O mesmo Boss está disponível em todos os grupos com Alpha Bot.\n💥 Todo dano entra no mesmo HP e ranking.\n🔒 Cada jogador mantém o mesmo cooldown em qualquer grupo — trocar de grupo não dá ataque extra.\n\n✨ EXP elevada para jogador\n🐾 EXP elevada para o pet\n🎁 Top 3 recebe caixa garantida\n🏅 Chance de dropar *Insígnia do Eclipse* — raridade *Evento Único*\n\n⚔️ Usem *!boss* e *!atacar*.`)
return
}
if(['desativar','off','parar','encerrar','stop'].includes(action)){
const r=await deactivateBossEvent(chat)
if(r.already) return await reply('🌘 Não há Boss Universal de Evento ativo.')
await sendEventToGroups(`✅ *BOSS UNIVERSAL DE EVENTO ENCERRADO*\n\n👹 ${r.name}\n❤️ Restavam *${Number(r.hp).toLocaleString('pt-BR')}/${Number(r.maxHp).toLocaleString('pt-BR')} HP*.\n\n🌐 O encerramento vale para todos os grupos.\nO Boss normal/semanal de cada grupo volta a funcionar normalmente.`)
return
}
const r=await getBossEventStatus(chat)
if(!r) return await reply(`🌘 *BOSS UNIVERSAL DE EVENTO: INATIVO*\n\n⏰ Próximo spawn automático: *sexta às 19:00* (horário de São Paulo).\n\nQuando ativado, o mesmo HP/ranking/cooldown vale para todos os grupos.\nO comando *${prefix}eventoboss ativar* continua disponível apenas como acionamento manual de emergência.`)
return await reply(`🌘 *BOSS UNIVERSAL DE EVENTO: ATIVO*\n\n👹 *${r.name}*\n❤️ HP global: *${Number(r.hp).toLocaleString('pt-BR')}/${Number(r.maxHp).toLocaleString('pt-BR')}*\n⚔️ ATK: *${r.atk}*\n\n🌐 Mesmo Boss e ranking em todos os grupos.\n🔒 Trocar de grupo não libera ataque extra.\n\nPara encerrar manualmente: *${prefix}eventoboss desativar*.`)
} else if(['golempremio','premiogolem'].includes(cmd)){
const choice=String(args[0]||'').trim()
if(choice){
 const r=await claimWeeklyGolemChoice(sender,choice)
 return await reply('🏆 *PRÊMIO DO GOLEM RESGATADO!*\n🎁 '+r.gear.name+
 '\n🌟 FORJADO ★★★★★ • ⭐ Lv.10\n✅ Equipamento entregue no inventário e protegido.\n⚙️ Use *!equipar* para equipá-lo.')
}
const r=await getWeeklyGolemChoiceStatus(sender)
if(!r.available)return await reply('👹 *PRÊMIO DO GOLEM*\n🔒 Você ainda não possui o Direito de Escolha.\n🏆 Ele é concedido somente ao 1º e ao 2º colocados com pelo menos 10.000 de dano, quando o evento for liquidado.')
return await reply('👹🏆 *ESCOLHA SEU EQUIPAMENTO DO GOLEM!*\n\n'+
r.gear.map((g,i)=>{
 const st=equipmentStatsAtLevel(g.id,10,5)||g
 return (i+1)+'️⃣ *'+g.name+'* — FORJADO ★★★★★ Lv.10\n'+
 '⚔️ +'+Number(st.atk||0)+' ATK • 🛡️ +'+Number(st.def||0)+' DEF • ❤️ +'+Number(st.hp||0)+' HP'+
 (st.crit?' • 🎯 +'+(st.crit*100).toLocaleString('pt-BR',{maximumFractionDigits:2})+'% CRIT':'')
}).join('\n\n')+
'\n\n✅ Escolha *!golempremio 1*, *2* ou *3*. O direito é consumido uma única vez.')
} else if(cmd==='bossrank'&&tempSelfAdminMode()){
 const s=(await db.query("SELECT state FROM trevo_games WHERE current_database()='alpha_reboot_temp_20261225' AND chat_jid='__alpha_global_boss_event__' AND game_type='boss_event'")).rows[0]?.state
 if(s?.eventId!==TEMP_BOSS_ID||s.originChat!==chat)return await reply('Boss temporário indisponível neste grupo.')
 const rows=tempBossRanking(s)
 return await reply('🏆 *ALPHA — O INVENCÍVEL | RANKING*\n'+(rows.map((p,i)=>(i+1)+'. '+p.name+' — '+fmt(p.damage)+' dano').join('\n')||'Nenhum ataque registrado.')+'\n'+(tempBossAvailable(s,chat)?'⏳ Evento ativo.':'🏁 Evento encerrado.'))
} else if(['boss'].includes(cmd)){
const targets=classesOnlyRebootEnabled()?await getAttackableBossTargets(chat):[]
if(targets.length>1)return await reply(formatBossTargetMenu(targets,prefix))
const r=targets.length===1&&targets[0].target==='event'
  ?targets[0].state:await startBoss(chat)
if(r.finished){
  for(const part of weeklyBossResultMessages(r)) await reply(part)
  return
}
if(isUnarchivedWeeklyBoss20261030(r)){
  const archive=await loadBossArchive20261030(db,r)
  if(archive.length){for(const part of archive)await reply(part);return}
}
if(r.cooldown) return await reply(`⏳ *BOSS COMUM EM COOLDOWN*\n\nO próximo Golem do Alpha poderá aparecer em aproximadamente *${r.remainingMinutes} min*.\n\n👹 O Superboss semanal continua sendo um evento separado, disponível apenas uma vez por fim de semana.`)
const bossPet=await getPet(sender)
const bossPetBonus=bossPet?petStatusBonus(bossPet):null
const bossTeam=await getPetTeam(sender)
const bossSynergy=petTeamSynergy(bossTeam)
const synergyLine=bossSynergy?`\n🧬 Sinergia do time: *${bossSynergy.label}*\n🎯 ${bossSynergy.text}`:''
const petLine=bossPetBonus?`\n🐾 Seu pet: *${bossPet.name}* — ${bossPetBonus.label}\n✨ ${bossPetBonus.text}${synergyLine}`:'\n🐾 Você está sem pet. Use *!pets* para ver os companheiros disponíveis.'
const bossLabel=r.mode==='event'?'BOSS DE EVENTO':(r.mode==='weekly'?'SUPERBOSS SEMANAL':'BOSS COMUM')
const bossCritLine='\n🛡️ Resistência CRIT: *'+critResistancePercent(BOSS_CRIT_RESISTANCE)+' p.p.*'
const schedule=r.mode==='weekly'?`\n📅 Sexta 00:01 → sábado 23:59\n⏰ Encerra: *${r.endsLabel}* (São Paulo)`:(r.mode==='event'?'\n🌘 Evento especial em andamento.':'')
const golemRewards=!classesOnlyRebootEnabled()&&r.mode==='weekly'&&r.weekendKey==='2026-11-13'?'\n🏆 *PRÊMIOS EXCLUSIVOS* — 🥇 e 🥈 escolhem 1 equipamento FORJADO ★★★★★ Lv.10.\n💰 Dinheiro extra: 12M / 10M / 8M / 6M / 5M; demais 3M (mínimo 10 mil dano).\n🎁 Resgate após encerramento: *!golempremio*.\n✅ Novos prêmios pagos mesmo se o Golem resistir ao prazo.':''
const displayedSchedule=r.eventId===TEMP_BOSS_ID?'\n♻️ Regeneração: 10 milhões por golpe • invencível.\n🏆 Ranking: !bossrank':r.eventId===VHARZUN.id?'\n🐉 Fase '+Number(r.phase||1)+'/4 • ATK '+fmt(r.atk)+'\n🏆 Vitória + 1.000.000 de dano individual para Noxaris.\n💰 Prêmios por colocação a partir de 300.000 de dano.':r.eventId===NATAL_GUARDIAN.id?'\n🎄 Evento único • 25/12 20h–20h45 (Brasília)\n🏆 Prêmios apenas na vitória; dano mínimo 20.000.':r.eventId===ECLIPSE.id?'\n🌑 Evento único • '+eclipseScheduleLabel()+'\n🏆 Insígnias apenas na vitória; dano mínimo 30.000.':r.eventId==='sete_pecados'
?'\n🌑 *INVASÃO DOS SETE PECADOS* • Fase '+(Number(r.phaseIndex||0)+1)+'/8\n⏰ Até 20:00 (Brasília)\n🎯 10.000 de dano em cada um dos 8 Bosses para obter a insígnia.\n⚜️ +2% dano e +1pp crítico Boss/Raid.'
:r.eventId==='ruptura_estelar'
?'\n🌌 *RUPTURA ESTELAR ATÉ 21H* • Fase '+Number(r.phase||1)+'/3\n🥇 20 Caixas Épicas ao 1º; 5 ao 2º; 3 ao 3º.\n🏅 Insígnia Guardião da Ruptura.'
:schedule
if(r.already) return await reply(`👹 *${bossLabel} — ${r.name}*\n❤️ HP: *${Number(r.hp).toLocaleString('pt-BR')}/${Number(r.maxHp).toLocaleString('pt-BR')}*${bossCritLine}${displayedSchedule}${golemRewards}${petLine}\n\n⚔️ *${prefix}atacar* leva o pet.\n🛡️ *${prefix}atacar sempet* luta sozinho e preserva a energia dele.`)
await progressDailyMission(sender,'game')
const rewardInfo=r.mode==='event'
?(r.eventId==='sete_pecados'?'🌑 *Sete Pecados:* recompensas após cada Boss; insígnia para 10.000 dano em cada um dos oito, ou 7 essências se já possui.':r.eventId==='ruptura_estelar'?'✨ *Ruptura Estelar:* 2x EXP de jogador; 1,5x EXP de pet; Insígnia Guardião da Ruptura.':'✨ *Evento especial:* muita EXP para jogador e pet, caixas por colocação e chance da *Insígnia do Eclipse (Evento Único)*.')
:(r.mode==='weekly'?(classesOnlyRebootEnabled()?'🏆 Superboss 2.0: fundo coletivo de R$ 40 mil por dano (também no encerramento por prazo). Na vitória: XP por dano até 4 mil brutos, 1 caixa por colocado elegível no Top 5 (mínimo 10 mil de dano e 5% do total); chance de equipamento do Golem no Top 3. Insígnias seguem as regras existentes.':'🏆 Top 1: *R$ 1 milhão, 12 mil XP, 15 Caixas Épicas*. Demais posições com prêmios melhores. ⚜️ Insígnia inédita por edição (mínimo 10 mil de dano), equipável em !reliquias; 1 ativa por vez. Fundo proporcional: *R$ 150 mil*.'):'💰 Recompensas comuns proporcionais ao dano. O Superboss volta na próxima sexta-feira.')
await reply(`👹 *${bossLabel} APARECEU!*\n\n*${r.name}*\n❤️ HP: *${Number(r.hp).toLocaleString('pt-BR')}/${Number(r.maxHp).toLocaleString('pt-BR')}*${bossCritLine}${displayedSchedule}${golemRewards}\n${rewardInfo}${petLine}\n\n⚔️ Todos podem usar *${prefix}atacar* para iniciar o combate automático.`)
} else if(['pararatacar','pararboss'].includes(cmd)){
const existing=bossSessions.get(sender)
if(existing&&existing.chat!==chat) return await reply('⚠️ Você deve controlar o combate pelo grupo em que começou.')
const currentEvent=(await db.query(
"SELECT state FROM trevo_games WHERE chat_jid='__alpha_global_boss_event__' AND game_type='boss_event'"
)).rows[0]?.state
if(currentEvent?.eventId==='sete_pecados'&&currentEvent.active!==false){
const key='sete_pecados_resume_once:'+String(currentEvent.scheduleKey)+':'+sender
await db.query(
"INSERT INTO trevo_settings(key,value,updated_at) VALUES($1,$2::jsonb,EXTRACT(EPOCH FROM NOW())::BIGINT) ON CONFLICT(key) DO NOTHING",
[key,JSON.stringify({manualStop:true,at:Date.now()})]
)
}
const stopped=await db.query(
"UPDATE boss_auto_sessions SET status='stopped',updated_at=EXTRACT(EPOCH FROM NOW())::BIGINT WHERE jid=$1 AND chat_jid=$2 AND status='active' RETURNING jid",
[sender,chat]
)
if(existing) existing.active=false
return await reply(stopped.rowCount?'🛑 Combate automático interrompido. Você pode usar !atacar para retomar neste mesmo grupo.':'ℹ️ Você não possui combate automático ativo neste grupo.')
} else if(['atacar'].includes(cmd)){
const targets=classesOnlyRebootEnabled()?await getAttackableBossTargets(chat):[]
const selection=classesOnlyRebootEnabled()
  ?parseBossAttackSelection(args,targets)
  :{target:'auto',usePet:!['sempet','sozinho'].includes(normalizeItemText(args[0]||''))}
if(selection.choose)return await reply(formatBossTargetMenu(targets,prefix))
if(selection.error)return await reply('⚠️ '+selection.error
  +(targets.length?'\n\n'+formatBossTargetMenu(targets,prefix):''))
const selected=targets.find(t=>t.target===selection.target)
const started=await runBossSession(chat,sender,msg.pushName||'Jogador',reply,selection.usePet,selection.target)
if(!started) return await reply('⚔️ Você já está atacando um Boss. Use !pararatacar para trocar de alvo.')
await reply(`⚔️ *COMBATE AUTOMÁTICO INICIADO!*${selected?'\n🎯 Alvo: *'+String(selected.name).replace(/[\\r\\n*_~]/g,' ').slice(0,60)+'*':''}\n\n${selection.usePet?'🐾 Pet participando: bônus ativos e *2 de energia por ataque*.':'🛡️ Você foi sem o pet: energia preservada, mas sem os bônus dele.'}\n⏱️ Duração: até o Boss acabar, seu personagem cair ou você usar !pararatacar.\n🥊 Ataque automático: a cada *${selection.target==='event'&&selected?.state?.eventId!==ECLIPSE.id&&selected?.state?.eventId!==NATAL_GUARDIAN.id&&selected?.state?.eventId!==VHARZUN.id?8:10} segundos*\n🧪 Se você cair, o bot tentará usar uma poção automaticamente.\n\nUse *!boss* para acompanhar os alvos.`)
} else if(['dungeon','masmorra'].includes(cmd)){
const r=await dungeon(sender)
if(!r.ok) return await reply(`⏳ Você poderá entrar novamente na dungeon em ${duration(r.remaining)}.`)
if(r.won) await creditDailyActivity(sender,'dungeon',1,null,reply)
if(r.won&&String(chat).endsWith('@g.us'))await progressGroupMission(chat,sender,'dungeon').catch(err=>console.warn('[GROUP MISSION DUNGEON]',err?.message||err))
if(r.won){
  await progressAlphaContract(sender,'dungeon').catch(err=>console.error('[Contratos] dungeon',err?.message||err))
  await recordAscensionVeteranActivity(db,sender,'dungeon')
    .catch(err=>console.error('[ASCENSAO] prova Dungeon',err?.message||err))
}
if(r.won){
let text=`🏰 *DUNGEON CONCLUÍDA!*\n\n👹 Inimigo: *${r.monster}*\n❤️ HP restante: ${r.hp}/${r.maxHp}\n💰 Recompensa: R$ ${fmt(r.cash)}\n✨ EXP: +${fmt(r.level?.awardedGain??r.exp)}`
if(Number(r.level?.boostBonus||0)>0) text+=`\n⚡ Bônus pessoal de XP: +${fmt(r.level.boostBonus)} (incluído no total)`
if(r.level.levels>0) text+=`\n⬆️ Você subiu ${r.level.levels} nível(is)!`
await reply(text)
}else{
await reply(`💀 *DERROTA NA DUNGEON*\n\n👹 ${r.monster} venceu.\n❤️ Você se recuperou para ${r.hp}/${r.maxHp}\n✨ Consolação: +${fmt(r.level?.awardedGain??r.exp)} EXP${Number(r.level?.boostBonus||0)>0?`\n⚡ Bônus pessoal de XP: +${fmt(r.level.boostBonus)} (incluído no total)`:''}`)
}
} else if(['roubar','roubo','fazol'].includes(cmd)){
const targetMention=mentionsOf(msg)[0]
if(!targetMention) return await reply(`Uso no grupo: *${prefix}roubar @pessoa* ou *${prefix}fazoL @pessoa*`)
const targetIdentity=await resolvePlayerIdentity(sock,chat,targetMention,msg)
const target=targetIdentity.jid
if(!target?.endsWith('@s.whatsapp.net')){
return await reply('⚠️ Não consegui identificar essa pessoa. Peça para ela enviar qualquer comando e tente novamente.')
}
await consolidateUserIdentity(target,targetIdentity.aliases)
let r
try{ r=await robPlayer(sender,target) }
catch(err){
if(cmd==='fazol' && String(err?.message||'').includes('praticamente sem dinheiro')) return await reply('🍺 *É SÓ PRA TOMAR UMA CERVEJINHA!* 😂\n\nSó que essa pessoa tá tão quebrada que não paga nem a gelada. Escolhe outra vítima! 🍻',{mentions:[targetMention]})
throw err
}
if(!r.ok) return await reply(cmd==='fazol'?`🍺 A cervejinha vai ter que esperar... tente novamente em ${duration(r.remaining)}.`:`⏳ Você poderá tentar outro roubo em ${duration(r.remaining)}.`)
const robberName=msg.pushName||'Jogador'
const victimProfile=await getProfile(target).catch(()=>null)
const victimName=victimProfile?.push_name||targetIdentity?.pushName||'Jogador'
if(r.success){
await progressAlphaContract(sender,'robbery').catch(err=>console.error('[Contratos] roubo',err?.message||err))
const successText=cmd==='fazol'
? `🍺 *É SÓ PRA ELE TOMAR UMA CERVEJINHA!* 😂\n\n🥷 *${robberName}* roubou *${victimName}*\n💰 Valor levado: *R$ ${fmt(r.amount)}*\n\n_“Não é roubo não... é só pra tomar uma cervejinha.”_ 😂`
: `🕵️ *ROUBO BEM-SUCEDIDO!*\n\n🥷 *${robberName}* roubou *${victimName}*\n💰 Valor roubado: *R$ ${fmt(r.amount)}*`
await reply(successText,{mentions:[targetMention]})
} else {
const failText=cmd==='fazol'
? `🚓 *A CERVEJINHA DEU RUIM!* 😂\n\n🥷 *${robberName}* tentou roubar *${victimName}* e foi pego.\n💸 Multa: *R$ ${fmt(r.fine)}*\nDessa vez não deu pra tomar a gelada.`
: `🚓 *ROUBO FRACASSOU!*\n\n🥷 *${robberName}* tentou roubar *${victimName}* e foi pego.\n💸 Multa: *R$ ${fmt(r.fine)}*`
await reply(failText,{mentions:[targetMention]})
}
} else if(['snipe','apagada','apagou'].includes(cmd)){
if(!isGroup) return await reply('Use este comando dentro de um grupo.')
let deleted=lastDeletedByChat.get(chat)
if(!deleted || Date.now()-deleted.deletedAt>SNIPE_TTL_MS){
try{ deleted=await getLastDeletedSnipe(chat) }catch{}
}
if(!deleted || Date.now()-deleted.deletedAt>SNIPE_TTL_MS) return await reply('🕵️ Não tenho nenhuma mensagem apagada recente deste grupo.')
const who=deleted.pushName ? '*'+deleted.pushName+'*' : '@'+String(deleted.sender||'').split('@')[0]
const content=[deleted.mediaLabel,deleted.text].filter(Boolean).join(deleted.mediaLabel&&deleted.text?' — ':'') || 'Mensagem sem texto'
const caption='🕵️ *ÚLTIMA MENSAGEM APAGADA*\n\n👤 '+who+'\n💬 '+content+'\n\n_A memória do !snipe expira em 30 minutos._'
const mentions=deleted.pushName?[]:[deleted.sender]
if(deleted.mediaBuffer?.length){
const media=Buffer.from(deleted.mediaBuffer)
if(deleted.mediaType==='imageMessage'){
await sock.sendMessage(chat,{image:media,caption,mentions},{quoted:msg})
}else if(deleted.mediaType==='videoMessage'){
await sock.sendMessage(chat,{video:media,mimetype:deleted.mimeType||'video/mp4',caption,mentions},{quoted:msg})
}else if(deleted.mediaType==='audioMessage'){
await sock.sendMessage(chat,{audio:media,mimetype:deleted.mimeType||'audio/ogg; codecs=opus',ptt:false},{quoted:msg})
await reply(caption,{mentions})
}else if(deleted.mediaType==='stickerMessage'){
await sock.sendMessage(chat,{sticker:media,mimetype:'image/webp'},{quoted:msg})
await reply(caption,{mentions})
}else{
await reply(caption,{mentions})
}
}else{
await reply(caption+(deleted.mediaLabel?'\n\n⚠️ A mídia era grande demais ou não pôde ser armazenada.':''),{mentions})
}
} else if(['termos'].includes(cmd)){
const price=await getLaunchPrice()
await reply(
`📄 *TERMOS DO ALPHA BOT — RESUMO*
🎉 *Preço de lançamento:* R$ ${price.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})} por grupo / 30 dias
🎁 *Teste:* 3 dias grátis no primeiro uso do grupo
⚠️ *Aviso importante*
O Alpha Bot utiliza integração não oficial com o WhatsApp. Por esse motivo, podem ocorrer desconexões, limitações ou bloqueios do número utilizado pelo bot por decisão da própria plataforma.
Ao contratar o acesso, o responsável pelo grupo declara estar ciente desse risco. O Alpha Bot não garante funcionamento ininterrupto nem pode impedir eventuais restrições aplicadas pelo WhatsApp.
O pagamento refere-se ao acesso às funcionalidades do bot durante o período contratado, enquanto o serviço estiver disponível.
🚫 Spam, automações abusivas ou uso que coloque o bot em risco podem resultar na suspensão do grupo.`
)
} else if(['statusgrupo'].includes(cmd)){
if(!isGroup) return await reply('Este comando funciona dentro de grupos.')
const lic=await getGroupLicense(chat)
let text=groupLicenseStatusText(lic)
if(!lic) text+=`\n\nO teste começa quando alguém usar um comando normal do Alpha Bot pela primeira vez.\nPara contratar direto, use *${prefix}assinar*.`
else if(lic.plan==='trial') text+='\n🎁 Este grupo está no período de teste grátis.'
else if(lic.plan!=='permanent') text+=`\n💚 Plano atual: R$ ${Number(await getLaunchPrice()).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})} / 30 dias.`
await reply(text)
} else if(['assinar','plano','preco'].includes(cmd)){
if(!isGroup) return await reply('Use este comando dentro do grupo que deseja assinar.')
const r=await createSubscriptionOrder(chat,sender)
const price=Number(r.order.amount)
const paymentLink=await getPaymentLink()
await reply(
`💚 *ALPHA BOT — ASSINATURA*
🎉 Preço de lançamento: *R$ ${price.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})}*
📅 Acesso: *30 dias*
🧾 Pedido: *${r.order.code}*
💳 *PAGAMENTO PELO MERCADO PAGO*
${paymentLink}
Após o pagamento, envie o comprovante ao responsável pelo Alpha Bot junto com o código *${r.order.code}*.
⏳ O pedido fica válido por 24 horas.
📄 Antes de pagar, leia *${prefix}termos*.
_${r.reused?'Este grupo já tinha um pedido pendente; reutilizei o mesmo código.':'Pedido criado para este grupo.'}_`
)
} else if(['pedido'].includes(cmd)){
const code=String(args[0]||'').toUpperCase()
if(!code) return await reply(`Uso: *${prefix}pedido ALPHA-XXXXXX*`)
const order=await getSubscriptionOrder(code)
if(!order) return await reply('❌ Pedido não encontrado.')
if(!isOwner && order.chat_jid!==chat) return await reply('⛔ Esse pedido pertence a outro grupo.')
const labels={pending:'PENDENTE',approved:'APROVADO',cancelled:'CANCELADO',expired:'EXPIRADO'}
await reply(
`🧾 *PEDIDO ${order.code}*
Status: *${labels[order.status]||order.status}*
Valor: *R$ ${Number(order.amount).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})}*
Criado em: *${fmtDate(order.created_at)}*
Expira em: *${fmtDate(order.expires_at)}*`
)
} else if(['setlinkpagamento','setlink'].includes(cmd)){
if(!isOwner) return await reply('⛔ Comando não disponível para Beta.')
const value=args.join(' ').trim()
if(!value) return await reply(`Uso: *${prefix}setlinkpagamento https://...*`)
const link=await setPaymentLink(value)
await reply(`👑 Link de pagamento atualizado:\n${link}`)
} else if(['pedidos'].includes(cmd)){
if(!isOwner) return await reply('⛔ Comando não disponível para Beta.')
const rows=await listPendingSubscriptionOrders(30)
if(!rows.length) return await reply('🧾 Nenhum pedido pendente.')
let text='🧾 *PEDIDOS PENDENTES*\n\n'
rows.forEach((r,i)=>{
text+=`${i+1}. *${r.code}* — R$ ${Number(r.amount).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})}\n   criado: ${fmtDate(r.created_at)}\n`
})
text+=`\nPara aprovar: *${prefix}aprovarpedido ALPHA-XXXXXX*`
await reply(text)
} else if(['aprovarpedido'].includes(cmd)){
if(!isOwner) return await reply('⛔ Comando não disponível para Beta.')
const code=String(args[0]||'').toUpperCase()
if(!code) return await reply(`Uso: *${prefix}aprovarpedido ALPHA-XXXXXX*`)
const r=await approveSubscriptionOrder(code,sender)
await reply(
`✅ *PEDIDO APROVADO*
🧾 ${r.code}
💰 R$ ${Number(r.amount).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})}
📅 Grupo liberado até: *${fmtDate(r.paid_until)}*`
)
try{
await sock.sendMessage(r.chat_jid,{text:
`💚 *PAGAMENTO CONFIRMADO!*
🧾 Pedido: *${r.code}*
✅ Alpha Bot liberado por mais *30 dias*.
📅 Validade: *${fmtDate(r.paid_until)}*
Obrigado por apoiar o Alpha Bot 🍀`
})
}catch(err){
console.error('[assinatura] não foi possível avisar o grupo',err?.message||err)
}
} else if(['cancelarpedido'].includes(cmd)){
if(!isOwner) return await reply('⛔ Comando não disponível para Beta.')
const code=String(args[0]||'').toUpperCase()
if(!code) return await reply(`Uso: *${prefix}cancelarpedido ALPHA-XXXXXX*`)
const r=await cancelSubscriptionOrder(code)
await reply(`🚫 Pedido *${r.code}* cancelado.`)
} else if(['setpreco'].includes(cmd)){
if(!isOwner) return await reply('⛔ Comando não disponível para Beta.')
const raw=args[0]
if(!raw) return await reply(`Uso: *${prefix}setpreco 5*`)
const value=await setLaunchPrice(raw)
await reply(`👑 Preço de lançamento atualizado para *R$ ${value.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})} / 30 dias*.`)
} else if(['ativargrupo'].includes(cmd)){
if(!isOwner) return await reply('⛔ Comando não disponível para Beta.')
if(!isGroup) return await reply('Use este comando dentro do grupo que deseja ativar.')
const mode=String(args[0]||'30').toLowerCase()
if(['permanente','vitalicio','vitalício','infinito'].includes(mode)){
await activateGroupLicense(chat,null,sender,'permanent')
return await reply('👑 *GRUPO PERMANENTE ATIVADO!*\n♾️ Este grupo agora tem acesso vitalício ao Alpha Bot.\n📅 Validade: *Sem expiração*')
}
const days=parseInt(mode,10)
const lic=await activateGroupLicense(chat,days,sender,'basic')
await reply(`👑 Grupo ativado por *${days} dias*.\n📅 Validade: *${fmtDate(lic.paid_until)}*`)
} else if(['bloqueargrupo'].includes(cmd)){
if(!isOwner) return await reply('⛔ Comando não disponível para Beta.')
if(!isGroup) return await reply('Use este comando dentro do grupo que deseja bloquear.')
await blockGroupLicense(chat,sender)
await reply('🔒 Grupo bloqueado pelo dono.')
} else if(['gruposativos'].includes(cmd)){
if(!isOwner) return await reply('⛔ Comando não disponível para Beta.')
const rows=await listGroupLicenses(50)
if(!rows.length) return await reply('Nenhum grupo registrado ainda.')
const named=await Promise.all(rows.map(async r=>{
try{
const meta=await sock.groupMetadata(r.chat_jid)
return {...r,group_name:meta?.subject||'Grupo sem nome'}
}catch{
return {...r,group_name:'Grupo registrado'}
}
}))
let text='👑 *GRUPOS REGISTRADOS*\n\n'
named.forEach((r,i)=>{
const active=groupLicenseIsActive(r)
const permanent=String(r.plan||'').toLowerCase()==='permanent'
const plan=permanent?'Permanente':String(r.plan||'Plano')
text+=`${i+1}. ${active?'✅':'❌'} *${r.group_name}*\n   Plano: *${plan}*\n   Validade: *${permanent?'Sem expiração':fmtDate(r.paid_until)}*\n\n`
})
await reply(text.trim())
} else if(['reset','resetsaldo','resetxp','resetinventario','resettotal'].includes(cmd)){
if(!isOwner) return await reply('⛔ Comando não disponível para Beta.')
let kind=cmd
if(cmd==='reset') kind=String(args[0]||'').toLowerCase()
const aliases={
saldo:'resetsaldo',carteira:'resetsaldo',resetsaldo:'resetsaldo',
xp:'resetxp',exp:'resetxp',resetxp:'resetxp',
inventario:'resetinventario','inventário':'resetinventario',resetinventario:'resetinventario',
total:'resettotal',resettotal:'resettotal'
}
kind=aliases[kind]||kind
if(!['resetsaldo','resetxp','resetinventario','resettotal'].includes(kind)){
return await reply(
`Uso:
*${prefix}reset saldo [@pessoa]*
*${prefix}reset xp [@pessoa]*
*${prefix}reset inventario [@pessoa]*
*${prefix}reset total [@pessoa]*`
)
}
if(kind==='resettotal'){
setQuickFlow(chat,sender,'admin_confirm',{action:'resettotal',target:ownerTarget},5*60*1000)
return await reply(
'⚠️ *RESET TOTAL* apaga saldo, banco, EXP, nível, inventário, equipamentos, vitórias/derrotas, missões, casa, carros e cooldowns do jogador.\n\n1️⃣ Confirmar\n2️⃣ Cancelar',
{mentions:ownerTarget===sender?[]:[ownerTarget]}
)
}
if(kind==='resetsaldo'){
const r=await ownerResetBalance(ownerTarget)
return await reply(`👑 Saldo resetado. Carteira e banco agora estão em *R$ 0*.\nAntes: R$ ${fmt(r.oldCash+r.oldBank)}`,{mentions:ownerTarget===sender?[]:[ownerTarget]})
}
if(kind==='resetxp'){
const r=await ownerResetExp(ownerTarget)
return await reply(`👑 EXP resetada. Nível *${r.oldLevel} → 1* e EXP *${fmt(r.oldExp)} → 0*.`,{mentions:ownerTarget===sender?[]:[ownerTarget]})
}
const r=await ownerResetInventory(ownerTarget)
return await reply(`👑 Inventário resetado. *${fmt(r.removed)} item(ns)* removidos.`,{mentions:ownerTarget===sender?[]:[ownerTarget]})
} else if(['set','setsaldo'].includes(cmd)){
if(!isOwner) return await reply('⛔ Comando não disponível para Beta.')
if(cmd==='set' && String(args[0]||'').toLowerCase()!=='saldo'){
return await reply(`Uso: *${prefix}set saldo 5000* ou *${prefix}set saldo @pessoa 5000*`)
}
const amountToken=args.find(a=>/^\d[\d.]*$/.test(a))
if(amountToken===undefined) return await reply(`Uso: *${prefix}setsaldo 5000* ou *${prefix}setsaldo @pessoa 5000*`)
const amount=parseAmount(amountToken)
if(!Number.isSafeInteger(amount) || amount<0) return await reply('Valor inválido.')
const r=await ownerSetBalance(ownerTarget,amount)
await reply(`👑 Saldo definido: R$ ${fmt(r.oldCash)} → *R$ ${fmt(r.cash)}*\n🏦 Banco mantido: R$ ${fmt(r.bank)}`,{mentions:ownerTarget===sender?[]:[ownerTarget]})
} else if(['addsaldo'].includes(cmd)){
if(!isOwner) return await reply('⛔ Comando não disponível para Beta.')
const amount=parseAmount(args.find(a=>/^\d[\d.,]*$/.test(a)))
if(!amount) return await reply(`Uso: *${prefix}addsaldo 50000* ou *${prefix}addsaldo @pessoa 50000*`)
const p=await ownerAddBalance(ownerTarget,amount)
await reply(`👑 Saldo adicionado na *${ownerTarget===sender?'sua carteira':'carteira da pessoa marcada'}*.\n➕ Crédito: R$ ${fmt(amount)}\n🪙 Carteira: R$ ${fmt(p.cash)}\n🏦 Banco: R$ ${fmt(p.bank)}`,{mentions:ownerTarget===sender?[]:[ownerTarget]})
} else if(['remsaldo'].includes(cmd)){
if(!isOwner) return await reply('⛔ Comando não disponível para Beta.')
const amount=parseAmount(args.find(a=>/^\d[\d.,]*$/.test(a)))
if(!amount) return await reply(`Uso: *${prefix}remsaldo 10000* ou *${prefix}remsaldo @pessoa 10000*`)
const r=await ownerRemoveBalance(ownerTarget,amount)
await reply(`👑 Saldo removido: R$ ${fmt(r.removed)}\n💰 Saldo atual: R$ ${fmt(r.cash)}`,{mentions:ownerTarget===sender?[]:[ownerTarget]})
} else if(['addexp'].includes(cmd)){
if(!isOwner) return await reply('⛔ Comando não disponível para Beta.')
const amount=parseAmount(args.find(a=>/^\d+$/.test(a)))
if(!amount) return await reply(`Uso: *${prefix}addexp 500* ou *${prefix}addexp @pessoa 500*`)
const r=await ownerAddExp(ownerTarget,amount)
await reply(`👑 EXP adicionada: +${fmt(amount)}\n⭐ Nível: ${r.level}\n✨ EXP atual: ${r.exp}`,{mentions:ownerTarget===sender?[]:[ownerTarget]})
} else if(['setnivel'].includes(cmd)){
if(!isOwner) return await reply('⛔ Comando não disponível para Beta.')
const level=parseInt(args.find(a=>/^\d+$/.test(a))||'0',10)
if(!level) return await reply(`Uso: *${prefix}setnivel 10* ou *${prefix}setnivel @pessoa 10*`)
const r=await ownerSetLevel(ownerTarget,level)
await reply(`👑 Nível alterado: ${r.oldLevel} → ${r.level}`,{mentions:ownerTarget===sender?[]:[ownerTarget]})
} else if(['curar'].includes(cmd)){
const items=await getInventory(sender)
const potions=items.filter(i=>i.category==='consumable' && ['pocao_p','pocao_m','pocao_m_bolsa_alpha','pocao_g','elixir_supremo'].includes(i.item_id))
if(!potions.length){
return await reply(`🧪 Você não possui nenhuma poção no inventário.\nCompre uma em *${prefix}loja* para recuperar HP.`)
}
const profile=await getCombatProfile(sender)
const heroHpView=await getPlayableHeroCombatSheet(sender,profile)
const shownHp=heroHpView?.hp??profile.effective_hp
const shownMaxHp=heroHpView?.maxHp??profile.effective_max_hp
if(Number(profile.effective_hp)>=Number(profile.effective_max_hp)){
return await reply(`❤️ Seu HP normal já está cheio: *${shownHp}/${shownMaxHp}*.\n🧬 Bônus temporários de pets só entram durante o combate.`)
}
const requested=args.join(' ').trim()
let potion=null
if(requested){
potion=resolveOwnedItem(potions,requested,['consumable'])
if(!potion) return await reply(`❌ Não encontrei essa poção no seu inventário.\nUse *${prefix}curar* para escolher uma.`)
}
if(!potion){
if(potions.length===1){
potion=potions[0]
}else{
setQuickFlow(chat,sender,'use_select',{items:potions.map(i=>i.item_id)},90000)
let text=`🧪 *QUAL POÇÃO QUER USAR PARA SE CURAR?*\n\n❤️ HP normal (sem bônus temporário): *${shownHp}/${shownMaxHp}*\n\n`
potions.forEach((i,idx)=>text+=`*${idx+1}.* ${i.name} ×${i.quantity}\n`)
text+='\n👉 Responda apenas com o número.\n0️⃣ Cancelar'
return await reply(text)
}
}
const r=await usePotion(sender,potion.item_id)
const healedHero=await getPlayableHeroCombatSheet(sender)
await reply((await potionReceiptForPlayer(sender,r,healedHero))+'\n📦 1 poção consumida do inventário.')
} else if(['daritem'].includes(cmd)){
if(!isOwner) return await reply('⛔ Comando não disponível para Beta.')
const itemArg=args.find(a=>SHOP_IDS.includes(a.toLowerCase()))
const qtyArg=args.find(a=>/^\d+$/.test(a))
const qty=parseInt(qtyArg||'1',10)
if(!itemArg) return await reply(`Uso: *${prefix}daritem espada_ferro 1* ou *${prefix}daritem @pessoa espada_ferro 1*`)
const r=await ownerGrantItem(ownerTarget,itemArg.toLowerCase(),qty)
await reply(`👑 Item entregue: ${r.item.name} ×${r.qty}\n📦 Saldo no inventário após entrega: ${r.total}`,{mentions:ownerTarget===sender?[]:[ownerTarget]})
} else if(['evento','evento2x','bonus2x'].includes(cmd)){
const [event,lucky,ownerEvents]=await Promise.all([getDoubleRewardEvent(),getLuckyBoxEvent(),listOwnerEvents()])
if(ownerEvents.some(e=>e.active||e.scheduled)){
  const legacy=event.active?'\n\n🔥 Bônus tradicional: *'+event.moneyMultiplier+'x dinheiro / '+event.xpMultiplier+'x XP*.':''
  return await reply(ownerEventsStatusText(ownerEvents)+legacy)
}
if(event.active){
const remaining=Math.max(1,Math.ceil(Number(event.remainingMs||0)/1000))
return await reply(`🔥 *EVENTO x${eventMultLabel(event.moneyMultiplier)} ATIVO!*\n\n💰 Dinheiro de recompensas: *x${eventMultLabel(event.moneyMultiplier)}*\n✨ XP: *x${eventMultLabel(event.xpMultiplier)}*\n⏱️ Tempo restante: *${duration(remaining)}*\n\n🎯 Apostas, transferências, vendas, compras e compensações não são multiplicadas.`)
}
if(lucky.active){
const remaining=Math.max(1,Math.ceil(Number(lucky.remainingMs||0)/1000))
return await reply(`🍀 *DOUBLE LUCKY ATIVO!*\n\n🎁 Chances de raridade nas caixas: *x${eventMultLabel(lucky.multiplier)}*\n⏱️ Tempo restante: *${duration(remaining)}*.`)
}
const raidComp=(await db.query("SELECT value FROM trevo_settings WHERE key='raid_compensation_event'")).rows[0]?.value||{}
const raidCompNow=Date.now()
if(Number(raidComp.startsAt||0)<=raidCompNow && raidCompNow<Number(raidComp.endsAt||0)){
const remaining=Math.max(1,Math.ceil((Number(raidComp.endsAt)-raidCompNow)/1000))
return await reply(`🛠️ *COMPENSAÇÃO POR DESCONEXÕES ATIVA!*\n\n🔥 Bônus válidos nas Raids:\n✨ +50% XP de jogador\n🐾 +50% XP de pet\n⚔️ Chance adicional de equipamento\n🧩 Materiais de invocação *3x*\n💰 Dinheiro normal\n\n⏱️ Tempo restante: *${duration(remaining)}*.`)
}
if(event.scheduled){
const starts=new Date(event.startsAt).toLocaleTimeString('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit'})
const ends=new Date(event.endsAt).toLocaleTimeString('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit'})
return await reply(`⚡ *PRÓXIMO EVENTO*\n\n🔥 ${starts}–${ends} — *${eventMultLabel(event.moneyMultiplier)}x dinheiro + XP*\n⏱️ Duração: *${Math.round((event.endsAt-event.startsAt)/60000)} minutos*`)
}
if(lucky.scheduled){
const starts=new Date(lucky.startsAt).toLocaleTimeString('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit'})
const ends=new Date(lucky.endsAt).toLocaleTimeString('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit'})
return await reply(`🍀 *PRÓXIMO EVENTO*\n\n${starts}–${ends} — *Double Lucky x${eventMultLabel(lucky.multiplier)} nas caixas*`)
}
return await reply('⏱️ *EVENTOS*\n\nNenhum evento de bônus está ativo agora.')

} else if(['eventoadm',...Object.keys(ownerEventAliases)].includes(cmd)){
  if(!isOwner)return await reply('⛔ Comando exclusivo do proprietário do Alpha Bot.')
  if(cmd==='eventoadm'&&(!args[0]||['menu','ajuda'].includes(String(args[0]).toLowerCase()))){
    return await showOwnerEventsMenu(chat,sender,reply)
  }
  const action=String(args[0]||'').toLowerCase()
  if(cmd==='eventoadm'&&['status','lista','ativos'].includes(action)){
    return await reply(ownerEventsStatusText(await listOwnerEvents()))
  }
  if(cmd==='eventoadm'&&action==='agendar'){
    const [type,dateText,timeText,minutes,multiplier]=args.slice(1)
    if(!OWNER_EVENT_TYPES[type])return await reply('⚠️ Tipo inválido. Use !eventoadm para consultar os eventos.')
    const startsAt=parseOwnerEventBrazilDate(dateText,timeText)
    return await runOwnerEventAction({type,minutes,multiplier:multiplier===undefined?2:multiplier,startsAt,sender,reply,refreshOwnerEventTimers})
  }
  if(cmd==='eventoadm'&&['off','parar','cancelar'].includes(action)){
    const type=String(args[1]||'').toLowerCase()
    if(!OWNER_EVENT_TYPES[type])return await reply('⚠️ Informe o tipo. Exemplo: !eventoadm off corre')
    return await stopOwnerEventAction({type,sender,reply,refreshOwnerEventTimers})
  }
  const type=ownerEventAliases[cmd]
  if(!type)return await reply('🎪 Use *!eventoadm* para escolher um evento.')
  if(['off','parar','cancelar'].includes(action))return await stopOwnerEventAction({type,sender,reply,refreshOwnerEventTimers})
  if(action==='status')return await reply(ownerEventsStatusText([await getOwnerEvent(type)]))
  const minutes=action?Number(action):OWNER_EVENT_TYPES[type].defaultMinutes
  const multiplier=args[1]?Number(args[1]):2
  return await runOwnerEventAction({type,minutes,multiplier,sender,reply,refreshOwnerEventTimers})
} else if(['eventodobro','dobroevento','ativar2x'].includes(cmd)){
if(!isOwner) return await reply('⛔ Comando não disponível para Beta.')
const action=String(args[0]||'').toLowerCase()
if(['off','desativar','parar','stop'].includes(action)){
await stopDoubleRewardEvent(sender)
if(neonEcoMode)void refreshEcoScheduledEvents()
return await reply('🛑 *EVENTO 2X ENCERRADO*\n\nOs multiplicadores de dinheiro e XP voltaram ao normal.')
}
const minutes=args[0] ? parseInt(args[0],10) : 20
if(!Number.isInteger(minutes)||minutes<1||minutes>180){
return await reply(`Uso: *${prefix}eventodobro* para 20 minutos ou *${prefix}eventodobro 30*.\nPara encerrar: *${prefix}eventodobro off*.`)
}
const event=await startDoubleRewardEvent(minutes,sender)
if(neonEcoMode){void updateDoubleRewardAnnouncements();void refreshEcoScheduledEvents()}
await reply(`🔥🔥 *EVENTO 2X ATIVADO!* 🔥🔥\n\n⏱️ Duração: *${minutes} minutos*\n💰 Recompensas em dinheiro: *2x*\n✨ XP: *2x*\n\n🏃 Aproveitem enquanto está ativo!\nUse *${prefix}evento* para consultar o tempo restante.`)
} else if(['admin','ownermenu','adminmenu','donocomandos'].includes(cmd)){
if(classesOnlyRebootEnabled()&&tempSelfAdminMode()&&!isOwner){
 if(!await tempSelfAdminAuthorized(db,{actor:sender,isGroup,chat}))return await reply('⛔ Administração temporária exclusiva do seu personagem. Escolha sua classe e use !admin no grupo Alpha Bot ou privado.')
 const ops=createV2AdminPets({db,enabled:classesOnlyRebootEnabled,petMaxHp,petMaxEnergy,heroIds:ADMIN_HERO_IDS,catalog:LEGENDARY_PET_SUMMONS,petSummonStartLevel:adminPetSummonStartLevel})
 const ctx={actor:sender,isOwner:true,isGroup:false,selfOnly:true}
 const menu=createAdminV2Menu({ops,ctx,setFlow:(stage,data,ttl)=>setQuickFlow(chat,sender,stage,data,ttl),clearFlow:()=>clearQuickFlow(chat,sender),reply,mainMenu:()=>{}})
 await menu.player(sender)
}else{
 if(!isOwner) return await reply('⛔ Comando não disponível para Beta.')
 await showAdminMainMenu(chat,sender,reply)
}
} else if(['comandos','comando','commands','cmds'].includes(cmd)){
await showCommandsMainMenu(chat,sender,reply)
} else if(['menu','help','ajuda'].includes(cmd)){
await showMainMenu(chat,sender,reply)
} else {
const UNKNOWN_COMMAND_REPLIES=["🤖 *Esse comando veio de onde, Beta?*\\\nUse *!comandos* antes de inventar moda.","🍀 *Tentativa interessante.* Resultado: absolutamente nada.\\\nUse *!comandos*.","🤖 *Beta tentando desbloquear comando secreto... falhou.*\\\nTenta *!comandos*.","💀 Nem eu sei o que você tentou fazer.\\\nUse *!comandos* e volta preparado.","🧠 Esse comando não passou nem da fase de testes.\\\nConsulta *!comandos*, Beta.","📡 Procurei esse comando em todo o sistema. Nada.\\\nUse *!comandos*.","🤨 Você acabou de criar um comando que nem eu conheço.\\\nVai de *!comandos*.","🚫 Comando clandestino detectado.\\\nOs oficiais estão em *!comandos*.","🎲 Quase desbloqueou um segredo. Quase.\\\nUse *!comandos*.","🤖 Alpha não fala esse dialeto de Beta.\\\nDigite *!comandos*.","🫠 Eu poderia fingir que entendi... mas não.\\\nUse *!comandos*.","🏆 Parabéns: você encontrou exatamente zero comandos.\\\nAgora tenta *!comandos*.","📖 Manual do Beta perdido?\\\n* !comandos* resolve. ","⚠️ Comando imaginário detectado.\\\nPara comandos reais: *!comandos*.","🍀 O Alpha julgou sua tentativa. Veredito: tente *!comandos*."]
const picked=UNKNOWN_COMMAND_REPLIES[Math.floor(Math.random()*UNKNOWN_COMMAND_REPLIES.length)]
await reply(picked)
}
}catch(err){
if(err?.alphaReplySendFailed){
  // Erro apenas da entrega da resposta; transações anteriores NÃO são desfeitas.
  console.error('[mensagem] ação não repetida após falha de resposta',String(msg?.key?.id||'').slice(0,80))
  continue
}
console.error('[mensagem] erro',err)
try{
const chat=msg.key.remoteJid
await sock.sendMessage(chat,{text:`❌ ${err.message || 'Ocorreu um erro.'}`},{quoted:msg})
}catch{}
}
}
}
}
start().catch(err=>{
console.error('[fatal]',err)
process.exit(1)
})
