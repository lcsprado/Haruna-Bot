import {getWebEventCenter} from '../src/neon/web-event-center.js'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {applyV2OwnerEvent,applyV2PetXpEvent} from '../src/neon/reboot-pet-xp-event.js'
import {raidLoteReward,raidLoteRelativeXp} from '../src/neon/raid-lote-policy.js'
import {formatNatalMenu,formatNatalHourglasses,formatNatalRanking,natalProductFromCode,handleNatalCommand} from '../src/neon/natal-alpha-menu.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {NATAL_START,NATAL_END,NATAL_EARN_RESUME,NATAL_EARN_END,natalEarnOpen,NATAL_PRODUCTS,NATAL_GROUP_LIMITS,NATAL_MISSIONS,natalDay,natalPhase,natalRaidMode,natalMissionEvent,natalCoopRaidEvent,natalMissionAdvance,natalMissionStatus,natalPurchasePlan,natalActivationPlan,natalActiveEffects,natalRuntimeEnabled,initNatalStore,reconcileNatalBalances,reconcileNatalMiningDays,natalMiningSlices,natalMiningClaimSeconds,awardNatalMining,reconcileNatalResumedSources,natalTransaction,awardNatalStars,buyNatalProduct,activateNatalProduct,readNatalStatus,readNatalRanking,natalMultiplier,natalIntervals,natalLinearBonus,readNatalIntervals,natalActivitySeconds,awardNatalTimedActivity} from '../src/neon/natal-alpha.js'
import {NATAL_PHASE2_END,NATAL_PHASE2_STONE_IDS} from '../src/neon/natal-alpha-phase2-policy.js'
import {raidV2EligibleRewards} from '../src/neon/reboot-economy-policy.js'
const now=NATAL_START+3600000
test('Natal Alpha: calendário BRT, teto teórico, regras aprovadas',()=>{
 assert.equal(natalPhase(NATAL_START-1),'before')
 assert.equal(natalDay(NATAL_START),'2026-12-01')
 assert.equal(natalDay(NATAL_END-1),'2026-12-24')
 assert.equal(natalPhase(NATAL_END),'reserved')
 assert.equal(natalEarnOpen(NATAL_END-1),true)
 assert.equal(natalEarnOpen(NATAL_END),false)
 assert.equal(natalEarnOpen(NATAL_EARN_RESUME-1),false)
 assert.equal(natalEarnOpen(NATAL_EARN_RESUME),true)
 assert.equal(natalEarnOpen(NATAL_EARN_END-1),true)
 assert.equal(natalEarnOpen(NATAL_EARN_END),false)
 assert.equal(natalRaidMode('raid30','2026-12-30'),'both')
 assert.equal(natalRaidMode('raid50','2026-12-30'),'both')
 assert.equal(natalRaidMode('raid60','2026-12-31'),'both')
 assert.equal(natalMissionEvent('raid',{completed:true,won:true,level:60,automatic:true},'2026-12-30')?.counter,'raid60')
 assert.equal((NATAL_END-NATAL_START)/86400000*20,480)
 assert.equal(NATAL_MISSIONS.filter(m=>!m.bonus).reduce((n,m)=>n+m.stars,0),20)
 assert.equal(NATAL_MISSIONS.find(m=>m.bonus).stars,10)
 assert.deepEqual(NATAL_GROUP_LIMITS,{silver:4,gold:2,supreme:1,stone:4,box:5,potion:3})
 assert.equal(natalRuntimeEnabled({ALPHA_REBOOT_MODE:'classes_only'}),false)
 assert.equal(natalRuntimeEnabled({ALPHA_REBOOT_MODE:'classes_only',ALPHA_NATAL_2026:'enabled'}),true)
})
test('metas acumulativas: limiares, faixas, mineração e exclusão de lote',()=>{
 const raid=level=>natalMissionEvent('raid',{completed:true,level,won:true,manual:true})
 let state={}
 for(let i=0;i<15;i++){
  const next=natalMissionAdvance(state,raid(30))
  assert.equal(next.base,i===14?1:0);state=next.progress
 }
 assert.equal(natalMissionAdvance(state,raid(40)).base,0)
 for(const [level,target,stars] of [[50,10,2],[55,10,2],[60,5,3],[65,5,3]]){
  let progress={}
  for(let i=0;i<target;i++){const next=natalMissionAdvance(progress,raid(level));assert.equal(next.base,i===target-1?stars:0);progress=next.progress}
 }
 for(const d of [{level:60,won:true,manual:false},{level:60,won:false,manual:true},{level:25,won:true,manual:true},{level:45,won:true,manual:true}]){
  assert.equal(natalMissionEvent('raid',{...d,completed:true}),null)
 }
 const mine=seconds=>natalMissionEvent('mining',{completed:true,seconds})
 const first=natalMissionAdvance({},mine(7200));assert.equal(first.base,0)
 const three=natalMissionAdvance(first.progress,mine(3600));assert.equal(three.base,3)
 const six=natalMissionAdvance(three.progress,mine(10800));assert.equal(six.base,7)
 assert.equal(natalMissionAdvance({},mine(21600)).base,10)
 assert.equal(natalMissionAdvance(six.progress,mine(3600)).base,0)
 assert.equal(natalMissionAdvance({},natalMissionEvent('daily',{completed:true})).base,4)
 assert.equal(natalMissionAdvance({},natalMissionEvent('weeklyBoss',{completed:true,won:true})).base,10)
 assert.equal(natalMissionEvent('weeklyBoss',{completed:true,won:false}),null)
 assert.equal(natalMissionStatus(six.progress).find(m=>m.id==='mining6').completed,true)
})
test('limites compartilhados, famílias de pedra, saldo, catálogo e duração',()=>{
 assert.equal(natalPurchasePlan('silver_xp',{balance:35}).balanceAfter,0)
 assert.equal(NATAL_PRODUCTS.gold_sorte.minutes,120)
 assert.equal(NATAL_PRODUCTS.gold_sorte.price,70)
 assert.deepEqual(NATAL_PRODUCTS.supreme.effects,['xp','pet','sorte'])
 assert.throws(()=>natalPurchasePlan('silver_xp',{balance:480,purchases:{silver_pet:3,silver_sorte:1}}),/Limite/)
 assert.throws(()=>natalPurchasePlan('gold_pet',{balance:480,purchases:{gold_xp:1,gold_dinheiro:1}}),/Limite/)
 assert.throws(()=>natalPurchasePlan('stone_forca',{balance:480,purchases:{stone_forca:2}}),/Limite/)
 assert.throws(()=>natalPurchasePlan('stone_furia',{balance:480,purchases:{stone_forca:2,stone_fortaleza:2}}),/Limite/)
 assert.throws(()=>natalPurchasePlan('supreme',{balance:99}),/insuficientes/)
 assert.throws(()=>natalPurchasePlan('stone_potencia',{balance:480,available:false}),/indisponível/)
 const a=natalActivationPlan('supreme',[],now)
 assert.equal(a.endsAt-now,3600000)
 assert.throws(()=>natalActivationPlan('gold_xp',[a],now),/ativo/)
 assert.throws(()=>natalActivationPlan('supreme',[],now,true),/ativo/)
 assert.doesNotThrow(()=>natalActivationPlan('gold_dinheiro',[a],now))
 assert.equal(natalActiveEffects([a],a.endsAt).size,0)
})
test('PostgreSQL isolado: concorrência, idempotência, saldo, persistência e virada de loja',{skip:process.env.ALPHA_NATAL_TEST_PG!=='1'},async()=>{
 const url=new URL(process.env.DATABASE_URL)
 assert.equal(url.hostname,'127.0.0.1')
 assert.equal(url.pathname,'/alpha_natal_test')
 const {Pool}=await import('pg')
 const db=new Pool({connectionString:url.toString(),max:8})
 const jid='10000000001@s.whatsapp.net',other='10000000002@s.whatsapp.net'
 const tx=fn=>natalTransaction(db,fn)
 const opts={enabled:true,now}
 try{
  await db.query(`CREATE TABLE users(jid text PRIMARY KEY,banned boolean DEFAULT false,push_name text);
   CREATE TABLE stats(jid text PRIMARY KEY REFERENCES users(jid),class_applied boolean);
   CREATE TABLE items(id text PRIMARY KEY,name text,description text,category text,price bigint,rarity text);
   CREATE TABLE inventories(jid text REFERENCES users(jid),item_id text REFERENCES items(id),quantity integer CHECK(quantity>=0),PRIMARY KEY(jid,item_id));
   CREATE TABLE equipment_star_forges(jid text,item_id text,stars integer,level integer,updated_at bigint,PRIMARY KEY(jid,item_id));
   CREATE TABLE equipment_upgrade_copies(jid text,item_id text,level integer,quantity integer,PRIMARY KEY(jid,item_id,level));
   CREATE TABLE equipment_enchantments(jid text,item_id text,stone_id text);
   CREATE TABLE bound_inventory_items(jid text,item_id text,source_key text,quantity integer,PRIMARY KEY(jid,item_id,source_key));
   CREATE TABLE equipment_upgrades(jid text,item_id text,level integer,updated_at bigint,PRIMARY KEY(jid,item_id));
   CREATE TABLE pet_collection(id bigserial PRIMARY KEY,jid text,species text,name text,level integer,xp integer,energy integer,power integer,hp integer,max_hp integer,active boolean);
   CREATE TABLE alpha_xp_boosts(jid text PRIMARY KEY,expires_at bigint,bonus_remaining integer);
   CREATE TABLE mining_expeditions(id text PRIMARY KEY,jid text,started_at bigint,ends_at bigint,claimed_at bigint,status text,policy_version integer DEFAULT 3);
  `)
  await db.query("INSERT INTO users(jid) VALUES($1),($2)",[jid,other])
  await db.query("INSERT INTO stats VALUES($1,true),($2,true)",[jid,other])
  await db.query("INSERT INTO items(id) VALUES('caixa_epica'),('pocao_pet_full'),('pedra_forca_epica_alpha')")
  // Simulate the two old rules, preserve all evidence and reconstruct progress.
  await initNatalStore(db)
  const legacy='10000000003@s.whatsapp.net'
  await db.query("INSERT INTO users(jid) VALUES($1)",[legacy])
  await db.query("INSERT INTO stats VALUES($1,true)",[legacy])
  await db.query("INSERT INTO natal_alpha_accounts(jid,stars) VALUES($1,8)",[legacy])
  await db.query("INSERT INTO natal_alpha_days(jid,day_key,earned,progress) VALUES($1,$2,8,$3::jsonb)",[legacy,natalDay(now),JSON.stringify({raid60:1})])
  for(let i=0;i<2;i++)await db.query("INSERT INTO natal_alpha_receipts VALUES($1,'earn',$2,$3::jsonb)",[legacy,'raid:chat:old'+i+':60',JSON.stringify({kind:'raid',day:natalDay(now),earned:4,balance:4*(i+1)})])
  await db.query("INSERT INTO natal_alpha_receipts VALUES($1,'earn','raid:chat:new:60',$2::jsonb)",[legacy,JSON.stringify({kind:'raid',day:natalDay(now),earned:0,balance:8,missionVersion:2,completed:[]})])
  const mineEnd=Date.parse('2026-12-01T12:00:00-03:00')/1000
  await db.query("INSERT INTO mining_expeditions VALUES('short', $1,$2,$3,$3,'claimed')",[legacy,mineEnd-1800,mineEnd])
  await db.query("INSERT INTO mining_expeditions VALUES('old', $1,$2,$3,$3,'claimed')",[legacy,mineEnd-7200,mineEnd-3600])
  assert.equal((await reconcileNatalBalances(db)).applied,true)
  assert.equal((await reconcileNatalBalances(db)).applied,false)
  const migrated=await readNatalStatus(db,legacy,{now})
  assert.equal(migrated.stars,0)
  assert.equal(migrated.earnedToday,0)
  assert.equal(migrated.missions.find(m=>m.id==='raid60').value,3)
  assert.equal(migrated.missions.find(m=>m.id==='mining3').value,1800)
  assert.equal((await db.query("SELECT count(*)::int AS n FROM natal_alpha_receipts WHERE jid=$1 AND operation='rebalance'",[legacy])).rows[0].n,1)

  // Historical partial claim + cross-midnight full claim previously credited on Dec 2 only.
  const miner='10000000004@s.whatsapp.net'
  await db.query("INSERT INTO users(jid) VALUES($1)",[miner])
  await db.query("INSERT INTO stats VALUES($1,true)",[miner])
  const sec=s=>Date.parse(s)/1000
  const earlyStart=sec('2026-12-01T20:40:07-03:00'),crossStart=sec('2026-12-01T21:37:54-03:00')
  const crossEnd=crossStart+43200
  await db.query("INSERT INTO mining_expeditions VALUES('partial',$1,$2,$3,$4,'claimed',4),('night',$1,$5,$6,$6,'claimed',4),('running',$1,$6,$6+43200,NULL,'running',4)",[miner,earlyStart,earlyStart+10800,earlyStart+3452,crossStart,crossEnd])
  await db.query("INSERT INTO natal_alpha_accounts(jid,stars) VALUES($1,14)",[miner])
  await db.query("INSERT INTO natal_alpha_days(jid,day_key,earned,progress) VALUES($1,'2026-12-01',4,'{\"daily\":1}'),($1,'2026-12-02',10,'{\"mining\":21600}')",[miner])
  await db.query("INSERT INTO natal_alpha_receipts VALUES($1,'earn','mining:night','{\"kind\":\"mining\",\"day\":\"2026-12-02\",\"earned\":10,\"missionVersion\":3}')",[miner])
  assert.equal((await reconcileNatalMiningDays(db)).applied,true)
  assert.equal((await reconcileNatalMiningDays(db)).applied,false)
  const y=await readNatalStatus(db,miner,{now:NATAL_START+23*3600000}),t=await readNatalStatus(db,miner,{now:NATAL_START+33*3600000})
  assert.equal(y.earnedToday,7)
  assert.equal(y.missions.find(m=>m.id==='mining3').value,10800)
  assert.equal(y.missions.find(m=>m.id==='mining6').value,11826)
  assert.equal(t.earnedToday,10)
  assert.equal(t.stars,17)
  assert.equal(await tx(c=>awardNatalMining(c,miner,'night',crossStart,43200,{enabled:true,settledAt:crossEnd*1000})),0)
  assert.equal((await readNatalStatus(db,miner,{now:NATAL_START+33*3600000})).stars,17)
  const freshStart=sec('2026-12-03T21:00:00-03:00')
  const creditsMining=await Promise.all([1,2].map(()=>tx(c=>awardNatalMining(c,miner,'fresh',freshStart,43200,{enabled:true,settledAt:(freshStart+43200)*1000}))))
  assert.equal(creditsMining.reduce((a,b)=>a+b,0),13)
  assert.equal((await readNatalStatus(db,miner,{now:NATAL_START+71*3600000})).earnedToday,3)
  assert.equal((await readNatalStatus(db,miner,{now:NATAL_START+81*3600000})).earnedToday,10)
  const earn=(who,key,kind,details,date=now)=>tx(c=>awardNatalStars(c,who,key,kind,{completed:true,...details},{enabled:true,now:date}))
  assert.equal(await earn(legacy,'raid:chat:old0:60','raid',{manual:true,won:true,level:60}),0)
  assert.equal(await earn(legacy,'raid:chat:next:60','raid',{manual:true,won:true,level:60}),0)
  assert.equal(await earn(legacy,'raid:chat:last:60','raid',{manual:true,won:true,level:60}),3)
  assert.equal(await earn(legacy,'weekly:one','weeklyBoss',{won:true}),10)
  assert.equal(await earn(legacy,'weekly:one','weeklyBoss',{won:true},now+86400000),0)
  assert.equal((await readNatalStatus(db,legacy,{now})).earnedToday,3)
  assert.equal((await readNatalStatus(db,legacy,{now})).bonusToday,10)
  assert.equal((await readNatalStatus(db,legacy,{now})).stars,13)
  const win={manual:true,won:true,level:30}
  const credits=await Promise.all(Array.from({length:15},(_,i)=>earn(jid,'raid:'+i,'raid',win)))
  assert.equal(credits.reduce((a,b)=>a+b,0),1)
  assert.equal(await earn(jid,'raid:1','raid',win,now+86400000),0)
  assert.equal(await earn(jid,'raid:extra','raid',win),0)
  const fill=async(who,i,skip30=false)=>{
   const date=now+i*86400000
   await earn(who,'daily:'+i,'daily',{},date)
   await earn(who,'mine:'+i,'mining',{seconds:21600},date)
   const day=natalDay(date)
   const mode=counter=>natalRaidMode(counter,day)==='lote'?{manual:false,automatic:true}:{manual:true,automatic:false}
   if(!skip30)for(let k=0;k<(day>='2026-12-07'?25:15);k++)await earn(who,'r30:'+i+':'+k,'raid',{...win,...mode('raid30')},date)
   for(let k=0;k<10;k++){
    const raidMode=natalRaidMode('raid50',day)==='both'?{manual:k%2===0,automatic:k%2!==0}:mode('raid50')
    await earn(who,'r50:'+i+':'+k,'raid',{...raidMode,won:true,level:50},date)
   }
   if(day==='2026-12-04')assert.equal(await earn(who,'r50:'+i+':1','raid',{automatic:true,won:true,level:50},date),0)
   assert.equal((await readNatalStatus(db,who,{now:date})).earnedToday,17)
   for(let k=0;k<5;k++)await earn(who,'r60:'+i+':'+k,'raid',{manual:true,won:true,level:60,contributors:day==='2026-12-22'?2:1},date)
   assert.equal((await readNatalStatus(db,who,{now:date})).earnedToday,20)
  }
  await fill(jid,0,true)
  assert.equal(await earn(jid,'weekly:one','weeklyBoss',{won:true}),10)
  assert.equal(await earn(jid,'weekly:duplicate','weeklyBoss',{won:true}),0)
  const day0=await readNatalStatus(db,jid,{now})
  assert.equal(day0.earnedToday,20)
  assert.equal(day0.bonusToday,10)
  assert.equal(day0.stars,30)
  assert.equal(day0.missions.length,6)
  assert.equal(day0.missions.find(m=>m.id==='raid30').value,15)
  assert.equal((await readNatalStatus(db,jid,{now:now+86400000})).missions.find(m=>m.id==='raid30').value,0)
  const tomorrow=now+86400000
  const day2Before=await readNatalStatus(db,jid,{now:tomorrow})
  assert.match(day2Before.missions.find(m=>m.id==='raid30').title,/automáticas/)
  assert.equal(await earn(jid,'wrong-mode-day2','raid',{manual:true,won:true,level:30},tomorrow),0)
  assert.equal(await earn(jid,'wrong-high-lote','raid',{automatic:true,won:true,level:60},tomorrow),0)
  assert.equal((await readNatalStatus(db,jid,{now:tomorrow})).missions.find(m=>m.id==='raid30').value,0)
  assert.equal((await readNatalStatus(db,jid,{now})).earnedToday,20)
  for(let i=1;i<24;i++)await fill(jid,i)
  assert.equal(await earn(jid,'r30:1:0','raid',{automatic:true,won:true,level:30},tomorrow),0)
  assert.equal((await readNatalStatus(db,jid,{now:tomorrow})).earnedToday,20)
  const last=now+23*86400000
  assert.equal((await readNatalStatus(db,jid,{now:last})).stars,490)
  const buy=(id,key,date=last)=>tx(c=>buyNatalProduct(c,jid,id,key,{enabled:true,now:date}))
  const receipts=await Promise.all([buy('silver_xp','buy:1'),buy('silver_xp','buy:1')])
  assert.deepEqual(receipts[0],receipts[1])
  await buy('silver_pet','buy:2')
  await buy('silver_sorte','buy:3')
  await buy('silver_dinheiro','buy:4')
  await assert.rejects(buy('silver_xp','buy:5'),/Limite/)
  await buy('supreme','buy:6')
  await buy('stone_forca','buy:7')
  await buy('potion','buy:8')
  await assert.rejects(buy('stone_potencia','buy:9'),/indisponível/)
  assert.equal((await db.query("SELECT quantity FROM inventories WHERE jid=$1 AND item_id='pocao_pet_full'",[jid])).rows[0].quantity,10)
  const status=await readNatalStatus(db,jid,{now:last})
  assert.equal(status.stars,195)
  assert.equal(status.holdings.silver_xp,1)
  assert.ok(!status.products.some(x=>x.id==='stone_potencia'))
  assert.equal((await readNatalStatus(db,other,{now:last})).stars,0)
  // As pedras percentuais só aparecem após cadastro efetivo do catálogo.
  await db.query("INSERT INTO items(id) VALUES('pedra_potencia_epica_alpha'),('pedra_protecao_epica_alpha')")
  for(let i=0;i<4;i++)await fill(other,i)
  assert.ok((await readNatalStatus(db,other,{now:last})).products.some(p=>p.id==='stone_potencia'))
  for(const id of ['stone_potencia','stone_protecao'])await tx(c=>buyNatalProduct(c,other,id,'stone:'+id,{enabled:true,now:last}))
  assert.equal((await readNatalStatus(db,other,{now:last})).stars,0)
  await db.query("UPDATE users SET push_name=CASE WHEN jid=$1 THEN 'Líder' WHEN jid=$2 THEN jid ELSE 'Outro' END",[jid,other])
  const leaderboard=await readNatalRanking(db,{now:last})
  assert.deepEqual(leaderboard[0],{position:1,name:'Líder',earned:490,balance:195})
  assert.ok(leaderboard.some(x=>x.name==='Jogador'&&x.earned===80&&x.balance===0))
  assert.doesNotMatch(JSON.stringify(leaderboard),/@s\.whatsapp\.net|"jid"/)
  assert.deepEqual(await readNatalRanking(db,{now:NATAL_START-1}),[])
  const bonusDate=Date.parse('2026-12-10T12:00:00-03:00'),bonusStart=bonusDate/1000-1800
  assert.equal(await tx(c=>awardNatalTimedActivity(c,jid,'sleepBonus',bonusStart,bonusDate/1000-1,{enabled:true,settledAt:bonusDate})),0)
  assert.equal(await tx(c=>awardNatalTimedActivity(c,jid,'sleepBonus',bonusStart,bonusDate/1000,{enabled:true,settledAt:bonusDate-1})),0)
  const sleepCredits=await Promise.all([1,2].map(()=>tx(c=>awardNatalTimedActivity(c,jid,'sleepBonus',bonusStart,bonusDate/1000,{enabled:true,settledAt:bonusDate}))))
  assert.equal(sleepCredits.reduce((x,y)=>x+y,0),1)
  assert.equal(await earn(jid,'bonus:carp','carpinarBonus',{seconds:1800},bonusDate),1)
  assert.equal(await earn(jid,'bonus:gt','gtBonus',{},bonusDate),1)
  assert.equal(await earn(jid,'bonus:gt2','gtBonus',{},bonusDate),0)
  const bonusStatus=await readNatalStatus(db,jid,{now:bonusDate})
  assert.equal(bonusStatus.earnedToday,20)
  assert.equal(bonusStatus.activityBonusToday,3)
  assert.equal(bonusStatus.bonusToday,3)
  assert.equal((await readNatalRanking(db,{now:last}))[0].earned,493)
  assert.equal((await readNatalRanking(db,{now:last}))[0].balance,198)
  assert.equal((await db.query("SELECT SUM(quantity)::int AS qty FROM inventories WHERE jid=$1 AND item_id IN ('pedra_potencia_epica_alpha','pedra_protecao_epica_alpha')",[other])).rows[0].qty,2)
  await assert.rejects(buy('box','buy:10',NATAL_END),/fechada/)
  const activate=(id,key,date=NATAL_END)=>tx(c=>activateNatalProduct(c,jid,id,key,{enabled:true,now:date}))
  const act=await Promise.all([activate('supreme','act:1'),activate('supreme','act:1')])
  assert.deepEqual(act[0],act[1])
  await assert.rejects(activate('silver_xp','act:2'),/ativo/)
  await activate('silver_dinheiro','act:3')
  assert.equal(await natalMultiplier(db,jid,'xp',{enabled:true,now:NATAL_END+100}),2)
  assert.equal(await natalMultiplier(db,jid,'dinheiro',{enabled:true,now:NATAL_END+100}),2)
  assert.equal(await natalMultiplier(db,jid,'xp',{enabled:true,now:NATAL_END+3600000}),1)
  assert.equal((await readNatalStatus(db,jid,{now:NATAL_END})).stars,198)
  assert.equal((await readNatalStatus(db,jid,{now:NATAL_END})).phase,'second')
  const start=NATAL_END/1000-1800,end=NATAL_END/1000+5400
  await db.query("INSERT INTO alpha_xp_boosts VALUES($1,$2,1000)",[jid,NATAL_END/1000+7200])
  await assert.rejects(activate('silver_xp','act:4',NATAL_END+3600000),/ativo/)
  assert.equal((await readNatalStatus(db,jid,{now:NATAL_END+3600000})).holdings.silver_xp,1)
  await db.query("DELETE FROM alpha_xp_boosts WHERE jid=$1",[jid])
  await activate('silver_xp','act:4',NATAL_END+3600000)
  const windows=await readNatalIntervals(db,jid,'xp',start,end,{enabled:true})
  assert.deepEqual(windows,[{from:1800,to:7200,seconds:5400}])
  assert.equal(await readNatalIntervals(db,other,'xp',start,end,{enabled:true}).then(x=>x.length),0)
  assert.equal(await readNatalIntervals(db,jid,'xp',start,end,{enabled:false}).then(x=>x.length),0)

  // 22/12 only: two reward-eligible players share a win, each with their own receipt.
  const coopDay=Date.parse('2026-12-22T00:00:00-03:00'),coopA='10000000081@s.whatsapp.net',coopB='10000000082@s.whatsapp.net',idle='10000000083@s.whatsapp.net'
  for(const who of [coopA,coopB,idle]){
   await db.query('INSERT INTO users(jid) VALUES($1)',[who])
   await db.query('INSERT INTO stats VALUES($1,true)',[who])
  }
  const raidDetails={manual:true,automatic:false,won:true,level:50,contributors:2}
  const statusCoop=who=>readNatalStatus(db,who,{now:coopDay})
  const checkCoop=async(who,coop,normal,stars)=>{
   const s=await statusCoop(who)
   assert.equal(s.missions.find(m=>m.id==='raidCoop').value,coop)
   assert.equal(s.missions.find(m=>m.id==='raid50').value,normal)
   assert.equal(s.earnedToday,stars)
   assert.equal(s.stars,stars)
  }
  for(const who of [coopA,coopB]){
   // Solo Lv60 and automatic Lv60 must not advance the replaced goal.
   assert.equal(await earn(who,'solo60','raid',{...raidDetails,level:60,contributors:1},coopDay),0)
   assert.equal(await earn(who,'auto60','raid',{...raidDetails,level:60,manual:false,automatic:true},coopDay),0)
   for(let k=0;k<5;k++)await earn(who,'solo50:'+k,'raid',{...raidDetails,contributors:1},coopDay)
   await checkCoop(who,0,5,0)
  }
  const teamWin=(key)=>tx(async c=>{
   const results=[]
   for(const who of [coopA,coopB])results.push(await awardNatalStars(c,who,key,'raid',{completed:true,...raidDetails},{enabled:true,now:coopDay}))
   return results
  })
  // Roll back a simulated settlement and verify neither participant gets progress.
  await assert.rejects(tx(async c=>{
   await awardNatalStars(c,coopA,'rolled-back','raid',{completed:true,...raidDetails},{enabled:true,now:coopDay})
   throw Error('rollback fixture')
  }),/rollback fixture/)
  await checkCoop(coopA,0,5,0)
  for(let k=0;k<4;k++)assert.deepEqual(await teamWin('coop:'+k),[0,0])
  for(const who of [coopA,coopB])await checkCoop(who,4,9,0)
  const results=await Promise.all([teamWin('coop:4'),teamWin('coop:4')])
  assert.equal(results.flat().reduce((sum,x)=>sum+x,0),10) // each: 3 coop + 2 ordinary mission
  for(const who of [coopA,coopB]){
   await checkCoop(who,5,10,5)
   const rec=(await db.query("SELECT result FROM natal_alpha_receipts WHERE jid=$1 AND operation='earn' AND request_key='coop:4'",[who])).rows[0].result
   assert.equal(rec.earned,5)
   assert.equal(rec.coop,true)
   assert.equal(rec.contributors,2)
   assert.deepEqual(rec.completed,['raid50','raidCoop'])
   assert.match(formatNatalMenu(await statusCoop(who),coopDay),/Raids manuais com amigos Lv\. 30\+.*5\/5.*Concluída/)
  }
  await checkCoop(idle,0,0,0)
  assert.deepEqual(await teamWin('coop:5'),[0,0])
  for(const day of [coopDay-1,coopDay+86400000]){
   const key='adjacent:'+day
   await earn(coopA,key,'raid',{...raidDetails,level:60,contributors:2},day)
   const s=await readNatalStatus(db,coopA,{now:day})
   assert.equal(s.missions.find(m=>m.id==='raid60').value,1)
   assert.ok(!s.missions.some(m=>m.id==='raidCoop'))
  }
  // A retry after the date boundary cannot reuse yesterday's victory.
  assert.equal(await earn(coopA,'coop:4','raid',{...raidDetails,level:50},coopDay+86400000),0)

  // Phase 2: synthetic accounts and fixture-only inventory, never production.
  const oldMode=process.env.ALPHA_REBOOT_MODE
  process.env.ALPHA_REBOOT_MODE='classes_only'
  try{
   const buyer='10000000091@s.whatsapp.net',poor='10000000092@s.whatsapp.net'
   for(const [who,stars] of [[buyer,810],[poor,59]]){
    await db.query('INSERT INTO users(jid) VALUES($1)',[who])
    await db.query('INSERT INTO stats VALUES($1,true)',[who])
    await db.query('INSERT INTO natal_alpha_accounts(jid,stars) VALUES($1,$2)',[who,stars])
   }
   await db.query('INSERT INTO items(id) SELECT unnest($1::text[]) ON CONFLICT DO NOTHING',[['pocao_g','elixir_supremo','caixa_lendaria','fragmento_universal_raid',...NATAL_PHASE2_STONE_IDS]])
   const buy2=(id,key,at=NATAL_END,who=buyer)=>tx(c=>buyNatalProduct(c,who,id,key,{enabled:true,now:at}))
   const inv=async(who,id)=>Number((await db.query('SELECT quantity FROM inventories WHERE jid=$1 AND item_id=$2',[who,id])).rows[0]?.quantity||0)
   const balance=async who=>Number((await readNatalStatus(db,who,{now:NATAL_END})).stars)
   assert.equal((await readNatalStatus(db,buyer,{now:NATAL_END-1})).phase2Products,undefined)
   assert.equal((await readNatalStatus(db,buyer,{now:NATAL_END})).phase2Products.length,7)
   await assert.rejects(buy2('phase2_noel_blade','too-early',NATAL_END-1),/indisponível/)
   await assert.rejects(buy2('phase2_noel_blade','poor',NATAL_END,poor),/insuficientes/)
   assert.equal(await inv(poor,'natal_lamina_noel_20261225'),0)
   assert.equal(await balance(poor),59)
   await assert.rejects(buy2('phase2_noel_forge','no-blade',NATAL_END,poor),/possuir/)
   assert.equal(await balance(poor),59)
   const same=await Promise.all([buy2('phase2_noel_blade','blade-once'),buy2('phase2_noel_blade','blade-once')])
   assert.deepEqual(same[0],same[1])
   assert.equal(same[0].reward.stars,1)
   assert.equal(same[0].reward.level,1)
   assert.equal(await inv(buyer,'natal_lamina_noel_20261225'),1)
   assert.equal(await balance(buyer),660)
   assert.equal((await db.query('SELECT stars,level FROM equipment_star_forges WHERE jid=$1',[buyer])).rowCount,0)
   assert.equal((await db.query('SELECT quantity FROM bound_inventory_items WHERE jid=$1',[buyer])).rows[0].quantity,1)
   assert.deepEqual((await db.query('SELECT level FROM equipment_upgrades WHERE jid=$1',[buyer])).rows,[{level:1}])
   assert.equal((await db.query('SELECT * FROM equipment_upgrade_copies WHERE jid=$1',[buyer])).rowCount,0)
   await assert.rejects(buy2('phase2_noel_blade','blade-again'),/possui|Limite/)
   await assert.rejects(buy2('phase2_noel_reindeer','blade-once'),/Identificador/)
   assert.equal((await readNatalStatus(db,buyer,{now:NATAL_END})).phase2Products.length,8)
   // Simulate a normally paid Lv.4 upgrade and enchantment before seasonal forge.
   await db.query('INSERT INTO equipment_upgrade_copies VALUES($1,$2,4,1)',[buyer,'natal_lamina_noel_20261225'])
   await db.query('UPDATE equipment_upgrades SET level=4 WHERE jid=$1',[buyer])
   await db.query('INSERT INTO equipment_enchantments VALUES($1,$2,$3)',[buyer,'natal_lamina_noel_20261225','fixture-stone'])
   const f=await Promise.all([buy2('phase2_noel_forge','forge-once'),buy2('phase2_noel_forge','forge-once')])
   assert.deepEqual(f[0],f[1]);assert.equal(f[0].reward.stars,2);assert.equal(f[0].reward.level,4)
   assert.equal(await balance(buyer),650)
   assert.equal((await db.query('SELECT * FROM equipment_upgrade_copies WHERE jid=$1',[buyer])).rowCount,0)
   // Two distinct confirmed upgrades are serialized, same key never double charges.
   const g=await Promise.all([buy2('phase2_noel_forge','forge-three'),buy2('phase2_noel_forge','forge-four')])
   assert.deepEqual(g.map(x=>x.reward.stars).sort(),[3,4])
   await assert.rejects(tx(async c=>{await buyNatalProduct(c,buyer,'phase2_noel_forge','forge-rollback',{enabled:true,now:NATAL_END});throw Error('rollback fixture')}),/rollback fixture/)
   assert.equal(await balance(buyer),630)
   assert.equal((await db.query('SELECT stars FROM equipment_star_forges WHERE jid=$1',[buyer])).rows[0].stars,4)
   assert.equal((await db.query("SELECT 1 FROM natal_alpha_receipts WHERE jid=$1 AND request_key='forge-rollback'",[buyer])).rowCount,0)
   await assert.rejects(buy2('phase2_noel_forge','forge-closed',NATAL_PHASE2_END),/indisponível/)
   const max=await buy2('phase2_noel_forge','forge-five');assert.equal(max.reward.stars,5);assert.equal(max.reward.level,4)
   assert.equal(await balance(buyer),620)
   assert.deepEqual((await db.query('SELECT stars,level FROM equipment_star_forges WHERE jid=$1',[buyer])).rows,[{stars:5,level:4}])
   assert.equal((await db.query('SELECT level FROM equipment_upgrades WHERE jid=$1',[buyer])).rows[0].level,4)
   assert.equal((await db.query('SELECT stone_id FROM equipment_enchantments WHERE jid=$1',[buyer])).rows[0].stone_id,'fixture-stone')
   assert.equal(await inv(buyer,'natal_lamina_noel_20261225'),1)
   await assert.rejects(buy2('phase2_noel_forge','forge-six'),/máxima|Limite/)
   assert.deepEqual(await buy2('phase2_noel_forge','forge-five',NATAL_PHASE2_END),max)
   await db.query('UPDATE natal_alpha_accounts SET stars=155 WHERE jid=$1',[poor])
   await buy2('phase2_noel_blade','poor-blade',NATAL_END,poor)
   await assert.rejects(buy2('phase2_noel_forge','poor-forge',NATAL_END,poor),/insuficientes/)
   assert.equal(await balance(poor),5)
   assert.equal((await db.query('SELECT stars FROM equipment_star_forges WHERE jid=$1',[poor])).rowCount,0)
   const race=await Promise.allSettled([buy2('phase2_noel_reindeer','pet-a'),buy2('phase2_noel_reindeer','pet-b')])
   assert.equal(race.filter(r=>r.status==='fulfilled').length,1)
   assert.equal(await balance(buyer),370)
   assert.deepEqual((await db.query('SELECT species,level,xp,hp,max_hp,energy,power,active FROM pet_collection WHERE jid=$1',[buyer])).rows,[{species:'rena_noel_20261225',level:1,xp:0,hp:270,max_hp:270,energy:400,power:240,active:false}])
   await buy2('phase2_consumables','kit')
   assert.equal(await inv(buyer,'pocao_g'),5)
   assert.equal(await inv(buyer,'elixir_supremo'),2)
   assert.equal(await inv(buyer,'pocao_pet_full'),3)
   await buy2('phase2_box','box2')
   assert.equal(await inv(buyer,'caixa_lendaria'),1)
   await buy2('phase2_fragments','fragment2')
   assert.equal(await inv(buyer,'fragmento_universal_raid'),25)
   const stone=await buy2('phase2_stone','stone2')
   assert.ok(NATAL_PHASE2_STONE_IDS.includes(stone.grants[0].itemId))
   assert.equal(await inv(buyer,stone.grants[0].itemId),1)
   assert.deepEqual(await buy2('phase2_stone','stone2'),stone)
   await buy2('phase2_hourglass','hourglass2')
   assert.equal((await readNatalStatus(db,buyer,{now:NATAL_END})).holdings.supreme,1)
   assert.equal(await balance(buyer),55)
   // Force a failed grant after validation: insufficient balance must never leave a debit, item or receipt.
   await assert.rejects(buy2('phase2_stone','poor-stone',NATAL_END,buyer),/insuficientes/)
   assert.equal(await balance(buyer),55)
   assert.equal((await db.query("SELECT 1 FROM natal_alpha_receipts WHERE jid=$1 AND request_key='poor-stone'",[buyer])).rowCount,0)
   await assert.rejects(buy2('phase2_consumables','closed',NATAL_PHASE2_END),/indisponível/)
   assert.equal((await readNatalStatus(db,buyer,{now:NATAL_PHASE2_END})).phase,'closed')
   assert.equal((await readNatalStatus(db,buyer,{now:NATAL_PHASE2_END})).phase2Products,undefined)
   assert.equal(await balance(buyer),55)
   assert.deepEqual(await buy2('phase2_noel_blade','blade-once',NATAL_PHASE2_END),same[0])
   // Retomada de missões: só dias 30 e 31; preserva loja 2 e impede reaproveitar recibos.
   const freshStars=await balance(buyer)
   assert.equal(await tx(c=>awardNatalStars(c,buyer,'resume:gap','daily',{completed:true},{enabled:true,now:NATAL_EARN_RESUME-86400000})),0)
   assert.equal(await tx(c=>awardNatalStars(c,buyer,'resume:daily','daily',{completed:true},{enabled:true,now:NATAL_EARN_RESUME})),4)
   assert.equal(await tx(c=>awardNatalStars(c,buyer,'resume:daily','daily',{completed:true},{enabled:true,now:NATAL_EARN_RESUME})),0)
   assert.equal(await balance(buyer),freshStars+4)
   const resume=await readNatalStatus(db,buyer,{now:NATAL_EARN_RESUME})
   assert.equal(resume.phase,'second');assert.equal(resume.earningOpen,true);assert.equal(resume.earnedToday,4)
   assert.equal(await tx(c=>awardNatalStars(c,buyer,'resume:tomorrow','daily',{completed:true},{enabled:true,now:NATAL_EARN_RESUME+86400000})),4)
   assert.equal(await tx(c=>awardNatalStars(c,buyer,'resume:closed','daily',{completed:true},{enabled:true,now:NATAL_EARN_END})),0)
   assert.equal(await balance(buyer),freshStars+8)
   // Histórico comprovado (30/12) de outro jogador, sem simular recompensas em produção.
   const late='10000000009@s.whatsapp.net',day='2026-12-30',midnight=NATAL_EARN_RESUME/1000
   await db.query('INSERT INTO users(jid) VALUES($1)',[late])
   await db.query('INSERT INTO stats(jid,class_applied) VALUES($1,true)',[late])
   await db.query(`CREATE TABLE daily_reward_claims(jid text,day_key text,reward_type text);
    CREATE TABLE raid_lote_jobs(id text PRIMARY KEY,jid text);
    CREATE TABLE raid_lote_attempts(id text PRIMARY KEY,job_id text,level integer,status text,finished_at timestamptz);`)
   await db.query('INSERT INTO mining_expeditions VALUES($1,$2,$3,$4,$5,\'claimed\',7)', ['resume-mine',late,midnight+3600,midnight+25200,midnight+25200])
   await db.query("INSERT INTO daily_reward_claims VALUES($1,$2,'all_five')",[late,day])
   await db.query("INSERT INTO raid_lote_jobs VALUES('late-job',$1)",[late])
   for(const [level,count] of [[40,15],[50,10],[60,5]]){
    for(let i=0;i<count;i++)await db.query("INSERT INTO raid_lote_attempts VALUES($1,'late-job',$2,'won',$3)",['late-'+level+'-'+i,level,new Date(NATAL_EARN_RESUME+3600000+i*60000)])
   }
   const summary=await reconcileNatalResumedSources(db)
   assert.equal(summary.applied,true)
   assert.equal(summary.mines,1)
   assert.equal(summary.raids,30)
   assert.equal(summary.completedDaily,1)
   assert.equal(summary.stars,20)
   const recovered=await readNatalStatus(db,late,{now:NATAL_EARN_RESUME+8*3600000})
   assert.equal(recovered.stars,20)
   assert.equal(recovered.earnedToday,20)
   assert.equal(recovered.missions.find(x=>x.id==='mining6').completed,true)
   assert.equal(recovered.missions.find(x=>x.id==='raid60').completed,true)
   assert.equal((await reconcileNatalResumedSources(db)).applied,false)
   assert.equal((await readNatalStatus(db,late,{now:NATAL_EARN_RESUME+8*3600000})).stars,20)
  }finally{
   if(oldMode===undefined)delete process.env.ALPHA_REBOOT_MODE
   else process.env.ALPHA_REBOOT_MODE=oldMode
  }
 }finally{await db.end()}
})

