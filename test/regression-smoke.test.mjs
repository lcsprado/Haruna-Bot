import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync,statSync} from 'node:fs'
import {equipmentSalePolicy,equipmentSaleQuantityAllowed} from '../src/neon/equipment-sale-policy.js'

const index=readFileSync(new URL('../src/neon/index.js',import.meta.url),'utf8')
const games=readFileSync(new URL('../src/neon/games.js',import.meta.url),'utf8')
const npcShops=readFileSync(new URL('../src/neon/npc-shops.js',import.meta.url),'utf8')
const db=readFileSync(new URL('../src/neon/db.js',import.meta.url),'utf8')
const gameCatalog=readFileSync(new URL('../src/neon/game-catalog.js',import.meta.url),'utf8')
const webApi=readFileSync(new URL('../src/neon/web-api.js',import.meta.url),'utf8')
const app=readFileSync(new URL('../web/app.js',import.meta.url),'utf8')
const webIndex=readFileSync(new URL('../web/index.html',import.meta.url),'utf8')
const webManifest=readFileSync(new URL('../web/manifest.webmanifest',import.meta.url),'utf8')
const serviceWorker=readFileSync(new URL('../web/sw.js',import.meta.url),'utf8')
const renderServer=readFileSync(new URL('../src/neon/render.js',import.meta.url),'utf8')

test('critical command handlers remain registered',()=>{
  for(const cmd of ['ping','saldo','all','raid','boss','perfil']){
    assert.ok(index.includes(`'${cmd}'`) || index.includes(`cmd==='${cmd}'`) || index.includes(`cmd==="${cmd}"`),`missing handler/reference for !${cmd}`)
  }
})

test('Alpha 3.0 commands and new progression menu entries remain discoverable',()=>{
  const menuStart=index.indexOf('async function showCommandsMainMenu(')
  const menuEnd=index.indexOf('function textOf(',menuStart)
  assert.ok(menuStart>=0&&menuEnd>menuStart,'the !comandos main menu is missing')
  const mainMenu=index.slice(menuStart,menuEnd)
  for(const command of ['!web','!contratos']){
    assert.ok(mainMenu.includes(command),'!comandos must advertise '+command)
  }
  const pagesStart=index.indexOf('const commandPages={')
  const pagesEnd=index.indexOf('const commandsMenu=async',pagesStart)
  assert.ok(pagesStart>=0&&pagesEnd>pagesStart,'command category pages missing')
  const pages=index.slice(pagesStart,pagesEnd)
  for(const command of ['!web','!contratos','!aceitarcontrato 1','!resgatarcontrato']){
    assert.ok(pages.includes(command),'command categories must explain '+command)
  }
  const progressStart=index.indexOf("if(flow.stage==='nav_progress')")
  const progressEnd=index.indexOf("if(flow.stage==='house_select')",progressStart)
  assert.ok(progressStart>=0&&progressEnd>progressStart,'progression menu flow missing')
  const progress=index.slice(progressStart,progressEnd)
  for(const entry of ["if(input==='7')"]){
    assert.ok(progress.includes(entry),'progression menu choice missing '+entry)
  }
  assert.ok(progress.includes('alphaContractBoardMessage(sender)'),'contract option must open live board')
  assert.ok(progress.includes('Escolha uma opção de *1 a 7*'),'WhatsApp-only progression menu keeps seven supported options')
  assert.ok(!progress.includes('showNpcMerchantsMenu(chat,sender,reply)'),'WhatsApp-only runtime does not inject the NPC module')
})

test('NPC upgrades preserve scarcity, meaningful reputation thresholds, and XP caps',()=>{
  for(const id of ['pocao_ressurreicao','selo_guardiao','oleo_sombras','elixir_disciplina','elixir_sombras','pergaminho_experiencia','pergaminho_virtude','tomo_proibido']){
    assert.ok(db.includes("['"+id+"'"),'NPC-only catalog item missing: '+id)
  }
  assert.ok(npcShops.includes("id:'selo_guardiao',npcPrice:28000,gate:10"),'Helena must require Honra +10 for guardian seal')
  assert.ok(npcShops.includes("id:'oleo_sombras',npcPrice:35000,gate:-10"),'Mordek must require Karma -10 for shadow oil')
  assert.ok(npcShops.includes("id:'elixir_disciplina',npcPrice:65000,gate:30"),'Honra +30 XP elixir missing')
  assert.ok(npcShops.includes("id:'elixir_sombras',npcPrice:65000,gate:-30"),'Karma -30 XP elixir missing')
  assert.ok(npcShops.includes("id:'pergaminho_virtude',npcPrice:125000,gate:70"),'Honra +70 XP tome missing')
  assert.ok(npcShops.includes("id:'tomo_proibido',npcPrice:125000,gate:-70"),'Karma -70 XP tome missing')
  assert.ok(npcShops.includes('NPC_DAILY_FRAGMENT_LIMIT=2'),'fragment daily cap missing')
  assert.ok(npcShops.includes('npcHighestClearedRaid(client,jid)'),'fragment purchase must verify a completed Raid')
  assert.ok(games.includes('raidRevivesUsed:0'),'revival counter must start at zero per Raid')
  assert.ok(games.includes('if(revivesUsed<1)'),'Raid revival must be limited to once')
  assert.ok(games.includes('p.raidShieldActive?.88:1'),'guardian seal must mitigate only 12 percent of damage')
  assert.ok(games.includes('existingParticipant.oilChecked'),'Boss oil cannot be consumed more than once')
  assert.ok(db.includes("elixir_disciplina:{type:'boost',name:'Elixir da Disciplina',percent:20,seconds:20*60,cap:1200}"),
    'temporary XP buff must be capped and time-limited')
  assert.ok(db.includes("if(used&&Number(used.day_number)===dayNumber)"),'instant XP tome must be limited daily')
  assert.ok(db.includes('ignoreXpBoost:true'),'instant XP tomes must not generate extra boosted XP')
  assert.ok(db.includes("itemRow.sellable!==true"),'exclusive NPC items must not bypass restrictions via player market')
  assert.ok(index.includes("['buffxp','bonusxp','expbuff','experiencia']"),'XP status commands must exist')
  assert.ok(index.includes("XP_SPECIAL_ITEM_IDS.has(item.item_id)"),'!usar must support XP items')
})

test('boss and raid combat loop limits stay separated',()=>{
  const bossStart=index.indexOf('async function runBossSession')
  const raidStart=index.indexOf('async function runRaidCombat')
  assert.ok(bossStart>=0 && raidStart>bossStart,'combat functions missing or reordered unexpectedly')
  const boss=index.slice(bossStart,raidStart)
  const raid=index.slice(raidStart)
  assert.ok(boss.includes("if(sessionMode==='common' && i>=29) break"),'only the common boss stops after 30 attacks; weekly/event remain continuous')
  assert.ok(boss.includes("const eventSession=sessionMode==='event'"),'event boss must use continuous auto-combat mode')
  assert.ok(raid.includes('for(let i=0;;i++){'),'raid combat runner must continue until Raid state ends it')
})

