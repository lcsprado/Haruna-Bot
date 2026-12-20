import test from 'node:test'
import assert from 'node:assert/strict'

// Execução restrita ao serviço PostgreSQL descartável definido no workflow.
const dsn=process.env.ALPHA_CLT_TEST_DATABASE_URL
test('CLT premium PostgreSQL: turno antigo congelado, pagamento novo e coleta idempotente',async t=>{
  if(!dsn){t.skip('requires disposable CLT PostgreSQL');return}
  const u=new URL(dsn)
  assert.ok(['postgres:','postgresql:'].includes(u.protocol))
  assert.equal(u.hostname,'127.0.0.1')
  assert.equal(u.port,'5432')
  assert.equal(u.pathname,'/alpha_reboot_ci')
  assert.equal(u.search,'')
  assert.equal(process.env.DATABASE_URL,dsn)
  assert.equal(process.env.ALPHA_REBOOT_MODE,'classes_only')
  assert.equal(process.env.ALPHA_REBOOT_DB_CONFIRMED,'isolated-v2')
  assert.notEqual(process.env.ALPHA_REBOOT_ALLOW_WHATSAPP,'cutover-approved')
  const {db,initDatabase,initCommunityPack,ensureUser}=await import('../src/neon/db.js')
  const {initProgression,buyCar,hireCltUberDriver,startCltUberShift,startCltUberShiftsAuto,collectCltUber,getCltUberStatus,carCatalogText}=await import('../src/neon/progression.js')
  const jid='5511000095631@s.whatsapp.net',other='5511000095632@s.whatsapp.net'
  const originalNow=Date.now
  try{
    try{await initDatabase()}catch(e){
      if(!/relation ["']?(pets|pet_collection)["']? does not exist/i.test(String(e.message||'')))throw e
    }
    await initCommunityPack()
    await initDatabase()
    await initProgression()
    await ensureUser(jid,'CLT QA');await ensureUser(other,'CLT QA isolamento')
    await db.query('UPDATE users SET level=312 WHERE jid=$1',[jid])
    await db.query('UPDATE wallets SET cash=20000000 WHERE jid=$1',[jid])
    const ids=['lamborghini_revuelto','mclaren_p1','hipercarro']
    for(const [i,id] of ids.entries()){
      await buyCar(jid,id)
      await db.query('UPDATE user_cars SET acquired_at=$1 WHERE jid=$2 AND car_id=$3',[1000+i,jid,id])
      await hireCltUberDriver(jid,'3')
    }
    const cash=async who=>Number((await db.query('SELECT cash FROM wallets WHERE jid=$1',[who])).rows[0].cash)
    const initial=await cash(jid),otherInitial=await cash(other)
    let clock=originalNow()
    Date.now=()=>clock
    let r=await startCltUberShift(jid,1,2)
    assert.equal(r.car.id,'mclaren_p1');assert.equal(r.estimated8h,176000)
    // Fixture representa um turno já aberto pela versão anterior, com snapshot original.
    await db.query('UPDATE clt_uber_drivers SET shift_trip_net=3424 WHERE jid=$1 AND car_id=$2',[jid,'mclaren_p1'])
    clock+=4*3600*1000
    const status=await getCltUberStatus(jid)
    assert.equal(Number(status.drivers[0].shift_trip_net),3424)
    assert.equal(Number(status.drivers[0].accrued),68480)
    assert.equal((await collectCltUber(jid)).total,68480)
    assert.equal((await collectCltUber(jid)).total,0)
    await assert.rejects(startCltUberShift(jid,2,2),/turno/)
    clock+=4*3600*1000
    assert.equal((await collectCltUber(jid)).total,68480)
    assert.equal((await collectCltUber(jid)).total,0)
    r=await startCltUberShift(jid,1,2)
    assert.equal(r.estimated8h,176000)
    const newStatus=await getCltUberStatus(jid)
    assert.equal(Number(newStatus.drivers[0].shift_trip_net),4400)
    clock+=8*3600*1000
    assert.equal((await collectCltUber(jid)).total,176000)
    const auto=await startCltUberShiftsAuto(jid,'todos')
    assert.equal(auto.started.length,3)
    assert.deepEqual(Object.fromEntries(auto.started.map(x=>[x.car.id,x.estimated8h])),{hipercarro:232000,mclaren_p1:176000,lamborghini_revuelto:128000})
    const menu=await carCatalogText(jid,'QA')
    for(const value of ['128.000','176.000','232.000'])assert.ok(menu.includes('R$ '+value+'/turno'))
    clock+=4*3600*1000
    assert.equal((await collectCltUber(jid)).total,268000)
    assert.equal((await collectCltUber(jid)).total,0)
    clock+=4*3600*1000
    assert.equal((await collectCltUber(jid)).total,268000)
    assert.equal((await collectCltUber(jid)).total,0)
    assert.equal(await cash(jid),initial+136960+176000+536000)
    const ledger=(await db.query("SELECT count(*)::int AS entries,sum(amount)::bigint AS total FROM transactions WHERE type='clt_uber_collect' AND to_jid=$1",[jid])).rows[0]
    assert.equal(ledger.entries,5);assert.equal(Number(ledger.total),848960)
    assert.equal((await collectCltUber(other)).total,0);assert.equal(await cash(other),otherInitial)
    console.log('ALPHA_CLT_LUXURY_PG_OK',{old:136960,new:176000,auto:536000,ledger:848960})
  }finally{Date.now=originalNow;await db.end()}
})