test('WhatsApp: código permanece estável se pedra não estiver cadastrada e catálogo for serializado',()=>{
 const products=JSON.parse(JSON.stringify(Object.values(NATAL_PRODUCTS))).filter(p=>p.id!=='stone_potencia')
 const s={phase:'first',stars:100,earnedToday:5,dailyLimit:20,missions:natalMissionStatus({raid30:7}),products,purchases:{},limits:NATAL_GROUP_LIMITS,holdings:{},activations:[]}
 const menu=formatNatalMenu(s,now)
 assert.match(menu,/7\/15/)
 const boxCode=Object.keys(NATAL_PRODUCTS).indexOf('box')+1
 assert.ok(menu.includes('*'+boxCode+'.* Caixa Épica'))
 assert.equal(natalProductFromCode(String(boxCode)).id,'box')
 assert.equal(natalProductFromCode('0'),undefined)
 assert.equal(natalProductFromCode('1.5'),undefined)
 assert.ok(formatNatalHourglasses(s,now).includes('Nenhuma disponível'))
 assert.ok(formatNatalMenu({...s,phase:'reserved'},now).includes('estrelas estão guardadas'))
})
test('WhatsApp: comando explícito, identidade e chave de mensagem; sem efeitos se desabilitado',async()=>{
 const calls=[],messages=[]
 const opts={db:{},jid:'10000000001@s.whatsapp.net',cmd:'natal',args:['comprar','1'],requestKey:'group:message',reply:async m=>messages.push(m),action:async(...args)=>{calls.push(args);return {name:'Ampulheta',spent:35,balance:65}},enabled:true}
 assert.equal(await handleNatalCommand({...opts,enabled:false}),true)
 assert.equal(calls.length,0)
 assert.equal(await handleNatalCommand({...opts,args:['comprar','0']}),true)
 assert.equal(calls.length,0)
 await assert.rejects(handleNatalCommand({...opts,requestKey:null}),/identificar/)
 assert.equal(await handleNatalCommand(opts),true)
 assert.deepEqual(calls[0],[opts.db,opts.jid,'buy','silver_xp','group:message'])
 assert.ok(messages.at(-1).includes('Compra concluída'))
 assert.equal(await handleNatalCommand({...opts,cmd:'ampulhetas',args:['usar',String(Object.keys(NATAL_PRODUCTS).indexOf('box')+1)]}),true)
 assert.equal(calls.length,1)
 assert.equal(await handleNatalCommand({...opts,cmd:'outro'}),false)
})

