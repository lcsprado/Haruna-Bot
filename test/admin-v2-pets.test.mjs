import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {adminName,adminNumber,adminPetSelection,adminPetPlan,createV2AdminPets} from '../src/neon/admin-v2-pets.js'
import {createAdminV2Menu} from '../src/neon/admin-v2-menu.js'

const actor='10000000001@s.whatsapp.net',other='10000000002@s.whatsapp.net'
const ctx={actor,isOwner:true,isGroup:false}
const deps={enabled:()=>true,heroIds:['hero'],catalog:[{raidLevel:60,pets:[{name:'Pet A',species:'alpha',power:300},{name:'Pet B',species:'beta',power:350},{name:'Pet C',species:'gamma',power:400}]}],petMaxHp:(lv,xp)=>300+(lv-1)*20+Math.floor(xp/100)*2,petMaxEnergy:lv=>200+(lv-1)*2,petSummonStartLevel:()=>1}
const p={id:1,species:'alpha',name:'Pet A',level:11,xp:1077,power:320,hp:420,max_hp:520,energy:150,active:false}
test('admin pets: seleção múltipla estrita, nomes, nível e teto XP',()=>{
 assert.deepEqual(adminPetSelection('3 1,3',[11,22,33]),[33,11])
 assert.deepEqual(adminPetSelection('todos',[11,22]),[11,22])
 assert.equal(adminPetSelection('1 0',[11,22]),null)
 assert.equal(adminNumber('1e2',100),null)
 assert.equal(adminNumber('9',15),9)
 assert.equal(adminName('@x\n*a*'),'x  a')
 const n=adminPetPlan(p,'level',100,deps)
 assert.equal(n.level,100);assert.equal(n.xp,9900);assert.equal(n.power,498)
 assert.equal(n.hp,n.max_hp-100);assert.equal(n.energy,150)
 assert.equal(adminPetPlan({...p,hp:0},'level',100,deps).hp,0)
 assert.equal(adminPetPlan(p,'xp',9900,deps).xp,9900)
 assert.equal(adminPetPlan(p,'restore',null,deps).energy,220)
 assert.throws(()=>adminPetPlan(p,'level',101,deps),/Nível/)
})
test('admin pets: rejeita não proprietário, grupo e V1 antes de consultar dados',async()=>{
 const db={query(){throw Error('DB accessed')}}
 const ops=createV2AdminPets({...deps,db})
 for(const c of [{...ctx,isOwner:false},{...ctx,isGroup:true},{...ctx,actor:'123@lid'}]){
  await assert.rejects(ops.roster(c),/proprietário/)
  await assert.rejects(ops.apply(c,other,'level',[1],100,[],randomUUID()),/proprietário/)
 }
 await assert.rejects(createV2AdminPets({...deps,db,enabled:()=>false}).roster(ctx),/proprietário/)
})
test('admin menu: privado seleciona outro jogador, múltiplos pets, prévia e confirmação',async()=>{
 let flow,applied=0
 const msgs=[]
 const ops={
  roster:async()=>({players:[{jid:actor,push_name:'Dono',level:5},{jid:other,push_name:'Outro',level:9}],more:false}),
  getPlayer:async(c,jid)=>({jid,push_name:jid===other?'Outro':'Dono',level:9}),
  readPets:async(c,jid)=>{assert.equal(jid,other);return [p,{...p,id:2,name:'Pet B'}]},
  preview:async(c,jid,a,ids,v)=>{assert.equal(jid,other);assert.equal(a,'level');assert.deepEqual(ids,[1,2]);assert.equal(v,100);return [p,{...p,id:2,name:'Pet B'}].map(x=>({...x,next:adminPetPlan(x,a,v,deps)}))},
  apply:async(c,jid,a,ids,v,expected,key)=>{assert.equal(jid,other);assert.equal(v,100);assert.equal(expected.length,2);assert.ok(key);applied++;return {changes:expected.map(x=>({...x,...x.next}))}}
 }
 const menu=createAdminV2Menu({ops,ctx,setFlow:(stage,data)=>flow={stage,data},clearFlow:()=>flow=null,reply:async s=>msgs.push(s),mainMenu:async()=>{}})
 await menu.roster();assert.match(msgs.at(-1),/1\. Dono.*\n2\. Outro/)
 await menu.handle(flow,'2');assert.equal(flow.data.target,other);assert.match(msgs.at(-1),/8️⃣ Gerenciar pets/)
 await menu.pet(flow.data.target)
 await menu.handle(flow,'1');await menu.handle(flow,'1 2');await menu.handle(flow,'100')
 assert.equal(applied,0);assert.match(msgs.at(-1),/Jogador: \*Outro\*/)
 await menu.handle(flow,'2');assert.equal(applied,0)
 await menu.handle(flow,'1');await menu.handle(flow,'1 2');await menu.handle(flow,'100');await menu.handle(flow,'1')
 assert.equal(applied,1);assert.ok(msgs.some(m=>m.includes('AJUSTE ADMINISTRATIVO CONCLUÍDO')))
})
test('admin menu: integração no !admin existente mantém barreira de proprietário',()=>{
 const src=readFileSync(new URL('../src/neon/index.js',import.meta.url),'utf8')
 assert.match(src,/const privateV2Admin=classesOnlyRebootEnabled\(\)&&isOwner&&!isGroup/)
 assert.match(src,/if\(privateV2Admin\)return adminV2Menu\.roster\(\)/)
 assert.match(src,/if\(input==='8'&&privateV2Admin&&flow\.data\?\.target\)return await adminV2Menu\.pet/)
 assert.match(src,/if\(flow\.stage\.startsWith\('admin_v2_'\)\)\{\s*if\(!privateV2Admin\)/)
 assert.match(src,/return await openAdminPlayerAction\(action,p\.jid\),true/)
})
test('admin pets: PostgreSQL isolado — seleção de conta, espelho, atomicidade e recibo',{skip:process.env.ALPHA_NATAL_TEST_PG!=='1'},async()=>{
 const url=new URL(process.env.DATABASE_URL)
 assert.equal(url.hostname,'127.0.0.1')
 assert.equal(url.pathname,'/alpha_natal_test')
 const {Pool}=await import('pg')
 const db=new Pool({connectionString:url.toString(),options:'-c search_path=admin_pets_test',max:4})
 try{
  await db.query('CREATE SCHEMA admin_pets_test')
  await db.query("CREATE TABLE users(jid text PRIMARY KEY,push_name text,level integer,banned boolean DEFAULT false);CREATE TABLE stats(jid text PRIMARY KEY,class_applied boolean);CREATE TABLE pet_collection(id bigserial PRIMARY KEY,jid text,species text,name text,level integer,xp integer,power integer,hp integer,max_hp integer,energy integer,active boolean);CREATE TABLE pets(jid text PRIMARY KEY,species text,name text,level integer,xp integer,power integer,hp integer,max_hp integer,energy integer);CREATE TABLE pet_expeditions(jid text,pet_id bigint,resolved boolean);CREATE TABLE raid_lote_jobs(jid text,status text);CREATE TABLE boss_auto_sessions(jid text,status text);CREATE TABLE trevo_games(game_type text,state jsonb);CREATE TABLE trevo_settings(key text PRIMARY KEY,value jsonb,updated_at bigint);CREATE TABLE transactions(from_jid text,to_jid text,amount bigint,type text,note text);")
  await db.query("INSERT INTO users(jid,push_name,level) VALUES($1,'Dono',5),($2,'Outro',9),('10000000003@s.whatsapp.net','Sem classe',1),('123@lid','Alias',9)",[actor,other])
  await db.query("INSERT INTO stats VALUES($1,true),($2,true),('10000000003@s.whatsapp.net',false),('123@lid',true)",[actor,other])
  await db.query("INSERT INTO pet_collection(jid,species,name,level,xp,power,hp,max_hp,energy,active) VALUES($1,'alpha','Pet A',11,1077,320,420,520,150,true),($1,'beta','Pet B',1,0,350,300,300,200,false),($2,'alpha','Pet A',1,0,300,300,300,200,false)",[other,actor])
  await db.query("INSERT INTO pets VALUES($1,'alpha','Pet A',11,1077,320,420,520,150)",[other])
  const ops=createV2AdminPets({...deps,db})
  const roster=await ops.roster(ctx);assert.deepEqual(roster.players.map(x=>x.jid),[actor,other])
  const ids=(await ops.readPets(ctx,other)).map(p=>Number(p.id))
  const expected=await ops.preview(ctx,other,'level',ids,100),key=randomUUID()
  const results=await Promise.all([ops.apply(ctx,other,'level',ids,100,expected,key),ops.apply(ctx,other,'level',ids,100,expected,key)])
  assert.deepEqual(results[0],results[1])
  assert.deepEqual((await ops.readPets(ctx,other)).map(x=>x.level),[100,100])
  assert.equal((await db.query('SELECT level FROM pets WHERE jid=$1',[other])).rows[0].level,100)
  assert.equal((await ops.readPets(ctx,actor))[0].level,1)
  assert.equal((await db.query('SELECT count(*)::int n FROM transactions')).rows[0].n,1)
  const stale=await ops.preview(ctx,other,'restore',ids,null)
  await db.query('UPDATE pet_collection SET energy=energy-1 WHERE id=$1',[ids[1]])
  await assert.rejects(ops.apply(ctx,other,'restore',ids,null,stale,randomUUID()),/mudou/)
  assert.equal((await db.query('SELECT energy FROM pets WHERE jid=$1',[other])).rows[0].energy,150)
  await db.query("INSERT INTO raid_lote_jobs VALUES($1,'running')",[other])
  const grant=await ops.preview(ctx,other,'grant',[],'gamma')
  await assert.rejects(ops.apply(ctx,other,'grant',[],'gamma',grant,randomUUID()),/atividade/)
  await db.query("DELETE FROM raid_lote_jobs WHERE jid=$1",[other])
  const grantResult=await ops.apply(ctx,other,'grant',[],'gamma',grant,randomUUID())
  assert.equal(grantResult.changes[0].level,1)
  await assert.rejects(ops.preview(ctx,other,'grant',[],'gamma'),/já adquirido/)
  await db.query('INSERT INTO pet_expeditions VALUES($1,$2,false)',[other,ids[1]])
  await assert.rejects(ops.preview(ctx,other,'level',[ids[1]],90),/expedição/)
 }finally{
  await db.query('DROP SCHEMA admin_pets_test CASCADE')
  await db.end()
 }
})


test('admin menu: TODOS cobre coleção inteira, PAGINA cobre apenas a página e exige confirmação',async()=>{
 let flow,applied=0
 const msgs=[],pets=Array.from({length:23},(_,i)=>({...p,id:i+1,name:'Pet '+(i+1)}))
 const ops={getPlayer:async()=>({jid:other,push_name:'Outro',level:9}),readPets:async()=>pets,preview:async(c,jid,a,ids,v)=>pets.filter(x=>ids.includes(x.id)).map(x=>({...x,next:adminPetPlan(x,a,v,deps)})),apply:async(c,jid,a,ids,v,expected)=>{applied++;assert.equal(ids.length,23);return {changes:expected.map(x=>({...x,...x.next}))}}}
 const menu=createAdminV2Menu({ops,ctx,setFlow:(stage,data)=>flow={stage,data},clearFlow:()=>flow=null,reply:async s=>msgs.push(s),mainMenu:async()=>{}})
 await menu.pet(other);await menu.handle(flow,'1');assert.match(msgs.at(-1),/coleção inteira \\(23 pets\\)/)
 await menu.handle(flow,'prox');await menu.handle(flow,'pagina');assert.deepEqual(flow.data.ids,[16,17,18,19,20,21,22,23])
 await menu.pet(other);await menu.handle(flow,'1');await menu.handle(flow,'todos');assert.equal(flow.data.ids.length,23)
 await menu.handle(flow,'100');assert.equal(applied,0);assert.match(msgs.at(-1),/Pets selecionados: 23/);assert.match(msgs.at(-1),/Pet 23: Nv. 11 → 100/)
 await menu.handle(flow,'1');assert.equal(applied,1)
})