test('04:04 event wiring remains intact',()=>{
  assert.ok(index.includes('autoStartNightBossEvent'),'night event scheduler import/call missing')
  assert.ok(games.includes('export async function autoStartNightBossEvent'),'night event export missing')
  assert.ok(games.includes("const NIGHT_EVENT_ID='night_0404_20261010'"),'night event state missing')
})

test('Coroa da Madrugada keeps dual stats',()=>{
  assert.ok(db.includes("coroa_madrugada: { category:'armor', atk:20, def:50"),'midnight crown stats changed or missing')
})

test('raid timers remain level-scaled',()=>{
  const expression=games.match(/^const raidDurationMinutes=(.*)$/m)?.[1]
  assert.ok(expression,'raid duration policy missing')
  const duration=enabled=>new Function('rebootEconomyEnabled','return ('+expression+')')(()=>enabled)
  const levels=[10,15,20,25,30,40,50,60,65,70,75]
  assert.deepEqual(levels.map(duration(true)),[12,15,18,22,25,30,38,40,45,50,35])
  assert.deepEqual(levels.map(duration(false)),[12,15,18,22,25,30,35,40,45,50,35])
})

test('equiparpet without args opens the interactive team flow',()=>{
  assert.ok(index.includes("const pickTokens=String(args.join(' ')||'').trim().split(/[\\s,;]+/).filter(Boolean)"),'equiparpet must discard empty tokens before Number conversion')
  assert.ok(index.includes("setQuickFlow(chat,sender,'pet_team_select'"),'interactive team selection flow missing')
})

test('purchasable pet specialties keep the intended progression',()=>{
  assert.ok(gameCatalog.includes("aguia:{label:'🦅 Precisão',stat:'crit',base:9}"),'Águia crit should be 9% base')
  assert.ok(gameCatalog.includes("tigre:{label:'🐯 Fúria',stat:'damage',base:8}"),'Tigre damage should be 8% base')
  assert.ok(gameCatalog.includes("leao:{label:'🦁 Rei da Caçada',stat:'damage',base:9}"),'Leão damage should be 9% base')
  assert.ok(gameCatalog.includes("dragao:{label:'🐉 Caçador de Boss',stats:{bossDamage:10,defense:4}}"),'Dragão should have 10% boss damage + 4% defense')
  assert.ok(gameCatalog.includes("baleia_colossal:{label:'🐋 Canto Colossal',stats:{defense:10,xp:4}}"),'Baleia should have 10% defense + 4% XP')
  assert.ok(gameCatalog.includes("tubarao_abissal:{label:'🦈 Frenesi Abissal',stats:{damage:7,crit:3}}"),'Tubarão hybrid should remain unchanged')
  assert.ok(gameCatalog.includes("fenix_celestial:{label:'🌟 Graça Celestial',stats:{defense:10,dodge:8,xp:8},healPct:8,healCooldown:4,raid:true}"),'Fênix Celestial should remain unchanged')
})

test('boss and event combat auto-heal pets like raids',()=>{
  const helper=readFileSync(new URL('../src/neon/boss-pet-autocure.js',import.meta.url),'utf8')
  assert.ok(helper.includes("const potionIds=['pocao_pet_comum','pocao_pet_rara','pocao_pet_epica','pocao_pet_suprema','pocao_pet_full']"),'Boss helper must query every potion tier')
  assert.ok(games.includes('choosePotion:raidPetPotion,persistPet:persistBossCombatPet'),'Boss must reuse raid pet-potion selection')
  assert.ok(helper.includes('spendAutoPetPotion(client,'),'Boss must use audited transactional potion debit')
  const policy=readFileSync(new URL('../src/neon/pet-potion-auto-policy.js',import.meta.url),'utf8')
  assert.ok(policy.includes('UPDATE inventories SET quantity=quantity-1'),'Boss policy must debit potion in same transaction')
  assert.ok(helper.includes('await persistPet(client,jid,pet)'),'Boss must persist healed pet health')
  const runner=index.slice(index.indexOf('async function runBossSession('),index.indexOf('let bossAutoWatchdog=null'))
  assert.ok(runner.includes('BOLETIM FINAL DOS PETS'),'Boss session must report consumed potions at completion')
  assert.ok(runner.includes('petHealTally.set(pet,tally)'),'Boss must tally actual automatic healing')
  assert.ok(runner.includes('if(Number(r.autoPetHeal.before)===0)'),'Boss must announce actual falls with recovery')
  assert.ok(!runner.includes('AUTOCURA DO PET!'),'preventive heals must not flood chat')
})


test('player classes are persisted RPG stats, not cosmetic-only',()=>{
  assert.ok(gameCatalog.includes("paladin:Object.freeze({id:'paladin',name:'Paladino',role:'Defensor',hp:130,atk:7,def:22,spd:5"),'Paladin defender baseline changed or missing')
  assert.ok(db.includes('export async function setPlayerClass'),'class persistence function missing')
  assert.ok(db.includes("class_applied BOOLEAN NOT NULL DEFAULT FALSE"),'stats class migration missing')
})

test('web login has server-side self-test and direct exchange',()=>{
  assert.ok(webApi.includes("url.pathname==='/api/v1/health/auth'"),'web auth self-test endpoint missing')
  assert.ok(webApi.includes("url.pathname==='/api/v1/auth/link'"),'one-tap web auth endpoint missing')
})

test('web app has no duplicate critical render functions',()=>{
  const count=name=>(app.match(new RegExp('function\\s+'+name+'\\s*\\(','g'))||[]).length
  assert.equal(count('raidSpriteKey'),1,'raidSpriteKey duplicated')
  assert.equal(count('ownedPetCard'),1,'ownedPetCard duplicated')
  assert.equal(count('itemArtMarkup'),1,'itemArtMarkup duplicated')
})


test('WhatsApp preview cannot consume a web login code',()=>{
  assert.ok(webApi.includes("/rpg#code="),'!web must put the one-time code in a URL fragment')
  const start=webApi.indexOf("url.pathname==='/api/v1/auth/link'")
  const end=webApi.indexOf("url.pathname==='/api/v1/auth/exchange'",start)
  assert.ok(start>=0&&end>start,'auth routes missing')
  const getRoute=webApi.slice(start,end)
  assert.ok(!getRoute.includes('exchangeWebLinkCode('),'GET auth link must never consume a one-time code')
  assert.ok(app.includes("hashParams.get('code')"),'browser must read the login code from the fragment')
})


test('team pet healing targets the selected collection pet',()=>{
  assert.ok(db.includes('export async function usePetPotion(jid,itemId=null,petId=null)'),'pet healing must accept an optional collection pet id')
  assert.ok(webApi.includes("body.petId==null?null:positiveInt(body.petId,'Pet')"),'web pet.heal must forward the selected pet id')
  assert.ok(app.includes('data-team-pet-heal'),'team pet cards need a direct heal button')
  assert.ok(app.includes('data-pet-card-heal'),'collection pet cards need a direct heal button')
})