test('recompensa longa: somente período efetivo, não duplica intervalo global',()=>{
 const start=NATAL_START/1000,end=start+12*3600
 const a={id:'silver_xp',startsAt:(end-1800)*1000,endsAt:(end+1800)*1000}
 assert.deepEqual(natalIntervals([a],'xp',start,end),[{from:41400,to:43200,seconds:1800}])
 assert.equal(natalLinearBonus(12000,43200,natalIntervals([a],'xp',start,end)),500)
 assert.deepEqual(natalIntervals([a],'dinheiro',start,end),[])
 const global={from:40500,to:42300}
 assert.deepEqual(natalIntervals([a],'xp',start,end,global),[{from:40500,to:43200,seconds:2700}])
 assert.equal(natalLinearBonus(12000,43200,natalIntervals([a],'xp',start,end,global)),750)
 assert.deepEqual(natalIntervals([a],'xp',start,end-3600),[])
})

test('multiplicadores pessoais: maior bônus, sem consumir orçamento global desnecessariamente',async()=>{
 const previous={ALPHA_NATAL_2026:process.env.ALPHA_NATAL_2026,ALPHA_REBOOT_MODE:process.env.ALPHA_REBOOT_MODE}
 Object.assign(process.env,{ALPHA_NATAL_2026:'enabled',ALPHA_REBOOT_MODE:'classes_only'})
 let active=[{id:'supreme',startsAt:now-1000,endsAt:now+3600000},{id:'silver_dinheiro',startsAt:now-1000,endsAt:now+3600000}]
 let global=[],debits=[]
 const c={query:async(sql,args)=>{
  if(sql.includes('SELECT activations FROM natal_alpha_accounts'))return {rows:[{activations:active}]}
  if(sql.includes('FROM unnest'))return {rows:global}
  if(sql.startsWith('UPDATE trevo_settings')){debits.push(args);return {rows:[]}}
  if(sql.includes('WITH eligible AS'))return {rows:[]}
  throw Error('SQL inesperado: '+sql)
 }}
 const jid='10000000001@s.whatsapp.net',opts={now,enabled:true}
 try{
  assert.equal(await applyV2OwnerEvent(c,jid,['xp','raid'],1000,opts),2000)
  assert.equal(await applyV2OwnerEvent(c,jid,['pet','raid'],100,{...opts,pet:true,limit:30}),130)
  assert.equal(await applyV2PetXpEvent(c,jid,80,9800,opts),100)
  assert.equal(await applyV2OwnerEvent(c,jid,['dinheiro'],200,opts),400)
  assert.equal(1000+await applyV2OwnerEvent(c,jid,['dinheiro'],200,opts),1400)
  assert.equal(await applyV2OwnerEvent(c,jid,['sorte'],1,{...opts,roll:true}),2)
  assert.equal(await applyV2OwnerEvent(c,jid,['drop'],1,{...opts,roll:true}),1)
  assert.equal(await applyV2OwnerEvent(c,jid,['fragmentos'],100,opts),100)
  assert.equal(await applyV2OwnerEvent(c,jid,['xp'],1000,{...opts,natalEligible:false}),1000)
  global=[{key:'global',remaining:10000,multiplier:2}]
  assert.equal(await applyV2OwnerEvent(c,jid,['xp'],1000,opts),2000)
  assert.equal(debits.length,0)
  global=[{key:'global',remaining:10000,multiplier:3}]
  assert.equal(await applyV2OwnerEvent(c,jid,['xp'],1000,opts),3000)
  assert.deepEqual(debits,[['global',8000]])
  global=[];active=[]
  assert.equal(await applyV2OwnerEvent(c,jid,['xp'],1000,opts),1000)
 }finally{for(const [k,v] of Object.entries(previous)){if(v===undefined)delete process.env[k];else process.env[k]=v}}
})
test('Raidlote: ampulheta XP aplicada sobre recompensa já reduzida, fator relativo uma única vez',()=>{
 const base=raidLoteReward(1000,'playerXp')
 assert.equal(base,600)
 assert.deepEqual(raidLoteRelativeXp(base,base,4000),{base:240,bonus:240,total:480})
 assert.deepEqual(raidLoteRelativeXp(base,0,4000),{base:240,bonus:0,total:240})
 assert.equal(raidLoteReward(1000,'petXp'),600)
})

