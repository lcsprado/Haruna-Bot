import test from 'node:test'
import assert from 'node:assert/strict'

const dsn=process.env.ALPHA_COMBAT_BALANCE_TEST_DATABASE_URL
test('duelo V2 persiste o resultado no PostgreSQL descartável', {skip:!dsn}, async()=>{
 assert.equal(process.env.DATABASE_URL,dsn)
 const target=new URL(dsn)
 assert.ok(['postgres:','postgresql:'].includes(target.protocol))
 assert.equal(target.port,'5432')
 assert.equal(target.search,'')
 assert.equal(process.env.ALPHA_REBOOT_MODE,'classes_only')
 assert.notEqual(process.env.ALPHA_REBOOT_ALLOW_WHATSAPP,'cutover-approved')
 assert.equal(target.hostname,'127.0.0.1')
 assert.equal(target.pathname,'/alpha_reboot_ci')
 assert.equal(process.env.ALPHA_REBOOT_DB_CONFIRMED,'isolated-v2')
 const {db,initDatabase,initCommunityPack,ensureUser,battle}=await import('../src/neon/db.js')
 try{
  try{await initDatabase()}catch(error){
   if(!/relation ["']?(pets|pet_collection)["']? does not exist/i.test(String(error.message||'')))throw error
  }
  await initCommunityPack()
  await initDatabase()
  await (await import('../src/neon/playable-heroes.js')).initPlayableHeroes()
  await (await import('../src/neon/awakening.js')).initAwakening()
  await (await import('../src/neon/relics.js')).initRelics()
  await (await import('../src/neon/enchantments-alpha.js')).initEnchantments()
  await (await import('../src/neon/progression.js')).initProgression()
  await (await import('../src/neon/daily-v2.js')).initDailyV2()
  await (await import('../src/neon/games.js')).initGames()
  await (await import('../src/neon/raid-lote-store.js')).initRaidLoteStore(db)
  const a='550000010001@s.whatsapp.net',b='550000010002@s.whatsapp.net'
  await ensureUser(a,'Paladino QA')
  await ensureUser(b,'Necromante QA')
  await db.query("INSERT INTO player_awakenings(jid,stage) VALUES ($1,5),($2,5)",[a,b])
  await db.query('UPDATE users SET level=310 WHERE jid=ANY($1::text[])',[[a,b]])
  await db.query(`UPDATE stats SET hp=4500,max_hp=4500,atk=1050,def=900,spd=350,
   class_id=CASE WHEN jid=$1 THEN 'paladin' ELSE 'necromancer' END,class_applied=true
   WHERE jid IN ($1,$2)`,[a,b])
  const result=await battle(a,b)
  assert.ok(result.ok)
  assert.ok(result.roundCount>0)
  assert.ok([a,b].includes(result.winner.jid))
  const {rows}=await db.query('SELECT jid,win,loss FROM stats WHERE jid=ANY($1::text[])',[[a,b]])
  assert.equal(rows.reduce((sum,r)=>sum+Number(r.win),0),1)
  assert.equal(rows.reduce((sum,r)=>sum+Number(r.loss),0),1)
 } finally {
  await db.end()
 }
})
