// Banco PostgreSQL temporário do GitHub Actions; jamais apontar para alpha_prod_v2.
import test from 'node:test'
import assert from 'node:assert/strict'
import {db} from '../src/neon/db.js'
import {STONES} from '../src/neon/enchantment-stones-catalog.js'
import {initMiningStore,buyMiningPickaxe,repairMiningPickaxe,startMiningExpedition,
  claimMiningExpedition,cancelMiningExpedition,grantMiningPickaxeReward,getMiningPickaxes} from '../src/neon/torre-mineracao-store.js'
import {assertMiningHomologation,miningActivityLock,assertNoActiveMining} from '../src/neon/torre-mineracao-activity.js'
import {handleMiningCommand} from '../src/neon/torre-mineracao-whatsapp.js'

const jid='test-player@local'
const key=(v)=>'homolog-pg-'+v
const getCash=async()=>Number((await db.query('SELECT cash FROM wallets WHERE jid=$1',[jid])).rows[0]?.cash||0)
const uses=async(id)=>Number((await db.query('SELECT uses_remaining FROM mining_pickaxes WHERE jid=$1 AND pickaxe_id=$2',[jid,id])).rows[0]?.uses_remaining??-1)
const committed=async()=>Number((await db.query("SELECT COUNT(*)::int AS n FROM mining_expeditions WHERE jid=$1 AND status='claimed'",[jid])).rows[0].n)
const run=async(fn)=>{const c=await db.connect();try{await c.query('BEGIN');await miningActivityLock(c,jid);const r=await fn(c);await c.query('ROLLBACK');return r}catch(e){await c.query('ROLLBACK');throw e}finally{c.release()}}