test('Web Natal: estado renderizado, saldo, estoque, limite compartilhado e virada de loja',()=>{
 const source=readFileSync(new URL('../web/app.js',import.meta.url),'utf8')
 const code=source.slice(source.indexOf('const natalPending=new Map();'),source.indexOf('function renderEvents(){'))
 const ui={token:'test',eventCenterLoading:false}
 const context={ui,esc:s=>String(s),num:String,pct:Number,Date:{now:()=>now},crypto:{randomUUID:()=> 'key'}}
 const render=runInNewContext(code+'\nrenderNatalCard',context)
 const s={phase:'first',stars:100,earnedToday:20,dailyLimit:20,missions:natalMissionStatus({raid50:6,mining:10800}),products:Object.values(NATAL_PRODUCTS),limits:NATAL_GROUP_LIMITS,purchases:{silver_pet:3,silver_xp:1},holdings:{silver_xp:1},activations:[]}
 const html=render(s)
 assert.match(html,/Estrelas hoje: 20\/20/)
 assert.match(html,/data-natal-buy="silver_xp" disabled/)
 assert.match(html,/data-natal-buy="gold_xp" >/)
 assert.doesNotMatch(html,/data-natal-activate=/)
 ui.natalTab='bag'
 assert.match(render(s),/data-natal-activate="silver_xp" >/)
 assert.match(render({...s,activations:[{id:'supreme',startsAt:now-1,endsAt:now+60000}]}),/data-natal-activate="silver_xp" disabled/)
 const reserved=render({...s,phase:'reserved'})
 assert.doesNotMatch(reserved,/data-natal-buy=/)
 assert.match(reserved,/data-natal-activate="silver_xp"/)
 ui.natalTab='shop';assert.doesNotMatch(render({...s,phase:'reserved'}),/data-natal-buy=/)
 ui.natalTab='rules';assert.match(render(s),/Como ganhar estrelas/);assert.match(render(s),/6\/10/);assert.match(render(s),/180\/360 min/)
 const coopHtml=render({...s,missions:natalMissionStatus({raidCoop:3},'2026-12-22')});assert.match(coopHtml,/Raids manuais com amigos Lv\. 30\+.*3\/5/);assert.doesNotMatch(coopHtml,/Raids manuais Lv\. 60\+/)
 ui.natalTab='ranking';assert.match(render({...s,ranking:[{position:1,name:'Líder',earned:85,balance:25}]}),/Líder.*Saldo disponível: 25 ⭐.*85 ⭐/)
 assert.match(render({...s,ranking:[]}),/Nenhum participante/)
 assert.match(render(s),/Ranking indisponível/)
 assert.equal(render(null),'')
})
test('Web Natal: uma operação por vez, retry conserva chave e usa estado autoritativo',async()=>{
 const source=readFileSync(new URL('../web/app.js',import.meta.url),'utf8')
 const code=source.slice(source.indexOf('const natalPending=new Map();'),source.indexOf('function renderEvents(){'))
 const s={phase:'first',stars:100,products:[NATAL_PRODUCTS.silver_xp],holdings:{},purchases:{}}
 const ui={token:'test',eventCenter:{natal:s},eventCenterLoading:false}
 const requests=[],messages=[]
 let n=0,fail=true,release
 const context={ui,Date:{now:()=>now},crypto:{randomUUID:()=>String(++n)},confirm:()=>true,render:()=>{},sync:async()=>{},toast:m=>messages.push(m),api:async(path,options)=>{
  requests.push(JSON.parse(options.body))
  if(fail){await new Promise(r=>release=r);throw Error('rede')}
  return {result:{balance:65},natal:{...s,stars:65,holdings:{silver_xp:1},purchases:{silver_xp:1}}}
 }}
 const action=runInNewContext(code+'\nnatalWebAction',context)
 const first=action('buy','silver_xp')
 await action('buy','silver_xp')
 assert.equal(requests.length,1)
 release();await first
 assert.equal(ui.eventCenter.natal.stars,100)
 fail=false;await action('buy','silver_xp')
 assert.equal(requests.length,2)
 assert.equal(requests[0].requestKey,requests[1].requestKey)
 assert.equal(ui.eventCenter.natal.stars,65)
 assert.equal(ui.eventCenter.natal.holdings.silver_xp,1)
 await action('buy','silver_xp')
 assert.notEqual(requests[1].requestKey,requests[2].requestKey)
 assert.ok(messages.some(m=>m.includes('saldo ⭐ 65')))
})
test('API Natal: sessão obrigatória, flag, UUID e produto validados; sem identidade do corpo',async()=>{
 const source=readFileSync(new URL('../src/neon/web-api.js',import.meta.url),'utf8')
 const start=source.indexOf("if(req.method==='POST' && url.pathname==='/api/v1/me/natal')")
 const end=source.indexOf("if(req.method==='GET' && url.pathname==='/api/v1/me/avatar')",start)
 assert.ok(source.indexOf('const session=await authSession(req)')<start)
 assert.ok(source.indexOf('if(!session){')<start)
 const db={},session={jid:'authenticated'},calls=[],responses=[],headers=[]
 let enabled=true,body={action:'buy',id:'silver_xp',requestKey:'AAAAAAAA-AAAA-4AAA-8AAA-AAAAAAAAAAAA',jid:'attacker'}
 const context={db,session,NATAL_PRODUCTS,NATAL_PHASE2_PRODUCTS:{},req:{method:'POST'},url:{pathname:'/api/v1/me/natal'},res:{setHeader:(...a)=>headers.push(a)},natalRuntimeEnabled:()=>enabled,enforceWebActionPolicy:async(s,name)=>calls.push(['policy',s.jid,name]),readJson:async()=>body,natalAction:async(...args)=>{calls.push(args);return {balance:65}},readNatalStatus:async(...args)=>{calls.push(args);return {stars:65}},readNatalRanking:async()=>[{position:1,name:'Líder',earned:100,balance:65}],json:(res,status,data)=>responses.push({status,data})}
 const run=runInNewContext('(async()=>{'+source.slice(start,end)+'})',context)
 enabled=false;await run();assert.equal(responses.at(-1).status,404);assert.equal(calls.length,0)
 enabled=true
 for(const invalid of [null,{...body,requestKey:'bad'},{...body,id:'constructor'},{...body,action:'activate',id:'box'}]){
  const saved=body;body=invalid;await run();assert.equal(responses.at(-1).status,400);body=saved
 }
 await run();assert.equal(responses.at(-1).status,200)
 assert.deepEqual(calls.at(-2),[db,'authenticated','buy','silver_xp','web:aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'])
 assert.deepEqual(calls.at(-1),[db,'authenticated'])
 assert.equal(responses.at(-1).data.natal.stars,65)
 assert.equal(responses.at(-1).data.natal.ranking[0].earned,100)
 assert.ok(headers.some(h=>h[0]==='cache-control'&&h[1]==='no-store'))
})

