import test from 'node:test'
import assert from 'node:assert/strict'
import {runInventoryTransaction} from '../src/neon/inventory-transaction.js'
const isolated=process.env.ALPHA_INVENTORY_TEST_DB
test('PostgreSQL isolado: abrir caixas com EXP concorrendo com bloqueios da Raid, sem duplicação',{skip:!isolated},async()=>{
 const url=new URL(isolated)
 assert.ok(['127.0.0.1','localhost'].includes(url.hostname))
 assert.equal(url.pathname,'/alpha_reboot_inventory_test')
 process.env.DATABASE_URL=isolated
 process.env.ALPHA_REBOOT_MODE='classes_only'
 process.env.ALPHA_REBOOT_DB_CONFIRMED='isolated-v2'
 const {db,ensureUser,openLootBoxes,listForgeEquipmentIds,listStarForgeEquipment,forgeEquipmentStar,getEquipmentInfo}=await import('../src/neon/db.js')
 const jid='inventory-test-owner'
 const originalRandom=Math.random
 try{
  await db.query(`
   CREATE TABLE users(jid text PRIMARY KEY,push_name text DEFAULT '',level int DEFAULT 190,exp int DEFAULT 0,updated_at bigint DEFAULT 0);
   CREATE TABLE wallets(jid text PRIMARY KEY REFERENCES users(jid),cash bigint DEFAULT 0,updated_at bigint DEFAULT 0);
   CREATE TABLE stats(jid text PRIMARY KEY REFERENCES users(jid),class_id text,class_applied boolean DEFAULT false);
   CREATE TABLE items(id text PRIMARY KEY,name text,rarity text,price bigint,sellable boolean);
   CREATE TABLE inventories(jid text REFERENCES users(jid),item_id text REFERENCES items(id),quantity int CHECK(quantity>=0),PRIMARY KEY(jid,item_id));
   CREATE TABLE loot_box_all_receipts(jid text REFERENCES users(jid),request_key text,box_id text,quantity int CHECK(quantity>0),PRIMARY KEY(jid,request_key));
   CREATE TABLE transactions(from_jid text,to_jid text,amount bigint,type text,note text);
   CREATE TABLE alpha_xp_boosts(jid text PRIMARY KEY,bonus_percent int,bonus_remaining int,expires_at bigint);
   CREATE TABLE trevo_settings(key text PRIMARY KEY,value jsonb,updated_at bigint);
   CREATE TABLE player_class_levels(jid text,class_id text,level int,xp int);
   CREATE TABLE player_hero_mode(jid text,hero_species text);
   CREATE TABLE pet_collection(jid text,species text);
  `)
  await ensureUser(jid)
  await db.query("INSERT INTO items VALUES('caixa_epica','Caixa Épica','epic',0,false)")
  await db.query("INSERT INTO inventories VALUES($1,'caixa_epica',2)",[jid])
  Math.random=()=>.15 // EXP, not item or cash; no level-up at Lv190
  const rival=await db.connect()
  try{
   await rival.query('BEGIN')
   await rival.query('SELECT jid FROM users WHERE jid=$1 FOR UPDATE',[jid])
   // Warm ensureUser above; the opening must wait on users, not take inventory first.
   const opening=openLootBoxes(jid,'caixa_epica',2)
   await new Promise(r=>setTimeout(r,100))
   await rival.query("SELECT quantity FROM inventories WHERE jid=$1 AND item_id='caixa_epica' FOR UPDATE NOWAIT",[jid])
   await rival.query('COMMIT')
   const result=await opening
   assert.equal(result.opened,2);assert.equal(result.remaining,0)
   assert.ok(result.level.awardedGain>0)
   assert.equal(Number((await db.query('SELECT exp FROM users WHERE jid=$1',[jid])).rows[0].exp),result.level.awardedGain)
   await assert.rejects(openLootBoxes(jid,'caixa_epica',1),/Você possui apenas/)
  }finally{await rival.query('ROLLBACK');rival.release()}
  // Real PostgreSQL rollback after write and SQLSTATE 40P01: only the second credit commits.
  let attempts=0
  await runInventoryTransaction(db,jid,async c=>{
    await c.query('UPDATE wallets SET cash=cash+100 WHERE jid=$1',[jid])
    if(++attempts===1)await c.query("DO $$ BEGIN RAISE EXCEPTION USING ERRCODE='40P01', MESSAGE='isolated retry test'; END $$")
  },{sleep:async()=>{},random:()=>0,onRetry:()=>{}})
  assert.equal(attempts,2)
  assert.equal(Number((await db.query('SELECT cash FROM wallets WHERE jid=$1',[jid])).rows[0].cash),100)
  // All must accept the confirmed stock beyond 25, while ordinary requests remain capped.
  const setStock=qty=>db.query("UPDATE inventories SET quantity=$2 WHERE jid=$1 AND item_id='caixa_epica'",[jid,qty])
  const stock=async()=>Number((await db.query("SELECT quantity FROM inventories WHERE jid=$1 AND item_id='caixa_epica'",[jid])).rows[0].quantity)
  const balance=async()=>Number((await db.query('SELECT cash FROM wallets WHERE jid=$1',[jid])).rows[0].cash)
  const key=n=>n.toString(16).padStart(32,'0')
  Math.random=()=>0 // deterministic cash, R$800 per epic box in V2
  await setStock(31)
  await assert.rejects(openLootBoxes(jid,'caixa_epica',31),/Quantidade inválida/)
  await assert.rejects(openLootBoxes(jid,'caixa_epica',30,{allRequestKey:key(1)}),/estoque de caixas mudou/)
  await assert.rejects(openLootBoxes(jid,'caixa_epica',32,{allRequestKey:key(1)}),/estoque de caixas mudou/)
  assert.equal(await stock(),31)
  const all31=await openLootBoxes(jid,'caixa_epica',31,{allRequestKey:key(1)})
  assert.equal(all31.opened,31);assert.equal(all31.remaining,0);assert.equal(all31.cash,31*800)
  assert.equal(await balance(),100+31*800)
  assert.equal(await stock(),0)
  // Even if inventory has since been replenished, a replay cannot consume again.
  await setStock(31)
  await assert.rejects(openLootBoxes(jid,'caixa_epica',31,{allRequestKey:key(1)}),/já concluída/)
  assert.equal(await stock(),31)
  await setStock(76)
  const before=await balance()
  const concurrent=await Promise.allSettled([
    openLootBoxes(jid,'caixa_epica',76,{allRequestKey:key(2)}),
    openLootBoxes(jid,'caixa_epica',76,{allRequestKey:key(2)}),
    openLootBoxes(jid,'caixa_epica',76,{allRequestKey:key(3)})
  ])
  assert.equal(concurrent.filter(r=>r.status==='fulfilled').length,1)
  assert.equal(concurrent.find(r=>r.status==='fulfilled').value.opened,76)
  assert.equal(await stock(),0);assert.equal(await balance(),before+76*800)
  // Inject a failure after inventory and wallet mutations; everything rolls back.
  await setStock(26)
  const beforeFail=await balance()
  await db.query('ALTER TABLE loot_box_all_receipts ADD CONSTRAINT test_reject_26 CHECK (quantity<>26)')
  await assert.rejects(openLootBoxes(jid,'caixa_epica',26,{allRequestKey:key(4)}),{code:'23514'})
  assert.equal(await stock(),26);assert.equal(await balance(),beforeFail)
  assert.equal((await db.query('SELECT 1 FROM loot_box_all_receipts WHERE jid=$1 AND request_key=$2',[jid,key(4)])).rowCount,0)
  await db.query('ALTER TABLE loot_box_all_receipts DROP CONSTRAINT test_reject_26')
  const recovered=await openLootBoxes(jid,'caixa_epica',26,{allRequestKey:key(4)})
  assert.equal(recovered.opened,26);assert.equal(await stock(),0);assert.equal(await balance(),beforeFail+26*800)


  // Real forge operations use only the disposable player and database.
  const expected=["armadura_abissal","armadura_aco","armadura_aurora","armadura_bastiao","armadura_cavaleiro","armadura_celestial","armadura_colosso","armadura_couro","armadura_deus_eclipse","armadura_divina","armadura_dragao","armadura_eclipse","armadura_ferro","armadura_golem","armadura_samurai","armadura_serafica_20261030","armadura_tita_ancestral","armadura_tita_ancestral_golem_20261113","armadura_titan","armadura_vazio","armadura_vigia_crepusculo_20261027","colete_vital","coroa_madrugada","couraca_caos","couraca_eclipse_real_20261030","couraca_guardiao","couraca_predador","couraca_vulcanica","espada_aco","espada_aurora","espada_eclipse","espada_ferro","espada_flamas","espada_guardiao","espada_juizo_celestial_20261030","espada_madeira","excalibur","exterminadora_eclipse","foice_abismo","foice_carmesim","foice_eclipse_mistico_20261030","garras_vazio","halloween_armadura_catacumbas_20261101","halloween_espada_caveira_20261101","halloween_foice_ceifador_20261101","katana_divina","katana_sombria","lamina_abissal","lamina_cacador","lamina_caos","lanca_arauto_eclipse_20261030","lanca_solar","machado_guerra","machado_tita","machado_trovao_astral_20261030","manto_abismo_eterno","manto_fenix","manto_guardiao_aurora_20261030","manto_runico","martelo_coracao_ancestral_20261113","martelo_golem","poco_armadura_eclipse_20261116","poco_lamina_abismo_20261116","raid_v2_foice_almas_divinas","raid_v2_foice_anjo_caido","raid_v2_foice_colheita_final","raid_v2_foice_engrenagens","raid_v2_foice_entropia","raid_v2_foice_profundeza","raid_v2_foice_rei_abissal","raid_v2_katana_aurora","raid_v2_katana_mares","raid_v2_katana_vulcanica","raid_v2_machado_colosso","raid_v2_machado_devorador","raid_v2_machado_erupcao","raid_v2_machado_frenesi_eclipse","raid_v2_machado_furia_divina","raid_v2_machado_imperador","raid_v2_machado_querubim","raid_v2_machado_ruina","raid_v2_martelo_brasa","raid_v2_martelo_eclipse_supremo","raid_v2_martelo_entalpia","raid_v2_martelo_ferro","raid_v2_martelo_juizo","raid_v2_martelo_serafim","raid_v2_martelo_trono","sabre_runico","tridente_tempestade"];
  const eligible=new Set(listForgeEquipmentIds());
  for(const id of expected){assert.ok(getEquipmentInfo(id),'Missing gear definition: '+id);assert.ok(eligible.has(id),'Missing forge eligibility: '+id)}
  assert.ok(!eligible.has('pecados_aldan'));
  await db.query(`
    ALTER TABLE items ADD COLUMN category text;
    ALTER TABLE stats ADD COLUMN weapon_id text, ADD COLUMN armor_id text, ADD COLUMN shield_id text, ADD COLUMN boot_id text, ADD COLUMN helmet_id text;
    CREATE TABLE equipment_upgrades(jid text,item_id text,level int,updated_at bigint,PRIMARY KEY(jid,item_id));
    CREATE TABLE equipment_upgrade_copies(jid text,item_id text,level int,quantity int CHECK(quantity>0),PRIMARY KEY(jid,item_id,level));
    CREATE TABLE equipment_star_forges(jid text,item_id text,stars int,level int,updated_at bigint,PRIMARY KEY(jid,item_id));
    CREATE TABLE bound_inventory_items(jid text,item_id text,quantity int);
    CREATE TABLE equipment_enchantments(jid text,item_id text,stone_id text,quantity int,upgrade_levels jsonb);
    INSERT INTO items(id,name,rarity,price,sellable,category) VALUES
    ('armadura_serafica_20261030','Armadura Seráfica','legendary',0,true,'armor'),
    ('armadura_couro','Armadura de Couro','common',1400,true,'armor'),
    ('bota_relampago','Bota do Relâmpago','epic',44000,true,'boots'),
    ('elmo_sentinela_cerco_20261128','Elmo da Sentinela de Ferro','epic',0,true,'helmet'),
    ('essencia_eclipse','Essência do Eclipse','rare',0,true,'material');
  `)
  const armor='armadura_serafica_20261030',shop='armadura_couro';
  await db.query('INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,2),($1,$3,2),($1,\'essencia_eclipse\',0)',[jid,armor,shop]);
  await db.query('INSERT INTO equipment_upgrade_copies VALUES($1,$2,10,2),($1,$3,10,2)',[jid,armor,shop]);
  await db.query('UPDATE stats SET armor_id=$2 WHERE jid=$1',[jid,armor]);
  await db.query("INSERT INTO equipment_enchantments VALUES($1,$2,'fixture-stone',1,'[4]'::jsonb)",[jid,armor]);
  const listing=await listStarForgeEquipment(jid);
  assert.equal(listing.find(r=>r.item_id===armor).level10_copies,2);
  assert.equal(listing.find(r=>r.item_id===armor).needed,30);
  assert.equal(listing.find(r=>r.item_id===armor).canForge,false);
  assert.equal(listing.find(r=>r.item_id===shop).canForge,true);
  await assert.rejects(forgeEquipmentStar(jid,armor,1),/Faltam 30 Essência/);
  await db.query("UPDATE inventories SET quantity=30 WHERE jid=$1 AND item_id='essencia_eclipse'",[jid]);
  const ready=(await listStarForgeEquipment(jid)).find(r=>r.item_id===armor);
  assert.equal(ready.canForge,true);
  const forged=await forgeEquipmentStar(jid,armor,1);
  assert.equal(forged.stars,2);assert.equal(forged.copies,1);assert.equal(forged.materialsSpent,30);
  assert.equal(forged.remainingMaterials,0);assert.equal(forged.enchantments[0].quantity,1);
  assert.deepEqual(forged.enchantments[0].upgrade_levels,[4]);
  assert.ok(forged.after.def>=forged.before.def);
  const common=await forgeEquipmentStar(jid,shop,1);
  assert.equal(common.stars,2);assert.equal(common.copies,1);assert.equal(common.materialsSpent,0);
  assert.equal((await db.query('SELECT armor_id FROM stats WHERE jid=$1',[jid])).rows[0].armor_id,armor);
   // Two max-level boots, one equipped; the equipped principal is preserved.
   const boot='bota_relampago',helmet='elmo_sentinela_cerco_20261128';
   for(const id of [boot,helmet])assert.ok(eligible.has(id),id);
   await db.query('INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,2),($1,$3,2)',[jid,boot,helmet]);
   await db.query('INSERT INTO equipment_upgrade_copies VALUES($1,$2,10,2),($1,$3,10,2)',[jid,boot,helmet]);
   await db.query('UPDATE stats SET boot_id=$2,helmet_id=$3 WHERE jid=$1',[jid,boot,helmet]);
   await db.query("INSERT INTO equipment_enchantments VALUES($1,$2,'fixture-stone',1,'[4]'::jsonb)",[jid,boot]);
   let rows=await listStarForgeEquipment(jid);
   const readyBoot=rows.find(r=>r.item_id===boot);
   assert.equal(readyBoot.shopStandard,true);assert.equal(readyBoot.needed,0);
   assert.equal(readyBoot.equipped,true);assert.equal(readyBoot.free,1);assert.equal(readyBoot.canForge,true);
   // Extra bound copy cannot be consumed alongside an equipped principal.
   await db.query('INSERT INTO bound_inventory_items VALUES($1,$2,1)',[jid,boot]);
   assert.equal((await listStarForgeEquipment(jid)).find(r=>r.item_id===boot).canForge,false);
   await assert.rejects(forgeEquipmentStar(jid,boot,1),/protegida/);
   assert.equal((await db.query('SELECT quantity FROM inventories WHERE jid=$1 AND item_id=$2',[jid,boot])).rows[0].quantity,2);
   await db.query('DELETE FROM bound_inventory_items WHERE jid=$1 AND item_id=$2',[jid,boot]);
   const both=await Promise.allSettled([forgeEquipmentStar(jid,boot,1),forgeEquipmentStar(jid,boot,1)]);
   assert.equal(both.filter(r=>r.status==='fulfilled').length,1);
   const forgedBoot=both.find(r=>r.status==='fulfilled').value;
   assert.equal(forgedBoot.stars,2);assert.equal(forgedBoot.copies,1);
   assert.equal(forgedBoot.materialsSpent,0);assert.equal(forgedBoot.after.level,1);
   assert.equal(forgedBoot.after.stars,2);assert.ok(forgedBoot.after.spd>=forgedBoot.before.spd);
   assert.deepEqual(forgedBoot.enchantments[0].upgrade_levels,[4]);
   assert.equal((await db.query('SELECT boot_id FROM stats WHERE jid=$1',[jid])).rows[0].boot_id,boot);
   assert.equal((await listStarForgeEquipment(jid)).find(r=>r.item_id===helmet).canForge,false);
   await db.query("UPDATE inventories SET quantity=30 WHERE jid=$1 AND item_id='essencia_eclipse'",[jid]);
   const forgedHelmet=await forgeEquipmentStar(jid,helmet,1);
   assert.equal(forgedHelmet.stars,2);assert.equal(forgedHelmet.copies,1);assert.equal(forgedHelmet.materialsSpent,30);
   assert.ok(forgedHelmet.after.def>=forgedHelmet.before.def);
   assert.ok(forgedHelmet.after.hp>=forgedHelmet.before.hp);
   assert.equal((await db.query('SELECT helmet_id FROM stats WHERE jid=$1',[jid])).rows[0].helmet_id,helmet);
 }finally{Math.random=originalRandom;await db.end()}
})