test('homologação PostgreSQL real: dinheiro, tempo, drops, idempotência e bloqueios',{skip:process.env.ALPHA_MINING_INTEGRATION_PG!=='1'},async(t)=>{
  assertMiningHomologation()
  assert.ok(['127.0.0.1','localhost','[::1]'].includes(new URL(process.env.DATABASE_URL).hostname),'Banco deve ser PostgreSQL local descartável')
  try{
    // Fixture exclusiva do banco descartável. Não usar initDatabase nem bancos reais.
    await db.query(`
      CREATE TABLE users (jid text primary key,push_name text not null default '',
        level integer not null default 100, exp integer not null default 0,
        updated_at bigint not null default 0);
      CREATE TABLE wallets (jid text primary key references users(jid),
        cash bigint not null default 0,bank bigint not null default 0,
        updated_at bigint not null default 0);
      CREATE TABLE stats (jid text primary key references users(jid),
        class_id text not null default 'warrior',class_applied boolean not null default false);
      CREATE TABLE alpha_xp_boosts (jid text primary key,bonus_percent integer not null default 0,
        bonus_remaining integer not null default 0,expires_at bigint not null default 0);
      CREATE TABLE player_class_levels (jid text,class_id text,level integer not null default 1,
        xp integer not null default 0, primary key(jid,class_id));
      CREATE TABLE player_hero_mode (jid text primary key,hero_species text);
      CREATE TABLE pet_collection (jid text,species text);
      CREATE TABLE items (id text primary key);
      CREATE TABLE inventories (jid text not null references users(jid),item_id text not null references items(id),
        quantity integer not null default 0,primary key(jid,item_id));
      CREATE TABLE transactions (id bigserial primary key,from_jid text not null,to_jid text not null,
        amount bigint not null,type text not null,note text);
      CREATE TABLE player_sleep (jid text primary key,ends_at bigint not null);
      CREATE TABLE player_carpinar (jid text primary key,ends_at bigint not null);
      CREATE TABLE raid_lote_jobs (jid text,status text not null);
      CREATE TABLE trevo_games (jid text,game_type text,state jsonb);
      CREATE TABLE trevo_settings(key text primary key,value jsonb NOT NULL DEFAULT '{}'::jsonb,updated_at bigint NOT NULL DEFAULT 0);
    `)
    await initMiningStore(db)
    await db.query("INSERT INTO users(jid,push_name,level,exp) VALUES($1,'Teste',100,0)",[jid])
    await db.query("INSERT INTO wallets(jid,cash,bank) VALUES($1,0,0)",[jid])
    await db.query("INSERT INTO stats(jid) VALUES($1)",[jid])
    await db.query('INSERT INTO items(id) SELECT unnest($1::text[])',[Object.keys(STONES)])

    await t.test('não compra sem saldo, sem gerar registros parciais',async()=>{
      await assert.rejects(buyMiningPickaxe(db,{jid,pickaxeId:'madeira',key:key('buy-poor')}),/insuficiente/)
      assert.equal((await getMiningPickaxes(db,jid)).length,0)
    })
    await db.query('UPDATE wallets SET cash=30000 WHERE jid=$1',[jid])

    await t.test('compra e replay debitam uma única vez',async()=>{
      const input={jid,pickaxeId:'madeira',key:key('buy-wood')}
      const bought=await buyMiningPickaxe(db,input)
      assert.equal(bought.status,'bought')
      assert.equal(await getCash(),28000)
      assert.equal((await buyMiningPickaxe(db,input)).repeated,true)
      assert.equal(await getCash(),28000)
      assert.equal(await uses('madeira'),12)
      await assert.rejects(buyMiningPickaxe(db,{...input,pickaxeId:'ferro'}),/divergente/)
      assert.equal(await getCash(),28000)
      await assert.rejects(buyMiningPickaxe(db,{jid,pickaxeId:'diamante',key:key('buy-diamond')}),/nao esta a venda/)
    })

    await t.test('início bloqueia sono, carpinar, raidlote e raid manual',async()=>{
      const start=(v)=>startMiningExpedition(db,{jid,pickaxeId:'madeira',key:key('blocked-'+v)})
      await db.query('INSERT INTO player_sleep(jid,ends_at) VALUES($1,EXTRACT(EPOCH FROM NOW())::bigint+300)',[jid])
      await assert.rejects(start('sleep'),/dormindo/)
      await db.query('DELETE FROM player_sleep WHERE jid=$1',[jid])
      await db.query('INSERT INTO player_carpinar(jid,ends_at) VALUES($1,EXTRACT(EPOCH FROM NOW())::bigint+300)',[jid])
      await assert.rejects(start('carp'),/carpindo/)
      await db.query('DELETE FROM player_carpinar WHERE jid=$1',[jid])
      await db.query("INSERT INTO raid_lote_jobs(jid,status) VALUES($1,'running')",[jid])
      await assert.rejects(start('lote'),/Raidlote/)
      await db.query('DELETE FROM raid_lote_jobs WHERE jid=$1',[jid])
      await db.query("INSERT INTO trevo_games(jid,game_type,state) VALUES($1,'raid',jsonb_build_object('status','active','players',jsonb_build_object($1::text,true)))",[jid])
      await assert.rejects(start('raid'),/Raid/)
      await db.query('DELETE FROM trevo_games WHERE jid=$1',[jid])
      assert.equal(await uses('madeira'),12)
    })

    await t.test('início único, guard recíproco e ausência de resgate antecipado',async()=>{
      const input={jid,pickaxeId:'madeira',key:key('start-wood')}
      const first=await startMiningExpedition(db,input)
      assert.equal(first.usesAfter,11)
      assert.equal(await uses('madeira'),11)
      assert.equal((await startMiningExpedition(db,input)).repeated,true)
      assert.equal(await uses('madeira'),11)
      await assert.rejects(startMiningExpedition(db,{...input,key:key('start-second')}),/anterior/)
      await assert.rejects(run(c=>assertNoActiveMining(c,jid)),/minerando/)
      const early=await claimMiningExpedition(db,jid)
      assert.equal(early.status,'running')
      assert.equal(await getCash(),28000)
    })

    await t.test('um resgate real paga R$ 2.250, XP base e drops por ciclo',async()=>{
      // Simulação de passagem de 1 hora APENAS nos dados efêmeros de homologação.
      await db.query("UPDATE mining_expeditions SET started_at=EXTRACT(EPOCH FROM NOW())::bigint-3610,ends_at=EXTRACT(EPOCH FROM NOW())::bigint-10 WHERE jid=$1 AND status='running'",[jid])
      const claimed=await claimMiningExpedition(db,jid)
      assert.equal(claimed.status,'claimed')
      assert.equal(claimed.cash,2250)
      assert.equal(claimed.awardedXp,150)
      assert.equal(await getCash(),30250)
      assert.equal((await db.query('SELECT exp FROM users WHERE jid=$1',[jid])).rows[0].exp,150)
      assert.equal(await committed(),1)
      assert.equal((await claimMiningExpedition(db,jid)).status,'none')
      assert.equal(await getCash(),30250)
      assert.equal((await db.query('SELECT exp FROM users WHERE jid=$1',[jid])).rows[0].exp,150)
      const stones=Number((await db.query('SELECT COALESCE(SUM(quantity),0)::int AS n FROM inventories WHERE jid=$1',[jid])).rows[0].n)
      assert.equal(stones,Object.values(claimed.stones).reduce((n,x)=>n+x,0))
      assert.ok(stones>=0&&stones<=12)
    })

    await t.test('reparo proporcional e replay não cobra novamente',async()=>{
      const input={jid,pickaxeId:'madeira',key:key('repair-wood')}
      const repaired=await repairMiningPickaxe(db,input)
      assert.equal(repaired.costCash,300)
      assert.equal(await getCash(),29950)
      assert.equal(await uses('madeira'),12)
      assert.equal((await repairMiningPickaxe(db,input)).repeated,true)
      assert.equal(await getCash(),29950)
    })

    await t.test('cancelamento não premia nem devolve resistência',async()=>{
      await startMiningExpedition(db,{jid,pickaxeId:'madeira',key:key('start-cancel')})
      assert.equal(await uses('madeira'),11)
      assert.equal((await cancelMiningExpedition(db,jid)).status,'cancelled')
      assert.equal((await claimMiningExpedition(db,jid)).status,'none')
      assert.equal(await getCash(),29950)
      assert.equal(await uses('madeira'),11)
    })

    await t.test('concessão de Ouro Cerco / Diamante Evento sem venda',async()=>{
      const first=await grantMiningPickaxeReward(db,{jid,pickaxeId:'ouro',source:'cerco',key:key('cerco-gold')})
      assert.equal(first.status,'granted')
      assert.equal((await grantMiningPickaxeReward(db,{jid,pickaxeId:'ouro',source:'cerco',key:key('cerco-gold')})).repeated,true)
      assert.equal((await grantMiningPickaxeReward(db,{jid,pickaxeId:'ouro',source:'cerco',key:key('cerco-new')})).status,'already_owned')
      const diamond=await grantMiningPickaxeReward(db,{jid,pickaxeId:'diamante',source:'evento_inaugural',key:key('event-diamond')})
      assert.equal(diamond.status,'granted')
      await assert.rejects(grantMiningPickaxeReward(db,{jid,pickaxeId:'diamante',source:'cerco',key:key('wrong-source')}),/Origem/)
      assert.equal(await uses('ouro'),15)
      assert.equal(await uses('diamante'),16)
    })

    await t.test('concorrência de dois inícios permite uma expedição, não duas',async()=>{
      const reqs=[key('concurrent1'),key('concurrent2')].map(k=>
        startMiningExpedition(db,{jid,pickaxeId:'madeira',key:k}))
      const both=await Promise.allSettled(reqs)
      assert.equal(both.filter(x=>x.status==='fulfilled').length,1)
      assert.equal(both.filter(x=>x.status==='rejected').length,1)
      assert.equal(await uses('madeira'),10)
      assert.equal((await db.query("SELECT COUNT(*)::int AS n FROM mining_expeditions WHERE jid=$1 AND status='running'",[jid])).rows[0].n,1)
    })

    await t.test('roteador WhatsApp simulado consulta menus, status e faz compra uma vez',async()=>{
      const sent=[]
      const reply=async message=>sent.push(message)
      const ctx={db,sender:jid,chat:'homolog@g.us',messageId:'msg-menu-001',reply}
      assert.equal(await handleMiningCommand({...ctx,cmd:'picaretas'}),true)
      assert.match(sent.at(-1),/PICARETAS DA TORRE/)
      assert.match(sent.at(-1),/Madeira/)
      assert.match(sent.at(-1),/Cerco/)
      assert.equal(await handleMiningCommand({...ctx,cmd:'minerar',args:['status']}),true)
      assert.match(sent.at(-1),/MINERAÇÃO EM ANDAMENTO/)
      assert.equal(await handleMiningCommand({...ctx,cmd:'minerar',args:['resgatar']}),true)
      assert.match(sent.at(-1),/ainda não acabou/)
      const before=await getCash()
      const buyInput={...ctx,cmd:'comprarpicareta',args:['ferro'],messageId:'msg-buy-ferro-001'}
      assert.equal(await handleMiningCommand(buyInput),true)
      assert.equal(await handleMiningCommand(buyInput),true)
      assert.equal(await getCash(),before-7500)
      assert.equal(await uses('ferro'),13)
      assert.match(sent.at(-1),/PICARETA COMPRADA/)
    })

  }finally{await db.end()}
})