test('pet healing result is rendered as UI instead of raw JSON',()=>{
  assert.ok(app.includes("value.petName&&value.healed!=null&&value.hp!=null&&value.maxHp!=null"),'pet heal result renderer missing')
})

test('inventory and shop labels are localized',()=>{
  assert.ok(app.includes("common:'Comum',uncommon:'Incomum',rare:'Raro',epic:'Épico'"),'rarity localization missing')
  assert.ok(app.includes("weapon:'Arma',armor:'Armadura',boots:'Botas'"),'category localization missing')
})

test('web inventory separates equipped gear and protects it from every sale path',()=>{
  assert.ok(db.includes("(s.weapon_id=i.item_id OR s.armor_id=i.item_id OR s.boot_id=i.item_id OR s.helmet_id=i.item_id OR s.shield_id=i.item_id OR ar.item_id=i.item_id) AS equipped"),'inventory bootstrap must expose equipped state')
  assert.ok(db.includes("END AS equipped_slot"),'inventory bootstrap must expose equipped slot')
  assert.ok(db.includes("AS sellable_quantity"),'inventory bootstrap must expose free quantity')
  assert.ok(app.includes("['weapons','⚔️ Armas']"),'inventory must have an Armas section')
  assert.ok(app.includes("['armors','🛡️ Armaduras']"),'inventory must have an Armaduras section')
  assert.ok(app.includes("['boots','🥾 Botas']"),'inventory must have a Botas section')
  assert.ok(app.includes("['consumables','🧪 Consumíveis']"),'inventory must have a Consumíveis section')
  assert.ok(app.includes("['raid','⚔️ Itens de Raid']"),'inventory must have an Itens de Raid section')
  assert.ok(app.includes("🔒 Equipados"),'inventory must isolate equipped gear')
  assert.ok(app.includes("PROTEGIDO DE VENDA"),'equipped cards must visibly block selling')
  assert.ok(app.includes("quantity:Math.max(0,Number(i.quantity||0)-(i.equipped?1:0))"),'inventory separates equipped physical copy')
  assert.ok(app.includes('const sellQty=equippedCopy?0:Math.min(9999,qty,Math.max(0,Number(i.sellable_quantity||0)))'),'sell buttons use server-authorized sale limit')
  assert.ok(db.includes('sellable_quantity:sale.maxSellable') && db.includes('regular_sellable_quantity:sale.regularSellable') && db.includes('can_sell_all:sale.canSellAll'),'inventory must expose authoritative policy, including bound items')
  const batchStats=(db.match(/SELECT weapon_id,armor_id,boot_id,helmet_id,shield_id FROM stats WHERE jid=\$1 FOR UPDATE/g)||[]).length
  assert.ok(batchStats>=2,'batch sell/discard must protect equipped boots as well as weapon/armor')
  assert.ok(db.includes("['weapon','armor','boots'].includes(i.category)"),'duplicate equipment sale must include boots safely')
  assert.ok(db.includes("Number(i.quantity)>1"),'duplicate sale must only target real duplicates')
  assert.ok(db.includes("qty:Math.min(Number(i.quantity)-1,"),'duplicate sale must always preserve one copy')
  assert.ok(app.includes("market_quantity:Math.max(0,Number(i.regular_sellable_quantity||0))"),'market UI must exclude equipped copies')
  assert.ok(db.includes('const bound=await boundItemQuantity(client,jid,itemId)') &&
    db.includes('const available=Math.min(Math.max(0,owned-Math.max(equipped,bound)),Math.max(0,owned-Number(paid?.qty||0)))') &&
    db.includes('if(qty>available)'),
    'market backend must reject bound, equipped and upgraded copies')
})

test('mercado exclui peças aprimoradas, forjadas e vinculadas enquanto inventário permite liquidação segura',()=>{
 const upgraded=equipmentSalePolicy({quantity:3,upgradedQuantity:1})
 assert.equal(upgraded.regularSellable,2)
 assert.equal(upgraded.maxSellable,3)
 assert.equal(equipmentSaleQuantityAllowed(upgraded,3,3),true)
 const bound=equipmentSalePolicy({quantity:4,boundQuantity:2,upgradedQuantity:1})
 assert.equal(bound.regularSellable,2)
 assert.equal(bound.maxSellable,4)
 assert.equal(equipmentSaleQuantityAllowed(bound,3,4),true)
 const forged=equipmentSalePolicy({quantity:3,equipped:true,hasForge:true})
 assert.equal(forged.regularSellable,2)
 assert.equal(forged.canSellAll,false)
 assert.equal(equipmentSaleQuantityAllowed(forged,3,3),false)
 const unsellable=equipmentSalePolicy({quantity:10,sellable:false})
 assert.equal(unsellable.maxSellable,0)
 assert.equal(unsellable.regularSellable,0)
})

test('marriage proposals appear to the recipient in web and can be accepted or rejected',()=>{
  assert.ok(db.includes('export async function getRelationshipProposals(jid)'),'relationship proposal listing missing')
  assert.ok(db.includes('export async function rejectRelationship(toJid,fromJid)'),'relationship rejection missing')
  assert.ok(webApi.includes('getRelationshipProposals(jid)'), 'web bootstrap must load relationship proposals')
  assert.ok(webApi.includes('relationshipProposals,group'), 'web bootstrap must return relationship proposals')
  assert.ok(webApi.includes('async function relationshipProposalTarget(session,targetRef)'), 'pending proposal resolver missing')
  assert.ok(webApi.includes("case 'relationship.reject':"),'web relationship rejection action missing')
  assert.ok(app.includes('function relationshipProposalPanel()'),'marriage proposal panel missing')
  assert.ok(app.includes('te pediu em casamento.'),'recipient-facing marriage notice missing')
  assert.ok(app.includes('data-relationship-accept-pending'),'marriage accept button missing')
  assert.ok(app.includes('data-relationship-reject-pending'),'marriage reject button missing')
  assert.ok(app.includes("te pediu em casamento.')"),'new proposal toast missing')
  assert.ok(!app.includes('data-relationship-accept-member'),'generic accept button must not appear on every member')
})


test('player healing uses the best available potion',()=>{
  assert.ok(db.includes('export async function usePotion(jid,itemId=null)'),'player heal should allow automatic potion choice')
  assert.ok(webApi.includes("case 'player.heal': return usePotion(jid,body.itemId?String(body.itemId):null)"),'player.heal web action missing')
  assert.ok(app.includes("data-player-heal"),'player heal button missing')
})

test('legacy duplicate equipment is removed from the web shop',()=>{
  assert.ok(webApi.includes("return Boolean(getEquipmentInfo(item.id))"),'legacy unsupported equipment should be filtered from shop')
})