test('Central Web separa ativos, agenda, histórico e Natal sem exibir Bingo indisponível',()=>{
 const source=readFileSync(new URL('../web/app.js',import.meta.url),'utf8')
 const code=source.slice(source.indexOf('function renderBingoV2Card(){'),source.indexOf('function renderActivities(){'))
 const ui={eventTab:'active',eventCenter:{rebootV2:true,weeklyBoss:{startsAt:now+86400000,endsAt:now+2*86400000,hp:5000000,atk:180,cashPool:50000},ownerEvents:[{type:'xp',startsAt:now-1,endsAt:now+60000,multiplier:2,scope:'Raids'}],natal:{stars:100,earnedToday:5,dailyLimit:20,phase:'first',products:[],holdings:{},purchases:{}}},data:{events:{doubleReward:{startsAt:now-1,endsAt:now+60000}}},extras:{groupMission:{title:'MISSÃO LEGADA'}},bingoV2:{enabled:false,requiresApproval:true}}
 const context={ui,Date:{now:()=>now},currentGroup:()=>({}),eventCenterPhase:(s,e,n)=>n<s?'upcoming':n<e?'active':'finished',eventCenterCard:e=>'<article>'+e.title+'</article>',esc:String,num:String,pct:Number,money:String}
 const render=runInNewContext(code+'\nrenderEvents',context)
 const active=render()
 assert.match(active,/XP do jogador/)
 assert.match(active,/Abrir Natal/)
 assert.doesNotMatch(active,/Superboss 2.0|MISSÃO LEGADA|Em homologação|Evento de multiplicadores/)
 ui.eventTab='upcoming';assert.match(render(),/Superboss 2.0/)
 ui.eventTab='natal';assert.match(render(),/Loja natalina/)
 ui.eventTab='finished';assert.match(render(),/Nenhum evento encerrado/)
})