import {handleMiningDurationFlow} from '../src/neon/torre-mineracao-whatsapp.js'
import {miningQuote} from '../src/neon/torre-mineracao-4h.js'
function mockMiningMenu({owned=[{...miningQuote('aco'),usesRemaining:5},{...miningQuote('obsidiana'),usesRemaining:15}],running=null}={}){
 let flow=null,starts=[],messages=[]
 const deps={own:async()=>owned,status:async()=>running,start:async(_db,params)=>{starts.push(params);return {usesAfter:5}}}
 const base={db:null,sender:'test-player',chat:'test-chat',messageId:'test-message',reply:async text=>messages.push(text),setFlow:(stage,data)=>{flow={stage,data}},clearFlow:()=>{flow=null},deps}
 return {get flow(){return flow},starts,messages,open:args=>handleMiningCommand({...base,cmd:'minerar',args}),choose:input=>handleMiningDurationFlow({...base,...flow,input})}
}
test('menu inicial mostra somente picaretas do jogador; escolhe Obsidiana e 10h sem confirmação extra',async()=>{
 const m=mockMiningMenu()
 await m.open([])
 assert.equal(m.flow.stage,'mining_pickaxe')
 assert.deepEqual(m.flow.data.pickaxes,['aco','obsidiana'])
 assert.match(m.messages.at(-1),/Aço/)
 assert.match(m.messages.at(-1),/Obsidiana/)
 assert.doesNotMatch(m.messages.at(-1),/Madeira/)
 const key=m.flow.data.requestKey
 await m.choose('2')
 assert.equal(m.flow.stage,'mining_duration')
 assert.equal(m.flow.data.durations.length,13)
 assert.equal(m.flow.data.requestKey,key)
 assert.match(m.messages.at(-1),/87\.125/)
 assert.match(m.messages.at(-1),/99 — Voltar/)
 await m.choose('11')
 assert.equal(m.flow,null)
 assert.deepEqual(m.starts,[{jid:'test-player',pickaxeId:'obsidiana',durationSeconds:36000,key}])
 assert.match(m.messages.at(-1),/120 sorteios/)
 assert.match(m.messages.at(-1),/5\/15/)
})
test('menu de duração respeita resistência; opção inválida e voltar não iniciam sessão',async()=>{
 const m=mockMiningMenu()
 await m.open([])
 await m.choose('1')
 assert.equal(m.flow.data.durations.length,6)
 await m.choose('13')
 assert.equal(m.flow.stage,'mining_duration')
 assert.equal(m.starts.length,0)
 await m.choose('99')
 assert.equal(m.flow.stage,'mining_pickaxe')
 await m.choose('0')
 assert.equal(m.flow,null)
 assert.equal(m.starts.length,0)
})
test('sem picareta ou expedição em andamento não abre menu de compra/início',async()=>{
 const empty=mockMiningMenu({owned:[]})
 await empty.open([])
 assert.equal(empty.flow,null)
 assert.match(empty.messages.at(-1),/não possui picaretas/)
 const busy=mockMiningMenu({running:{pickaxe_id:'aco',remainingSeconds:3600,ready:false}})
 await busy.open([])
 assert.equal(busy.flow,null)
 assert.match(busy.messages.at(-1),/EM ANDAMENTO/)
 assert.equal(busy.starts.length,0)
})
test('comando direto continua aceitando duração; picareta sem resistência não inicia',async()=>{
 const m=mockMiningMenu()
 await m.open(['iniciar','obsidiana','10h'])
 assert.equal(m.starts[0].durationSeconds,36000)
 const exhausted=mockMiningMenu({owned:[{...miningQuote('aco'),usesRemaining:0}]})
 await exhausted.open([])
 await exhausted.choose('1')
 assert.match(exhausted.messages.at(-1),/Sem resistência/)
 assert.equal(exhausted.starts.length,0)
})