test('raid materials do not fall through into armor artwork',()=>{
  assert.ok(app.includes("nucleo_titan:['🟠💎','Núcleo do Titã']"),'Núcleo do Titã fallback missing')
  assert.ok(app.includes("fragmento_celestial:['🔷💎','Fragmento Celestial']"),'Fragmento Celestial mapping missing')
  assert.ok(app.includes("raw.includes('nucleo titan')"),'material guard must run before armor matching')
})


test('all player classes now have positive non-zero role bonuses',()=>{
  for(const id of ['warrior','assassin','mage','archer','paladin','berserker','monk','necromancer','druid','samurai']){
    const rx=new RegExp(id+":Object\\.freeze\\(\\{id:'"+id+"'[^}]*hp:(-?\\d+),atk:(-?\\d+),def:(-?\\d+),spd:(-?\\d+)")
    const m=gameCatalog.match(rx)
    assert.ok(m,'class missing: '+id)
    for(const n of m.slice(1).map(Number)) assert.ok(n>0,id+' must not have zero/negative class bonus')
  }
})

test('class reclassification requires one scroll per change with no cooldown',()=>{
  assert.ok(db.includes("const RECLASS_ITEM='pergaminho_reclassificacao'"),'reclass scroll id missing')
  assert.ok(!db.includes('const RECLASS_SECONDS=7*24*60*60'),'reclassification must have no seven-day wait')
  assert.ok(!db.includes("const cooldownKey='classchange:'+jid"),'old class cooldown must not block a reclassification')
  assert.ok(app.includes('sem tempo de espera'),'web should show unrestricted reclassification')
  assert.ok(!app.includes('Recarga ativa'),'web must not present old class cooldown')
  assert.ok(db.includes("UPDATE inventories SET quantity=quantity-1"),'reclass scroll must be consumed')
  assert.ok(db.includes("class_hp_bonus INTEGER NOT NULL DEFAULT 0"),'class bonus snapshot migration missing')
  assert.ok(app.includes('Precisa de Pergaminho'),'web class lock state missing')
  assert.ok(app.includes('Primeira classe grátis'),'first-choice UX missing')
})

test('level rewards retain the explicit table and spaced endgame milestones with real claim history',()=>{
  for(const milestone of [55,60,65,70,75,80,85,90,95,100]){
    assert.ok(db.includes(milestone+':{cash:'),'missing explicit reward for Lv.'+milestone)
  }
  assert.ok(db.includes("100:{cash:750000,items:[['pergaminho_reclassificacao',1]"),'Lv.100 must grant the reclassification scroll')
  assert.ok(db.includes('if(milestone<=100) return milestone%5===0?'),'early milestones remain every 5 levels')
  assert.ok(db.includes('if(milestone<200 && milestone%10!==0) return null'),'endgame milestones remain every 10 levels')
  assert.ok(db.includes('if(milestone>=200 && milestone%20!==0) return null'),'late endgame milestones remain every 20 levels')
  assert.ok(db.includes('export async function getClaimedLevelRewards(jid)'),'claimed milestones query missing')
  assert.ok(webApi.includes('claimedLevelRewards'),'PWA extras must expose actual claimed milestones')
  assert.ok(webApi.includes('Array.from({length:20}'),'PWA must list milestones through level 100')
  assert.ok(app.includes('const claimedSet=new Set'),'PWA must render claimed state from actual milestone history')
  assert.ok(app.includes("done=claimedSet.has(milestone)"),'claimed rewards must not be shown as available again')
  assert.ok(app.includes("pergaminho_reclassificacao:'Pergaminho de Reclassificação'"),'Lv.100 reward label must be readable')
})


test('group web linking upgrades existing sessions',()=>{
  assert.ok(webApi.includes("UPDATE web_sessions SET chat_jid=$1,last_seen_at=$2 WHERE jid=$3 AND expires_at>$2"),'!web in a group must upgrade existing sessions')
  assert.ok(webApi.includes('groupLinked:Boolean(row.chat_jid)'),'group binding must be derived from actual linked session')
})

test('corrected art sheet protects known broken assets',()=>{
  assert.ok(app.includes("FIXED_ART_SHEET='/assets/alpha-fixed-art.webp"),'corrected art sheet missing')
  assert.ok(app.includes("'fixed-urso-runico'"),'Urso Runico corrected art missing')
  assert.ok(app.includes("bota_leve:'fixed-bota-leve'"),'Bota Leve corrected art missing')
  assert.ok(app.includes("armadura_couro:'fixed-armadura-couro'"),'Armadura de Couro corrected art missing')
  assert.ok(app.includes("olho_abissal:'fixed-olho-abissal'"),'Olho Abissal corrected art missing')
  assert.ok(app.includes("nucleo_titan:'fixed-nucleo-tita'"),'Nucleo do Tita corrected art missing')
  assert.ok(statSync(new URL('../web/assets/alpha-fixed-art.webp',import.meta.url)).size>100000,
    'corrected art sheet must be complete, not a truncated placeholder')
})

test('fuzzy equipment art matching is category gated',()=>{
  assert.ok(app.includes("if(category==='weapon')"),'weapon fuzzy art must be category gated')
  assert.ok(app.includes("if(category==='armor')"),'armor fuzzy art must be category gated')
})


test('Lucky 3x multiplies roulette profit, not returned stake',()=>{
  assert.ok(games.includes("const baseProfit=basePayout-amount"),'single roulette must separate stake from profit')
  assert.ok(games.includes("payout=amount+(baseProfit*(rebootEconomyEnabled()?1:lucky3xMultiplier())*groupMultiplier)"),'single roulette must preserve V1 profit multiplier and disable it in V2')
  assert.ok(games.includes("const baseProfit=basePayout-stake"),'group roulette must separate stake from profit')
  assert.ok(games.includes("payout=stake+(baseProfit*(rebootEconomyEnabled()?1:lucky3xMultiplier())*groupMultiplier)"),'group roulette must preserve V1 profit multiplier and disable it in V2')
  assert.ok(games.includes("async function groupGamesEventMultiplier(queryable,chat){\n  if(rebootEconomyEnabled()) return 1"),'V2 must ignore legacy group multiplier')
})


test('Alpha RPG is installable as a PWA',()=>{
  const manifest=JSON.parse(webManifest)
  assert.equal(manifest.name,'Alpha RPG')
  assert.equal(manifest.start_url,'/rpg')
  assert.equal(manifest.display,'standalone')
  assert.ok(Array.isArray(manifest.icons)&&manifest.icons.some(x=>x.sizes==='192x192'),'192px PWA icon missing')
  assert.ok(manifest.icons.some(x=>x.sizes==='512x512'),'512px PWA icon missing')
  assert.ok(webIndex.includes('rel="manifest"'),'manifest link missing from web shell')
  assert.ok(webIndex.includes("navigator.serviceWorker.register('/sw.js'"),'service worker registration missing')
  assert.ok(webIndex.includes('beforeinstallprompt'),'install prompt handling missing')
  assert.ok(serviceWorker.includes("url.pathname.startsWith('/api/')"),'service worker must never cache authenticated API calls')
  assert.ok(renderServer.includes("'/manifest.webmanifest':'manifest.webmanifest'"),'Render must serve the manifest')
  assert.ok(renderServer.includes("'/sw.js':'sw.js'"),'Render must serve the service worker')
})


