import test from 'node:test'
import assert from 'node:assert/strict'
import {Readable} from 'node:stream'

// Only a disposable local PostgreSQL made for this CI job; never remote DSNs.
const dsn=process.env.ALPHA_V2_TEST_DATABASE_URL
test('V2 manual combat: real schema, equipment, keys, rounds, cash, XP and concurrent settlement',async t=>{
  if(!dsn){t.skip('requires disposable V2 PostgreSQL');return}
  const url=new URL(dsn)
  assert.ok(['postgres:','postgresql:'].includes(url.protocol))
  assert.equal(url.hostname,'127.0.0.1')
  assert.equal(url.port,'5432')
  assert.equal(url.pathname,'/alpha_reboot_ci')
  assert.equal(url.search,'')
  assert.equal(process.env.DATABASE_URL,dsn)
  assert.equal(process.env.ALPHA_REBOOT_MODE,'classes_only')
  assert.equal(process.env.ALPHA_REBOOT_DB_CONFIRMED,'isolated-v2')
  assert.notEqual(process.env.ALPHA_REBOOT_ALLOW_WHATSAPP,'cutover-approved')
  const {db,initDatabase,initCommunityPack,ensureUser,grantExpInTransaction,claimCooldown,battle,dungeon,usePotion,getDoubleEventMultiplier,getPetXpEventMultiplier,getLuckyBoxMultiplier,getDoubleRewardEvent,startDoubleRewardEvent,petMaxHp,petMaxEnergy,equipmentStatsAtLevel}=await import('../src/neon/db.js')
  const {setOwnerEvent,listOwnerEvents,getOwnerEventMultiplier}=await import('../src/neon/owner-event-center.js')
  const {initPlayableHeroes}=await import('../src/neon/playable-heroes.js')
  const {initAwakening}=await import('../src/neon/awakening.js')
  const {initRelics}=await import('../src/neon/relics.js')
  const {initEnchantments}=await import('../src/neon/enchantments-alpha.js')
  const {initRaidLoteStore}=await import('../src/neon/raid-lote-store.js')
  const {initGames,getRaidCatalog,createRaid,joinRaid,startRaid,raidRound,cancelRaid}=await import('../src/neon/games.js')
  const {PLAYER_CLASSES,SELECTABLE_PLAYER_CLASS_IDS}=await import('../src/neon/game-catalog.js')
  const {V2_CONSUMABLE_PRICES}=await import('../src/neon/reboot-progression-rewards.js')
  const {assertRaid70V2Start}=await import('../src/neon/reboot-economy-policy.js')
  async function transaction(fn){
    const c=await db.connect()
    try{await c.query('BEGIN');const value=await fn(c);await c.query('COMMIT');return value}
    catch(e){await c.query('ROLLBACK');throw e}
    finally{c.release()}
  }
  const realNow=Date.now,realRandom=Math.random
  const jids=['5511000000001','5511000000002','5511000000003','5511000000004'].map(x=>x+'@s.whatsapp.net')
  const roles=['paladin','samurai','berserker','necromancer']
  const chat='v2-ci-raid10@g.us'
  try{
    try{await initDatabase()}catch(error){
      if(!/relation ["']?(pets|pet_collection)["']? does not exist/i.test(String(error.message||'')))throw error
    }
    await initCommunityPack()
    await initDatabase()
    await initPlayableHeroes()
    await initAwakening()
    await initRelics()
    await initEnchantments()
    await (await import('../src/neon/progression.js')).initProgression()
    await (await import('../src/neon/daily-v2.js')).initDailyV2()
    await initGames()
    await initRaidLoteStore(db)
    const catalog=getRaidCatalog(),cfg=catalog.find(r=>Number(r.level)===10)
    if(process.env.ALPHA_V2_TEN_CLASS_QA==='candidate-d'){
      const {setPlayerClass}=await import('../src/neon/db.js')
      const jid='5511000099123@s.whatsapp.net',scroll='pergaminho_reclassificacao'
      await ensureUser(jid,'QA Reclassificação')
      const getStats=async()=> (await db.query('SELECT * FROM stats WHERE jid=$1',[jid])).rows[0]
      const countScroll=async()=>Number((await db.query('SELECT quantity FROM inventories WHERE jid=$1 AND item_id=$2',[jid,scroll])).rows[0]?.quantity||0)
      const neutral=await getStats(),keys=['max_hp','atk','def','spd'],fields=['hp','atk','def','spd'];
      const first=await setPlayerClass(jid,SELECTABLE_PLAYER_CLASS_IDS[0]);assert.equal(first.firstChoice,true);assert.equal(await countScroll(),0)
      await assert.rejects(setPlayerClass(jid,SELECTABLE_PLAYER_CLASS_IDS[1]),/Pergaminho/)
      await db.query('INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,10) ON CONFLICT(jid,item_id) DO UPDATE SET quantity=10',[jid,scroll])
      await db.query('UPDATE stats SET hp=0 WHERE jid=$1',[jid]);
      for(const [i,id] of SELECTABLE_PLAYER_CLASS_IDS.slice(1).entries()){
        const swapped=await setPlayerClass(jid,id);assert.equal(swapped.consumedScroll,true);assert.equal(await countScroll(),9-i)
        const st=await getStats();assert.equal(Number(st.hp),0);assert.equal(st.class_id,id);
        for(const [k,f] of keys.map((k,i)=>[k,fields[i]]))assert.equal(Number(st[k])-Number(st['class_'+f+'_bonus']),Number(neutral[k])-Number(neutral['class_'+f+'_bonus']||0),id+'/'+k)
        const same=await setPlayerClass(jid,id);assert.equal(same.unchanged,true);assert.equal(same.stats.hp,0);assert.equal(await countScroll(),9-i)
      }
      await assert.rejects(setPlayerClass(jid,'pecado_ban'),/Classe inválida/);assert.equal(await countScroll(),1)
      // Real lobby/active raid must not consume the last scroll or modify class.
      await db.query('UPDATE users SET level=100 WHERE jid=$1',[jid])
      await db.query('UPDATE stats SET hp=max_hp WHERE jid=$1',[jid])
      await db.query('UPDATE wallets SET cash=10000 WHERE jid=$1',[jid])
      const room='v2-qa-class-lock@g.us',oldClass=(await getStats()).class_id,newClass=SELECTABLE_PLAYER_CLASS_IDS[0]
      await createRaid(room,jid,'QA Reclassificação',10)
      const before=await getStats()
      await assert.rejects(setPlayerClass(jid,newClass),/Raid/)
      assert.equal(await countScroll(),1);assert.deepEqual(await getStats(),before)
      await startRaid(room,jid,10)
      await assert.rejects(setPlayerClass(jid,newClass),/Raid/)
      assert.equal(await countScroll(),1);assert.equal((await getStats()).class_id,oldClass)
      const {withdrawRaid}=await import('../src/neon/games.js')
      await withdrawRaid(room,jid,10)
      const swapped=await setPlayerClass(jid,newClass)
      assert.equal(swapped.consumedScroll,true);assert.equal(await countScroll(),0)
      console.log('ALPHA_V2_RECLASS_RAID_LOCK_OK',{lobbyBlocked:true,activeBlocked:true,scrollPreserved:true,afterExitAllowed:true})
      console.log('ALPHA_V2_TEN_CLASS_RECLASS_OK',{classes:SELECTABLE_PLAYER_CLASS_IDS.length,deadHpPreserved:true,noDuplicateStats:true,scrollAtomic:true});
    }
    assert.equal(cfg.keyPrice,2000)
    assert.equal(Number(cfg.hp),9500)
    assert.ok(!catalog.some(r=>Number(r.level)===75))
    for(let n=0;n<jids.length;n++){
      const jid=jids[n],role=roles[n]
      await ensureUser(jid,'CI '+role)
      assert.equal(Number((await db.query('SELECT cash FROM wallets WHERE jid=$1',[jid])).rows[0].cash),0)
      await db.query('UPDATE users SET level=90,exp=0 WHERE jid=$1',[jid])
      await db.query('UPDATE wallets SET cash=100000 WHERE jid=$1',[jid])
      await db.query('UPDATE stats SET hp=812,max_hp=812,atk=188,def=94,spd=99,class_id=$2,class_applied=TRUE,weapon_id=$3,armor_id=$4 WHERE jid=$1',[jid,role,'espada_ferro','armadura_couro'])
      await db.query('INSERT INTO player_class_levels(jid,class_id,level,xp) VALUES($1,$2,90,0) ON CONFLICT(jid,class_id) DO UPDATE SET level=90,xp=0',[jid,role])
      await db.query("INSERT INTO inventories(jid,item_id,quantity) VALUES($1,'espada_ferro',1),($1,'armadura_couro',1)",[jid])
    }
    // Valid catalogue species with one unit of energy and two living allies.
    // These are synthetic test assets, never copied from production.
    const species=['cervo_aurora_viva','guardiao_nucleo_vital','quimera_rubra']
    for(let n=0;n<species.length;n++){
      const jid=jids[0],energy=n===0?1:2
      const r=await db.query('INSERT INTO pet_collection(jid,species,name,level,xp,hp,max_hp,energy,active) VALUES($1,$2,$2,90,0,400,400,$3,$4) RETURNING id',[jid,species[n],energy,n===0])
      await db.query('INSERT INTO pet_team(jid,slot,pet_id) VALUES($1,$2,$3)',[jid,n+1,r.rows[0].id])
      if(n===0)await db.query('INSERT INTO pets(jid,species,name,level,xp,hp,max_hp,energy) VALUES($1,$2,$2,90,0,400,400,$3)',[jid,species[n],energy])
    }
    let clock=realNow()+10000
    Date.now=()=>clock
    Math.random=()=>.75
    assert.equal((await createRaid(chat,jids[0],'Paladino',10)).autoKeyPurchased,true)
    for(const jid of jids.slice(1))await joinRaid(chat,jid,'CI',10)
    const active=await startRaid(chat,jids[0],10)
    assert.equal(active.status,'active')
    assert.equal(Object.keys(active.players).length,4)
    assert.equal(active.maxHp,Math.round(cfg.hp*1.36))
    assert.equal(active.players[jids[0]].teamSynergy?.vitalPulse,.05)
    for(const jid of jids){
      assert.equal(Number((await db.query('SELECT quantity FROM inventories WHERE jid=$1 AND item_id=$2',[jid,cfg.keyId])).rows[0].quantity),0)
      assert.equal(Number((await db.query('SELECT cash FROM wallets WHERE jid=$1',[jid])).rows[0].cash),98000)
      assert.equal(Boolean(active.players[jid].heroId),false)
    }
    let outcome,rounds=0
    while(rounds<40){
      clock+=9000
      // Two calls for the same room: only one advances/settles.
      const pair=await Promise.all([raidRound(chat,10),raidRound(chat,10)])
      const progressed=pair.filter(x=>!['cooldown','inactive'].includes(x.reason))
      assert.equal(progressed.length,1)
      outcome=progressed[0]
      rounds++
      if(rounds===1||rounds===2){
        const saved=(await db.query("SELECT state FROM trevo_games WHERE chat_jid=$1 AND game_type='raid:10'",[chat])).rows[0].state.players[jids[0]]
        assert.equal(saved.pet.energy,0)
        assert.equal(saved.pet.turns,1)
        assert.equal(Number(saved.teamSynergy?.vitalPulse||0),rounds===1?.05:0)
      }
      if(outcome.victory||outcome.failed)break
    }
    assert.equal(outcome?.victory,true)
    assert.ok(rounds>1)
    assert.equal(outcome.rewards.length,4)
    assert.equal(outcome.rewards.reduce((sum,p)=>sum+p.damage,0),active.maxHp)
    assert.equal(outcome.rewards.reduce((sum,p)=>sum+p.cash,0),4*cfg.keyPrice+1440)
    const raidDailyCredit=async jid=>{
      const rows=(await db.query("SELECT amount,note FROM transactions WHERE to_jid=$1 AND type='daily_v2' AND note LIKE 'daily:%'",[jid])).rows
      assert.equal(rows.length,1,'a primeira atividade do dia deve pagar exatamente um diário')
      assert.ok([4500,5000,5500,6000,6500].includes(Number(rows[0].amount)),'diário fora da tabela V2')
      const claims=(await db.query("SELECT count(*)::int AS n FROM daily_reward_claims WHERE jid=$1 AND reward_type='daily'",[jid])).rows[0].n
      assert.equal(Number(claims),1,'resgate diário duplicado')
      return Number(rows[0].amount)
    }
    for(const reward of outcome.rewards){
      const wallet=(await db.query('SELECT cash FROM wallets WHERE jid=$1',[reward.jid])).rows[0]
      assert.equal(Number(wallet.cash),98000+reward.cash+await raidDailyCredit(reward.jid))
      assert.ok(reward.awardedExp>0)
      const qty=(await db.query("SELECT COUNT(*)::int AS n FROM transactions WHERE to_jid=$1 AND type='minigame' AND note='raid_10'",[reward.jid])).rows[0].n
      assert.equal(qty,1)
    }
    clock+=9000
    assert.equal((await raidRound(chat,10)).reason,'inactive')
    // V2 has no daily XP cap: concurrent credits must be counted without lost increments.
    const quotaKey='reboot_xp_daily:'+jids[0]
    const previousQuota=(await db.query('SELECT value FROM trevo_settings WHERE key=$1',[quotaKey])).rows[0].value
    const credits=await Promise.all(Array.from({length:3},()=>transaction(c=>grantExpInTransaction(c,jids[0],100000,{skipNightRate:true}))))
    const quota=(await db.query('SELECT value FROM trevo_settings WHERE key=$1',[quotaKey])).rows[0].value
    assert.deepEqual(credits.map(r=>Number(r.awardedGain)),[100000,100000,100000])
    assert.equal(Number(quota.used)-Number(previousQuota.used),300000)
    const cd=await Promise.all(Array.from({length:3},()=>transaction(c=>claimCooldown(c,'v2-ci:global:'+jids[0],1800))))
    assert.equal(cd.filter(x=>x.ok).length,1)
    // Active records from old seasons must not change V2 rewards or status.
    for(const key of ['double_reward_event','pet_care_event','lucky_box_event','owner_event_center:dinheiro','owner_event_center:pet']){
      await db.query("INSERT INTO trevo_settings(key,value) VALUES($1,$2::jsonb) ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value",
        [key,JSON.stringify({startsAt:clock-1000,endsAt:clock+3600000,multiplier:10,moneyMultiplier:10,xpMultiplier:10})])
    }
    assert.equal(await getDoubleEventMultiplier(db,'money'),1)
    assert.equal(await getDoubleEventMultiplier(db,'xp'),1)
    assert.equal(await getPetXpEventMultiplier(db),1)
    assert.equal(await getLuckyBoxMultiplier(db),1)
    assert.equal((await getDoubleRewardEvent()).active,false)
    assert.equal(await getOwnerEventMultiplier(db,'dinheiro'),1)
    assert.ok((await listOwnerEvents()).every(e=>!e.active&&!e.scheduled))
    await assert.rejects(startDoubleRewardEvent(),/indisponível/)
    await assert.rejects(setOwnerEvent('xp',{multiplier:10}),/Multiplicador permitido/)
    // Real PvP enforces bilateral rookie protection before charging cooldown.
    const novice='5511000000005@s.whatsapp.net'
    await ensureUser(novice,'Iniciante CI')
    await assert.rejects(battle(novice,jids[1]),/PROTEÇÃO DE INICIANTE/)
    await assert.rejects(battle(jids[1],novice),/PROTEÇÃO DE INICIANTE/)
    // A stale arena preview must fail closed, before cooldown or any settlement.
    const {getCombatProfile}=await import('../src/neon/db.js')
    const pair=[jids[1],jids[2]]
    const [attackerPreview,defenderPreview]=await Promise.all(pair.map(getCombatProfile))
    const preview={attackerHp:attackerPreview.effective_hp,attackerMaxHp:attackerPreview.effective_max_hp,defenderHp:defenderPreview.effective_hp,defenderMaxHp:defenderPreview.effective_max_hp}
    const snapshot=async()=>({
      stats:(await db.query('SELECT jid,hp,win,loss FROM stats WHERE jid=ANY($1::text[]) ORDER BY jid',[pair])).rows,
      wallets:(await db.query('SELECT jid,cash,bank FROM wallets WHERE jid=ANY($1::text[]) ORDER BY jid',[pair])).rows,
      cooldown:(await db.query('SELECT expires_at FROM cooldowns WHERE key=$1',['battle:'+pair[0]])).rows,
      rewards:(await db.query("SELECT count(*)::int AS n FROM transactions WHERE type='battle_reward'")).rows[0].n
    })
    const beforeStale=await snapshot()
    assert.deepEqual(await battle(pair[0],pair[1],{expectedHp:{...preview,defenderHp:preview.defenderHp===41?42:41}}),{ok:false,staleHp:true})
    assert.deepEqual(await snapshot(),beforeStale)
    assert.deepEqual(await battle(pair[0],pair[1],{expectedHp:{...preview,defenderHp:null},useLiveHp:true}),{ok:false,staleHp:true})
    assert.deepEqual(await snapshot(),beforeStale)
    const duel=await battle(pair[0],pair[1],{expectedHp:{...preview,defenderHp:preview.defenderHp===41?42:41},useLiveHp:true})
    assert.equal(duel.ok,true)
    assert.equal(duel.eventMultiplier,1)
    assert.ok(duel.reward>=600&&duel.reward<=1200)
    assert.equal((await battle(jids[1],jids[2])).ok,false)
    assert.equal((await battle(pair[0],pair[1],{expectedHp:preview,useLiveHp:true})).ok,false)
    {
    // Duas vitórias reais do mesmo jogador, defendendo e atacando, sem crédito ao perdedor.
    const missionWinner='5511000088121@s.whatsapp.net',missionLoser='5511000088122@s.whatsapp.net'
    for(const jid of [missionWinner,missionLoser]){
      await ensureUser(jid,'QA vitória diária')
      await db.query('UPDATE users SET level=100 WHERE jid=$1',[jid])
      await db.query('UPDATE stats SET hp=5000,max_hp=5000,atk=$2,def=$3,spd=$4,class_id=$5,class_applied=TRUE WHERE jid=$1',
        [jid,jid===missionWinner?2000:20,jid===missionWinner?1000:10,jid===missionWinner?200:10,'warrior'])
    }
    const battleEvents=async jid=>(await db.query("SELECT source_key,amount FROM daily_activity_events WHERE jid=$1 AND activity_type='battle' ORDER BY source_key",[jid])).rows
    const defend=await battle(missionLoser,missionWinner)
    assert.equal(defend.winner.jid,missionWinner)
    assert.equal(defend.mission,null,'não expor o daily privado do defensor ao atacante')
    assert.equal((await battleEvents(missionWinner)).length,1)
    assert.equal((await battleEvents(missionLoser)).length,0)
    assert.equal((await battle(missionLoser,missionWinner)).ok,false)
    assert.equal((await battleEvents(missionWinner)).length,1)
    await db.query('UPDATE stats SET hp=max_hp WHERE jid=ANY($1::text[])',[[missionWinner,missionLoser]])
    const attack=await battle(missionWinner,missionLoser)
    assert.equal(attack.winner.jid,missionWinner)
    const credits=await battleEvents(missionWinner)
    const receipts=(await db.query("SELECT id FROM transactions WHERE to_jid=$1 AND type='battle_reward' ORDER BY id",[missionWinner])).rows
    assert.deepEqual(credits.map(x=>x.source_key).sort(),receipts.map(x=>'pvp:'+x.id).sort())
    assert.equal(credits.length,2)
    assert.ok(credits.every(x=>Number(x.amount)===1))
    assert.equal((await battleEvents(missionLoser)).length,0)
    const dailyBoard=await (await import('../src/neon/daily-v2.js')).getDailyMissionsV2(missionWinner)
    const battleMission=dailyBoard.missions.find(x=>x.mission_type==='battle')
    if(battleMission)assert.equal(Number(battleMission.progress),Math.min(2,Number(battleMission.target)))
    }
    await db.query('UPDATE stats SET hp=100 WHERE jid=$1',[jids[3]])
    await db.query("INSERT INTO inventories(jid,item_id,quantity) VALUES($1,'pocao_m',1) ON CONFLICT(jid,item_id) DO UPDATE SET quantity=1",[jids[3]])
    const heal=await usePotion(jids[3],'pocao_m')
    assert.equal(heal.itemId,'pocao_m')
    assert.equal(Number((await db.query("SELECT quantity FROM inventories WHERE jid=$1 AND item_id='pocao_m'",[jids[3]])).rows[0].quantity),0)
    assert.ok(Number((await db.query('SELECT hp FROM stats WHERE jid=$1',[jids[3]])).rows[0].hp)>100)
    await db.query('UPDATE stats SET hp=max_hp WHERE jid=$1',[jids[3]])
    const dungeonResult=await dungeon(jids[3])
    assert.equal(dungeonResult.ok,true)
    assert.equal(dungeonResult.eventMultiplier,1)
    assert.equal((await dungeon(jids[3])).ok,false)
    // Current policy explicitly allows manual Raid70 solo; RaidLote70 stays blocked.
    const highChat='v2-ci-raid70@g.us',high=catalog.find(r=>Number(r.level)===70)
    await db.query('UPDATE wallets SET cash=100000 WHERE jid=$1',[jids[1]])
    await createRaid(highChat,jids[1],'Solo',70)
    assert.equal(Number((await db.query('SELECT quantity FROM inventories WHERE jid=$1 AND item_id=$2',[jids[1],high.keyId])).rows[0].quantity),1)
    const solo70=await startRaid(highChat,jids[1],70)
    assert.equal(solo70.status,'active')
    assert.equal(Object.keys(solo70.players).length,1)
    assert.equal(solo70.maxHp,high.hp)
    assert.equal(Number((await db.query('SELECT quantity FROM inventories WHERE jid=$1 AND item_id=$2',[jids[1],high.keyId])).rows[0].quantity),0)
    assert.throws(()=>assertRaid70V2Start({level:70,partySize:1,mode:'lote',enabled:true}),/exclusivamente manual/)
    const {withdrawRaid}=await import('../src/neon/games.js')
    assert.equal((await withdrawRaid(highChat,jids[1],70)).ended,true)
    // Live SQL lifecycle at FULL Raid70 HP, not a pre-damaged room.
    // Endgame fixture injects legitimate catalogue gear and documented
    // level-100 / awakening-V stats directly: acquisition is not tested.
    const highGroup='v2-ci-coop70@g.us',highJids=roles.map((_,n)=>'55110000000'+String(n+6).padStart(2,'0')+'@s.whatsapp.net')
    const gear=['foice_abismo','manto_abismo_eterno']
    const stock={elixir_supremo:60,pocao_pet_comum:30,pocao_pet_rara:30,pocao_pet_epica:30,pocao_pet_suprema:30,pocao_pet_full:10,energetico_pet:5}
    for(let n=0;n<highJids.length;n++){
      const jid=highJids[n],role=roles[n],cl=PLAYER_CLASSES[role]
      await ensureUser(jid,'Endgame '+role)
      await db.query('UPDATE users SET level=100,exp=0 WHERE jid=$1',[jid])
      await db.query('UPDATE wallets SET cash=100000 WHERE jid=$1',[jid])
      const max=100+99*8+cl.hp+215
      const gearHp=gear.reduce((sum,id)=>sum+equipmentStatsAtLevel(id,10,5).hp,0)
      await db.query('UPDATE stats SET hp=$2,max_hp=$3,atk=$4,def=$5,spd=$6,class_id=$7,class_applied=TRUE,weapon_id=$8,armor_id=$9 WHERE jid=$1',[jid,max+gearHp,max,10+99*2+cl.atk+43,5+99+cl.def+43,10+99+cl.spd,role,...gear])
      await db.query('INSERT INTO player_class_levels(jid,class_id,level,xp) VALUES($1,$2,100,0)',[jid,role])
      await db.query('INSERT INTO player_awakenings(jid,stage) VALUES($1,5)',[jid])
      for(const id of gear){
        await db.query('INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,1)',[jid,id])
        await db.query('INSERT INTO equipment_upgrades(jid,item_id,level) VALUES($1,$2,10)',[jid,id])
        await db.query('INSERT INTO equipment_star_forges(jid,item_id,stars,level) VALUES($1,$2,5,10)',[jid,id])
      }
      for(const [id,qty] of Object.entries(stock))await db.query('INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,$3)',[jid,id,qty])
      const sp='serafim_vida_abissal',xp=9900,energy=petMaxEnergy(100,sp),hp=petMaxHp(100,xp,sp)
      await db.query('INSERT INTO pets(jid,species,name,level,xp,hp,max_hp,energy) VALUES($1,$2,$2,100,$3,$4,$4,$5)',[jid,sp,xp,hp,energy])
      const petId=(await db.query('INSERT INTO pet_collection(jid,species,name,level,xp,hp,max_hp,energy,active) VALUES($1,$2,$2,100,$3,$4,$4,$5,TRUE) RETURNING id',[jid,sp,xp,hp,energy])).rows[0].id
      await db.query('INSERT INTO pet_team(jid,slot,pet_id) VALUES($1,1,$2)',[jid,petId])
    }
    let seed=721190
    Math.random=()=>{seed=(seed+0x6d2b79f5)>>>0;let y=Math.imul(seed^(seed>>>15),1|seed);y^=y+Math.imul(y^(y>>>7),61|y);return ((y^(y>>>14))>>>0)/4294967296}
    await createRaid(highGroup,highJids[0],'Paladino',70)
    await assert.rejects(joinRaid(highGroup,novice,'Iniciante',70),/nível 90/)
    for(const jid of highJids.slice(1))await joinRaid(highGroup,jid,'CI endgame',70)
    const highStart=await startRaid(highGroup,highJids[0],70)
    assert.equal(highStart.maxHp,2176000)
    assert.equal(highStart.durationMinutes,50)
    assert.equal(highStart.hp,highStart.maxHp)
    let highOutcome,highRounds=0
    for(let n=0;n<=375;n++){
      clock+=8000
      highOutcome=await raidRound(highGroup,70)
      if(highOutcome.victory||highOutcome.failed)break
      highRounds++
    }
    const highState=(await db.query("SELECT state FROM trevo_games WHERE chat_jid=$1 AND game_type='raid:70'",[highGroup])).rows[0].state
    const spentRows=(await db.query('SELECT jid,item_id,quantity FROM inventories WHERE jid=ANY($1::text[]) AND item_id=ANY($2::text[])',[highJids,Object.keys(stock)])).rows
    const consumableCost=spentRows.reduce((sum,row)=>sum+Math.max(0,stock[row.item_id]-Number(row.quantity))*V2_CONSUMABLE_PRICES[row.item_id],0)
    console.log('ALPHA_V2_RAID70_FULL',JSON.stringify({victory:!!highOutcome?.victory,reason:highOutcome?.reason,rounds:highState.round,hp:highState.hp,maxHp:highState.maxHp,consumableCost,damage:Object.values(highState.players).map(p=>({class:p.classId,damage:p.damage,healing:p.classHealing,petTurns:p.pet?.turns,protection:p.alliedProtection||0,curse:p.curseTeamDamage||0}))}))
    assert.equal(highOutcome?.victory,true,'Endgame fixture should win the full Raid70 within its duration')
    assert.ok(highState.round>1&&highState.round<=375)
    assert.equal(highOutcome.rewards.length,4)
    assert.equal(highOutcome.rewards.reduce((sum,r)=>sum+r.damage,0),highStart.maxHp)
    assert.equal(highOutcome.rewards.reduce((sum,r)=>sum+r.cash,0),264000)
    for(const reward of highOutcome.rewards){
      assert.ok(reward.damage>=highStart.maxHp*.05)
      assert.equal(Number((await db.query('SELECT cash FROM wallets WHERE jid=$1',[reward.jid])).rows[0].cash),40000+reward.cash+await raidDailyCredit(reward.jid))
      assert.equal(Number((await db.query("SELECT COUNT(*)::int AS n FROM transactions WHERE to_jid=$1 AND type='minigame' AND note='raid_70'",[reward.jid])).rows[0].n),1)
    }
    clock+=8000
    assert.equal((await raidRound(highGroup,70)).reason,'inactive')
    // Adversarial fixture: three entrants but one attack kills the full boss.
    // Deliberately impossible ATK tests settlement eligibility, not balance.
    const carry='v2-ci-carry70@g.us',carryJids=highJids.slice(0,3)
    for(const jid of carryJids){
      await db.query('UPDATE wallets SET cash=100000,bank=0 WHERE jid=$1',[jid])
      await db.query('UPDATE stats SET hp=max_hp,atk=$2 WHERE jid=$1',[jid,jid===carryJids[0]?2000000:1])
      await db.query('UPDATE inventories SET quantity=0 WHERE jid=$1 AND item_id=$2',[jid,high.keyId])
    }
    await createRaid(carry,carryJids[0],'Carrier',70)
    for(const jid of carryJids.slice(1))await joinRaid(carry,jid,'Carry fixture',70)
    await startRaid(carry,carryJids[0],70)
    clock+=8000
    const denied=await raidRound(carry,70)
    assert.equal(denied.reason,'insufficient_cooperation')
    for(const jid of carryJids){
      assert.equal(Number((await db.query('SELECT cash FROM wallets WHERE jid=$1',[jid])).rows[0].cash),40000)
      assert.equal(Number((await db.query("SELECT COUNT(*)::int AS n FROM transactions WHERE to_jid=$1 AND type='minigame' AND note='raid_70'",[jid])).rows[0].n),1)
    }
    console.log('ALPHA_V2_RAID70_COOP_OK',JSON.stringify({rounds:highState.round,cash:264000,netBeforeConsumables:24000,consumableCost,netAfterConsumables:24000-consumableCost,carryDenied:true}))
    // Invoke the real Web HTTP handler with in-process requests, no listener,
    // no real WhatsApp connection, no external HTTP or credentials.
    const {handleWebApi,createWebLinkCode}=await import('../src/neon/web-api.js')
    const {webTokenHash}=await import('../src/neon/web-password-auth.js')
    async function request(method,path,body,token,origin){
      const req=Readable.from(body===undefined?[]:[Buffer.from(JSON.stringify(body))])
      Object.assign(req,{method,url:path,headers:{...(token?{authorization:'Bearer '+token}:{}),...(origin?{origin}:{})},socket:{remoteAddress:'127.0.0.1'}})
      let status,raw='',headers={}
      const res={setHeader(k,v){headers[k.toLowerCase()]=v},writeHead(n,h={}){status=n;headers={...headers,...h}},end(v){raw=v===undefined?'':String(v)}}
      assert.equal(await handleWebApi(req,res),true)
      return {status,headers,body:raw?JSON.parse(raw):null}
    }
    const root='/api/v1',passwordA='CITest-Alpha-A-2026!',passwordB='CITest-Alpha-B-2026!',passwordNew='CITest-Alpha-New-2026!'
    const phoneA=jids[0].split('@')[0],phoneB=jids[1].split('@')[0]
    await db.query('UPDATE wallets SET cash=5000,bank=0 WHERE jid=ANY($1::text[])',[jids.slice(0,2)])
    assert.equal((await request('GET',root+'/health')).status,200)
    const catalogResponse=await request('GET',root+'/catalog')
    assert.equal(catalogResponse.status,200)
    assert.deepEqual(catalogResponse.body.data.classes.map(c=>c.id).sort(),[...SELECTABLE_PLAYER_CLASS_IDS].sort())
    assert.ok(!catalogResponse.body.data.raids.some(r=>Number(r.level)===75))
    assert.equal((await request('GET',root+'/me/event-center')).status,401)
    const codeA=await createWebLinkCode(jids[0]),codeB=await createWebLinkCode(jids[1])
    assert.equal((await request('POST',root+'/auth/exchange',{code:codeA.code})).status,410)
    const statusA=await request('POST',root+'/auth/code/status',{code:codeA.code})
    assert.equal(statusA.body.mode,'register')
    // An adversarial body cannot bind someone else's identity.
    const registeredA=await request('POST',root+'/auth/register',{code:codeA.code,password:passwordA,phone:phoneB,jid:jids[1]})
    assert.equal(registeredA.status,200)
    assert.equal(registeredA.body.phone,phoneA)
    assert.equal((await request('POST',root+'/auth/register',{code:codeA.code,password:passwordA})).status,400)
    assert.equal((await request('POST',root+'/auth/register',{code:codeB.code,password:passwordB})).status,200)
    assert.equal((await request('POST',root+'/auth/login',{phone:phoneB,password:passwordA})).status,400)
    const rateScopes=phone=>[webTokenHash('web-auth-v1:phone:'+phone),webTokenHash('web-auth-v1:phone:'+phone+':127.0.0.1')]
    const countRateScopes=async phone=>Number((await db.query('SELECT count(*) AS n FROM web_auth_rate_limits WHERE scope_hash=ANY($1::text[])',[rateScopes(phone)])).rows[0].n)
    assert.equal(await countRateScopes(phoneB),2)
    assert.equal((await request('POST',root+'/auth/login',{phone:phoneA,password:passwordB})).status,400)
    assert.equal(await countRateScopes(phoneA),2)
    const login=await request('POST',root+'/auth/login',{phone:phoneA,password:passwordA,jid:jids[1]})
    assert.equal(login.status,200)
    assert.equal(await countRateScopes(phoneA),0)
    assert.equal(await countRateScopes(phoneB),2)
    const token=login.body.token
    const session=(await db.query('SELECT jid,auth_method FROM web_sessions WHERE token_hash=$1',[webTokenHash(token)])).rows[0]
    assert.equal(session.jid,jids[0])
    assert.equal(session.auth_method,'password')
    const {initProgression}=await import('../src/neon/progression.js')
    const {initLoans}=await import('../src/neon/loans.js')
    await initProgression()
    await initLoans()
    // The actual Web endpoint uses the same stale-HP guard and roster HP scale.
    await db.query('UPDATE web_sessions SET chat_jid=$1 WHERE token_hash=$2',[chat,webTokenHash(token)])
    await db.query("INSERT INTO group_activity(chat_jid,jid,day,messages,commands) VALUES($1,$2,CURRENT_DATE,1,1) ON CONFLICT DO NOTHING",[chat,jids[1]])
    // Raid fixtures can rename the player between the earlier PvP and this API test.
    await db.query('UPDATE users SET push_name=$2 WHERE jid=$1',[jids[1],'CI duel preview target'])
    const freshOpponent=await getCombatProfile(jids[1])
    const linked=await request('GET',root+'/me/bootstrap',undefined,token)
    assert.equal(linked.status,200)
    // Exercise the actual WhatsApp command handler (no live socket), with the
    // same synthetic account and authenticated Web bootstrap.
    const {handlePlayableHeroCommand}=await import('../src/neon/playable-heroes.js')
    const {formatClassSkillGuide}=await import('../src/neon/class-skill-guide.js')
    const webGuide=linked.body.data.classSkillGuide
    assert.ok(webGuide&&webGuide.classId===linked.body.data.profile.class_id)
    const expectedGuide=formatClassSkillGuide(webGuide)
    for(const cmd of ['habilidades','habilidade','skills']){
      const replies=[]
      assert.equal(await handlePlayableHeroCommand({cmd,sender:jids[0],reply:async value=>{replies.push(value)}}),true)
      assert.deepEqual(replies,[expectedGuide])
    }
    console.log('ALPHA_V2_WA_WEB_SKILLS_HANDLER_OK',JSON.stringify({aliases:3,authenticatedWeb:true,realDatabase:true,liveSocket:false}))
    const opponent=linked.body.data.group.roster.find(r=>r.push_name===freshOpponent.push_name)
    assert.ok(opponent,'Synthetic opponent must appear in the linked roster')
    assert.equal(opponent.effective_hp,freshOpponent.effective_hp)
    assert.equal(opponent.effective_max_hp,freshOpponent.effective_max_hp)
    const freshMe=linked.body.data.combatProfile
    const staleWeb=await request('POST',root+'/action/battle',{targetJid:opponent.jid,expectedHp:{attackerHp:freshMe.effective_hp,attackerMaxHp:freshMe.effective_max_hp,defenderHp:freshOpponent.effective_hp===41?42:41,defenderMaxHp:freshOpponent.effective_max_hp}},token)
    assert.equal(staleWeb.status,200)
    assert.equal(staleWeb.body.result.staleHp,true)
    assert.equal((await db.query('SELECT 1 FROM cooldowns WHERE key=$1',['battle:'+jids[0]])).rowCount,0)
    await db.query('UPDATE web_sessions SET chat_jid=NULL WHERE token_hash=$1',[webTokenHash(token)])
    assert.equal((await request('GET',root+'/me/event-center',undefined,token)).status,200)
    // Legacy tokens must no longer grant access even with a password account.
    const legacy='ci-legacy-token-only'
    await db.query("INSERT INTO web_sessions(token_hash,jid,expires_at,created_at,last_seen_at,auth_method) VALUES($1,$2,$3,$4,$4,'legacy')",[webTokenHash(legacy),jids[0],clock+60000,clock])
    assert.equal((await request('GET',root+'/me/event-center',undefined,legacy)).status,401)
    const deposited=await request('POST',root+'/action/deposit',{amount:1000,jid:jids[1],phone:phoneB},token)
    assert.equal(deposited.status,200)
    const wallets=(await db.query('SELECT jid,cash,bank FROM wallets WHERE jid=ANY($1::text[]) ORDER BY jid',[jids.slice(0,2)])).rows
    assert.deepEqual(wallets.map(w=>[Number(w.cash),Number(w.bank)]),[[4000,1000],[5000,0]])
    const hiddenPet=(await db.query('SELECT id FROM pet_collection WHERE jid=$1 LIMIT 1',[highJids[0]])).rows[0].id
    assert.equal((await request('GET',root+'/me/pet-team-preview?ids='+hiddenPet,undefined,token)).status,400)
    assert.notEqual((await request('POST',root+'/action/hero.select',{heroId:'pecado_ban'},token)).status,200)
    assert.notEqual((await request('POST',root+'/action/raid.create',{level:75},token)).status,200)
    const recover=await createWebLinkCode(jids[0])
    assert.equal((await request('POST',root+'/auth/code/status',{code:recover.code})).body.mode,'recover')
    const recovered=await request('POST',root+'/auth/recover',{code:recover.code,password:passwordNew})
    assert.equal(recovered.status,200)
    assert.equal((await request('GET',root+'/me/event-center',undefined,token)).status,401)
    assert.equal((await request('POST',root+'/auth/login',{phone:phoneA,password:passwordA})).status,400)
    const fresh=await request('POST',root+'/auth/login',{phone:phoneA,password:passwordNew})
    assert.equal(fresh.status,200)
    assert.equal((await request('POST',root+'/auth/logout',{},fresh.body.token)).status,200)
    assert.equal((await request('GET',root+'/me/event-center',undefined,fresh.body.token)).status,401)
    // No secret, token, phone or password is included in the marker.
    console.log('ALPHA_V2_WEB_HTTP_OK',JSON.stringify({passwordRequired:true,codeSingleUse:true,sessionIsolation:true,legacyTokenDenied:true,foreignPetDenied:true,recoveryRevokes:true,logoutRevokes:true,catalogClasses:SELECTABLE_PLAYER_CLASS_IDS.length}))
    if(process.env.ALPHA_V2_BROWSER_CI==='1'){
      const {initProgression}=await import('../src/neon/progression.js')
      const {initLoans}=await import('../src/neon/loans.js')
      await initProgression()
      await initLoans()
      const {validateDailyV2Formulas,runDailyV2SmokeTest,getDailyMissionsV2}=await import('../src/neon/daily-v2.js')
      assert.equal(validateDailyV2Formulas().mode,'classes_only')
      assert.equal((await runDailyV2SmokeTest()).status,'pass')
      assert.equal((await getDailyMissionsV2(jids[0])).missions.length,6)
      // Earlier raid joins intentionally update display names. Set explicit fixture names.
      await db.query('UPDATE users SET push_name=$2 WHERE jid=$1',[jids[0],'CI paladin'])
      await db.query('UPDATE users SET push_name=$2 WHERE jid=$1',[jids[1],'CI samurai'])
      // Real Chromium + actual static frontend + actual API and disposable DB.
      const {chromium}=await import('playwright')
      const {createServer}=await import('node:http')
      const {readFile}=await import('node:fs/promises')
      const {resolve,extname,sep}=await import('node:path')
      const {fileURLToPath}=await import('node:url')
      const webRoot=fileURLToPath(new URL('../web/',import.meta.url))
      const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml'}
      const failures=[]
      const server=createServer(async(req,res)=>{
        try{
          if(await handleWebApi(req,res))return
          const path=new URL(req.url,'http://localhost').pathname
          const file=resolve(webRoot,path==='/'||path==='/rpg'?'index.html':'.'+decodeURIComponent(path))
          if(!file.startsWith(resolve(webRoot)+sep)){res.writeHead(403);res.end();return}
          const data=await readFile(file)
          res.writeHead(200,{'content-type':types[extname(file)]||'application/octet-stream','cache-control':'no-store'})
          res.end(data)
        }catch(error){
          const missing=error.code==='ENOENT'
          if(!missing)failures.push(String(error.message))
          if(!res.headersSent)res.writeHead(missing?404:500)
          res.end()
        }
      })
      let browser
      try{
        await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok)})
        const origin='http://127.0.0.1:'+server.address().port
        browser=await chromium.launch({headless:true})
        const context=await browser.newContext({viewport:{width:1280,height:800},serviceWorkers:'block'})
        await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort())
        const page=await context.newPage()
        const jsErrors=[]
        page.on('pageerror',err=>jsErrors.push(err.message))
        await page.goto(origin+'/rpg')
        await page.locator('#passwordLoginForm').waitFor({state:'visible'})
        assert.equal(await page.locator('#app').isVisible(),false)
        await page.locator('#loginPhone').fill(phoneA)
        await page.locator('#loginPassword').fill(passwordNew)
        await page.locator('#passwordLoginForm button[type=submit]').click()
        await page.locator('#app').waitFor({state:'visible',timeout:15000})
        await page.locator('#miniProfile').getByText('CI paladin',{exact:true}).waitFor({timeout:15000})
        await page.locator('#nav [data-page=character]').click()
        await page.getByRole('heading',{name:'Seu personagem'}).waitFor()
        const classes=await page.locator('#content [data-character-select]').evaluateAll(buttons=>buttons.map(x=>x.dataset.characterSelect).sort())
        assert.deepEqual(classes,[...SELECTABLE_PLAYER_CLASS_IDS].sort())
        assert.equal(await page.locator('#content .collab-hero-card').count(),0)
        // No group linked means no group raid buttons.
        await page.locator('#nav [data-page=raids]').click()
        await page.getByText('Esta sessão foi vinculada no privado.',{exact:false}).waitFor()
        // New code for B must clear A from the same browser before any password.
        const switchCode=await createWebLinkCode(jids[1])
        await page.evaluate(code=>{location.hash='code='+code},switchCode.code)
        await page.locator('#recoverForm').waitFor({state:'visible'})
        assert.equal(await page.locator('#app').isVisible(),false)
        assert.equal(await page.evaluate(()=>localStorage.getItem('alphaWebTokenV1')),null)
        await page.reload()
        await page.locator('#recoverForm').waitFor({state:'visible'})
        assert.equal(await page.locator('#app').isVisible(),false)
        await page.locator('#backToPasswordBtn').click()
        await page.locator('#loginPhone').fill(phoneB)
        await page.locator('#loginPassword').fill(passwordB)
        await page.locator('#passwordLoginForm button[type=submit]').click()
        await page.locator('#miniProfile').getByText('CI samurai',{exact:true}).waitFor({timeout:15000})
        await page.setViewportSize({width:390,height:844})
        await page.locator('#menuBtn').click()
        await page.locator('#nav [data-page=character]').click()
        await page.getByRole('heading',{name:'Seu personagem'}).waitFor()
        assert.equal(await page.locator('#sidebar').evaluate(el=>el.classList.contains('open')),false)
        assert.equal(await page.locator('#content [data-character-select]').count(),SELECTABLE_PLAYER_CLASS_IDS.length)
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'mobile horizontal overflow')
        await page.locator('#menuBtn').click()
        await page.locator('#logoutBtn').click()
        await page.locator('#loginOverlay').waitFor({state:'visible'})
        assert.equal(await page.locator('#app').isVisible(),false)
        assert.equal(await page.evaluate(()=>localStorage.getItem('alphaWebTokenV1')),null)
        assert.deepEqual(jsErrors,[])
        assert.deepEqual(failures,[])
        console.log('ALPHA_V2_CHROMIUM_OK',JSON.stringify({desktop:true,mobile390:true,catalogClasses:SELECTABLE_PLAYER_CLASS_IDS.length,oldAccountClearedOnCode:true,reloadRequiresPassword:true,accountSwitch:true,logout:true}))
        await context.close()
        // A separate browser context allows the real service worker to install.
        // Seed a deliberately obsolete cache before loading the current shell.
        const pwa=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'allow'})
        await pwa.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort())
        const installed=await pwa.newPage()
        await installed.goto(origin+'/version.json')
        await installed.evaluate(async()=>{
          const old=await caches.open('alpha-rpg-pwa-20261116-no-npcs-v1')
          await old.put('/app.js',new Response('obsolete-test-placeholder',{headers:{'content-type':'text/javascript'}}))
        })
        await installed.goto(origin+'/rpg')
        await installed.waitForFunction(()=>Boolean(navigator.serviceWorker.controller),{},{timeout:20000})
        const assetVersion=JSON.parse(await readFile(resolve(webRoot,'version.json'),'utf8')).assetVersion
        assert.match(assetVersion,/^alpha-web-reboot-/)
        const expectedCache=assetVersion.replace('alpha-web-reboot-','alpha-rpg-pwa-')
        const cacheInfo=await installed.evaluate(async({expectedCache,assetVersion})=>{
          const names=await caches.keys()
          if(!names.includes(expectedCache))return {names,entries:[],current:false}
          const active=await caches.open(expectedCache)
          const entries=(await active.keys()).map(req=>new URL(req.url).pathname)
          const response=await active.match('/app.js')
          const js=response?await response.text():''
          return {names,entries,current:js.includes(assetVersion)&&js.includes("window.addEventListener('hashchange'")}
        },{expectedCache,assetVersion})
        assert.ok(!cacheInfo.names.includes('alpha-rpg-pwa-20261116-no-npcs-v1'))
        assert.ok(cacheInfo.names.includes(expectedCache))
        assert.ok(cacheInfo.current)
        for(const path of ['/rpg','/app.js','/styles.css','/manifest.webmanifest','/racing-ui.js','/clan-siege-ui.js'])assert.ok(cacheInfo.entries.includes(path),'missing PWA shell '+path)
        await installed.reload()
        await installed.locator('#loginPhone').fill(phoneB)
        await installed.locator('#loginPassword').fill(passwordB)
        await installed.locator('#passwordLoginForm button[type=submit]').click()
        await installed.locator('#miniProfile').getByText('CI samurai',{exact:true}).waitFor({timeout:15000})
        assert.deepEqual(await installed.evaluate(async()=>{
          const matches=[]
          for(const name of await caches.keys()){
            for(const entry of await (await caches.open(name)).keys())if(new URL(entry.url).pathname.startsWith('/api/'))matches.push('API')
          }
          return matches
        }),[],'Authenticated API must never be cached by PWA')
        await pwa.setOffline(true)
        const apiOffline=await installed.evaluate(async()=>{
          try{await fetch('/api/v1/me/bootstrap',{headers:{authorization:'Bearer '+localStorage.getItem('alphaWebTokenV1')}});return false}catch{return true}
        })
        assert.equal(apiOffline,true,'Service worker must not serve authenticated profile while offline')
        await pwa.setOffline(false)
        await installed.locator('#menuBtn').click()
        await installed.locator('#logoutBtn').click()
        await installed.locator('#loginOverlay').waitFor({state:'visible'})
        assert.equal(await installed.evaluate(()=>localStorage.getItem('alphaWebTokenV1')),null)
        await installed.reload()
        await installed.locator('#passwordLoginForm').waitFor({state:'visible'})
        assert.equal(await installed.locator('#app').isVisible(),false)
        await pwa.close()
        console.log('ALPHA_V2_PWA_OK',JSON.stringify({workerActivated:true,oldCachePurged:true,currentAssets:true,apiNotCached:true,offlineApiDenied:true,logoutPersists:true}))
      }finally{
        if(browser)await browser.close()
        await new Promise(ok=>server.close(ok))
      }
    }
    {
      const {claimLevelRewards}=await import('../src/neon/db.js')
      const {startQuiz,answerQuiz}=await import('../src/neon/games.js')
      await db.query("CREATE TABLE IF NOT EXISTS alpha_temp_recovery_manifest(id text PRIMARY KEY, canonical_project_id text NOT NULL, canonical_branch_id text NOT NULL, started_at timestamptz NOT NULL DEFAULT now(), state text NOT NULL, notes text NOT NULL)")
      await db.query("INSERT INTO alpha_temp_recovery_manifest(id,canonical_project_id,canonical_branch_id,state,notes) VALUES('alpha-whatsapp-temporary-2026-10-19','ci','ci','TEMPORARY_ACTIVE','synthetic') ON CONFLICT(id) DO UPDATE SET state=EXCLUDED.state")
      const fresh='5511000000020@s.whatsapp.net'
      await ensureUser(fresh,'CI New Season')
      await db.query('UPDATE users SET level=5,exp=0 WHERE jid=$1',[fresh])
      const claims=await Promise.all([claimLevelRewards(fresh),claimLevelRewards(fresh)])
      assert.equal(claims.flatMap(x=>x.claimed).length,1)
      assert.equal(claims.flatMap(x=>x.claimed)[0].cash,1000)
      assert.equal(Number((await db.query('SELECT cash FROM wallets WHERE jid=$1',[fresh])).rows[0].cash),1000)
      assert.equal(Number((await db.query("SELECT quantity FROM inventories WHERE jid=$1 AND item_id='pocao_m'",[fresh])).rows[0].quantity),2)
      assert.equal(Number((await db.query('SELECT count(*) FROM level_reward_audit WHERE jid=$1',[fresh])).rows[0].count),1)
      await db.query('DELETE FROM level_reward_claims WHERE jid=$1 AND milestone=5',[fresh])
      await assert.rejects(claimLevelRewards(fresh),/resgate anterior desapareceu/)
      assert.equal(Number((await db.query('SELECT cash FROM wallets WHERE jid=$1',[fresh])).rows[0].cash),1000)
      const quizUser='5511000000021@s.whatsapp.net',otherQuizUser='5511000000022@s.whatsapp.net'
      await ensureUser(quizUser,'CI Quiz')
      await ensureUser(otherQuizUser,'CI Other Quiz')
      const quizRooms=Array.from({length:11},(_,n)=>'v2-ci-quiz-'+n+'@g.us')
      const quizStarts=await Promise.allSettled(quizRooms.map(room=>startQuiz(room,quizUser)))
      assert.equal(quizStarts.filter(x=>x.status==='fulfilled').length,10)
      assert.equal(quizStarts.filter(x=>x.status==='rejected'&&/Limite de 10 perguntas/.test(String(x.reason))).length,1)
      const quizIndex=quizStarts.findIndex(x=>x.status==='fulfilled')
      const quiz=quizStarts[quizIndex].value
      assert.equal((await startQuiz(quizRooms[quizIndex],quizUser)).already,true)
      assert.equal((await answerQuiz(quizRooms[quizIndex],quizUser,quiz.c)).correct,true)
      await assert.rejects(startQuiz('v2-ci-quiz-blocked@g.us',quizUser),/Limite de 10 perguntas/)
      const otherQuiz=await startQuiz('v2-ci-quiz-other@g.us',otherQuizUser)
      await assert.rejects(answerQuiz('v2-ci-quiz-other@g.us',quizUser,otherQuiz.c),/Limite de 10 perguntas/)
      assert.equal((await answerQuiz('v2-ci-quiz-other@g.us',otherQuizUser,otherQuiz.c)).correct,true)
      const beforeQuizClock=clock
      clock+=3600001
      assert.ok((await startQuiz('v2-ci-quiz-next-hour@g.us',quizUser)).q)
      clock=beforeQuizClock
      console.log('ALPHA_V2_LEVEL_QUIZ_OK',JSON.stringify({legacyMarkerIgnored:true,rewardPaidOnce:true,auditStillBlocks:true,quizConcurrentCap:10,rollingHour:true,crossChat:true}))
    }
    // Weekly Siege V6: settle an expired match after an overnight restart.
    // Synthetic 3+5 roster, two actions per participant required, fixed prizes.
    {
      const {ensureClanSiegeSchema,settleClanSiege}=await import('../src/neon/clan-siege.js')
      const {siegeV6ActivePlayers}=await import('../src/neon/clan-siege-v6-roster.js')
      const priorClock=clock
      const priorEnabled=process.env.ALPHA_CLAN_SIEGE_ENABLED
      const priorGroup=process.env.ALPHA_CLAN_SIEGE_GROUP_JID
      const siegeChat='5511999999000@g.us'
      const siegeJids=Array.from({length:8},(_,n)=>'55119999990'+String(n+1).padStart(2,'0')+'@s.whatsapp.net')
      try{
        await ensureClanSiegeSchema()
        process.env.ALPHA_CLAN_SIEGE_ENABLED='1'
        process.env.ALPHA_CLAN_SIEGE_GROUP_JID=siegeChat
        clock=Date.parse('2026-11-29T02:00:00-03:00')
        const created=Date.parse('2026-11-28T21:30:00-03:00')
        for(const jid of siegeJids)await ensureUser(jid,'CI siege')
        const blue=(await db.query("INSERT INTO clans(name,owner_jid) VALUES('CI Siege Blue',$1) RETURNING id",[siegeJids[0]])).rows[0].id
        const red=(await db.query("INSERT INTO clans(name,owner_jid) VALUES('CI Siege Red',$1) RETURNING id",[siegeJids[3]])).rows[0].id
        const matchId=(await db.query("INSERT INTO alpha_siege_matches(chat_jid,blue_clan_id,red_clan_id,created_by,status,rules_version,round,round_ends_at,blue_hp,red_hp,created_at,updated_at) VALUES($1,$2,$3,'system:siege-daily-20h','active',6,6,$4,1800,1200,$5,$5) RETURNING id",[siegeChat,blue,red,created+30*60000,created])).rows[0].id
        const absent=siegeJids[7]
        for(const [team,roster] of [[blue,siegeJids.slice(0,3)],[red,siegeJids.slice(3)]]){
          for(const jid of roster)await db.query('INSERT INTO alpha_siege_roster(match_id,jid,clan_id) VALUES($1,$2,$3)',[matchId,jid,team])
          for(let round=1;round<=5;round++)for(const jid of siegeV6ActivePlayers(roster,round)){
            if(jid===absent)continue
            await db.query("INSERT INTO alpha_siege_moves(match_id,round,jid,clan_id,action,target,submitted_at) VALUES($1,$2,$3,$4,'defend','castle',$5)",[matchId,round,jid,team,created+round*60000])
          }
        }
        const readXp=async()=> (await db.query("SELECT u.jid,u.level,u.exp,COALESCE((SELECT (value->>'used')::bigint FROM trevo_settings WHERE key='reboot_xp_daily:'||u.jid),0) AS used FROM users u WHERE jid=ANY($1::text[]) ORDER BY jid",[siegeJids])).rows
        assert.equal(await settleClanSiege(siegeChat),1)
        const match=(await db.query('SELECT status,winner_clan_id FROM alpha_siege_matches WHERE id=$1',[matchId])).rows[0]
        assert.equal(match.status,'completed')
        assert.equal(String(match.winner_clan_id),String(blue))
        const rewards=(await db.query('SELECT jid,xp FROM alpha_siege_weekly_xp WHERE match_id=$1 ORDER BY jid',[matchId])).rows
        assert.equal(rewards.length,7)
        const after=await readXp()
        for(const row of after){
          const expected=row.jid===absent?0:siegeJids.slice(0,3).includes(row.jid)?150000:70000
          assert.equal(Number(row.used),expected,'actual XP must match fixed prize even after midnight')
          assert.equal(Number(rewards.find(x=>x.jid===row.jid)?.xp||0),expected)
        }
        assert.equal(await settleClanSiege(siegeChat),0)
        assert.deepEqual(await readXp(),after,'settlement must not pay twice')
        assert.equal(Number((await db.query('SELECT count(*) FROM alpha_siege_weekly_xp WHERE match_id=$1',[matchId])).rows[0].count),7)
        console.log('ALPHA_V2_SIEGE_SETTLEMENT_OK',JSON.stringify({roster:'3+5',paid:7,excludedInactive:1,overnight:true,idempotent:true}))
      }finally{
        clock=priorClock
        if(priorEnabled===undefined)delete process.env.ALPHA_CLAN_SIEGE_ENABLED;else process.env.ALPHA_CLAN_SIEGE_ENABLED=priorEnabled
        if(priorGroup===undefined)delete process.env.ALPHA_CLAN_SIEGE_GROUP_JID;else process.env.ALPHA_CLAN_SIEGE_GROUP_JID=priorGroup
      }
    }
    // Real V2 event: schedule via same service as admin panel, credit manual
    // pet action, enforce per-account budget concurrently, stop and never
    // reactivate legacy multipliers or include a new player in old edition.
    {
      const {getOwnerEvent,stopOwnerEvent,parseOwnerEventBrazilDate}=await import('../src/neon/owner-event-center.js')
      const {applyV2PetXpEvent,V2_PET_EVENT_BUDGET_PREFIX}=await import('../src/neon/reboot-pet-xp-event.js')
      const {petAction}=await import('../src/neon/db.js')
      const priorClock=clock
      try{
        clock=Date.parse('2026-11-26T18:31:00-03:00')
        const startsAt=parseOwnerEventBrazilDate('26/11','21:00')
        const event=await setOwnerEvent('pet',{minutes:20,multiplier:2,startsAt,owner:jids[0]})
        assert.equal(event.scheduled,true)
        assert.equal(event.budgetPerPlayer,1000)
        assert.equal(event.budgetTotal,event.eligiblePlayers*1000)
        assert.equal(await applyV2PetXpEvent(db,jids[0],100,0),100)
        await assert.rejects(setOwnerEvent('pet',{minutes:20,multiplier:2,startsAt}),/Já existe/)
        clock=startsAt+1000
        assert.equal((await getOwnerEvent('pet')).active,true)
        assert.equal(await getPetXpEventMultiplier(db),1,'legacy multiplier stays isolated')
        assert.equal(await getOwnerEventMultiplier(db,'pet'),1)
        const budget=async jid=>Number((await db.query('SELECT value FROM trevo_settings WHERE key=$1',[V2_PET_EVENT_BUDGET_PREFIX+jid])).rows[0]?.value.remaining)
        assert.equal(await budget(jids[0]),1000)
        await db.query('UPDATE pets SET xp=0,level=1,hp=100,max_hp=100,energy=100,last_action=0 WHERE jid=$1',[jids[0]])
        await db.query('UPDATE pet_collection SET xp=0,level=1,hp=100,max_hp=100,energy=100,last_action=0 WHERE jid=$1 AND active=TRUE',[jids[0]])
        const action=await petAction(jids[0],'treinar')
        assert.equal(Number(action.xp),30,'manual training base 15 plus 15 event XP')
        assert.equal(await budget(jids[0]),985)
        const concurrent=await Promise.all([applyV2PetXpEvent(db,jids[0],700,0),applyV2PetXpEvent(db,jids[0],700,0)])
        assert.equal(concurrent.reduce((s,n)=>s+n-700,0),985)
        assert.equal(await budget(jids[0]),0)
        assert.equal(await applyV2PetXpEvent(db,jids[0],100,0),100)
        assert.equal(await applyV2PetXpEvent(db,jids[1],100,9850),100,'no bonus wasted above max level')
        assert.equal(await budget(jids[1]),1000)
        assert.equal(await applyV2PetXpEvent(db,jids[1],100,9750),150)
        assert.equal(await budget(jids[1]),950)
        assert.equal((await stopOwnerEvent('pet')).stopped,true)
        assert.equal(await applyV2PetXpEvent(db,jids[1],100,0),100)
        assert.equal(await budget(jids[1]),950)
        console.log('ALPHA_V2_PET_EVENT_OK',JSON.stringify({scheduled:true,manualTraining:true,concurrency:true,capped:true,cancelled:true,legacyIsolated:true}))
      }finally{clock=priorClock}
    }
    // All eight admin categories use the same isolated scheduling and cancellation path.
    {
      const {getOwnerEvent,stopOwnerEvent,parseOwnerEventBrazilDate,ownerEventAvailable}=await import('../src/neon/owner-event-center.js')
      const {applyV2OwnerEvent,V2_OWNER_EVENT_POLICIES}=await import('../src/neon/reboot-pet-xp-event.js')
      const priorClock=clock
      try{
        clock=Date.parse('2026-11-27T18:31:00-03:00')
        const startsAt=parseOwnerEventBrazilDate('27/11','21:00')
        for(const type of Object.keys(V2_OWNER_EVENT_POLICIES)){
          assert.equal(ownerEventAvailable(type),true)
          const event=await setOwnerEvent(type,{minutes:20,multiplier:2,startsAt,owner:jids[0]})
          assert.equal(event.scheduled,true)
          assert.equal(event.budgetPerPlayer,V2_OWNER_EVENT_POLICIES[type].budget)
          assert.equal((await getOwnerEvent(type)).startsAt,startsAt)
        }
        assert.equal((await listOwnerEvents()).filter(e=>e.scheduled).length,8)
        const credit=(types,base,options={})=>transaction(c=>applyV2OwnerEvent(c,jids[0],types,base,options))
        assert.equal(await credit(['xp','raid'],100),100)
        clock=startsAt+1000
        assert.equal((await listOwnerEvents()).filter(e=>e.active).length,8)
        // Overlapping categories choose one allowance, never multiply twice.
        assert.equal(await credit(['xp','raid'],100),200)
        assert.equal(await credit(['dinheiro','corre'],500),1000)
        assert.equal(await credit(['pet','raid'],50,{pet:true,limit:20}),70)
        assert.equal(await credit(['fragmentos'],30),60)
        assert.equal(await credit(['fragmentos'],30),50)
        assert.equal(await credit(['fragmentos'],30),30)
        for(let n=0;n<10;n++)assert.equal(await credit(['drop'],1,{roll:true}),2)
        assert.equal(await credit(['drop'],1,{roll:true}),1)
        for(let n=0;n<20;n++)assert.equal(await credit(['sorte'],1,{roll:true}),2)
        assert.equal(await credit(['sorte'],1,{roll:true}),1)
        for(const type of Object.keys(V2_OWNER_EVENT_POLICIES))assert.equal((await stopOwnerEvent(type)).stopped,true)
        assert.equal((await listOwnerEvents()).filter(e=>e.active||e.scheduled).length,0)
        assert.equal(await credit(['xp','raid'],100),100)
        assert.equal(await credit(['dinheiro','corre'],500),500)
        console.log('ALPHA_V2_OWNER_ALL_EVENTS_OK',JSON.stringify({scheduled:8,active:8,noStacking:true,budgeted:true,cancelled:8}))
      }finally{clock=priorClock}
    }
    if(process.env.ALPHA_V2_TEN_CLASS_QA==='candidate-d'){
      // Same real item IDs, levels, stars, potion stock and stage for all classes.
      // No external accounts, no pets, no production data. Preserve all real payout policies.
      const {setPlayerClass}=await import('../src/neon/db.js')
      const reports=[],loteReports=[]
      const {startTimedRaidLoteSession,reserveNextRaidLoteAttempt,settleRaidLoteAttempt,cancelRaidLote}=await import('../src/neon/raid-lote-store.js')
      const {raidLoteQuote,raidLoteCashPayout,raidLoteRelativePolicy,raidLoteRelativeCash,raidLoteReward,raidLoteRelativeXp}=await import('../src/neon/raid-lote-policy.js')
      let seed=1873911
      Math.random=()=>{seed=(seed+0x6d2b79f5)>>>0;let y=Math.imul(seed^(seed>>>15),1|seed);y^=y+Math.imul(y^(y>>>7),61|y);return ((y^(y>>>14))>>>0)/4294967296}
      for(const [index,id] of SELECTABLE_PLAYER_CLASS_IDS.entries()){
        const jid='5511000088'+String(index).padStart(3,'0')+'@s.whatsapp.net',cl=PLAYER_CLASSES[id]
        await ensureUser(jid,'QA economia '+id)
        await setPlayerClass(jid,id)
        await db.query('UPDATE users SET level=100,exp=0 WHERE jid=$1',[jid])
        await db.query('UPDATE player_class_levels SET level=100,xp=0 WHERE jid=$1 AND class_id=$2',[jid,id])
        await db.query('INSERT INTO player_awakenings(jid,stage) VALUES($1,5) ON CONFLICT(jid) DO UPDATE SET stage=5',[jid])
        const items=['foice_abismo','manto_abismo_eterno']
        const max=100+99*8+cl.hp+215
        const gearHp=items.reduce((sum,item)=>sum+equipmentStatsAtLevel(item,10,5).hp,0)
        await db.query('UPDATE stats SET hp=$2,max_hp=$3,atk=$4,def=$5,spd=$6,weapon_id=$7,armor_id=$8 WHERE jid=$1',[jid,max+gearHp,max,10+99*2+cl.atk+43,5+99+cl.def+43,10+99+cl.spd,...items])
        for(const item of items){
          await db.query('INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,1) ON CONFLICT(jid,item_id) DO UPDATE SET quantity=1',[jid,item])
          await db.query('INSERT INTO equipment_upgrades(jid,item_id,level) VALUES($1,$2,10) ON CONFLICT(jid,item_id) DO UPDATE SET level=10',[jid,item])
          await db.query('INSERT INTO equipment_star_forges(jid,item_id,stars,level) VALUES($1,$2,5,10) ON CONFLICT(jid,item_id) DO UPDATE SET stars=5,level=10',[jid,item])
        }
        for(const lv of [25,40]){
          const cfg=catalog.find(r=>Number(r.level)===lv),chat='v2-qa-economy-'+id+'-'+lv+'@g.us',initial=1000000,qty=100
          await db.query('UPDATE wallets SET cash=$2 WHERE jid=$1',[jid,initial])
          await db.query('UPDATE stats SET hp=$2 WHERE jid=$1',[jid,max+gearHp])
          await db.query("INSERT INTO inventories(jid,item_id,quantity) VALUES($1,'elixir_supremo',$2) ON CONFLICT(jid,item_id) DO UPDATE SET quantity=$2",[jid,qty])
          await createRaid(chat,jid,'QA '+id,lv)
          const started=await startRaid(chat,jid,lv)
          assert.equal(started.status,'active');assert.equal(started.hp,started.maxHp)
          let result
          for(let n=0;n<=Math.ceil(Number(started.durationMinutes||cfg.durationMinutes)*60/8)+2;n++){
            clock+=8000
            result=await raidRound(chat,lv)
            if(result.victory||result.failed)break
          }
          const state=(await db.query('SELECT state FROM trevo_games WHERE chat_jid=$1 AND game_type=$2',[chat,'raid:'+lv])).rows[0].state
          const remaining=Number((await db.query("SELECT quantity FROM inventories WHERE jid=$1 AND item_id='elixir_supremo'",[jid])).rows[0].quantity)
          const spent=(qty-remaining)*V2_CONSUMABLE_PRICES.elixir_supremo
          const reward=result?.rewards?.find(r=>r.jid===jid)
          const ledger=(await db.query("SELECT count(*)::int AS n,coalesce(sum(amount),0) AS cash FROM transactions WHERE to_jid=$1 AND type='minigame' AND note=$2",[jid,'raid_'+lv])).rows[0]
          assert.equal(Number(ledger.n),result?.victory?1:0,'liquidação duplicada/ausente '+id+'/'+lv)
          assert.equal(Number(ledger.cash),Number(reward?.cash||0),'crédito real divergente '+id+'/'+lv)
          if(result?.victory){assert.equal(Number(reward.damage),Number(started.maxHp));assert.ok(Number(reward.awardedExp)>0)}
          const daily=(await db.query("SELECT count(*)::int AS n FROM transactions WHERE to_jid=$1 AND type='daily_v2' AND note LIKE 'daily:%'",[jid])).rows[0].n
          assert.ok(Number(daily)<=1,'diário duplicado')
          reports.push({class:id,raid:lv,victory:Boolean(result?.victory),reason:result?.reason||null,rounds:state.round,remainingBossHp:state.hp,keyCost:Number(cfg.keyPrice),cash:Number(reward?.cash||0),xp:Number(reward?.awardedExp||0),potions:qty-remaining,consumableCost:spent,net:Number(reward?.cash||0)-Number(cfg.keyPrice)-spent})
          assert.ok(result?.victory||result?.failed,'Raid não terminou: '+id+'/'+lv)
          // Two additional manual victories use the real engine, not fabricated
          // transaction rows. Together with the measured manual raid, unlock the package.
          const getCatalog=()=>catalog
          const request={jid,level:lv,durationHours:4,requestKey:'qa-ten-class-'+id+'-'+lv,confirmed:true,usePet:false}
          clock=realNow()+1000
          await db.query('UPDATE stats SET hp=$2 WHERE jid=$1',[jid,max+gearHp])
          await assert.rejects(startTimedRaidLoteSession(db,request,{getCatalog}),/3 vitórias manuais/)
          for(let run=2;run<=3;run++){
            const room=chat.replace('@g.us','-unlock-'+run+'@g.us')
            await db.query('UPDATE stats SET hp=$2 WHERE jid=$1',[jid,max+gearHp])
            await createRaid(room,jid,'QA '+id,lv)
            await startRaid(room,jid,lv)
            let done
            for(let n=0;n<=Math.ceil(Number(cfg.durationMinutes)*60/8)+2;n++){
              clock+=8000;done=await raidRound(room,lv)
              if(done.victory||done.failed)break
            }
            assert.equal(done?.victory,true,'pré-requisito manual '+id+'/'+lv+'/'+run)
          }
          const manualWins=Number((await db.query("SELECT count(*)::int AS n FROM transactions WHERE to_jid=$1 AND type='minigame' AND note=$2",[jid,'raid_'+lv])).rows[0].n)
          assert.equal(manualWins,3)
          // NOW() in PostgreSQL is the real clock; align the test's simulated clock
          // before buying a four-hour session and advance only actual round cadence.
          clock=realNow()+1000
          await db.query('UPDATE wallets SET cash=$2,bank=0 WHERE jid=$1',[jid,initial])
          await db.query('UPDATE stats SET hp=$2 WHERE jid=$1',[jid,max+gearHp])
          await db.query("UPDATE inventories SET quantity=0 WHERE jid=$1 AND item_id=$2",[jid,cfg.keyId])
          await db.query("UPDATE inventories SET quantity=$2 WHERE jid=$1 AND item_id='elixir_supremo'",[jid,qty])
          const playerLevel=Number((await db.query('SELECT level FROM users WHERE jid=$1',[jid])).rows[0].level)
          const policy=raidLoteRelativePolicy(playerLevel,lv)
          const session=await startTimedRaidLoteSession(db,{...request,quotedPlayerLevel:playerLevel},{getCatalog})
          // A real queued package must reject reclassification, even if the
          // player owns a scroll; the old combat build and inventory survive.
          const scroll='pergaminho_reclassificacao',other=SELECTABLE_PLAYER_CLASS_IDS.find(c=>c!==id)
          await db.query('INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,1) ON CONFLICT(jid,item_id) DO UPDATE SET quantity=1',[jid,scroll])
          await assert.rejects(setPlayerClass(jid,other),/Raidlote/)
          assert.equal((await db.query('SELECT class_id FROM stats WHERE jid=$1',[jid])).rows[0].class_id,id)
          assert.equal(Number((await db.query('SELECT quantity FROM inventories WHERE jid=$1 AND item_id=$2',[jid,scroll])).rows[0].quantity),1)
          assert.equal(session.job.reward_rule_version,policy.version)
          assert.equal(Number(session.job.reward_player_level),playerLevel)
          const quote=raidLoteQuote(cfg.keyPrice,1,0)
          assert.equal(Number((await db.query('SELECT cash FROM wallets WHERE jid=$1',[jid])).rows[0].cash),initial,'contratação não deve debitar antes da reserva')
          const reserved=await reserveNextRaidLoteAttempt(db,session.job.id,{getCatalog})
          assert.equal(reserved.status,'reserved')
          const replay=await reserveNextRaidLoteAttempt(db,session.job.id,{getCatalog})
          assert.equal(replay.status,'resume');assert.equal(replay.attempt.id,reserved.attempt.id)
          assert.equal(Number((await db.query('SELECT cash FROM wallets WHERE jid=$1',[jid])).rows[0].cash),initial-quote.totalPrice,'chave/taxa duplicada')
          const a=reserved.attempt
          const startedLote=await startRaid(a.raid_chat,jid,lv,{loteAttemptId:a.id})
          await assert.rejects(setPlayerClass(jid,other),/Raidlote/)
          assert.equal(Number((await db.query('SELECT quantity FROM inventories WHERE jid=$1 AND item_id=$2',[jid,scroll])).rows[0].quantity),1)
          assert.equal(startedLote.mode,'lote');assert.equal(startedLote.hp,startedLote.maxHp)
          let done
          for(let n=0;n<=Math.ceil(Number(cfg.durationMinutes)*60/8)+2;n++){
            clock+=8000;done=await raidRound(a.raid_chat,lv)
            if(done.victory||done.failed)break
          }
          assert.equal(done?.victory,true,'Raidlote não venceu '+id+'/'+lv)
          const settled=await settleRaidLoteAttempt(db,a.id)
          assert.equal(settled.status,'won')
          assert.equal((await settleRaidLoteAttempt(db,a.id)).status,'already_settled')
          const payout=done.rewards.find(r=>r.jid===jid)
          const receipt=(await db.query('SELECT reward_summary FROM raid_lote_attempts WHERE id=$1',[a.id])).rows[0].reward_summary
          assert.equal(receipt.rewardRuleVersion,policy.version)
          assert.equal(receipt.rewardPlayerLevel,playerLevel)
          assert.equal(Number(payout.cash),raidLoteRelativeCash(raidLoteCashPayout(Number(reward.cash),Number(cfg.keyPrice)),Number(cfg.keyPrice),policy))
          const paid=(await db.query("SELECT count(*)::int AS n,coalesce(sum(amount),0) AS cash FROM transactions WHERE to_jid=$1 AND type='minigame' AND note=$2",[jid,'raid_lote_'+lv])).rows[0]
          assert.equal(Number(paid.n),1);assert.equal(Number(paid.cash),Number(payout.cash))
          const rem=Number((await db.query("SELECT quantity FROM inventories WHERE jid=$1 AND item_id='elixir_supremo'",[jid])).rows[0].quantity)
          const potionCost=(qty-rem)*V2_CONSUMABLE_PRICES.elixir_supremo
          const row=(await db.query('SELECT state FROM trevo_games WHERE chat_jid=$1 AND game_type=$2',[a.raid_chat,'raid:'+lv])).rows[0].state
          assert.ok(Number(payout.awardedExp)>0)
          assert.equal(Number(receipt.rewards[0].exp),Number(payout.awardedExp))
          assert.equal(Number((await db.query('SELECT cash FROM wallets WHERE jid=$1',[jid])).rows[0].cash),initial-quote.totalPrice+Number(payout.cash),'saldo líquido do pacote divergente')
          loteReports.push({class:id,raid:lv,rounds:row.round,charged:quote.totalPrice,cash:payout.cash,xp:payout.awardedExp,fragments:receipt.rewards[0].material||null,potions:qty-rem,net:Number(payout.cash)-quote.totalPrice-potionCost,rewardRule:policy.version})
          await cancelRaidLote(db,jid)
          assert.equal((await reserveNextRaidLoteAttempt(db,session.job.id,{getCatalog})).status,'cancelled')
        }
      }
      assert.equal(reports.length,20)
      console.log('ALPHA_V2_TEN_CLASS_RAID_ECONOMY',JSON.stringify(reports))
      assert.equal(loteReports.length,20)
      console.log('ALPHA_V2_TEN_CLASS_RAIDLOTE_ECONOMY',JSON.stringify(loteReports))
      // Observational PvP audit using real battle(), locked SQL stats, gear,
      // actual shield and full vital team. NOT a substitute for the large gate.
      const matrixIds=SELECTABLE_PLAYER_CLASS_IDS.map((_,index)=>'5511000088'+String(index).padStart(3,'0')+'@s.whatsapp.net')
      const specs=['cervo_aurora_viva','guardiao_nucleo_vital','quimera_rubra']
      const auditMatrix=[]
      const arm='manto_abismo_eterno',weapon='foice_abismo',shield='escudo_runico'
      const gearMax=equipmentStatsAtLevel(weapon,10,5).hp+equipmentStatsAtLevel(arm,10,5).hp
      const potionSnapshot=async()=> (await db.query("SELECT jid,item_id,quantity FROM inventories WHERE jid=ANY($1::text[]) AND (item_id LIKE 'pocao%' OR item_id='elixir_supremo') ORDER BY jid,item_id",[matrixIds])).rows
      const beforePotions=await potionSnapshot()
      const resetFighter=async(index,withPets,weak=false)=>{
        const jid=matrixIds[index],id=SELECTABLE_PLAYER_CLASS_IDS[index],cl=PLAYER_CLASSES[id],baseHp=100+99*8+cl.hp+215
        const actualGearHp=weak?equipmentStatsAtLevel(weapon,10,5).hp:gearMax
        await db.query('UPDATE users SET level=100,exp=0 WHERE jid=$1',[jid])
        await db.query('UPDATE stats SET hp=$2,max_hp=$3,atk=$4,def=$5,spd=$6,weapon_id=$7,armor_id=$8,shield_id=$9 WHERE jid=$1',[jid,baseHp+actualGearHp,baseHp,10+99*2+cl.atk+43,5+99+cl.def+43,10+99+cl.spd,weapon,weak?null:arm,withPets?shield:null])
        await db.query('DELETE FROM cooldowns WHERE key=$1',['battle:'+jid])
        if(withPets){
          await db.query('UPDATE pet_collection SET hp=max_hp,energy=$2 WHERE jid=$1',[jid,petMaxEnergy(100,specs[0])])
          await db.query('UPDATE pets SET hp=max_hp,energy=$2 WHERE jid=$1',[jid,petMaxEnergy(100,specs[0])])
        }
        return jid
      }
      for(const scenario of ['equalGear','gearAdvantage','vitalShield']){
        const withPets=scenario==='vitalShield'
        if(withPets){
          for(const jid of matrixIds){
            await db.query('INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,1) ON CONFLICT(jid,item_id) DO UPDATE SET quantity=1',[jid,shield])
            await db.query('INSERT INTO equipment_upgrades(jid,item_id,level) VALUES($1,$2,10) ON CONFLICT(jid,item_id) DO UPDATE SET level=10',[jid,shield])
            for(const [slot,sp] of specs.entries()){
              const xp=9900,hp=petMaxHp(100,xp,sp),energy=petMaxEnergy(100,sp)
              const {rows}=await db.query('INSERT INTO pet_collection(jid,species,name,level,xp,hp,max_hp,energy,active) VALUES($1,$2,$2,100,$3,$4,$4,$5,$6) RETURNING id',[jid,sp,xp,hp,energy,slot===0])
              await db.query('INSERT INTO pet_team(jid,slot,pet_id) VALUES($1,$2,$3)',[jid,slot+1,rows[0].id])
              if(slot===0)await db.query('INSERT INTO pets(jid,species,name,level,xp,hp,max_hp,energy) VALUES($1,$2,$2,100,$3,$4,$4,$5)',[jid,sp,xp,hp,energy])
            }
          }
        }
        const rows=[],counts=Object.fromEntries(SELECTABLE_PLAYER_CLASS_IDS.map(id=>[id,0]))
        let gearWins=0,maxRounds=0
        for(let i=0;i<matrixIds.length;i++)for(let j=i+1;j<matrixIds.length;j++){
          let aWins=0
          for(let k=0;k<4;k++)for(const flip of [false,true]){
            const attackerIndex=flip?j:i,defenderIndex=flip?i:j
            // Alternate stronger side independently of the attacker/defender order.
            const strong=scenario==='gearAdvantage'?(k%2===0?i:j):null
            const a=await resetFighter(attackerIndex,withPets,strong!==null&&strong!==attackerIndex)
            const b=await resetFighter(defenderIndex,withPets,strong!==null&&strong!==defenderIndex)
            let s=(87129317+i*100000+j*1000+k*17+(flip?1:0))>>>0
            Math.random=()=>{s=(s+0x6d2b79f5)>>>0;let y=Math.imul(s^(s>>>15),1|s);y^=y+Math.imul(y^(y>>>7),61|y);return ((y^(y>>>14))>>>0)/4294967296}
            clock+=1000
            const result=await battle(a,b)
            assert.equal(result.ok,true);assert.equal(result.decidedByLimit,false)
            assert.equal(result.final.noRoundLimit,true);assert.equal(result.final.noPotions,true)
            assert.ok(result.ending.attackerHp===0||result.ending.defenderHp===0)
            const persisted=(await db.query('SELECT jid,hp FROM stats WHERE jid=ANY($1::text[])',[a===b?[a]:[a,b]])).rows
            assert.equal(Number(persisted.find(p=>p.jid===a).hp),result.final.attackerHp)
            assert.equal(Number(persisted.find(p=>p.jid===b).hp),result.final.defenderHp)
            if(withPets){
              for(const p of [result.opening.attacker,result.opening.defender]){
                assert.ok(p.vitalPulseRate>0,'sinergia vital não aplicada')
                assert.ok(p.shieldCritResist>0||p.shieldCritGuard>0,'escudo não aplicado')
              }
            }
            assert.ok(matrixIds.includes(result.winner.jid))
            const index=matrixIds.indexOf(result.winner.jid)
            counts[SELECTABLE_PLAYER_CLASS_IDS[index]]++
            if(index===i)aWins++
            if(index===strong)gearWins++
            maxRounds=Math.max(maxRounds,result.roundCount)
          }
          rows.push({a:SELECTABLE_PLAYER_CLASS_IDS[i],b:SELECTABLE_PLAYER_CLASS_IDS[j],aWins,duels:8})
        }
        auditMatrix.push({scenario,duels:360,gearWins:scenario==='gearAdvantage'?gearWins:null,counts,maxRounds,pairs:rows})
      }
      assert.deepEqual(await potionSnapshot(),beforePotions,'PvP não pode consumir poções')
      console.log('ALPHA_V2_REAL_PVP_MATRIX',JSON.stringify(auditMatrix))

      // Real common Boss combat for each class; repeated calls use the same
      // option as the runtime automatic runner, but no WhatsApp socket/timers.
      const {startBoss,attackBoss}=await import('../src/neon/games.js')
      const RealDate=globalThis.Date,savedClock=clock,bossReports=[]
      try{
        clock=RealDate.parse('2026-12-16T15:00:00-03:00')
        globalThis.Date=class extends RealDate{
          constructor(...args){super(...(args.length?args:[clock]))}
          static now(){return clock}
        }
        for(const [index,id] of SELECTABLE_PLAYER_CLASS_IDS.entries()){
          const jid=await resetFighter(index,true),room='v2-qa-boss-'+id+'@g.us'
          const opened=await startBoss(room)
          assert.equal(opened.mode,'common')
          assert.equal(opened.hp,opened.maxHp)
          let result=await attackBoss(room,jid,'QA '+id,true,{target:'common'})
          assert.ok(Number(result.damage)>0,id)
          const firstDamage=result.damage
          if(!result.dead){
            const before=(await db.query("SELECT state FROM trevo_games WHERE chat_jid=$1 AND game_type='boss'",[room])).rows[0].state
            const duplicate=await attackBoss(room,jid,'QA '+id,true,{target:'common',skipEnsureUser:true})
            assert.equal(duplicate.cooldown,true)
            const after=(await db.query("SELECT state FROM trevo_games WHERE chat_jid=$1 AND game_type='boss'",[room])).rows[0].state
            assert.deepEqual(after,before)
          }
          let attacks=1
          while(!result.dead&&attacks<80){
            assert.ok(!result.playerDead,id+' morreu no Boss comum de QA')
            clock+=10000
            result=await attackBoss(room,jid,'QA '+id,true,{target:'common',skipEnsureUser:true})
            assert.ok(Number(result.damage)>0&&!result.cooldown,id)
            attacks++
          }
          assert.equal(result.dead,true,id+' Boss não concluído')
          assert.equal(result.hp,0)
          assert.equal(result.rewards.length,1)
          assert.equal(result.rewards[0].jid,jid)
          const count=(await db.query("SELECT count(*)::int AS n FROM transactions WHERE to_jid=$1 AND note='boss_common'",[jid])).rows[0].n
          assert.equal(count,1)
          await assert.rejects(attackBoss(room,jid,'QA '+id,true,{target:'common',skipEnsureUser:true}),/Boss.*(ativo|disponível)/)
          assert.equal((await startBoss(room)).cooldown,true)
          assert.equal((await db.query("SELECT count(*)::int AS n FROM transactions WHERE to_jid=$1 AND note='boss_common'",[jid])).rows[0].n,1)
          bossReports.push({class:id,attacks,firstDamage,cash:result.rewards[0].cash,xp:result.rewards[0].exp})
        }
      }finally{globalThis.Date=RealDate;clock=savedClock}
      console.log('ALPHA_V2_REAL_BOSS_AUTO_ENGINE',JSON.stringify(bossReports))
      // Observational economic audit: net and efficiency require separate approval.
    }
    console.log('ALPHA_V2_REAL_CI',JSON.stringify({rounds,participants:4,damage:active.maxHp,cashPool:9440,xpTracked:quota.used,cooldownClaims:1,soloRaid70Manual:true,loteRaid70Blocked:true,legacyMultipliersBlocked:true,pvpBilateral:true,dungeon:true,potionConsumed:true,realPetEnergyAndVitalSynergy:true}))
  }finally{
    Date.now=realNow;Math.random=realRandom
    await db.end()
  }
})
