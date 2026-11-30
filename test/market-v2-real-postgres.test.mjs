import test from 'node:test'
import assert from 'node:assert/strict'

// Dedicated local PostgreSQL fixture. No credentials or network access to production.
test('V2 mercado: transações reais, concorrência, conservação e devolução',{skip:process.env.ALPHA_MARKET_PG_TEST!=='1'},async()=>{
 const dsn=process.env.DATABASE_URL,url=new URL(dsn)
 assert.equal(url.hostname,'127.0.0.1')
 assert.equal(url.port,'5432')
 assert.equal(url.pathname,'/alpha_reboot_ci')
 assert.equal(url.search,'')
 assert.equal(process.env.ALPHA_REBOOT_MODE,'classes_only')
 assert.equal(process.env.ALPHA_REBOOT_DB_CONFIRMED,'isolated-v2')
 assert.notEqual(process.env.ALPHA_REBOOT_ALLOW_WHATSAPP,'cutover-approved')
 const {db,ensureUser,createMarketListing,buyMarketListing,expireMarketListings,cancelMarketListing}=await import('../src/neon/db.js')
 const {classesOnlyRebootEnabled}=await import('../src/neon/reboot-classes-policy.js')
 assert.equal(classesOnlyRebootEnabled(),true)
 try{
  await db.query(`
   CREATE TABLE users(jid text PRIMARY KEY,push_name text NOT NULL DEFAULT '',updated_at bigint DEFAULT 0);
   CREATE TABLE wallets(jid text PRIMARY KEY REFERENCES users(jid),cash bigint DEFAULT 0,bank bigint DEFAULT 0,updated_at bigint DEFAULT 0);
   CREATE TABLE stats(jid text PRIMARY KEY REFERENCES users(jid),weapon_id text,armor_id text,boot_id text,helmet_id text,shield_id text);
   CREATE TABLE items(id text PRIMARY KEY,name text,sellable boolean,category text,rarity text,stackable boolean);
   CREATE TABLE inventories(jid text REFERENCES users(jid),item_id text REFERENCES items(id),quantity integer NOT NULL CHECK(quantity>=0),PRIMARY KEY(jid,item_id));
   CREATE TABLE bound_inventory_items(jid text,item_id text,quantity integer);
   CREATE TABLE equipment_upgrade_copies(jid text,item_id text,quantity integer);
   CREATE TABLE equipment_star_forges(jid text,item_id text);
   CREATE TABLE market_listings(id bigserial PRIMARY KEY,seller_jid text REFERENCES users(jid),item_id text REFERENCES items(id),quantity integer CHECK(quantity>0),price bigint CHECK(price>0),status text DEFAULT 'active',buyer_jid text,created_at bigint DEFAULT EXTRACT(EPOCH FROM NOW())::bigint,sold_at bigint,expires_at bigint);
   INSERT INTO items VALUES('nucleo_pedra','Fragmento',true,'material','rare',true),('espada_ferro','Espada',true,'weapon','common',false);
  `)
  const [a,b,c]=['5511000000001','5511000000002','5511000000003'].map(x=>x+'@s.whatsapp.net')
  for(const j of [a,b,c])await ensureUser(j,'QA mercado')
  await db.query('UPDATE wallets SET cash=50000,bank=30000 WHERE jid=ANY($1::text[])',[[b,c]])
  await db.query("INSERT INTO inventories VALUES($1,'nucleo_pedra',1500),($1,'espada_ferro',30)",[a])
  const total=async()=>Number((await db.query('SELECT SUM(cash+bank) AS n FROM wallets')).rows[0].n)
  const qty=async(j,item='nucleo_pedra')=>Number((await db.query('SELECT quantity FROM inventories WHERE jid=$1 AND item_id=$2',[j,item])).rows[0]?.quantity||0)
  const initial=await total()
  await assert.rejects(createMarketListing(a,'espada_ferro',26,80000),/25 unidades/)
  await assert.rejects(createMarketListing(a,'nucleo_pedra',1,5000001),/5 milhões/)
  assert.equal(await qty(a),1500);assert.equal(await qty(a,'espada_ferro'),30)
  const listing=await createMarketListing(a,'nucleo_pedra',1214,80000)
  assert.equal(await qty(a),286)
  const results=await Promise.allSettled([buyMarketListing(b,listing.id),buyMarketListing(c,listing.id)])
  assert.equal(results.filter(x=>x.status==='fulfilled').length,1)
  assert.equal(results.filter(x=>x.status==='rejected').length,1)
  const winner=results[0].status==='fulfilled'?b:c,loser=winner===b?c:b
  assert.equal(await qty(winner),1214);assert.equal(await qty(loser),0)
  assert.equal(await total(),initial)
  assert.equal(Number((await db.query('SELECT cash FROM wallets WHERE jid=$1',[a])).rows[0].cash),80000)
  const poor=await createMarketListing(a,'nucleo_pedra',10,100)
  await assert.rejects(buyMarketListing(winner,poor.id),/Saldo insuficiente/)
  assert.equal((await db.query('SELECT status FROM market_listings WHERE id=$1',[poor.id])).rows[0].status,'active')
  await cancelMarketListing(a,poor.id)
  assert.equal(await qty(a),286)
  const expiry=await createMarketListing(a,'nucleo_pedra',15,100)
  await db.query('UPDATE market_listings SET expires_at=0 WHERE id=$1',[expiry.id])
  await expireMarketListings();await expireMarketListings()
  assert.equal(await qty(a),286)
  assert.equal((await db.query('SELECT status FROM market_listings WHERE id=$1',[expiry.id])).rows[0].status,'expired')
  assert.equal(await total(),initial)
  console.log('MARKET_V2_REAL_OK: concurrent purchase, exact conservation, price/quantity limits, insufficient funds, cancellation and expiry')
 }finally{await db.end()}
})