test('reclassification scroll is endgame Boss-only loot',()=>{
  assert.ok(db.includes("['pergaminho_reclassificacao','Pergaminho de Reclassificação'"),'reclass scroll item missing')
  assert.ok(db.includes("'special',0,'epic'"),'reclass scroll must not be sold in shop')
  assert.ok(db.includes("if(item.id==='pergaminho_reclassificacao' || Number(item.price)<=0)"),'direct purchase of drop-only items must be blocked')
  assert.ok(games.includes("if(Number(user?.level||1)<100) return null"),'reclass scroll must require level 100')
  assert.ok(games.includes("const chance=mode==='weekly'?.03:.01"),'Boss drop chances must be 3% weekly and 1% common/event')
  assert.ok(games.includes("const reclassDrop=s.eventId===NIGHT_EVENT_ID||(commonV2&&commonV2.xp===0)?null:await maybeGrantReclassScroll"),'Boss reward flow must roll the reclass scroll')
})


test('all purchasable pets resolve without borrowing art from another species',()=>{
  const adoptable=[
    'cachorro','gato','coelho','papagaio','hamster','tartaruga','coruja','raposa','golfinho_celestial','lobo',
    'moreia_sombria','aguia','gaviao','panda','tubarao_abissal','guepardo','tigre','polvo_arcano',
    'gazela_mistica','leao','cervo_mistico','orca_guerra','cavalo_guerra','unicornio','baleia_colossal','dragao'
  ]
  const emojiStart=app.indexOf('const PET_SPECIES_EMOJI={')
  const emojiEnd=app.indexOf('\n};',emojiStart)
  const emojiMap=app.slice(emojiStart,emojiEnd)
  for(const species of adoptable){
    assert.ok(emojiMap.includes(species+':'),'missing species-safe fallback for adoptable pet '+species)
  }
  assert.ok(app.includes("return PET_NATIVE_SPRITES[s]||''"),'pet sprite resolver must not default to another animal')
  assert.ok(app.includes("return petSpeciesFallback(s,className,label)"),'pets without exact art must use a species-safe visual')
})

test('web pet gallery covers every catalog species with framed art',()=>{
  assert.ok(app.includes("return PET_NATIVE_SPRITES[s]||''"),'pet art must never silently fall through to a wrong animal')
  for(const species of ['oraculo_pedra','pantera_vulcanica','espectro_abissal','kraken_aco','esfinge_titanica','quimera_abissal','paladino_astral','lince_celestial','arcanjo_eclipse','colosso_alpha','oraculo_alpha']){
    assert.ok(app.includes("'pet-special-"+species+"'"),'missing exclusive special art for '+species)
  }
  assert.ok(app.includes("if(p.source!=='raid')return '';"),'regular pet adoption remains intentionally outside Web')
  assert.ok(app.includes('data-pet-summon'),'raid pet catalog must offer invocation only for eligible summons')
  assert.ok(app.includes('data-pet-rename='),'every owned pet card must expose rename by collection id')
  assert.ok(webApi.includes("renamePet(jid,String(body.name||''),body.petId==null?null:positiveInt(body.petId,'Pet'))"),'web rename must target the selected pet id')
  assert.ok(db.includes('export async function renamePet(jid,name,petId=null)'),'backend must support renaming any collection pet')
})

test('web item and pet galleries never render wrong stacked artwork',()=>{
  const itemStart=app.indexOf('function itemSpriteKey')
  const itemEnd=app.indexOf('\nfunction ',itemStart+30)
  const itemBlock=app.slice(itemStart,itemEnd)
  for(const id of ['energetico_pet','espada_madeira','espada_ferro','espada_aco','lanca_solar','excalibur','armadura_aco','bota_cacador','bota_relampago','bota_celestial','escama_vulcanica','insignia_eclipse','marca_insone','coroa_madrugada']){
    assert.ok(itemBlock.includes(id+':'), 'missing explicit artwork mapping for '+id)
  }
  assert.ok(app.includes('const visual=itemFallbackVisual(item);'),'blank sprite keys must render a category-safe fallback, not a broken image')
  assert.ok(app.includes('if(key) return') && app.includes('item-art item-art-fallback'),'known sprites and unknown-item fallback must both render safely')
  assert.ok(app.includes('pet-image-fallback'),'exact pet images need a species-safe fallback')
  assert.ok(app.includes("classList.add(\\'pet-art-loaded\\')"),'exact pet art must hide fallback after loading')
  assert.ok(app.includes('onerror="this.remove()"'),'broken exact pet images must leave the safe fallback visible')
  assert.ok(!app.includes("className+' pet-fallback-underlay'"),'pet cards must not stack an unrelated sprite under the real art')
})

test('reported pet cards cannot resolve to the wrong animal',()=>{
  const spriteStart=app.indexOf('const PET_NATIVE_SPRITES={')
  const spriteEnd=app.indexOf('\n};',spriteStart)
  const native=app.slice(spriteStart,spriteEnd)
  assert.ok(!native.includes("coruja:'pet-crow'"),'Coruja must never render as Corvo')
  assert.ok(!native.includes("hamster:'pet-panda'"),'Hamster must never render as Panda')
  assert.ok(!native.includes("papagaio:'pet-eagle'"),'Papagaio must never render as Águia')
  assert.ok(app.includes("leao:'/assets/pets/leao.webp'"),'Leão must use its exact image asset')
  assert.ok(app.includes("gato:'/assets/pets/gato.webp'"),'Gato must use its exact image asset')
})