import {calculateCombatEquipment} from '../src/neon/db.js'
import {sumEnchants,getEquippedEnchants,previewEquipmentEnchantment} from '../src/neon/enchantments-alpha.js'
import {gearStatsWithEnchants} from '../src/neon/equipment-enchant-view.js'
test('percentuais entram no cálculo real do perfil, acumulador de combate e prévia',async()=>{
 const p={atk:1000,def:800,hp:100,max_hp:100,spd:10,class_applied:false,class_id:'warrior'}
 const base=calculateCombatEquipment(p)
 const rows=[{stone_id:'pedra_potencia_lendaria_alpha',quantity:2,upgrade_levels:[10,10]},{stone_id:'pedra_protecao_lendaria_alpha',quantity:2,upgrade_levels:[10,10]},{stone_id:'selo_poder_5pct_alpha_20261019',quantity:1}]
 const withStones=calculateCombatEquipment(p,{}, {},rows)
 assert.equal(withStones.effective_atk,Math.round(base.effective_atk*1.19))
 assert.equal(withStones.effective_def,Math.round(base.effective_def*1.14))
 assert.equal(withStones.attack_pct_bonus,.05)
 assert.equal(withStones.stone_atk_pct,.14)
 assert.equal(withStones.stone_def_pct,.14)
 const totals=await getEquippedEnchants({query:async()=>({rows})},'test-player',[])
 assert.equal(totals.atkPct,.14)
 assert.equal(totals.defPct,.14)
 assert.equal(totals.attackPct,.05)
 const decorated=gearStatsWithEnchants({atk:200},[rows[0]],STONES)
 assert.equal(decorated.atk,200)
 assert.ok(Math.abs(decorated.atkPct-.14)<1e-9)
 const preview=previewEquipmentEnchantment('espada_eclipse',1,[],'pedra_potencia_rara_alpha')
 assert.ok(preview)
 assert.equal(preview.before.atkPct,0)
 assert.equal(preview.after.atkPct,.02)
 assert.equal(sumEnchants(rows).defPct,.14)
})


