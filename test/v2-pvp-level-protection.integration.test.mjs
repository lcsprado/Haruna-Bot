import test from 'node:test'
import assert from 'node:assert/strict'
const dsn=process.env.ALPHA_V2_TEST_DATABASE_URL
test('V2 PvP level protection: real transaction, rollback, concurrent challenges and reset',async t=>{
 if(!dsn){t.skip('requires disposable V2 PostgreSQL');return}
 const url=new URL(dsn)
 assert.equal(url.hostname,'127.0.0.1')
 assert.equal(url.port,'5432')
 assert.equal(url.pathname,'/alpha_reboot_ci')
 assert.equal(process.env.DATABASE_URL,dsn)
 assert.equal(process.env.ALPHA_REBOOT_MODE,'classes_only')
 assert.equal(process.env.ALPHA_REBOOT_DB_CONFIRMED,'isolated-v2')
 const {db,initDatabase,initCommunityPack,ensureUser,battle}=await import('../src/neon/db.js')
 const {pvpPairVictoryKey}=await import('../src/neon/v2-pvp-level-protection.js')
 const {initPlayableHeroes}=await import('../src/neon/playable-heroes.js')
 const {initAwakening}=await import('../src/neon/awakening.js')
 const {initRelics}=await import('../src/neon/relics.js')
 const {initEnchantments}=await import('../src/neon/enchantments-alpha.js')
 const {initGames}=await import('../src/neon/games.js')
 const {initRaidLoteStore}=await import('../src/neon/raid-lote-store.js')
 const a='5511000000901@s.whatsapp.net',b='5511000000902@s.whatsapp.net',ids=[a,b]
 const realNow=Date.now,realRandom=Math.random
 try{
  try{await initDatabase()}catch(e){if(!/relation ["']?(pets|pet_collection)["']? does not exist/i.test(String(e.message)))throw e}
  await initCommunityPack();await initDatabase();await initPlayableHeroes();await initAwakening();await initRelics();await initEnchantments()
  await (await import('../src/neon/progression.js')).initProgression()
  await (await import('../src/neon/daily-v2.js')).initDailyV2()
  await initGames();await initRaidLoteStore(db)
  for(const jid of ids){
   await ensureUser(jid,'CI')
   await db.query('UPDATE users SET level=100,exp=0 WHERE jid=$1',[jid])
   await db.query('UPDATE stats SET hp=1000,max_hp=1000,atk=$2,def=5,spd=$3 WHERE jid=$1',[jid,jid===a?5000:5,jid===a?500:10])
  }
  const setLevel=lv=>db.query('UPDATE users SET level=$2 WHERE jid=$1',[a,lv])
  const resetHp=()=>db.query('UPDATE stats SET hp=max_hp WHERE jid=ANY($1::text[])',[ids])
  const clearCd=()=>db.query('DELETE FROM cooldowns WHERE key=$1',['battle:'+a])
  const snapshot=async()=>({
   users:(await db.query('SELECT jid,level,exp FROM users WHERE jid=ANY($1::text[]) ORDER BY jid',[ids])).rows,
   stats:(await db.query('SELECT jid,hp,win,loss FROM stats WHERE jid=ANY($1::text[]) ORDER BY jid',[ids])).rows,
   wallets:(await db.query('SELECT jid,cash,bank FROM wallets WHERE jid=ANY($1::text[]) ORDER BY jid',[ids])).rows,
   cooldown:(await db.query('SELECT key,expires_at FROM cooldowns WHERE key=$1 OR key=$2 ORDER BY key',['battle:'+a,'battle:'+b])).rows,
   receipt:(await db.query('SELECT value FROM trevo_settings WHERE key=$1',[pvpPairVictoryKey(a,b)])).rows,
   rewards:(await db.query("SELECT count(*)::int AS n FROM transactions WHERE type='battle_reward'")).rows[0].n
  })
  let clock=new Date('2026-12-12T02:30:00Z').getTime()
  Date.now=()=>clock;Math.random=()=>.5
  await setLevel(151)
  let before=await snapshot()
  await assert.rejects(battle(a,b),/PROTEÇÃO DE COMBATE/)
  await assert.rejects(battle(a,b,{expectedHp:{attackerHp:1,attackerMaxHp:1,defenderHp:1,defenderMaxHp:1},useLiveHp:true}),/PROTEÇÃO DE COMBATE/)
  assert.deepEqual(await snapshot(),before)
  // Weaker player may initiate regardless of the gap.
  assert.equal((await battle(b,a)).ok,true)
  await resetHp();await setLevel(150)
  const concurrent=await Promise.allSettled([battle(a,b),battle(a,b)])
  assert.equal(concurrent.filter(x=>x.status==='fulfilled'&&x.value.ok&&x.value.winner.jid===a).length,1)
  assert.equal(concurrent.filter(x=>x.status==='rejected'&&/já venceu/.test(String(x.reason))).length,1)
  await resetHp();await clearCd()
  before=await snapshot()
  await assert.rejects(battle(a,b),/já venceu/)
  assert.deepEqual(await snapshot(),before)
  // Midnight in Sao Paulo, not midnight UTC.
  clock=new Date('2026-12-12T03:01:00Z').getTime()
  const next=await battle(a,b)
  assert.equal(next.ok,true);assert.equal(next.winner.jid,a)
  await resetHp();await clearCd();await setLevel(130)
  assert.equal((await battle(a,b)).ok,true)
  console.log('ALPHA_V2_PVP_LEVEL_PROTECTION_OK')
 }finally{Date.now=realNow;Math.random=realRandom;await db.end()}
})
