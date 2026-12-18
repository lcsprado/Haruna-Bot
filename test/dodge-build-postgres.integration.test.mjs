import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
test('esquiva V2: loja, upgrade, forja, encantamentos e mineração PostgreSQL descartável',async t=>{
 const dsn=process.env.ALPHA_V2_TEST_DATABASE_URL
 if(!dsn){t.skip('requires disposable V2 PostgreSQL');return}
 // Other PostgreSQL suites use their own flags and must not touch this fixture.
 if(process.env.ALPHA_V2_DODGE_QA!=='candidate-b'){t.skip('requires explicit dodge QA flag');return}
 const url=new URL(dsn)
 assert.equal(url.hostname,'127.0.0.1');assert.equal(url.port,'5432');assert.equal(url.pathname,'/alpha_reboot_ci')
 assert.equal(process.env.DATABASE_URL,dsn);assert.equal(process.env.ALPHA_V2_DODGE_QA,'candidate-b')
 assert.equal(process.env.ALPHA_REBOOT_MODE,'classes_only');assert.equal(process.env.ALPHA_REBOOT_DB_CONFIRMED,'isolated-v2')
 const {db,initDatabase,initCommunityPack,ensureUser,buyItem,upgradeEquipment,forgeEquipmentStar,equipItem,getCombatProfile,setPlayerClass}=await import('../src/neon/db.js')
 const {initEnchantments,listWebEnchantOptions,applyWebEnchant,removeAppliedStone,listAppliedStoneUpgrades,listRecoveredStones,listOwnedEnchantGear}=await import('../src/neon/enchantments-alpha.js')
 const m=await import('../src/neon/torre-mineracao-store.js'),{miningSessionOutcome}=await import('../src/neon/mining-session-v2.js')
 const jid='5511000099557@s.whatsapp.net',boot='botas_passos_do_vazio_20261217',armor='manto_veu_evanescente_20261217',stone='pedra_esquiva_lendaria_alpha'
 const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`)
 const count=async id=>Number((await db.query('SELECT quantity FROM inventories WHERE jid=$1 AND item_id=$2',[jid,id])).rows[0]?.quantity||0)
 try{
  try{await initDatabase()}catch(e){if(!/relation ["']?(pets|pet_collection)["']? does not exist/i.test(String(e.message)))throw e}
  await initCommunityPack();await initDatabase()
  await (await import('../src/neon/playable-heroes.js')).initPlayableHeroes()
  await (await import('../src/neon/awakening.js')).initAwakening()
  await (await import('../src/neon/relics.js')).initRelics()
  await initEnchantments()
  await (await import('../src/neon/progression.js')).initProgression()
  await (await import('../src/neon/daily-v2.js')).initDailyV2()
  const games=await import('../src/neon/games.js')
  await games.initGames();await (await import('../src/neon/raid-lote-store.js')).initRaidLoteStore(db);await m.initMiningStore(db)
  await ensureUser(jid,'Dodge QA');await db.query('UPDATE wallets SET cash=10000000 WHERE jid=$1',[jid])
  await assert.rejects(buyItem(jid,boot),/nível 75/)
  await assert.rejects(buyItem(jid,armor),/nível 75/)
  await db.query('UPDATE users SET level=100 WHERE jid=$1',[jid]);await setPlayerClass(jid,'monk')
  const bought=await buyItem(jid,boot,2),boughtArmor=await buyItem(jid,armor)
  assert.equal(bought.total,700000);assert.equal(boughtArmor.total,700000)
  await equipItem(jid,boot);await equipItem(jid,armor)
  const profile=async()=>await getCombatProfile(jid,{readOnly:true})
  near((await profile()).equipment_dodge,.09)
  await db.query('INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,1)',[jid,stone])
  assert.ok((await listOwnedEnchantGear(jid)).some(x=>x.item_id===boot))
  assert.ok(!(await listWebEnchantOptions(jid,armor)).options.some(x=>x.stoneId===stone))
  const quote={...(await listWebEnchantOptions(jid,boot)).options.find(x=>x.stoneId===stone),itemId:boot}
  assert.equal(quote.stoneId,stone)
  const applied=await Promise.all([applyWebEnchant(jid,quote),applyWebEnchant(jid,quote)])
  assert.equal(applied.filter(x=>x.replayed).length,1);assert.equal(await count(stone),0)
  near((await profile()).equipment_dodge,.12)
  await upgradeEquipment(jid,boot,10,1);await upgradeEquipment(jid,boot,10,1)
  assert.equal((await forgeEquipmentStar(jid,boot,1)).stars,2);assert.equal(await count(boot),1)
  near((await profile()).equipment_dodge,.12)
  // Isolated fixture for exact restoration of an upgraded stone.
  await db.query("UPDATE equipment_enchantments SET upgrade_levels='[10]'::jsonb WHERE jid=$1 AND item_id=$2 AND stone_id=$3",[jid,boot,stone])
  near((await profile()).equipment_dodge,.132)
  const target=(await listAppliedStoneUpgrades(jid)).find(x=>x.stoneId===stone&&x.itemId===boot)
  assert.equal(target.level,10)
  const removal={...target,token:randomUUID(),confirmReturn:true,fee:target.removalFee}
  const removed=await Promise.all([removeAppliedStone(jid,removal),removeAppliedStone(jid,removal)])
  assert.equal(removed.filter(x=>x.replayed).length,1);assert.ok((await listRecoveredStones(jid)).some(x=>x.stoneId===stone&&x.level===10))
  near((await profile()).equipment_dodge,.09)
  const recovered=(await listWebEnchantOptions(jid,boot)).options.find(x=>x.stoneId===stone&&x.stoneLevel===10)
  assert.ok(recovered);await applyWebEnchant(jid,{...recovered,itemId:boot});near((await profile()).equipment_dodge,.132)
  // The actual Raid snapshot uses the persisted equipment, not a synthetic fighter.
  await db.query('UPDATE stats SET hp=max_hp WHERE jid=$1',[jid])
  const chat='qa-dodge-557@g.us'
  await games.createRaid(chat,jid,'Dodge QA',10,{usePet:false})
  const raid=await games.startRaid(chat,jid,10,{usePet:false})
  near(raid.players[jid].equipmentDodge,.132)
  await games.withdrawRaid(chat,jid,10)
  await db.query('UPDATE stats SET hp=max_hp WHERE jid=$1',[jid])
  await m.buyMiningPickaxe(db,{jid,pickaxeId:'aco',key:randomUUID()})
  const exp=await m.startMiningExpedition(db,{jid,pickaxeId:'aco',key:randomUUID(),durationSeconds:43200})
  const row=(await db.query('SELECT * FROM mining_expeditions WHERE id=$1',[exp.id])).rows[0]
  assert.equal(Number(row.policy_version),7)
  const end=Math.floor(Date.now()/1000)-1,start=end-43200
  let expected,seed,drop
  for(let i=1;i<=1000;i++){
   seed=i.toString(16).padStart(64,'0');expected=miningSessionOutcome({...row,started_at:start,ends_at:end,roll_seed:seed},end)
   drop=Object.keys(expected.stones).find(x=>x.startsWith('pedra_esquiva'));if(drop)break
  }
  assert.ok(drop)
  await db.query('UPDATE mining_expeditions SET started_at=$2,ends_at=$3,roll_seed=$4 WHERE id=$1',[exp.id,start,end,seed])
  const previous=await count(drop),claims=await Promise.all([m.claimMiningExpedition(db,jid),m.claimMiningExpedition(db,jid)])
  assert.equal(claims.filter(x=>x.status==='claimed').length,1);assert.equal(await count(drop),previous+expected.stones[drop])
  console.log('DODGE_REAL_POSTGRES_OK',{priceBoot:bought.total/2,priceArmor:boughtArmor.total,forge:true,restoredLevel:10,miningVersion:7,drop})
 }finally{await db.end()}
})