test('PWA rivalry actions are echoed with real opponents and dedicated duel UI',()=>{
  assert.ok(index.includes('globalThis.__alphaWebGroupLog'),'WhatsApp bridge for web actions missing')
  assert.ok(webApi.includes('async function sendWebGroupActivity'),'web activity formatter missing')
  for(const action of ["actionName==='battle'","actionName==='petduel'","actionName==='game.roulette'","actionName==='game.coinflip'"]){
    assert.ok(webApi.includes(action),'missing rivalry log for '+action)
  }
  const battleRoute=webApi.slice(webApi.indexOf("case 'battle': {"),webApi.indexOf("case 'petduel': {"))
  assert.match(battleRoute,/const member=await groupTarget\(session,body.targetJid\)/)
  assert.match(battleRoute,/const r=await battle\(jid,member.jid,\{expectedHp:body.expectedHp,useLiveHp:body.useLiveHp===true\}\)/)
  assert.ok(app.includes('DUELAR COM HP ATUAL'),'stale preview must offer explicit live HP confirmation')
  assert.ok(app.includes("useLiveHp:x.dataset.liveHp==='1'"),'confirmation must use the selected target button')
  assert.match(battleRoute,/return withTargetMeta\(r,member\)/)
  assert.match(webApi,/return \{\.\.\.result,targetJid,targetName\}/)
  assert.ok(webApi.includes("text='⚔️ *DUELO RPG*"),'battle activity must use a real duel message instead of raw action code')
  assert.ok(webApi.includes("if(result.ok===false)"),'battle cooldown must not create fake group activity')
  assert.ok(webApi.includes('targetName'),'social activity logs must preserve target names')
  assert.ok(app.includes("['duels','⚔️','Duelos']"),'dedicated Duelos navigation item missing')
  assert.ok(app.includes('function renderDuelArena(members)'),'two-character duel arena missing')
  assert.ok(app.includes('data-duel-launch'),'duel arena needs a real battle action')
  assert.ok(app.includes('data-duel-pet-launch'),'duel arena needs a pet duel action')
  assert.ok(webApi.includes('s.class_id,s.class_applied,s.hp,s.max_hp,s.atk,s.def,s.spd'),'social roster must expose real combat/class data')
  assert.ok(webApi.includes('effective_atk:Number(row.atk||0)+Number(weapon?.atk||0)+Number(armor?.atk||0)'),'duel roster must calculate opponent effective ATK')
  assert.ok(webApi.includes('effective_max_hp:effectiveMaxHp'),'duel roster must calculate opponent effective max HP')
  assert.ok(app.includes('target.effective_atk??target.atk'),'duel arena must render effective opponent ATK')
  assert.ok(app.includes('target.effective_max_hp??target.max_hp'),'duel arena must render effective opponent HP')
  assert.ok(webApi.includes('await sendWebGroupActivity(session,actionName,body,rawResult)'),'successful web actions must publish activity')
})


test('every successful PWA action has a WhatsApp activity fallback',()=>{
  assert.ok(webApi.includes("}else if(actionName==='daily'){"),'daily activity log missing')
  assert.ok(webApi.includes("}else if(actionName==='work'){"),'work activity log missing')
  assert.ok(webApi.includes("}else if(actionName==='all'){"),'all activity log missing')
  assert.ok(webApi.includes("}else if(actionName.startsWith('raid.')){"),'raid activity log missing')
  assert.ok(webApi.includes("}else if(actionName.startsWith('boss.')){"),'boss activity log missing')
  assert.ok(webApi.includes("text='🎮 *ATIVIDADE ALPHA*"),'generic fallback activity log missing')
})

test('bank and business WhatsApp activity logs include real monetary values',()=>{
  assert.ok(webApi.includes("const amount=Number(result?.amount||0)"),'deposit must use the actual deposited amount returned by the server')
  assert.ok(webApi.includes("Saldo no banco:"),'bank activity must show resulting bank balance')
  assert.ok(webApi.includes("const gross=Number(result?.gross||0)"),'business collection must show gross revenue')
  assert.ok(webApi.includes("const tax=Number(result?.tax||0)"),'business collection must show tax')
  assert.ok(webApi.includes("Líquido recebido:"),'business collection must show net amount received')
  assert.ok(webApi.includes("📊 *Produção*"),'business collection should show per-business production when available')
})

test('important web activity logs never expose raw action codes and include outcomes',()=>{
  assert.ok(!webApi.includes("executou *'+String(actionName"),'raw internal action names must never be sent to WhatsApp')
  assert.ok(webApi.includes("Dano causado:"),'Boss attack log must include damage')
  assert.ok(webApi.includes("Inimigo:"),'Dungeon log must identify the enemy')
  assert.ok(webApi.includes("Recompensas resgatadas:"),'mission claim log must include claimed count')
  assert.ok(webApi.includes("RECOMPENSAS DE NÍVEL"),'level claim log must list milestone rewards')
  assert.ok(webApi.includes("Reembolso de upgrades:"),'item sale log must include upgrade refund when present')
  assert.ok(webApi.includes("HP: *'+Number(result.hp"),'pet/heal activity must include resulting HP')
  assert.ok(webApi.includes("MERCADO — NOVO ANÚNCIO"),'market log must identify listing details')
  assert.ok(webApi.includes("TIME PET —"),'pet team log must list the actual team')
  assert.ok(webApi.includes("ROTINA COMPLETA —"),'!all log must include totals instead of a generic action message')
})


test('endgame special pets use the approved premium artwork without stacked fallback',()=>{
  assert.ok(app.includes("PREMIUM_PET_ART_SHEET='/assets/alpha-special-pets.webp"),'approved premium pet spritesheet missing')
  for(const species of ['oraculo_pedra','pantera_vulcanica','espectro_abissal','kraken_aco','esfinge_titanica','quimera_abissal','paladino_astral','lince_celestial','arcanjo_eclipse','colosso_alpha','oraculo_alpha']){
    assert.ok(app.includes("'pet-special-"+species+"'"),'exclusive special-pet art missing for '+species)
  }
  assert.ok(app.includes('const premium=PREMIUM_PET_SPRITES[key]'),'premium art must take priority inside the pet crop resolver')
  assert.ok(app.includes("return petCroppedSprite(exclusive,className+' pet-primary-art',label)"),'special pet card must render only its own art layer')
  const sheet=new URL('../web/assets/alpha-special-pets.webp',import.meta.url)
  assert.ok(statSync(sheet).size>100000,'premium pet sheet must be a complete decodable asset, not a truncated placeholder')
})


test('all Raid/endgame pets resolve to unique species-safe art',()=>{
  const raidSpecies=["golem_ancestral","urso_runico","colosso_cristal","oraculo_pedra","salamandra_infernal","dragao_vulcanico","fenix_fogo","pantera_vulcanica","corvo_abissal","lobo_abismo","fenix_gelo","espectro_abissal","rinoceronte_titanico","guardiao_obsidiana","leviata_gelo","kraken_aco","esfinge_titanica","cerbero_carmesim","tigre_lunar","imperador_abissal","quimera_abissal","paladino_astral","leao_solar","grifo_celestial","fenix_celestial","lince_celestial","arcanjo_eclipse","serpente_cosmica","dragao_corrompido","fenix_alpha","colosso_alpha","oraculo_alpha"]
  const premium=Function('return ({'+app.match(/const PREMIUM_PET_SPRITES=\{([\s\S]*?)\n\};/)[1]+'})')()
  const images=Function('return ({'+app.match(/const PET_IMAGE_ASSETS=\{([\s\S]*?)\n\};/)[1]+'})')()
  const vectors=new Set(JSON.parse(app.match(/const PET_VERIFIED_VECTOR_ASSETS=new Set\((\[[^;]+\])\)/)[1]))
  const verified=Function('return ({'+app.match(/const VERIFIED_RAID_PET_SPRITES=\{([\s\S]*?)\n\};/)[1]+'})')()
  const seen=new Set()
  for(const species of raidSpecies){
    const premiumSlot=premium['pet-special-'+species]
    const visual=premiumSlot?'premium:'+premiumSlot.join(','):
      images[species]?'image:'+images[species]:vectors.has(species)?'vector:'+species:
      verified[species]?'sprite:'+verified[species]:''
    assert.ok(visual,'missing species-safe art for '+species)
    assert.ok(!seen.has(visual),'duplicate visual source for '+species)
    seen.add(visual)
  }
  assert.equal(seen.size,raidSpecies.length,'every Raid/endgame pet must have its own art source')
  assert.equal(verified.urso_runico,'fixed-urso-runico','Urso Rúnico must use the dedicated full-body art')
})