import {classCombatHp,classPersistentHp} from '../src/neon/class-combat-balance.js'
test('Vitalidade mantém HP persistido, escala o HP atual sem curar e respeita teto global',async()=>{
 const p={atk:1000,def:800,hp:500,max_hp:1000,spd:10,class_applied:false,class_id:'warrior'}
 const rows=[{stone_id:'pedra_vitalidade_lendaria_alpha',quantity:2,upgrade_levels:[10,10]},{stone_id:'pedra_vitalidade_epica_alpha',quantity:2}]
 const base=calculateCombatEquipment(p),withStones=calculateCombatEquipment(p,{}, {},rows)
 assert.equal(withStones.effective_max_hp,Math.round(base.effective_max_hp*1.14))
 assert.equal(withStones.effective_hp,570)
 assert.equal(withStones.stone_hp_pct,.14)
 assert.equal(withStones.equipment_hp,base.equipment_hp)
 assert.equal(classPersistentHp(withStones.effective_hp,withStones.effective_max_hp,p.max_hp),500)
 assert.equal(classCombatHp(0,p.max_hp,withStones.effective_max_hp),0)
 assert.equal(classCombatHp(p.max_hp,p.max_hp,withStones.effective_max_hp),withStones.effective_max_hp)
 assert.equal(sumEnchants(rows).hpPct,.14)
 assert.equal((await getEquippedEnchants({query:async()=>({rows})},'test-player',[])).hpPct,.14)
 const gear=gearStatsWithEnchants({hp:200},[rows[0]],STONES)
 assert.equal(gear.hp,200);assert.ok(Math.abs(gear.hpPct-.14)<1e-9)
})
