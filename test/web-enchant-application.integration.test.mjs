import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
const dsn=process.env.ALPHA_V2_TEST_DATABASE_URL
test('Web enchantment: real PostgreSQL, ownership, preview, limits, replay and replacement',async t=>{
 if(!dsn){t.skip('requires disposable V2 PostgreSQL');return}
 const url=new URL(dsn)
 assert.equal(url.hostname,'127.0.0.1');assert.equal(url.port,'5432');assert.equal(url.pathname,'/alpha_reboot_ci')
 assert.equal(process.env.DATABASE_URL,dsn);assert.equal(process.env.ALPHA_REBOOT_MODE,'classes_only');assert.equal(process.env.ALPHA_REBOOT_DB_CONFIRMED,'isolated-v2')
 const {db,initDatabase,initCommunityPack,ensureUser}=await import('../src/neon/db.js')
 const {initEnchantments,listWebEnchantOptions,applyWebEnchant,removeAppliedStone,listAppliedStoneUpgrades,listOwnedEnchantGear,listRecoveredStones,handleEnchantCommand,handleEnchantFlow}=await import('../src/neon/enchantments-alpha.js')
 const {LEGENDARY_BOX_GEAR}=await import('../src/neon/legendary-box-gear.js')
 const a='5511000000951@s.whatsapp.net',b='5511000000952@s.whatsapp.net',item='espada_aco'
 const force='pedra_forca_alpha',rare='pedra_forca_rara_alpha',crit='pedra_precisao_alpha',damage='pedra_furia_alpha',pct='pedra_potencia_alpha'
 try{
  try{await initDatabase()}catch(e){if(!/relation ["']?(pets|pet_collection)["']? does not exist/i.test(String(e.message)))throw e}
  await initCommunityPack();await initDatabase();await initEnchantments()
  await ensureUser(a,'CI');await ensureUser(b,'CI')
  for(const id of [item,force,rare,crit,damage,pct])await db.query('INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,3) ON CONFLICT(jid,item_id) DO UPDATE SET quantity=3',[a,id])
  await assert.rejects(listWebEnchantOptions(b,item),/indisponível/)
  const quote=async (id,stoneLevel=1)=>{const o=(await listWebEnchantOptions(a,item)).options.find(x=>x.stoneId===id&&x.stoneLevel===stoneLevel);assert.ok(o);return {...o,itemId:item}}
  const count=async id=>Number((await db.query('SELECT quantity FROM inventories WHERE jid=$1 AND item_id=$2',[a,id])).rows[0].quantity)
  const cash=async()=>String((await db.query('SELECT cash FROM wallets WHERE jid=$1',[a])).rows[0].cash)
  await db.query('UPDATE wallets SET cash=1000000 WHERE jid=$1',[a])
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
  assert.equal(replacement.fee,25000)
  await assert.rejects(applyWebEnchant(a,{...replacement,fee:0}),/desatualizada/)
  await db.query('UPDATE wallets SET cash=0 WHERE jid=$1',[a])
  await assert.rejects(applyWebEnchant(a,replacement),/Saldo insuficiente/)
  assert.equal(await count(force),2);assert.equal(await count(rare),3)
  await db.query('UPDATE wallets SET cash=1000000 WHERE jid=$1',[a])
  const swap=await Promise.all([applyWebEnchant(a,replacement),applyWebEnchant(a,replacement)])
  assert.equal(swap.filter(x=>x.replayed).length,1)
  assert.equal(await count(force),3);assert.equal(await count(rare),2);assert.equal(Number(await cash()),Number(before)-25000)
  const applied=await listAppliedStoneUpgrades(a);assert.equal(applied.length,3);assert.ok(applied.some(x=>x.stoneId===rare));assert.ok(!applied.some(x=>x.stoneId===force))
  assert.equal((await listAppliedStoneUpgrades(b)).length,0)
  const target=applied.find(x=>x.stoneId===rare)
  const removal={...target,token:randomUUID(),confirmReturn:true,fee:target.removalFee}
  await assert.rejects(removeAppliedStone(a,{...removal,confirmReturn:false}),/Confirmação inválida/)
  await assert.rejects(removeAppliedStone(b,removal),/não possui/)
  assert.equal(removal.fee,100000)
  await assert.rejects(removeAppliedStone(a,{...removal,fee:0}),/Confirmação inválida/)
  const removed=await Promise.all([removeAppliedStone(a,removal),removeAppliedStone(a,removal)])
  assert.equal(removed.filter(x=>x.replayed===true).length,1)
  assert.equal((await listWebEnchantOptions(a,item)).usedSlots,2)
  assert.equal(await count(rare),3);assert.equal(Number(await cash()),Number(before)-125000)
  await assert.rejects(removeAppliedStone(a,{...removal,token:randomUUID()}),/alterado/)
  await assert.rejects(removeAppliedStone(b,removal),/Confirmação inválida/)
  await applyWebEnchant(a,await quote(force));assert.equal((await listWebEnchantOptions(a,item)).usedSlots,3)
  const critRow=(await listAppliedStoneUpgrades(a)).find(x=>x.itemId===item&&x.stoneId===crit)
  await removeAppliedStone(a,{...critRow,token:randomUUID(),confirmReturn:true,fee:critRow.removalFee})
  await applyWebEnchant(a,await quote(force))
  // Fixture: two copies of the same stone, with distinct upgrade levels.
  await db.query('UPDATE equipment_enchantments SET upgrade_levels=$4::jsonb WHERE jid=$1 AND item_id=$2 AND stone_id=$3',[a,item,force,JSON.stringify([2,8])])
  const duplicate=(await listAppliedStoneUpgrades(a)).find(x=>x.itemId===item&&x.stoneId===force&&x.level===8)
  assert.ok(duplicate)
  await removeAppliedStone(a,{...duplicate,token:randomUUID(),confirmReturn:true,fee:duplicate.removalFee})
  const retained=(await listAppliedStoneUpgrades(a)).filter(x=>x.itemId===item&&x.stoneId===force)
  assert.deepEqual(retained.map(x=>x.level),[2]);assert.equal(Number(await cash()),Number(before)-175000)
  assert.ok((await listRecoveredStones(a)).some(x=>x.stoneId===force&&x.level===8&&x.quantity===1))
  assert.equal((await listRecoveredStones(b)).length,0)
  const recoveredQuote=await quote(force,8)
  assert.equal(recoveredQuote.fee,0)
  await applyWebEnchant(a,recoveredQuote)
  assert.deepEqual((await listAppliedStoneUpgrades(a)).filter(x=>x.stoneId===force&&x.itemId===item).map(x=>x.level),[2,8])
  assert.equal((await listRecoveredStones(a)).length,0)
  assert.equal(Number(await cash()),Number(before)-175000)
  // Restock the independent catalog-coverage fixture after consuming all free Force stones.
  await db.query('UPDATE inventories SET quantity=1 WHERE jid=$1 AND item_id=$2',[a,force])
  const armor='couraca_eclipse_real_20261030',def='pedra_fortaleza_epica_alpha',spd='pedra_agilidade_epica_alpha'
  for(const id of [...LEGENDARY_BOX_GEAR.map(g=>g.id),def,spd])await db.query('INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,1) ON CONFLICT(jid,item_id) DO UPDATE SET quantity=1',[a,id])
  const owned=await listOwnedEnchantGear(a)
  for(const gear of LEGENDARY_BOX_GEAR){
   assert.ok(owned.some(x=>x.item_id===gear.id),gear.name)
   const preview=await listWebEnchantOptions(a,gear.id)
   const expected=gear.category==='boots'?spd:gear.category==='weapon'?force:def
   assert.ok(preview.options.some(x=>x.stoneId===expected),gear.name)
  }
  let flow,replyText=''
  const setFlow=(stage,data)=>{flow={stage,data}}
  const clearFlow=()=>{flow=null}
  const reply=async text=>{replyText=text}
  await handleEnchantCommand({cmd:'encantar',args:[],sender:a,reply,setFlow,clearFlow})
  assert.equal(flow.stage,'enchant_owned_gear')
  assert.match(replyText,/Couraça do Eclipse Real/)
  const selected=flow.data.gearIds.indexOf(armor)+1
  assert.ok(selected>0)
  await handleEnchantFlow({...flow,input:String(selected),sender:a,reply,setFlow,clearFlow})
  assert.equal(flow.stage,'enchant_item_stone')
  assert.ok(flow.data.stoneIds.includes(def))
  assert.ok(!flow.data.stoneIds.includes(force))
  const armorQuote=await listWebEnchantOptions(a,armor)
  const armorOption=armorQuote.options.find(x=>x.stoneId===def)
  await applyWebEnchant(a,{...armorOption,itemId:armor})
  assert.equal((await listWebEnchantOptions(a,armor)).usedSlots,1)
  assert.ok((await listOwnedEnchantGear(a)).some(x=>x.item_id===armor))
  assert.equal((await listOwnedEnchantGear(b)).length,0)
  // Same WhatsApp confirmation flow and fees, including returning the weakest
  // level of a replaced family and cancellation without a debit.
  await handleEnchantCommand({cmd:'encantamentos',args:['remover'],sender:a,reply,setFlow,clearFlow})
  assert.equal(flow.stage,'enchant_remove_pick')
  let idx=flow.data.choices.findIndex(x=>x.itemId===armor&&x.stoneId===def)+1
  assert.ok(idx>0)
  await handleEnchantFlow({...flow,input:String(idx),sender:a,reply,setFlow,clearFlow})
  assert.equal(flow.stage,'enchant_remove_confirm')
  assert.match(replyText,/200\.000/)
  await handleEnchantFlow({...flow,input:'2',sender:a,reply,setFlow,clearFlow})
  assert.equal(Number(await cash()),Number(before)-175000)
  await handleEnchantCommand({cmd:'encantamentos',args:['remover'],sender:a,reply,setFlow,clearFlow})
  idx=flow.data.choices.findIndex(x=>x.itemId===armor&&x.stoneId===def)+1
  await handleEnchantFlow({...flow,input:String(idx),sender:a,reply,setFlow,clearFlow})
  await handleEnchantFlow({...flow,input:'1',sender:a,reply,setFlow,clearFlow})
  assert.equal(Number(await cash()),Number(before)-375000)
  assert.equal(await count(def),1)
  assert.equal((await listWebEnchantOptions(a,armor)).usedSlots,0)
  await handleEnchantCommand({cmd:'encantar',args:[rare,item],sender:a,reply,setFlow,clearFlow})
  assert.equal(flow.stage,'enchant_confirm')
  assert.equal(flow.data.quote.fee,25000)
  await handleEnchantFlow({...flow,input:'1',sender:a,reply,setFlow,clearFlow})
  assert.equal(Number(await cash()),Number(before)-400000)
  assert.deepEqual((await listAppliedStoneUpgrades(a)).filter(x=>x.itemId===item&&x.stoneId===force).map(x=>x.level),[8])
  assert.ok((await listRecoveredStones(a)).some(x=>x.stoneId===force&&x.level===2&&x.quantity===1))
  assert.equal((await listWebEnchantOptions(a,item)).usedSlots,3)
  console.log('ALPHA_V2_WEB_ENCHANT_APPLICATION_OK')
 }finally{await db.end()}
})