test('Central V2 consulta apenas chaves de bônus autorizadas, não expõe registros expirados ou privados',async()=>{
 const queries=[]
 const db={query:async(sql,args)=>{
  queries.push({sql,args})
  return {rows:[
   {key:'owner_event_v2:xp',value:{id:'active',startsAt:now-60000,endsAt:now+60000,multiplier:3,internal:'secret'}},
   {key:'owner_event_v2:pet',value:{startsAt:now+60000,endsAt:now+120000,multiplier:2}},
   {key:'owner_event_v2:dinheiro',value:{startsAt:now-120000,endsAt:now-60000,multiplier:2}},
   {key:'owner_event_v2:xp:budget:private',value:{startsAt:now-60000,endsAt:now+60000,multiplier:3}},
   {key:'owner_event_v2:sorte',value:{startsAt:now+60000,endsAt:now+30000,multiplier:2}}
  ]}
 }}
 const data=await getWebEventCenter(db,'not-used',now,{reboot:true})
 assert.equal(queries.length,1)
 assert.match(queries[0].sql,/WHERE key=ANY/)
 assert.equal(queries[0].args[0].length,8)
 assert.deepEqual(data.ownerEvents.map(e=>e.type),['xp','pet'])
 assert.equal(data.ownerEvents[0].multiplier,3)
 assert.doesNotMatch(JSON.stringify(data),/secret|private/)
 assert.equal(data.weeklyBoss.startsAt,Date.parse('2026-12-04T00:01:00-03:00'))
 assert.equal(data.weeklyBoss.endsAt,Date.parse('2026-12-05T23:59:59.999-03:00'))
 assert.equal(data.mimic,null)
})