test('PWA precaches only audited art sources and all species-specific portraits',()=>{
  const expectedSpecies=[
    'coelho','papagaio','hamster','coruja','golfinho_celestial','moreia_sombria','gaviao','guepardo',
    'gazela_mistica','cervo_mistico','cavalo_guerra','unicornio','colosso_cristal','salamandra_infernal',
    'rinoceronte_titanico','guardiao_obsidiana','cerbero_carmesim','fenix_gelo','fenix_alpha',
    'dragao_corrompido','imperador_abissal','leviata_gelo','lobo_abismo','golem_ancestral',
    'corvo_abissal','tubarao_abissal','tigre_lunar','leao_solar','fenix_fogo','dragao_vulcanico',
    'rinoceronte','colosso_alpha','serpente_cosmica'
  ]
  for(const species of expectedSpecies){
    const asset='/assets/pet-portraits/'+species+'.svg'
    assert.ok(serviceWorker.includes(asset),'missing PWA-cached species art: '+species)
    assert.ok(app.includes('"' + species + '"') || app.includes("'"+species+"'"),'missing species art entry: '+species)
    const file=readFileSync(new URL('../web'+asset,import.meta.url),'utf8')
    assert.ok(file.includes('<svg ') && file.includes('</svg>'),'invalid SVG structure for '+species)
    assert.ok(file.includes('aria-label="'+species.replaceAll('_',' ')+'"'),'pet art must identify its species: '+species)
  }
  for(const invalid of ['corvo-abissal.webp','tubarao-abissal.webp','fenix-de-gelo.webp','alpha-raid-pets-1.webp','alpha-raid-pets-2.webp']){
    assert.ok(!serviceWorker.includes("'"+(invalid.startsWith('alpha-')?'/assets/':'/assets/pets/')+invalid+"'"),
      'invalid or unrelated art must not be precached: '+invalid)
  }
  assert.ok(app.includes('PET_VERIFIED_VECTOR_ASSETS.has(s)'),'missing render path for audited SVG assets')
  assert.ok(app.includes('if(PREMIUM_PET_SPRITES[exclusive])'),'approved premium pet atlas must be preferred')
  assert.ok(!app.includes('if(PREMIUM_PET_SPRITES[exclusive]||SPECIAL_PET_SPRITES[exclusive])'),
    'unverified Raid sprites must never return')
})

test('all catalog items use existing, distinct visual slots',{skip:process.env.ALPHA_RUNTIME==='whatsapp-only'?'RPG Web visual catalog is outside this WhatsApp-only deployment':false},()=>{
  const starterMatch=db.match(/const starterItems = (\[[\s\S]*?\n\])/)
  assert.ok(starterMatch,'starter item catalog missing')
  const starterItems=Function('return '+starterMatch[1])()
  assert.ok(starterItems.length>=82,'visual audit must cover the expanded game item catalog')

  const itemMapStart=app.indexOf('function itemSpriteKey')
  const exactStart=app.indexOf('const exact={',itemMapStart)
  const exactEnd=app.indexOf('\n  };',exactStart)
  assert.ok(itemMapStart>=0&&exactStart>itemMapStart&&exactEnd>exactStart,'exact item art map missing')
  const exact=Function('return ({'+app.slice(exactStart+'const exact={'.length,exactEnd)+'})')()
  const resolved=starterItems.map(([id])=>[id,exact[id]])
  const explicit=resolved.filter(([,sprite])=>Boolean(sprite))
  assert.ok(explicit.length>0,'catalog must retain official artwork for mapped items')
  assert.equal(new Set(explicit.map(([,sprite])=>sprite)).size,explicit.length,
    'official visual slots must remain unique')
  // New event items can use a named/icon fallback rather than an invented atlas slot.
  assert.ok(app.includes('const visual=itemFallbackVisual(item);'),'unmapped catalog items need a meaningful visual fallback')
  assert.ok(app.includes('item-art item-art-fallback'),'fallback must render a visible item card')

  const dedicatedMatch=app.match(/const ITEM_DEDICATED_SPRITES=\{([\s\S]*?)\n\};/)
  assert.ok(dedicatedMatch,'dedicated item sprite map missing')
  const dedicated=Function('return ({'+dedicatedMatch[1]+'})')()
  const slots=new Set()
  for(const [key,slot] of Object.entries(dedicated)){
    assert.equal(slot.length,5,'invalid dedicated sprite tuple for '+key)
    assert.ok(!slots.has(slot.join(',')),'duplicate dedicated sprite slot for '+key)
    slots.add(slot.join(','))
  }

  for(const asset of ['alpha-item-weapons.webp','alpha-item-armors.webp','alpha-item-specials.webp']){
    const file=new URL('../web/assets/'+asset,import.meta.url)
    assert.ok(existsSync(file),'missing generated item sheet: '+asset)
    assert.ok(statSync(file).size>100000,'generated item sheet is unexpectedly small: '+asset)
    assert.ok(serviceWorker.includes('/assets/'+asset),'PWA must cache '+asset)
  }
  assert.ok(!app.includes('ITEM_DEDICATED_GENERATED_ART'),'text-overlaid generic item art must not return')
  assert.ok(!app.includes('itemGeneratedArtMarkup'),'item identity must come from its image, not a label overlay')
})

