import test from 'node:test'
import assert from 'node:assert/strict'
import pg from 'pg'
const {Pool}=pg
import {createRaidLoteWorker} from '../src/neon/raid-lote-worker.js'
import {initRaidLoteStore,purchaseRaidLote,cancelRaidLote,endExpiredRaidLoteNow,reserveNextRaidLoteAttempt,settleRaidLoteAttempt,startTimedRaidLoteSession} from '../src/neon/raid-lote-store.js'

test('PostgreSQL real: pacote antecipado é atômico, idempotente e sem reembolso',async t=>{
  if(!process.env.RAID_LOTE_TEST_DATABASE_URL){
    t.skip('Requer PostgreSQL descartável e exclusivo do CI; nunca usar banco de produção')
    return
  }
  const db=new Pool({connectionString:process.env.RAID_LOTE_TEST_DATABASE_URL,max:4})
  const jid='5511999000001@s.whatsapp.net'
  const catalog=()=>[{level:75,minLevel:75,keyPrice:480000,keyId:'raid_key_75'}]
  const request={jid,level:75,attempts:10,requestKey:'postgres-real-purchase-0001',confirmed:true}
  try{
    await db.query('CREATE TABLE users(jid TEXT PRIMARY KEY,level INTEGER NOT NULL)')
    await db.query('CREATE TABLE player_carpinar(jid TEXT PRIMARY KEY REFERENCES users(jid),ends_at BIGINT NOT NULL)')
    await db.query('CREATE TABLE player_sleep(jid TEXT PRIMARY KEY REFERENCES users(jid),ends_at BIGINT NOT NULL)')
    await db.query('CREATE TABLE stats(jid TEXT PRIMARY KEY,hp BIGINT NOT NULL)')
    await db.query('CREATE TABLE inventories(jid TEXT NOT NULL,item_id TEXT NOT NULL,quantity INTEGER NOT NULL,PRIMARY KEY(jid,item_id))')
    await db.query('CREATE TABLE wallets(jid TEXT PRIMARY KEY,cash BIGINT NOT NULL,bank BIGINT NOT NULL)')
    await db.query('CREATE TABLE transactions(from_jid TEXT,to_jid TEXT,amount BIGINT,type TEXT,note TEXT)')
    await db.query('CREATE TABLE trevo_games(chat_jid TEXT,game_type TEXT,state JSONB NOT NULL)')
    await db.query('CREATE TABLE trevo_settings(key TEXT PRIMARY KEY,value JSONB NOT NULL,updated_at BIGINT)')
    await initRaidLoteStore(db)
    await db.query('INSERT INTO users VALUES($1,600)',[jid])
    await db.query('INSERT INTO stats VALUES($1,8000)',[jid])
    await db.query("INSERT INTO inventories VALUES($1,'raid_key_75',3)",[jid])
    await db.query('INSERT INTO wallets VALUES($1,2000000,4000000)',[jid])
    for(let n=0;n<3;n++)await db.query("INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES('raid_bot',$1,1000,'minigame','raid_75')",[jid])

    // Não permitir que o Raidlote seja ativado durante Carpinar.
    await db.query("INSERT INTO player_carpinar(jid,ends_at) VALUES($1,EXTRACT(EPOCH FROM NOW())::BIGINT+3600)",[jid])
    await assert.rejects(purchaseRaidLote(db,request,{getCatalog:catalog}),/carpindo/)
    assert.equal(Number((await db.query('SELECT cash FROM wallets WHERE jid=$1',[jid])).rows[0].cash),2000000)
    await db.query('DELETE FROM player_carpinar WHERE jid=$1',[jid])
    const first=await purchaseRaidLote(db,request,{getCatalog:catalog})
    assert.equal(first.alreadyPurchased,false)
    assert.equal(first.quote.totalPrice,3840000)
    assert.equal(first.quote.ownedKeysUsed,3)
    assert.equal(first.quote.keysToBuy,7)
    const second=await purchaseRaidLote(db,request,{getCatalog:catalog})
    assert.equal(second.alreadyPurchased,true)
    assert.equal(second.job.id,first.job.id)

    const wallet=(await db.query('SELECT cash,bank FROM wallets WHERE jid=$1',[jid])).rows[0]
    assert.equal(Number(wallet.cash),0)
    assert.equal(Number(wallet.bank),2160000)
    assert.equal(Number((await db.query('SELECT quantity FROM inventories WHERE jid=$1',[jid])).rows[0].quantity),0)
    assert.equal(Number((await db.query('SELECT balance FROM raid_lote_municipality WHERE id=1')).rows[0].balance),480000)
    assert.equal(Number((await db.query("SELECT COUNT(*) AS n FROM transactions WHERE type='raid_lote_service'")).rows[0].n),1)
    assert.equal(Number((await db.query("SELECT COUNT(*) AS n FROM raid_lote_jobs WHERE jid=$1",[jid])).rows[0].n),1)

    await assert.rejects(purchaseRaidLote(db,{...request,requestKey:'new-request-beyond-24h'},{getCatalog:catalog}),/Limite|andamento/)
    assert.ok(await cancelRaidLote(db,jid))
    assert.equal(Number((await db.query('SELECT bank FROM wallets WHERE jid=$1',[jid])).rows[0].bank),2160000)
    assert.equal(Number((await db.query('SELECT balance FROM raid_lote_municipality WHERE id=1')).rows[0].balance),480000)
    assert.equal((await db.query('SELECT status FROM raid_lote_jobs WHERE id=$1',[first.job.id])).rows[0].status,'cancelled')

    // Segunda conta fictícia no banco descartável: 10 vitórias sequenciais,
    // com liquidação repetida para comprovar idempotência e término exato.
    const secondJid='5511999000002@s.whatsapp.net'
    await db.query('INSERT INTO users VALUES($1,600)',[secondJid])
    await db.query('INSERT INTO stats VALUES($1,8000)',[secondJid])
    await db.query('INSERT INTO wallets VALUES($1,6000000,0)',[secondJid])
    for(let n=0;n<3;n++)await db.query(
      "INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES('raid_bot',$1,1000,'minigame','raid_75')",[secondJid])
    const batch=await purchaseRaidLote(db,{
      jid:secondJid,level:75,attempts:10,requestKey:'postgres-real-ten-rounds-0002',confirmed:true
    },{getCatalog:catalog})
    assert.equal(batch.quote.totalPrice,5280000)
    for(let i=1;i<=10;i++){
      const next=await reserveNextRaidLoteAttempt(db,batch.job.id)
      assert.equal(next.status,'reserved')
      assert.equal(Number(next.attempt.seq),i)
      const at=1000000+i
      await db.query("UPDATE raid_lote_attempts SET status='active',raid_started_at_ms=$2,reward_summary=$3::jsonb WHERE id=$1",[
        next.attempt.id,at,JSON.stringify({rewards:[{cash:1000,exp:600}]})
      ])
      await db.query('INSERT INTO trevo_games(chat_jid,game_type,state) VALUES($1,$2,$3::jsonb)',[
        next.attempt.raid_chat,'raid:75',JSON.stringify({
          mode:'lote',loteAttemptId:next.attempt.id,startedAt:at,status:'completed'
        })
      ])
      const settled=await settleRaidLoteAttempt(db,next.attempt.id)
      assert.equal(settled.status,'won')
      assert.equal(settled.wins,i)
      assert.equal(settled.jobStatus,i===10?'won':'running')
      const replay=await settleRaidLoteAttempt(db,next.attempt.id)
      assert.equal(replay.status,'already_settled')
    }
    assert.equal((await db.query('SELECT status FROM raid_lote_jobs WHERE id=$1',[batch.job.id])).rows[0].status,'won')
    assert.equal(Number((await db.query('SELECT COUNT(*) AS n FROM raid_lote_attempts WHERE job_id=$1',[batch.job.id])).rows[0].n),10)
    assert.equal(Number((await db.query('SELECT cash FROM wallets WHERE jid=$1',[secondJid])).rows[0].cash),720000)

    // Integração do worker com Postgres real e combate sintético de duas rodadas:
    // preserva a fila/identidade do motor, mas não substitui teste do motor games.js.
    const workerJid='5511999000003@s.whatsapp.net'
    await db.query('INSERT INTO users VALUES($1,600)',[workerJid])
    await db.query('INSERT INTO stats VALUES($1,8000)',[workerJid])
    await db.query('INSERT INTO wallets VALUES($1,2000000,0)',[workerJid])
    for(let n=0;n<3;n++)await db.query(
      "INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES('raid_bot',$1,1000,'minigame','raid_75')",[workerJid])
    const queued=await purchaseRaidLote(db,{
      jid:workerJid,level:75,attempts:2,requestKey:'postgres-worker-restart-0003',confirmed:true
    },{getCatalog:catalog})
    const startedIds=new Set()
    const startRaid=async(chat,jid,level,{loteAttemptId}={})=>{
      const existing=await db.query('SELECT state FROM trevo_games WHERE chat_jid=$1 AND game_type=$2',[chat,'raid:'+level])
      if(existing.rows.length)return existing.rows[0].state
      assert.equal(jid,workerJid)
      startedIds.add(loteAttemptId)
      const startedAt=Date.now()+startedIds.size
      const state={status:'active',mode:'lote',loteAttemptId,startedAt,round:0}
      await db.query('INSERT INTO trevo_games(chat_jid,game_type,state) VALUES($1,$2,$3::jsonb)',[
        chat,'raid:'+level,JSON.stringify(state)
      ])
      await db.query("UPDATE raid_lote_attempts SET status='active',raid_started_at_ms=$2 WHERE id=$1",[
        loteAttemptId,startedAt
      ])
      return state
    }
    const raidRound=async(chat,level)=>{
      const {rows}=await db.query('SELECT state FROM trevo_games WHERE chat_jid=$1 AND game_type=$2',[chat,'raid:'+level])
      const state=rows[0].state
      assert.equal(state.status,'active')
      state.round++
      if(state.round>=2){
        state.status='completed'
        await db.query("UPDATE raid_lote_attempts SET reward_summary=$2::jsonb WHERE id=$1",[
          state.loteAttemptId,JSON.stringify({rewards:[{cash:100,exp:60}]})
        ])
      }
      await db.query('UPDATE trevo_games SET state=$3::jsonb WHERE chat_jid=$1 AND game_type=$2',[
        chat,'raid:'+level,JSON.stringify(state)
      ])
      return {round:state.round,victory:state.status==='completed'}
    }
    const worker1=createRaidLoteWorker({db,startRaid,raidRound})
    assert.equal((await worker1.tickOnce()).errors,0)
    // Simula desligamento completo e reinicialização antes da segunda rodada.
    const worker2=createRaidLoteWorker({db,startRaid,raidRound})
    for(let n=0;n<9;n++)assert.equal((await worker2.tickOnce()).errors,0)
    const final=(await db.query('SELECT status,started,won_count FROM raid_lote_jobs WHERE id=$1',[queued.job.id])).rows[0]
    assert.equal(final.status,'won')
    assert.equal(Number(final.started),2)
    assert.equal(Number(final.won_count),2)
    assert.equal(startedIds.size,2)
    const completed=(await db.query('SELECT seq,status FROM raid_lote_attempts WHERE job_id=$1 ORDER BY seq',[queued.job.id])).rows
    assert.deepEqual(completed.map(x=>x.status),['won','won'])

    // Derrota após a primeira tentativa: proíbe nova reserva e qualquer estorno.
    const deadJid='5511999000004@s.whatsapp.net'
    await db.query('INSERT INTO users VALUES($1,600)',[deadJid])
    await db.query('INSERT INTO stats VALUES($1,8000)',[deadJid])
    await db.query('INSERT INTO wallets VALUES($1,3000000,0)',[deadJid])
    for(let n=0;n<3;n++)await db.query(
      "INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES('raid_bot',$1,1000,'minigame','raid_75')",[deadJid])
    const doomed=await purchaseRaidLote(db,{
      jid:deadJid,level:75,attempts:5,requestKey:'postgres-no-refund-death-0004',confirmed:true
    },{getCatalog:catalog})
    const death=await reserveNextRaidLoteAttempt(db,doomed.job.id)
    assert.equal(death.status,'reserved')
    await db.query("UPDATE raid_lote_attempts SET status='active',raid_started_at_ms=$2 WHERE id=$1",[
      death.attempt.id,456789
    ])
    await db.query('INSERT INTO trevo_games(chat_jid,game_type,state) VALUES($1,$2,$3::jsonb)',[
      death.attempt.raid_chat,'raid:75',JSON.stringify({
        status:'failed',failReason:'party_wipe',mode:'lote',
        loteAttemptId:death.attempt.id,startedAt:456789
      })
    ])
    const defeated=await settleRaidLoteAttempt(db,death.attempt.id)
    assert.equal(defeated.status,'lost')
    assert.equal(defeated.jobStatus,'lost')
    assert.equal((await reserveNextRaidLoteAttempt(db,doomed.job.id)).status,'inactive')
    assert.equal(Number((await db.query('SELECT COUNT(*) AS n FROM raid_lote_attempts WHERE job_id=$1',[doomed.job.id])).rows[0].n),1)
    assert.equal(Number((await db.query('SELECT cash FROM wallets WHERE jid=$1',[deadJid])).rows[0].cash),360000)
    assert.equal((await settleRaidLoteAttempt(db,death.attempt.id)).status,'already_settled')



    // V2: sessões contínuas e pagamento por tentativa no PostgreSQL isolado.
    const originalReboot=process.env.ALPHA_REBOOT_MODE
    process.env.ALPHA_REBOOT_MODE='classes_only'
    try{
      const v2Jid='5511999000042@s.whatsapp.net'
      const v2Catalog=()=>[{level:10,minLevel:10,keyPrice:2000,keyId:'chave_raid_10'}]
      await db.query('INSERT INTO users VALUES($1,100)',[v2Jid])
      await db.query('INSERT INTO stats VALUES($1,172)',[v2Jid])
      await db.query('INSERT INTO wallets VALUES($1,18395,0)',[v2Jid])
      for(let i=0;i<3;i++)await db.query(
        "INSERT INTO transactions(from_jid,to_jid,amount,type,note) VALUES('system',$1,2500,'minigame','raid_10')",
        [v2Jid]
      )
      const req={jid:v2Jid,level:10,durationHours:4,
        requestKey:'v2-timed-four-hours-idempotent',confirmed:true,usePet:false}
      await db.query("INSERT INTO player_carpinar(jid,ends_at) VALUES($1,EXTRACT(EPOCH FROM NOW())::BIGINT+3600)",[v2Jid])
      await assert.rejects(startTimedRaidLoteSession(db,req,{getCatalog:v2Catalog}),/carpindo/)
      await db.query('DELETE FROM player_carpinar WHERE jid=$1',[v2Jid])
      await db.query("INSERT INTO player_sleep(jid,ends_at) VALUES($1,EXTRACT(EPOCH FROM NOW())::BIGINT+3600)",[v2Jid])
      await assert.rejects(startTimedRaidLoteSession(db,req,{getCatalog:v2Catalog}),/dormindo/)
      assert.equal(Number((await db.query('SELECT cash FROM wallets WHERE jid=$1',[v2Jid])).rows[0].cash),18395)
      await db.query('DELETE FROM player_sleep WHERE jid=$1',[v2Jid])
      await assert.rejects(startTimedRaidLoteSession(db,{...req,quotedPlayerLevel:99},{getCatalog:v2Catalog}),/nível mudou/)
      const plan=await startTimedRaidLoteSession(db,{...req,quotedPlayerLevel:100},{getCatalog:v2Catalog})
      assert.equal(plan.firstPrice.totalPrice,2200)
      assert.equal(plan.job.duration_hours,4)
      const row=(await db.query('SELECT * FROM raid_lote_jobs WHERE id=$1',[plan.job.id])).rows[0]
      assert.equal(row.billing_mode,'per_attempt')
      assert.equal(row.use_pet,false)
      assert.equal(row.reward_rule_version,'v2-relative-b1')
      assert.equal(row.reward_player_level,100)
      await db.query('UPDATE users SET level=101 WHERE jid=$1',[v2Jid])
      await assert.rejects(startTimedRaidLoteSession(db,{...req,usePet:true},{getCatalog:v2Catalog}),/parâmetros divergentes/)
      assert.equal(Number(row.requested),1000000)
      assert.ok(row.next_attempt_at instanceof Date)
      assert.ok(Math.abs(row.next_attempt_at.getTime()-row.created_at.getTime())<3000)
      assert.ok(row.session_ends_at.getTime()-row.created_at.getTime()>=239*60000)
      assert.equal(Number((await db.query('SELECT cash FROM wallets WHERE jid=$1',[v2Jid])).rows[0].cash),18395)
      const replay=await startTimedRaidLoteSession(db,req,{getCatalog:v2Catalog})
      assert.equal(replay.alreadyPurchased,true)
      assert.equal(replay.job.id,plan.job.id)
      await db.query("INSERT INTO player_sleep(jid,ends_at) VALUES($1,EXTRACT(EPOCH FROM NOW())::BIGINT+3600)",[v2Jid])
      assert.equal((await reserveNextRaidLoteAttempt(db,plan.job.id,{getCatalog:v2Catalog})).status,'player_busy')
      assert.equal(Number((await db.query('SELECT cash FROM wallets WHERE jid=$1',[v2Jid])).rows[0].cash),18395)
      await db.query('DELETE FROM player_sleep WHERE jid=$1',[v2Jid])
      const next=await reserveNextRaidLoteAttempt(db,plan.job.id,{getCatalog:v2Catalog})
      assert.equal(next.status,'reserved')
      assert.equal(Number(next.attempt.seq),1)
      assert.equal(next.attempt.reward_player_level,100)
      assert.equal(next.attempt.reward_rule_version,'v2-relative-b1')
      const frozen=(await db.query('SELECT reward_rule_version,reward_player_level FROM raid_lote_attempts WHERE id=$1',[next.attempt.id])).rows[0]
      assert.equal(frozen.reward_player_level,100)
      assert.equal(Number((await db.query('SELECT cash FROM wallets WHERE jid=$1',[v2Jid])).rows[0].cash),16195)
      assert.equal((await reserveNextRaidLoteAttempt(db,plan.job.id,{getCatalog:v2Catalog})).status,'resume')
      const gameStart=1700000000123
      await db.query("UPDATE raid_lote_attempts SET status='active',raid_started_at_ms=$2,reward_summary=$3::jsonb WHERE id=$1",
        [next.attempt.id,gameStart,JSON.stringify({rewards:[{cash:2200,exp:360}]})])
      await db.query('INSERT INTO trevo_games(chat_jid,game_type,state) VALUES($1,$2,$3::jsonb)',
        [next.attempt.raid_chat,'raid:10',JSON.stringify({
          status:'completed',mode:'lote',loteAttemptId:next.attempt.id,startedAt:gameStart
        })])
      assert.equal((await settleRaidLoteAttempt(db,next.attempt.id)).status,'won')
      assert.equal((await settleRaidLoteAttempt(db,next.attempt.id)).status,'already_settled')
      const nextImmediate=await reserveNextRaidLoteAttempt(db,plan.job.id,{getCatalog:v2Catalog})
      assert.equal(nextImmediate.status,'reserved')
      assert.equal(Number(nextImmediate.attempt.seq),2)
      const final=(await db.query('SELECT status,started,won_count,total_paid FROM raid_lote_jobs WHERE id=$1',[plan.job.id])).rows[0]
      assert.equal(final.status,'running')
      assert.equal(Number(final.started),2)
      assert.equal(Number(final.won_count),1)
      assert.equal(Number(final.total_paid),4400)
      assert.equal(Number((await db.query('SELECT cash FROM wallets WHERE jid=$1',[v2Jid])).rows[0].cash),13995)
      // Restart after the last paid combat finished, with the session already expired.
      const secondStart=gameStart+60000
      await db.query("UPDATE raid_lote_attempts SET status='active',raid_started_at_ms=$2,reward_summary=$3::jsonb WHERE id=$1",
        [nextImmediate.attempt.id,secondStart,JSON.stringify({rewards:[{cash:2200,exp:360}]})])
      await db.query('INSERT INTO trevo_games(chat_jid,game_type,state) VALUES($1,$2,$3::jsonb)',
        [nextImmediate.attempt.raid_chat,'raid:10',JSON.stringify({status:'completed',mode:'lote',loteAttemptId:nextImmediate.attempt.id,startedAt:secondStart})])
      await db.query("UPDATE raid_lote_jobs SET session_ends_at=NOW()-INTERVAL '1 second' WHERE id=$1",[plan.job.id])
      assert.equal((await reserveNextRaidLoteAttempt(db,plan.job.id,{getCatalog:v2Catalog})).status,'resume')
      const ending=await settleRaidLoteAttempt(db,nextImmediate.attempt.id)
      assert.equal(ending.jobStatus,'completed')
      const finished=(await db.query('SELECT status,finished_at,current_attempt_id,won_count,total_paid FROM raid_lote_jobs WHERE id=$1',[plan.job.id])).rows[0]
      assert.equal(finished.status,'completed')
      assert.ok(finished.finished_at instanceof Date,'completed session must persist its finish time')
      assert.equal(finished.current_attempt_id,null)
      assert.equal(Number(finished.won_count),2)
      assert.equal(Number(finished.total_paid),4400)
      assert.equal((await settleRaidLoteAttempt(db,nextImmediate.attempt.id)).status,'already_settled')
      assert.equal((await reserveNextRaidLoteAttempt(db,plan.job.id,{getCatalog:v2Catalog})).status,'inactive')
      assert.deepEqual((await db.query('SELECT status,finished_at,current_attempt_id,won_count,total_paid FROM raid_lote_jobs WHERE id=$1',[plan.job.id])).rows[0],finished)
      assert.equal(Number((await db.query('SELECT cash FROM wallets WHERE jid=$1',[v2Jid])).rows[0].cash),13995)
      // Sessões de 4h precisam comportar MAIS DE DEZ tentativas sem estourar
      // os CHECKs legados em started/owned_keys_spent/keys_bought/won_count.
      await db.query('UPDATE raid_lote_jobs SET started=11,won_count=11,keys_bought=11,owned_keys_spent=11 WHERE id=$1',[plan.job.id])
      const overTen=(await db.query('SELECT started,won_count,keys_bought,owned_keys_spent FROM raid_lote_jobs WHERE id=$1',[plan.job.id])).rows[0]
      assert.equal(Number(overTen.started),11)
      assert.equal(Number(overTen.keys_bought),11)
      assert.equal(Number(overTen.owned_keys_spent),11)

      // A saída voluntária preserva a vitória anterior, a cobrança e o HP.
      const stop=await startTimedRaidLoteSession(db,{...req,requestKey:'v2-stop-expired-active-0001'},{getCatalog:v2Catalog})
      assert.equal((await endExpiredRaidLoteNow(db,v2Jid)).status,'not_expired')
      const previous=await reserveNextRaidLoteAttempt(db,stop.job.id,{getCatalog:v2Catalog})
      await db.query("UPDATE raid_lote_attempts SET status='active',raid_started_at_ms=$2,reward_summary=$3::jsonb WHERE id=$1",[previous.attempt.id,gameStart,JSON.stringify({rewards:[{cash:100,exp:60}]})])
      await db.query('INSERT INTO trevo_games(chat_jid,game_type,state) VALUES($1,$2,$3::jsonb)',[previous.attempt.raid_chat,'raid:10',JSON.stringify({status:'completed',mode:'lote',loteAttemptId:previous.attempt.id,startedAt:gameStart})])
      await settleRaidLoteAttempt(db,previous.attempt.id)
      const last=await reserveNextRaidLoteAttempt(db,stop.job.id,{getCatalog:v2Catalog})
      await db.query("UPDATE raid_lote_attempts SET status='active',raid_started_at_ms=$2 WHERE id=$1",[last.attempt.id,secondStart])
      await db.query('INSERT INTO trevo_games(chat_jid,game_type,state) VALUES($1,$2,$3::jsonb)',[last.attempt.raid_chat,'raid:10',JSON.stringify({status:'active',mode:'lote',loteAttemptId:last.attempt.id,startedAt:secondStart,host:v2Jid,players:{[v2Jid]:{heals:3}},hp:1000})])
      await db.query("UPDATE raid_lote_jobs SET session_ends_at=NOW()-INTERVAL '1 second' WHERE id=$1",[stop.job.id])
      const beforeStop=(await db.query('SELECT cash,bank FROM wallets WHERE jid=$1',[v2Jid])).rows[0]
      const beforeHp=(await db.query('SELECT hp FROM stats WHERE jid=$1',[v2Jid])).rows[0]
      assert.equal((await endExpiredRaidLoteNow(db,'5511999999999@s.whatsapp.net')).status,'inactive')
      const results=await Promise.all([endExpiredRaidLoteNow(db,v2Jid),endExpiredRaidLoteNow(db,v2Jid)])
      assert.deepEqual(results.map(r=>r.status).sort(),['cancelled','inactive'])
      assert.equal(results.find(r=>r.status==='cancelled').wins,1)
      const stopped=(await db.query('SELECT status,current_attempt_id,won_count,total_paid FROM raid_lote_jobs WHERE id=$1',[stop.job.id])).rows[0]
      assert.equal(stopped.status,'cancelled');assert.equal(stopped.current_attempt_id,null)
      assert.equal(Number(stopped.won_count),1);assert.equal(Number(stopped.total_paid),4400)
      const aborted=(await db.query('SELECT status,reward_summary FROM raid_lote_attempts WHERE id=$1',[last.attempt.id])).rows[0]
      assert.equal(aborted.status,'lost');assert.equal(aborted.reward_summary.aborted,true)
      assert.equal(aborted.reward_summary.abortedPotionUses,3);assert.deepEqual(aborted.reward_summary.rewards,[])
      assert.equal((await db.query('SELECT state FROM trevo_games WHERE chat_jid=$1',[last.attempt.raid_chat])).rows[0].state.status,'failed')
      assert.deepEqual((await db.query('SELECT cash,bank FROM wallets WHERE jid=$1',[v2Jid])).rows[0],beforeStop)
      assert.deepEqual((await db.query('SELECT hp FROM stats WHERE jid=$1',[v2Jid])).rows[0],beforeHp)
      assert.equal((await settleRaidLoteAttempt(db,last.attempt.id)).status,'already_settled')
      assert.equal((await reserveNextRaidLoteAttempt(db,stop.job.id,{getCatalog:v2Catalog})).status,'inactive')
      assert.equal(Number((await db.query('SELECT COUNT(*) AS n FROM raid_lote_notice_outbox WHERE job_id=$1',[stop.job.id])).rows[0].n),1)

      // Se a última rodada venceu antes do comando, a vitória é liquidada.
      const win=await startTimedRaidLoteSession(db,{...req,requestKey:'v2-stop-expired-won-0002'},{getCatalog:v2Catalog})
      const wonAttempt=await reserveNextRaidLoteAttempt(db,win.job.id,{getCatalog:v2Catalog})
      await db.query("UPDATE raid_lote_attempts SET status='active',raid_started_at_ms=$2,reward_summary=$3::jsonb WHERE id=$1",[wonAttempt.attempt.id,gameStart,JSON.stringify({rewards:[{cash:100,exp:60}]})])
      await db.query('INSERT INTO trevo_games(chat_jid,game_type,state) VALUES($1,$2,$3::jsonb)',[wonAttempt.attempt.raid_chat,'raid:10',JSON.stringify({status:'completed',mode:'lote',loteAttemptId:wonAttempt.attempt.id,startedAt:gameStart})])
      await db.query("UPDATE raid_lote_jobs SET session_ends_at=NOW()-INTERVAL '1 second' WHERE id=$1",[win.job.id])
      assert.deepEqual(await endExpiredRaidLoteNow(db,v2Jid),{status:'settled',result:'won'})
      assert.equal(Number((await db.query('SELECT won_count FROM raid_lote_jobs WHERE id=$1',[win.job.id])).rows[0].won_count),1)

      // Sem sala iniciada, encerra a reserva já paga sem criar novo combate.
      const reserved=await startTimedRaidLoteSession(db,{...req,requestKey:'v2-stop-expired-reserved-0003'},{getCatalog:v2Catalog})
      const rsv=await reserveNextRaidLoteAttempt(db,reserved.job.id,{getCatalog:v2Catalog})
      await db.query("UPDATE raid_lote_jobs SET session_ends_at=NOW()-INTERVAL '1 second' WHERE id=$1",[reserved.job.id])
      assert.equal((await endExpiredRaidLoteNow(db,v2Jid)).status,'cancelled')
      assert.equal((await db.query('SELECT status FROM raid_lote_attempts WHERE id=$1',[rsv.attempt.id])).rows[0].status,'lost')
      assert.equal((await db.query('SELECT state FROM trevo_games WHERE chat_jid=$1',[rsv.attempt.raid_chat])).rowCount,0)

    }finally{
      if(originalReboot===undefined)delete process.env.ALPHA_REBOOT_MODE
      else process.env.ALPHA_REBOOT_MODE=originalReboot
    }

  }finally{await db.end()}
})
