import test from 'node:test'
import assert from 'node:assert/strict'
import {arenaQuota} from '../src/neon/v2-arena-policy.js'
import {brazilProgressionDay} from '../src/neon/reboot-combat-progression.js'

const url=process.env.ALPHA_ARENA_TEST_DATABASE_URL
test('real arena engine in disposable PostgreSQL: no NPC accounts, mission on win, HP, rewards and shared quota', {skip:!url}, async()=>{
 const target=new URL(url)
 assert.equal(target.pathname,'/alpha_reboot_arena_test')
 assert.ok(['localhost','127.0.0.1'].includes(target.hostname))
 process.env.DATABASE_URL=url
 process.env.ALPHA_REBOOT_MODE='classes_only'
 process.env.ALPHA_REBOOT_DB_CONFIRMED='isolated-v2'
 const {db,initDatabase,initCommunityPack,ensureUser,arenaBattle,getArenaOptions,getEquipmentInfo}=await import('../src/neon/db.js')
 const {initAwakening}=await import('../src/neon/awakening.js')
 const {initEnchantments}=await import('../src/neon/enchantments-alpha.js')
 const {initProgression}=await import('../src/neon/progression.js')
 const {initPlayableHeroes}=await import('../src/neon/playable-heroes.js')
 const {initPlayerAdmission}=await import('../src/neon/v2-player-admission.js')
 const jid='5500000000001@s.whatsapp.net'
 try{
   await initDatabase()
   await initAwakening()
   await initEnchantments()
   await initCommunityPack()
   await initProgression()
   await initPlayableHeroes()
   await initPlayerAdmission(db)
   await ensureUser(jid,'Arena fixture')
   await db.query("UPDATE users SET level=70 WHERE jid=$1",[jid])
   await db.query("UPDATE stats SET hp=700,max_hp=700,atk=200,def=160,spd=50,weapon_id='exterminadora_eclipse',armor_id='armadura_deus_eclipse',class_id='paladin',class_applied=true WHERE jid=$1",[jid])
   const preview=await getArenaOptions(jid)
   assert.equal(preview.remaining,6)
   assert.equal(preview.opponents[0].equipment.armor.level,1)
   assert.equal(preview.opponents[2].equipment.armor.level,10)
   assert.equal(preview.opponents[0].equipment.armor.itemId,'armadura_deus_eclipse')
   assert.equal(preview.opponents[2].equipment.armor.itemId,'poco_armadura_eclipse_20261116')
   assert.equal(preview.opponents[2].level,450)
   let result=await arenaBattle(jid,'easy')
   assert.equal(result.ok,true);assert.equal(result.arena,true)
   assert.equal(result.remainingAttempts,5)
   assert.equal(result.reward,result.won?5000:0)
   assert.equal(result.fragments,result.won?2:0)
   assert.equal(result.achievement,result.won?'Desafiante da Arena':null)
   assert.equal((await db.query("SELECT count(*)::int AS n FROM users")).rows[0].n,1)
   assert.equal((await db.query("SELECT win,loss FROM stats WHERE jid=$1",[jid])).rows[0].win,0)
   assert.equal((await db.query("SELECT win,loss FROM stats WHERE jid=$1",[jid])).rows[0].loss,0)
   assert.equal(result.opening.defender.hp,result.opening.defender.maxHp)
   assert.equal((await db.query("SELECT count(*)::int AS n FROM daily_activity_events WHERE jid=$1 AND source_key LIKE 'arena:%'",[jid])).rows[0].n,result.won?1:0)
   let blocked=await arenaBattle(jid,'hard')
   assert.equal(blocked.ok,false);assert.ok(blocked.remaining>0)
   assert.equal((await getArenaOptions(jid)).remaining,5)
   const day=brazilProgressionDay()
   await db.query("UPDATE trevo_settings SET value=$1::jsonb WHERE key=$2",[JSON.stringify({day,used:5}),'v2_arena_daily:'+jid])
   await db.query("DELETE FROM cooldowns WHERE key=$1",['battle:'+jid])
   await db.query("UPDATE stats SET hp=max_hp WHERE jid=$1",[jid])
   const both=await Promise.all([arenaBattle(jid,'medium'),arenaBattle(jid,'hard')])
   assert.equal(both.filter(x=>x.ok).length,1)
   assert.equal(both.filter(x=>x.arenaLimit).length,1)
   assert.equal((await getArenaOptions(jid)).remaining,0)
   assert.equal((await db.query("SELECT count(*)::int AS n FROM users")).rows[0].n,1)
   assert.equal((await db.query("SELECT count(*)::int AS n FROM transactions WHERE type='battle_reward'")).rows[0].n,0)
   const actual=both.find(x=>x.ok)
   const rewards=(await db.query("SELECT COALESCE(sum(amount),0)::int AS amount FROM transactions WHERE type='arena_reward'")).rows[0]
   assert.equal(rewards.amount,result.reward+actual.reward)
   assert.equal(Number((await db.query("SELECT COALESCE(sum(quantity),0)::int AS n FROM inventories WHERE jid=$1 AND item_id='fragmento_universal_raid'",[jid])).rows[0].n),result.fragments+actual.fragments)
   // Synthetic endgame fixture, not a copy of any production account.
   // Multiple full-health challenges against a strong level-300 build must
   // leave the fixed level-450 Abyss guardian unbeaten in this regression.
   await db.query("UPDATE users SET level=300 WHERE jid=$1",[jid])
   await db.query("UPDATE stats SET hp=4000,max_hp=3000,atk=700,def=400,spd=350,weapon_id='machado_trovao_astral_20261030',armor_id='couraca_eclipse_real_20261030',boot_id='bota_relampago',helmet_id='elmo_sentinela_cerco_20261128',shield_id='escudo_runico' WHERE jid=$1",[jid])
   for(const item of ['machado_trovao_astral_20261030','couraca_eclipse_real_20261030','bota_relampago','elmo_sentinela_cerco_20261128','escudo_runico']){
     // Some event items are seeded by their original events in production.
     // Use the actual runtime catalogue in this disposable fixture, not invented stats.
     const gear=getEquipmentInfo(item)
     assert.ok(gear,'Missing catalogue equipment '+item)
     await db.query("INSERT INTO items(id,name,category,rarity,price,sellable,stackable) VALUES($1,$2,$3,'legendary',0,false,false) ON CONFLICT(id) DO NOTHING",[item,gear.name,gear.category])
     await db.query("INSERT INTO equipment_upgrades(jid,item_id,level) VALUES($1,$2,10) ON CONFLICT(jid,item_id) DO UPDATE SET level=10",[jid,item])
   }
   await db.query("INSERT INTO player_class_levels(jid,class_id,level,xp) VALUES($1,'paladin',100,0),($1,'archer',100,0) ON CONFLICT(jid,class_id) DO UPDATE SET level=100",[jid])
   await db.query("INSERT INTO player_awakenings(jid,stage) VALUES($1,5) ON CONFLICT(jid) DO UPDATE SET stage=5",[jid])
   await db.query("INSERT INTO pets(jid,species,name,level,hp,max_hp,energy) VALUES($1,'fenix_alpha','Fixture pet',100,3000,3000,100)",[jid])
   await db.query("INSERT INTO equipment_star_forges(jid,item_id,stars,level) VALUES($1,'machado_trovao_astral_20261030',2,10)",[jid])
   await db.query("INSERT INTO equipment_enchantments(jid,item_id,stone_id,quantity) VALUES($1,'machado_trovao_astral_20261030','pedra_potencia_lendaria_alpha',2),($1,'couraca_eclipse_real_20261030','pedra_protecao_lendaria_alpha',2),($1,'couraca_eclipse_real_20261030','pedra_fortaleza_lendaria_alpha',1)",[jid])
   // Exercise both D5 classes at their maximum class level, with a real pet
   // and realistic forged/enchanted equipment; no production records copied.
   for(let i=0;i<20;i++){
     await db.query("UPDATE stats SET class_id=$2 WHERE jid=$1",[jid,i<10?'paladin':'archer'])
     await db.query("UPDATE trevo_settings SET value=$1::jsonb WHERE key=$2",[JSON.stringify({day,used:0}),'v2_arena_daily:'+jid])
     await db.query("DELETE FROM cooldowns WHERE key=$1",['battle:'+jid])
     await db.query("UPDATE stats SET hp=4000 WHERE jid=$1",[jid])
     const duel=await arenaBattle(jid,'hard')
     assert.equal(duel.ok,true);assert.equal(duel.won,false)
     assert.equal(duel.reward,0);assert.equal(duel.petXpGain,0);assert.equal(duel.fragments,0);assert.equal(duel.achievement,null)
     assert.equal(duel.opening.defender.hp,duel.opening.defender.maxHp)
   }
   // Deliberately overpowered synthetic challenger, solely to prove payout and repeat-win idempotency.
   await db.query("UPDATE stats SET hp=10000,max_hp=10000,atk=10000,def=10000,spd=10000 WHERE jid=$1",[jid])
   await db.query("UPDATE pets SET level=10,xp=900,hp=500,max_hp=500,energy=100 WHERE jid=$1",[jid])
   await db.query("INSERT INTO pet_collection(jid,species,name,level,xp,hp,max_hp,energy,active) VALUES($1,'fenix_alpha','Fixture pet',10,900,500,500,100,TRUE)",[jid])
   await db.query("DELETE FROM trevo_settings WHERE key=$1",['v2_arena_achievement:'+jid+':easy'])
   await db.query("UPDATE trevo_settings SET value=$1::jsonb WHERE key=$2",[JSON.stringify({day,used:0}),'v2_arena_daily:'+jid])
   const fragBefore=Number((await db.query("SELECT COALESCE(sum(quantity),0)::int AS n FROM inventories WHERE jid=$1 AND item_id='fragmento_universal_raid'",[jid])).rows[0].n)
   for(let i=0;i<2;i++){
     await db.query("DELETE FROM cooldowns WHERE key=$1",['battle:'+jid])
     await db.query("UPDATE stats SET hp=max_hp WHERE jid=$1",[jid])
     const win=await arenaBattle(jid,'easy')
     assert.equal(win.ok,true);assert.equal(win.won,true)
     assert.equal(win.reward,5000);assert.equal(win.fragments,2);assert.equal(win.petXpGain,50)
     assert.equal(win.achievement,i===0?'Desafiante da Arena':null)
     assert.equal(win.remainingAttempts,5-i)
   }
   const petProgress=(await db.query("SELECT xp,level,energy FROM pets WHERE jid=$1",[jid])).rows[0]
   const collectionProgress=(await db.query("SELECT xp,level,energy FROM pet_collection WHERE jid=$1 AND active=TRUE",[jid])).rows[0]
   assert.deepEqual(petProgress,{xp:1000,level:11,energy:96})
   assert.deepEqual(collectionProgress,petProgress)
   assert.equal(Number((await db.query("SELECT COALESCE(sum(quantity),0)::int AS n FROM inventories WHERE jid=$1 AND item_id='fragmento_universal_raid'",[jid])).rows[0].n),fragBefore+4)
   assert.equal((await db.query("SELECT count(*)::int AS n FROM trevo_settings WHERE key=$1",['v2_arena_achievement:'+jid+':easy'])).rows[0].n,1)
   assert.deepEqual((await db.query("SELECT win,loss FROM stats WHERE jid=$1",[jid])).rows[0],{win:0,loss:0})
 }finally{await db.end()}
})