test('mineração por dia BRT: clipe do lançamento, meia-noite, resgate parcial, atraso e fim da temporada',()=>{
 const sec=s=>Date.parse(s)/1000
 const start=sec('2026-12-01T21:37:54-03:00')
 assert.deepEqual(natalMiningSlices(start,43200).map(({day,seconds})=>({day,seconds})),[{day:'2026-12-01',seconds:8526},{day:'2026-12-02',seconds:34674}])
 assert.equal(natalMiningClaimSeconds({started_at:start,ends_at:start+43200,claimed_at:start+3452,status:'claimed',policy_version:4}),3300)
 assert.equal(natalMiningClaimSeconds({started_at:start,ends_at:start+43200,claimed_at:null,status:'running',policy_version:4}),0)
 assert.equal(natalMiningClaimSeconds({started_at:start,ends_at:start+43200,claimed_at:start+90000,status:'claimed',policy_version:4}),43200)
 const launch=sec('2026-12-01T11:07:28-03:00')
 assert.deepEqual(natalMiningSlices(launch-1800,3600).map(s=>s.seconds),[1800])
 assert.deepEqual(natalMiningSlices(launch-3600,1800),[])
 assert.deepEqual(natalMiningSlices(NATAL_END/1000-3600,43200).map(s=>s.seconds),[3600])
 assert.deepEqual(natalMiningSlices(NATAL_END/1000,3600),[])
 assert.deepEqual(natalMiningSlices(NATAL_EARN_RESUME/1000-3600,7200).map(s=>({day:s.day,seconds:s.seconds})),[{day:'2026-12-30',seconds:3600}])
 assert.deepEqual(natalMiningSlices(NATAL_EARN_END/1000-3600,7200).map(s=>s.seconds),[3600])
 assert.deepEqual(natalMiningSlices(NATAL_EARN_END/1000,3600),[])
 assert.deepEqual(natalMiningSlices(start,999999),[])
})


test('Natal: rotação de modalidades começa 02/12 BRT, preserva metas e veda modo errado',()=>{
 const event=(day,level,mode,extra={})=>natalMissionEvent('raid',{completed:true,won:true,level,manual:mode==='manual',automatic:mode==='lote',...extra},day)
 const d1='2026-12-01',d2='2026-12-02',d3='2026-12-03'
 assert.equal(natalDay(Date.parse('2026-12-02T02:59:59Z')),d1)
 assert.equal(natalDay(Date.parse('2026-12-02T03:00:00Z')),d2)
 for(const [d,low,mid] of [[d1,'manual','manual'],[d2,'lote','manual'],[d3,'manual','lote'],['2026-12-24','lote','manual']]){
  for(const [level,counter,mode] of [[30,'raid30',low],[40,'raid30',low],[50,'raid50',mid],[55,'raid50',mid],[60,'raid60','manual'],[65,'raid60','manual']]){
   assert.deepEqual(event(d,level,mode),{counter,amount:1})
   assert.equal(event(d,level,mode==='manual'?'lote':'manual'),null)
   assert.equal(event(d,level,mode,{won:false}),null)
   assert.equal(event(d,level,mode,{completed:false}),null)
   assert.equal(event(d,level,mode,{manual:true,automatic:true}),null)
  }
  assert.equal(natalMissionStatus({},d).filter(m=>!m.bonus).reduce((n,m)=>n+m.stars,0),20)
  assert.match(natalMissionStatus({},d).find(m=>m.id==='raid30').title,low==='lote'?/automáticas/:/manuais/)
  assert.match(natalMissionStatus({},d).find(m=>m.id==='raid50').title,mid==='lote'?/automáticas/:/manuais/)
 }
 assert.equal(event(d2,25,'lote'),null)
 assert.equal(event(d2,45,'lote'),null)
})

test('Natal: exceção de 04/12 aceita Raid 50–55 manual e automática na mesma meta',()=>{
 const day='2026-12-04'
 const raid=(level,automatic,date=day,extra={})=>natalMissionEvent('raid',{completed:true,won:true,level,manual:!automatic,automatic,...extra},date)
 assert.equal(natalRaidMode('raid50',day),'both')
 let progress={}
 for(let i=0;i<12;i++){
  const event=raid(i%2===0?50:55,i%2===0)
  assert.deepEqual(event,{counter:'raid50',amount:1})
  const next=natalMissionAdvance(progress,event)
  assert.equal(next.base,i===9?2:0)
  progress=next.progress
 }
 assert.equal(progress.raid50,10)
 assert.match(natalMissionStatus(progress,day).find(m=>m.id==='raid50').title,/manuais ou automáticas/)
 assert.equal(raid(49,true),null)
 assert.equal(raid(56,true),null)
 assert.equal(raid(60,true),null)
 assert.equal(raid(30,false),null)
 assert.deepEqual(raid(30,true),{counter:'raid30',amount:1})
 assert.equal(raid(50,true,day,{won:false}),null)
 assert.equal(raid(50,true,day,{completed:false}),null)
 assert.equal(raid(50,true,day,{manual:true}),null)
 assert.equal(raid(50,false,'2026-12-03'),null)
 assert.equal(raid(50,false,'2026-12-05'),null)
 assert.equal(raid(50,true,'2026-12-06'),null)
 assert.equal(natalDay(Date.parse('2026-12-04T02:59:59Z')),'2026-12-03')
 assert.equal(natalDay(Date.parse('2026-12-05T03:00:00Z')),'2026-12-05')
 assert.equal(natalMissionStatus({},day).filter(m=>!m.bonus).reduce((n,m)=>n+m.stars,0),20)
})

