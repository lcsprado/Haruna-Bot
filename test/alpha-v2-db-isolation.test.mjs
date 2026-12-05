import assert from 'node:assert/strict'
import test from 'node:test'
import {
  assertConnectedRebootDatabase,
  configureProductionV2Connection,
  rebootRuntimeLockKeys,
} from '../src/neon/reboot-classes-policy.js'

const target={reboot:true,databaseName:'alpha_prod_v2',cutover:true}
const legacy={reboot:false}

test('only a confirmed production writer receives write opt-in and its connection label',()=>{
  const address=new URL('postgresql://fixture@localhost/alpha_prod_v2?options=-c%20statement_timeout%3D1000')
  const untouched=new URL(address)
  configureProductionV2Connection(untouched,legacy)
  assert.equal(untouched.href,address.href)
  configureProductionV2Connection(address,target)
  assert.equal(address.searchParams.get('options'),'-c statement_timeout=1000 -c default_transaction_read_only=off')
  assert.equal(address.searchParams.get('application_name'),'alpha-v2-runtime')
})

test('the effective database must match the configured V2 target and accept writes',()=>{
  assert.throws(()=>assertConnectedRebootDatabase(legacy,{database_name:'alpha_prod_v2',read_only:'off'}),/cutover V2/)
  assert.throws(()=>assertConnectedRebootDatabase(target,{database_name:'other',read_only:'off'}),/difere/)
  assert.throws(()=>assertConnectedRebootDatabase(target,{database_name:'alpha_prod_v2',read_only:'on'}),/somente para leitura/)
  assert.doesNotThrow(()=>assertConnectedRebootDatabase(target,{database_name:'alpha_prod_v2',read_only:'off'}))
})

test('confirmed production sessions share one lock but still honor the existing session lock',()=>{
  const first=rebootRuntimeLockKeys('a',target)
  const second=rebootRuntimeLockKeys('b',target)
  assert.deepEqual(first,['trevo-whatsapp-v2:a',second[1]])
  assert.deepEqual(rebootRuntimeLockKeys('b',legacy),['trevo-whatsapp-v2:b'])
})

const testUrl=process.env.TEST_ALPHA_ISOLATION_DATABASE_URL
test('PostgreSQL rejects unmarked writes and allows only one official runtime', {skip:!testUrl},async()=>{
  const address=new URL(testUrl)
  assert.equal(address.hostname,'127.0.0.1','requires a disposable local database')
  assert.equal(address.pathname,'/alpha_prod_v2')
  const {default:pg}=await import('pg')
  const admin=new pg.Client({connectionString:address.href})
  const clients=[admin]

  async function connect(url){
    const c=new pg.Client({connectionString:url.href})
    clients.push(c)
    await c.connect()
    return c
  }

  const access=async c=>(await c.query("SELECT current_setting('transaction_read_only') AS mode")).rows[0].mode
  const acquire=async(c,key)=>(await c.query('SELECT pg_try_advisory_lock(hashtextextended($1,0)) AS locked',[key])).rows[0].locked
  try{
    await admin.connect()
    await admin.query('CREATE TABLE v2_isolation_fixture (amount integer NOT NULL)')
    await admin.query('ALTER DATABASE alpha_prod_v2 SET default_transaction_read_only TO on')
    const old=await connect(address)
    assert.equal(await access(old),'on')
    await assert.rejects(old.query('INSERT INTO v2_isolation_fixture VALUES (9000)'),{code:'25006'})
    await assert.rejects(old.query('CREATE TABLE legacy_fixture (id integer)'),{code:'25006'})

    const writerAddress=new URL(address)
    configureProductionV2Connection(writerAddress,target)
    const first=await connect(writerAddress)
    const second=await connect(writerAddress)
    assert.equal(await access(first),'off')
    assert.equal((await first.query('SHOW application_name')).rows[0].application_name,'alpha-v2-runtime')
    const [firstSession,global]=rebootRuntimeLockKeys('first',target)
    const [secondSession]=rebootRuntimeLockKeys('second',target)
    assert.equal(await acquire(first,firstSession),true)
    assert.equal(await acquire(first,global),true)
    assert.equal(await acquire(second,secondSession),true)
    assert.equal(await acquire(second,global),false)
    await first.query('INSERT INTO v2_isolation_fixture VALUES (44)')
    await assert.rejects(old.query('UPDATE v2_isolation_fixture SET amount=9000'),{code:'25006'})
    assert.equal((await old.query('SELECT amount FROM v2_isolation_fixture')).rows[0].amount,44)
  } finally{
    await Promise.allSettled(clients.map(c=>c.end()))
  }
})
