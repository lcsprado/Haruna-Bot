import test from 'node:test'
import assert from 'node:assert/strict'
const dsn=process.env.ALPHA_V2_TEST_DATABASE_URL
test('Web enchantment: real PostgreSQL, ownership, preview, limits, replay and replacement',async t=>{
 if(!dsn){t.skip('requires disposable V2 PostgreSQL');return}
 const url=new URL(dsn)
 assert.equal(url.hostname,'127.0.0.1');assert.equal(url.port,'5432');assert.equal(url.pathname,'/alpha_reboot_ci')
 assert.equal(process.env.DATABASE_URL,dsn);assert.equal(process.env.ALPHA_REBOOT_MODE,'classes_only');assert.equal(process.env.ALPHA_REBOOT_DB_CONFIRMED,'isolated-v2')
 const {db,initDatabase,initCommunityPack,ensureUser}=await import('../src/neon/db.js')
 const {initEnchantments,listWebEnchantOptions,applyWebEnchant,listAppliedStoneUpgrades}=await import('../src/neon/enchantments-alpha.js')
 const a='5511000000951@s.whatsapp.net',b='5511000000952@s.whatsapp.net',item='espada_aco'
 const force='pedra_forca_alpha',rare='pedra_forca_rara_alpha',crit='pedra_precisao_alpha',damage='pedra_furia_alpha',pct='pedra_potencia_alpha'
 try{
  try{await initDatabase()}catch(e){if(!/relation ["']?(pets|pet_collection)["']? does not exist/i.test(String(e.message)))throw e}
  await initCommunityPack();await initDatabase();await initEnchantments()
  await ensureUser(a,'CI');await ensureUser(b,'CI')
  for(const id of [item,force,rare,crit,damage,pct])await db.query('INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,3) ON CONFLICT(jid,item_id) DO UPDATE SET quantity=3',[a,id])
  await assert.rejects(listWebEnchantOptions(b,item),/indisponível/)
  const quote=async id=>{const o=(await listWebEnchantOptions(a,item)).options.find(x=>x.stoneId===id);assert.ok(o);return {...o,itemId:item}}
  const count=async id=>Number((await db.query('SELECT quantity FROM inventories WHERE jid=$1 AND item_id=$2',[a,id])).rows[0].quantity)
  const cash=async()=>String((await db.query('SELECT cash FROM wallets WHERE jid=$1',[a])).rows[0].cash)
  const before=await cash()
  const first=await quote(force),stale=await quote(crit)
  await assert.rejects(applyWebEnchant(b,first),/não possui/)
  const r=await Promise.all([applyWebEnchant(a,first),applyWebEnchant(a,first)])
  assert.equal(r.filter(x=>x.replayed===true).length,1);assert.equal(await count(force),2)
  await assert.rejects(applyWebEnchant(a,stale),/alterados/)
  assert.equal(await count(crit),3)
  await applyWebEnchant(a,await quote(crit));await applyWebEnchant(a,await quote(damage))
  let q=await listWebEnchantOptions(a,item)
  assert.equal(q.usedSlots,3);assert.equal(q.usedPercentage,2);assert.ok(!q.options.some(x=>x.stoneId===pct||x.stoneId===force))
  const replacement=await quote(rare);assert.equal(replacement.replaceId,force)
  await applyWebEnchant(a,replacement)
  assert.equal(await count(force),2);assert.equal(await count(rare),2);assert.equal(await cash(),before)
  const applied=await listAppliedStoneUpgrades(a);assert.equal(applied.length,3);assert.ok(applied.some(x=>x.stoneId===rare));assert.ok(!applied.some(x=>x.stoneId===force))
  assert.equal((await listAppliedStoneUpgrades(b)).length,0)
  console.log('ALPHA_V2_WEB_ENCHANT_APPLICATION_OK')
 }finally{await db.end()}
})
