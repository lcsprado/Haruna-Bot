import {randomInt} from 'node:crypto'
import {ECLIPSE,eclipseRewards} from './eclipse-noturno-rules.js'
export const ECLIPSE_RESULT_KEY='event_result:'+ECLIPSE.id
export async function seedEclipseItems(db){
 for(const [id,name,description,stackable] of [
 [ECLIPSE.insignia,'Insígnia — Guardião do Eclipse','+1% ATK, DEF e HP e +1 p.p. CRIT em Boss/Raid. Uma insígnia por vez.',false],
 [ECLIPSE.sovereign,'Insígnia — Soberano do Eclipse','+2% ATK, DEF e HP e +2 p.p. CRIT em Boss/Raid. Uma insígnia por vez.',false],
 [ECLIPSE.box,'Caixa do Eclipse Noturno','Abra com !caixaeclipse: Coleira do Eclipse ou Picareta de Obsidiana.',true]
 ])await db.query("INSERT INTO items(id,name,description,category,price,rarity,sellable,stackable) VALUES($1,$2,$3,'special',0,'event',FALSE,$4) ON CONFLICT(id) DO NOTHING",[id,name,description,stackable])
}
// Caller holds the global boss room lock. Settlement, credits and marker share one transaction.
export async function settleEclipseRewards(c,s,defeated,{credit,grantExp,save,now=Date.now()}){
 const prior=(await c.query('SELECT value FROM trevo_settings WHERE key=$1',[ECLIPSE_RESULT_KEY])).rows[0]?.value
 if(prior)return prior
 const rewards=eclipseRewards(s.participants,defeated)
 for(const p of [...rewards].sort((a,b)=>a.jid.localeCompare(b.jid))){
 if(p.cash)await credit(c,p.jid,p.cash,'boss_eclipse_noturno_20261130')
 if(p.exp)await grantExp(c,p.jid,p.exp,{ignoreXpBoost:true,ignoreGroupProgressionEvent:true,skipNightRate:true})
 for(const d of p.drops)await c.query('INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,$3) ON CONFLICT(jid,item_id) DO UPDATE SET quantity=inventories.quantity+EXCLUDED.quantity',[p.jid,d.id,d.quantity])
 }
 const marker={...s,mode:defeated?'event_completed':'event_stopped',active:false,participants:{},completedAt:now,result:{bossName:s.name,maxHp:s.maxHp,defeated,rewards}}
 await save(c,marker)
 await c.query('INSERT INTO trevo_settings(key,value) VALUES($1,$2::jsonb)',[ECLIPSE_RESULT_KEY,JSON.stringify(marker.result)])
 return marker.result
}
// One message, one redemption; no external transaction or reroll after a restart.
export async function openEclipseBox(db,jid,messageId,{roll=()=>randomInt(2)}={}){
 if(!messageId||String(messageId).length>180)throw Error('Mensagem inválida.')
 const c=await db.connect()
 try{
 await c.query('BEGIN')
 await c.query('SELECT jid FROM users WHERE jid=$1 FOR UPDATE',[jid])
 const key='eclipse_box:'+jid+':'+messageId
 const prior=(await c.query('SELECT value FROM trevo_settings WHERE key=$1',[key])).rows[0]?.value
 if(prior){await c.query('COMMIT');return prior}
 const row=(await c.query('SELECT quantity FROM inventories WHERE jid=$1 AND item_id=$2 FOR UPDATE',[jid,ECLIPSE.box])).rows[0]
 if(Number(row?.quantity||0)<1)throw Error('Você não possui Caixa do Eclipse Noturno.')
 let prize='collar'
 if(roll()===1){
 const inserted=await c.query('INSERT INTO mining_pickaxes(jid,pickaxe_id,uses_remaining,acquired_at) VALUES($1,$2,15,$3) ON CONFLICT(jid,pickaxe_id) DO NOTHING RETURNING pickaxe_id',[jid,ECLIPSE.pickaxe,Math.floor(Date.now()/1000)])
 if(inserted.rowCount)prize='pickaxe'
 }
 if(prize==='collar')await c.query('INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,1) ON CONFLICT(jid,item_id) DO UPDATE SET quantity=inventories.quantity+1',[jid,ECLIPSE.collar])
 await c.query('UPDATE inventories SET quantity=quantity-1 WHERE jid=$1 AND item_id=$2',[jid,ECLIPSE.box])
 const result={prize,name:prize==='pickaxe'?'Picareta de Obsidiana':'Coleira do Eclipse'}
 await c.query('INSERT INTO trevo_settings(key,value) VALUES($1,$2::jsonb)',[key,JSON.stringify(result)])
 await c.query('COMMIT');return result
 }catch(e){await c.query('ROLLBACK');throw e}finally{c.release()}
}