test('all statically referenced web assets exist and WebP files are complete',()=>{
  const sources=[app,serviceWorker,webIndex]
  const paths=new Set()
  for(const source of sources){
    for(const match of source.matchAll(/["'](\/assets\/[^?"'<>]+)(?:\?[^"']*)?["']/g)) paths.add(match[1])
  }
  assert.ok(paths.size>50,'asset reference audit did not discover the expected catalog')
  for(const assetPath of paths){
    const file=new URL('../web'+assetPath,import.meta.url)
    assert.ok(existsSync(file),'missing referenced asset: '+assetPath)
    if(assetPath.endsWith('.webp')){
      const bytes=readFileSync(file)
      assert.ok(bytes.length>20,'empty WebP asset: '+assetPath)
      assert.equal(bytes.toString('ascii',0,4),'RIFF','invalid WebP RIFF header: '+assetPath)
      assert.equal(bytes.toString('ascii',8,12),'WEBP','invalid WebP signature: '+assetPath)
      assert.equal(bytes.readUInt32LE(4)+8,bytes.length,'truncated WebP asset: '+assetPath)
    }
  }
})

test('visible pet labels and statuses remain Portuguese',()=>{
  assert.ok(app.includes("function raidStatusLabel(value)"),'Raid status translation helper missing')
  assert.ok(app.includes("function bossModeLabel(value)"),'Boss mode translation helper missing')
  assert.ok(app.includes("function petSpeciesName(species)"),'pet species must use catalog Portuguese names')
  assert.ok(!app.includes("return '⏳ Cooldown:"),'visible Cooldown text must be translated')
  assert.ok(!app.includes('Nenhum cooldown ativo.'),'visible cooldown empty-state must be translated')
  assert.ok(!app.includes("daily:'Daily'"),'Daily label must be translated')
  assert.ok(!app.includes("dungeon:'Dungeon'"),'Dungeon label must be translated')
  assert.ok(!gameCatalog.includes("role:'Tank'"),'Tank class role must be translated')
  assert.ok(!gameCatalog.includes("role:'Bruiser'"),'Bruiser class role must be translated')
  assert.ok(!gameCatalog.includes("role:'DPS "),'DPS role labels must be translated')
  assert.ok(!webIndex.includes('RPG • INSTALÁVEL • SYNC'),'visible SYNC label must be translated')
  assert.ok(!app.includes("label='Cooldown ativo'"),'class screen must not expose Cooldown in English')
  assert.ok(!app.includes('<h3>Dungeon</h3>'),'Masmorra must not be shown as Dungeon')
  assert.ok(!app.includes('<span>🎁 Daily:'),'daily status must be Portuguese')
  assert.ok(!app.includes('mesmo backend do WhatsApp'),'backend jargon must not be visible')
  assert.ok(!app.includes("esc(raid.status)"),'raw Raid status must be translated')
  assert.ok(!app.includes("esc(b.mode||'common')"),'raw Boss mode must be translated')
  assert.ok(!app.includes("esc(x.status)"),'raw loan status must be translated')
})

test('web raids run server-side and survive browser timer suspension',()=>{
  assert.ok(index.includes('globalThis.__alphaStartRaidRun'),'server raid runner bridge missing')
  assert.ok(webApi.includes("case 'raid.auto': return startRaidServerRun"),'raid auto resume endpoint missing')
  assert.ok(webApi.includes('await startRaidServerRun(session,started.level)'),'raid.start must launch the server runner')
  assert.ok(app.includes('⚡ AUTO SERVIDOR'),'web raid control must show server-side automation')
  assert.ok(!app.includes('ui.raidTimer=setInterval(tick,8000)'),'web raid must not depend on a client interval')
  assert.ok(index.includes('async function ensureActiveRaidRuns()'),'active Raid recovery watchdog missing')
  assert.ok(index.includes("state->>'status'='active'"),'watchdog must discover persisted active Raids')
  assert.ok(index.includes('raidAutoWatchdog=setInterval'),'Raid auto must be monitored server-side')
  assert.ok(index.includes('void safeRaidNotify(reply,text)'),'Raid notices must never block combat progress')
  assert.ok(index.includes('const RAID_RUN_STALE_MS=25000'),'stalled Raid runners need a watchdog timeout')
  assert.ok(index.includes("runner travado detectado; substituindo"),'watchdog must replace stalled Raid runners')
  assert.ok(index.includes('if(raidRunCurrent(runKey,token)) raidRuns.delete(runKey)'),'stale runner must not delete its replacement')
  assert.ok(index.includes('raidAutoRetryAt.set(runKey,Date.now()+5000)'),'temporary Raid errors must schedule automatic recovery')
})


test('V2 raid weapon resale follows approved tiers for every old and new variant',async()=>{
  const {rebootResaleUnit}=await import('../src/neon/reboot-sale-policy.js')
  const {RAID_WEAPON_BUILD_TIERS}=await import('../src/neon/v2-raid-weapon-builds.js')
  const expected={15:14400,20:17000,25:23000,30:26400,40:35000,50:45000,60:55000,65:65000,70:75000}
  assert.equal(RAID_WEAPON_BUILD_TIERS.length,9)
  for(const tier of RAID_WEAPON_BUILD_TIERS){
    const ids=[...Object.values(tier.existing),...tier.weapons.map(w=>w.id)]
    assert.equal(new Set(ids).size,4)
    for(const id of ids){
      const rarity=tier.level<40?'epic':'legendary'
      for(const price of [0,52800,'0']){
        const item={id,category:'weapon',rarity,price,sellable:true}
        assert.equal(rebootResaleUnit(item,{enabled:true}),expected[tier.level],id)
        assert.equal(rebootResaleUnit({...item,id:undefined,item_id:id},{enabled:true}),expected[tier.level],id)
        assert.equal(rebootResaleUnit({...item,sellable:false},{enabled:true}),0)
        assert.equal(rebootResaleUnit(item,{enabled:false}),null)
      }
    }
  }
})
test('V2 superior box weapons and unrelated resale remain isolated',async()=>{
  const {rebootResaleUnit,rebootBoxCashRange,rebootBoxBatchLimit}=await import('../src/neon/reboot-sale-policy.js')
  const {LEGENDARY_BOX_GEAR}=await import('../src/neon/legendary-box-gear.js')
  const sell=(id,category,rarity,price=0,sellable=true)=>rebootResaleUnit({id,category,rarity,price,sellable},{enabled:true})
  for(const gear of LEGENDARY_BOX_GEAR){
    assert.equal(sell(gear.id,gear.category,'legendary'),gear.category==='weapon'?90000:8000)
  }
  assert.equal(sell('martelo_golem','weapon','legendary'),8000)
  assert.equal(sell('foice_eclipse_mistico_20261030','weapon','legendary'),8000)
  assert.equal(sell('excalibur','weapon','legendary',0,false),0)
  assert.equal(sell('espada_flamas','weapon','epic',24000),12000)
  assert.equal(sell('fragmento_caos','special','legendary'),100)
  assert.equal(sell('other','armor','epic'),2000)
  assert.throws(()=>sell('excalibur','weapon','legendary',-1),RangeError)
  assert.deepEqual(rebootBoxCashRange('caixa_epica',[1,2],{enabled:true}),[800,2000])
  assert.equal(rebootBoxBatchLimit({enabled:true}),25)
})
test('V2 resale previews and individual and batch settlement use shared price policy',()=>{
  assert.ok(db.includes('r.sell_unit=rebootResaleUnit(r,{enabled:true})'))
  for(const name of ['sellItem','sellItemsBatch']){
    const start=db.indexOf('export async function '+name+'(')
    const end=db.indexOf('export async function ',start+1)
    assert.ok(start>=0)
    assert.ok(db.slice(start,end<0?undefined:end).includes('unit=rebootResaleUnit(item,{enabled:true})'))
  }
})