test('WhatsApp: aliases do ranking, consulta sem compra e ordem por conquistas',async()=>{
 const calls=[],messages=[]
 const rows=[{position:1,name:'Líder',earned:85,balance:25},{position:2,name:'Outro',earned:79,balance:79}]
 const opts={db:{},jid:'fixture',args:[],reply:async m=>messages.push(m),action:async(...a)=>{calls.push(a);return rows},enabled:true}
 for(const cmd of ['natalrank','ranknatal'])assert.equal(await handleNatalCommand({...opts,cmd}),true)
 assert.equal(calls.length,2)
 assert.ok(calls.every(c=>c[2]==='ranking'&&c.length===3))
 assert.match(messages[0],/Líder.*85 ⭐/)
 assert.match(messages[0],/Saldo disponível: 25 ⭐/)
 assert.ok(messages[0].indexOf('Líder')<messages[0].indexOf('Outro'))
 assert.match(formatNatalRanking([]),/Nenhum participante/)
 await handleNatalCommand({...opts,cmd:'natalrank',args:['comprar','1']})
 assert.equal(calls.length,2)
})


test('Natal: a partir de 07/12 Raid 30–40 automática fixa, meta de 25 e demais metas preservadas',()=>{
 const event=(day,level,automatic)=>natalMissionEvent('raid',{completed:true,won:true,level,manual:!automatic,automatic},day)
 for(let n=7;n<=24;n++){
  const day='2026-12-'+String(n).padStart(2,'0')
  assert.equal(natalRaidMode('raid30',day),'lote')
  assert.equal(natalRaidMode('raid50',day),n%2?'lote':'manual')
  assert.equal(natalRaidMode('raid60',day),'manual')
  assert.equal(event(day,30,false),null)
  assert.equal(event(day,40,false),null)
  assert.equal(event(day,45,true),null)
  assert.equal(event(day,60,true),null)
  let progress={}
  for(let i=0;i<27;i++){
   const next=natalMissionAdvance(progress,event(day,i%2?30:40,true),day)
   assert.equal(next.base,i===24?1:0)
   progress=next.progress
   const m=natalMissionStatus(progress,day).find(m=>m.id==='raid30')
   assert.equal(m.target,25)
   assert.equal(m.value,Math.min(i+1,25))
   assert.equal(m.completed,i>=24)
   assert.match(m.title,/automáticas/)
  }
  assert.equal(natalMissionStatus({},day).filter(m=>!m.bonus).reduce((n,m)=>n+m.stars,0),20)
 }
 assert.equal(natalMissionStatus({},'2026-12-06').find(m=>m.id==='raid30').target,15)
 assert.equal(natalRaidMode('raid30','2026-12-05'),'manual')
 assert.equal(natalRaidMode('raid50','2026-12-04'),'both')
})
test('Natal: transição não retira estrela já ganha nem duplica recompensa',()=>{
 const day='2026-12-07',event={counter:'raid30',amount:1}
 const old={raid30:15,daily:1}
 const m=natalMissionStatus(old,day).find(m=>m.id==='raid30')
 assert.equal(m.completed,true)
 assert.equal(m.target,15)
 assert.equal(natalMissionAdvance(old,event,day).base,0)
 let partial={raid30:12}
 for(let i=0;i<14;i++){
  const result=natalMissionAdvance(partial,event,day)
  assert.equal(result.base,i===12?1:0)
  partial=result.progress
 }
 assert.equal(partial.raid30,25)
 assert.equal(partial.raid30AutoV5,true)
 assert.equal(natalMissionStatus(partial,day).find(m=>m.id==='raid30').target,25)
})

// Reuse the existing disposable PostgreSQL CI service, with a separate schema.
if(process.env.ALPHA_NATAL_TEST_PG==='1')await import('./admin-v2-pets.test.mjs')

test('bônus de atividades: 1 estrela por tipo por dia, sem reduzir as 20 principais',()=>{
 const day='2026-12-10';let progress={};let total=0
 for(const kind of ['carpinarBonus','sleepBonus','gtBonus']){
  assert.equal(natalMissionEvent(kind,{completed:true,seconds:1800},'2026-12-09'),null)
  assert.equal(natalMissionEvent(kind,{completed:false,seconds:1800},day),null)
  if(kind!=='gtBonus')assert.equal(natalMissionEvent(kind,{completed:true,seconds:1799},day),null)
  const e=natalMissionEvent(kind,{completed:true,seconds:1800},day)
  const p=natalMissionAdvance(progress,e,day);assert.equal(p.base,1);progress=p.progress;total+=p.base
  assert.equal(natalMissionAdvance(progress,e,day).base,0)
  assert.equal(natalMissionEvent(kind,{completed:true,seconds:1800},'2026-12-25'),null)
 }
 assert.equal(total,3)
 assert.equal(natalMissionStatus(progress,day).filter(m=>m.activityBonus&&m.completed).length,3)
 assert.equal(natalMissionStatus(progress,day).filter(m=>!m.bonus).reduce((sum,m)=>sum+m.stars,0),20)
 const cut=Date.parse('2026-12-10T00:00:00-03:00')/1000
 assert.equal(natalActivitySeconds(cut-1800,cut+1799),1799)
 assert.equal(natalActivitySeconds(cut-1800,cut+1800),1800)
 assert.equal(natalActivitySeconds(cut+100,cut),0)
})

test('Natal 22/12: cinco Raids manuais coop Lv30+, corte BRT, anti-carona e demais metas intactas',()=>{
 const day='2026-12-22',regular={completed:true,won:true,manual:true,automatic:false,level:60,contributors:2}
 assert.equal(natalDay(Date.parse('2026-12-22T02:59:59.999Z')),'2026-12-21')
 assert.equal(natalDay(Date.parse('2026-12-22T03:00:00Z')),day)
 assert.equal(natalDay(Date.parse('2026-12-23T02:59:59.999Z')),day)
 assert.equal(natalDay(Date.parse('2026-12-23T03:00:00Z')),'2026-12-23')
 for(const d of ['2026-12-21','2026-12-23']){
  assert.equal(natalCoopRaidEvent(regular,d),null)
  assert.deepEqual(natalMissionEvent('raid',regular,d),{counter:'raid60',amount:1})
  assert.ok(natalMissionStatus({},d).some(m=>m.id==='raid60'))
 }
 assert.equal(natalMissionEvent('raid',regular,day),null)
 assert.equal(natalMissionStatus({raid60:5},day).find(m=>m.id==='raidCoop').value,0)
 assert.equal(natalMissionStatus({},day).some(m=>m.id==='raid60'),false)
 assert.equal(natalMissionStatus({},day).filter(m=>!m.bonus).reduce((sum,m)=>sum+m.stars,0),20)
 assert.deepEqual(natalMissionEvent('raid',{...regular,level:50},day),{counter:'raid50',amount:1})
 assert.deepEqual(natalMissionEvent('raid',{...regular,level:30,manual:false,automatic:true},day),{counter:'raid30',amount:1})
 for(const extra of [{contributors:0},{contributors:1},{contributors:1.9},{contributors:'2'},{level:29},{level:30.5},{manual:false},{automatic:true},{won:false},{completed:false}])assert.equal(natalCoopRaidEvent({...regular,...extra},day),null)
 const qualified=raidV2EligibleRewards([{jid:'a',damage:10000},{jid:'b',damage:1},{jid:'c',damage:0,classHealing:500}],{enabled:true})
 assert.deepEqual(qualified.map(p=>p.jid),['a','c'])
 let progress={}
 for(let i=0;i<7;i++){
  const event=natalCoopRaidEvent({...regular,level:[30,50,55,60,70][i%5],contributors:qualified.length},day)
  assert.deepEqual(event,{counter:'raidCoop',amount:1})
  const plan=natalMissionAdvance(progress,event,day)
  assert.equal(plan.base,i===4?3:0)
  progress=plan.progress
 }
 assert.equal(progress.raidCoop,5)
 assert.equal(natalMissionStatus(progress,day).find(m=>m.id==='raidCoop').completed,true)
 const games=readFileSync(new URL('../src/neon/games.js',import.meta.url),'utf8')
 assert.match(games,/const ranked=raidV2EligibleRewards\(Object\.values\(s\.players\|\|\{\}\)\)/)
 assert.match(games,/const natalContributors=lote\?0:new Set\(ranked\.map\(p=>p\.jid\)\.filter\(Boolean\)\)\.size/)
 assert.match(games,/awardNatalStars\(c,p\.jid,natalKey,'raid',\{completed:true,manual:!lote,automatic:lote,won:true,level:cfg\.level,contributors:natalContributors\}/)
})
