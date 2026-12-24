// Alpha V2: exclusive Natal weapon; acquisition only through the future phase 2 transaction.
import {equipmentGrowthMultiplier} from './equipment-growth-v2.js'
import {syncEffectiveGear} from './equipment-star-logic.js'
import {classesOnlyRebootEnabled} from './reboot-classes-policy.js'

export const NATAL_NOEL_BLADE=Object.freeze({
 id:'natal_lamina_noel_20261225',name:'Lâmina de Noel',category:'weapon',rarity:'event',
 atk:81,def:0,hp:25,spd:0,crit:.01,
 initialStars:1,initialLevel:1,maxLevel:10,maxStars:5
})
export function natalNoelBladeEquipment(enabled=classesOnlyRebootEnabled()){
 if(!enabled)return {}
 const {id,name,category,atk,def,hp,spd,crit}=NATAL_NOEL_BLADE
 return {[id]:{name,category,atk,def,hp,spd,crit}}
}
export function natalNoelBladeStats(level=NATAL_NOEL_BLADE.initialLevel,stars=NATAL_NOEL_BLADE.initialStars){
 const b=NATAL_NOEL_BLADE
 if(!Number.isInteger(level)||level<1||level>b.maxLevel)throw Error('Nível inválido.')
 if(!Number.isInteger(stars)||stars<1||stars>b.maxStars)throw Error('Forja inválida.')
 const mult=equipmentGrowthMultiplier(level,stars,true,b.id)
 return {level,stars,atk:Math.round(b.atk*mult),def:0,hp:Math.round(b.hp*mult),spd:0,crit:Number((b.crit*mult).toFixed(6))}
}
const NOEL_BIND_SOURCE='natal-alpha-2026:noel-blade'
function requireNatalBladeWindow(now,enabled){
 if(!enabled||!classesOnlyRebootEnabled()||!Number.isFinite(now)||now<Date.parse('2026-12-25T00:00:00-03:00')||now>=Date.parse('2027-01-01T00:00:00-03:00'))throw Error('Lâmina de Noel indisponível.')
}
// Must be called inside the same transaction as the star debit and idempotent receipt.
// No wallet charge, donor, paid upgrade copy or inherited enchantment is created.
export async function prepareNatalNoelBlade(c,jid,{now=Date.now(),enabled=false}={}){
 const b=NATAL_NOEL_BLADE
 requireNatalBladeWindow(now,enabled)
 const user=await c.query('SELECT jid FROM users WHERE jid=$1 FOR UPDATE',[jid])
 if(!user.rowCount)throw Error('Conta inválida.')
 await c.query('INSERT INTO items(id,name,description,category,price,rarity) VALUES($1,$2,$3,$4,0,$5) ON CONFLICT(id) DO NOTHING',[b.id,b.name,'Espada de Natal em formato de bengala doce. Resgate exclusivo ★1 Lv.1; forja sazonal até ★5.',b.category,b.rarity])
 const item=(await c.query('SELECT category,rarity,price FROM items WHERE id=$1',[b.id])).rows[0]
 if(item?.category!==b.category||item?.rarity!==b.rarity||Number(item?.price)!==0)throw Error('Catálogo da Lâmina de Noel divergente.')
 await c.query('INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,0) ON CONFLICT DO NOTHING',[jid,b.id])
 const inv=(await c.query('SELECT quantity FROM inventories WHERE jid=$1 AND item_id=$2 FOR UPDATE',[jid,b.id])).rows[0]
 if(!inv||Number(inv.quantity)!==0)throw Error('Você já possui a Lâmina de Noel.')
 const prior=await c.query('SELECT 1 FROM equipment_star_forges WHERE jid=$1 AND item_id=$2 UNION ALL SELECT 1 FROM equipment_upgrade_copies WHERE jid=$1 AND item_id=$2 UNION ALL SELECT 1 FROM equipment_enchantments WHERE jid=$1 AND item_id=$2 UNION ALL SELECT 1 FROM bound_inventory_items WHERE jid=$1 AND item_id=$2',[jid,b.id])
 if(prior.rowCount)throw Error('Estado anterior da Lâmina de Noel divergente.')
}
export async function grantNatalNoelBlade(c,jid,{now=Date.now(),enabled=false}={}){
 const b=NATAL_NOEL_BLADE
 await prepareNatalNoelBlade(c,jid,{now,enabled})
 const added=await c.query('UPDATE inventories SET quantity=1 WHERE jid=$1 AND item_id=$2 AND quantity=0 RETURNING quantity',[jid,b.id])
 if(!added.rowCount)throw Error('Inventário alterado durante o resgate.')
 // Uma única peça vinculada: não pode migrar entre contas para contornar o limite natalino.
 await c.query('INSERT INTO bound_inventory_items(jid,item_id,source_key,quantity) VALUES($1,$2,$3,1)',[jid,b.id,NOEL_BIND_SOURCE])
 const effective=await syncEffectiveGear(c,jid,b.id)
 if(effective.stars!==1||effective.level!==1)throw Error('Falha ao validar a forja inicial.')
 return {itemId:b.id,quantity:1,stars:1,level:1}
}

// Ordem de locks: users (chamador), inventário, cópias, forja, vínculo, conta de Natal.
// A peça ★1 usa as mesmas cópias normais do motor; ao passar para ★2,
// transfere-se o nível pago existente para a forja sem criar uma segunda peça.
export async function prepareNatalNoelForge(c,jid,{now=Date.now(),enabled=false}={}){
 requireNatalBladeWindow(now,enabled)
 const id=NATAL_NOEL_BLADE.id
 const inv=(await c.query('SELECT quantity FROM inventories WHERE jid=$1 AND item_id=$2 FOR UPDATE',[jid,id])).rows[0]
 if(Number(inv?.quantity)!==1)throw Error('Você precisa possuir uma única Lâmina de Noel.')
 const copies=(await c.query('SELECT level,quantity FROM equipment_upgrade_copies WHERE jid=$1 AND item_id=$2 ORDER BY level FOR UPDATE',[jid,id])).rows
 const sf=(await c.query('SELECT stars,level FROM equipment_star_forges WHERE jid=$1 AND item_id=$2 FOR UPDATE',[jid,id])).rows[0]
 const bound=(await c.query('SELECT quantity FROM bound_inventory_items WHERE jid=$1 AND item_id=$2 AND source_key=$3 FOR UPDATE',[jid,id,NOEL_BIND_SOURCE])).rows[0]
 if(Number(bound?.quantity)!==1)throw Error('Lâmina de Noel não vinculada ao resgate sazonal desta conta.')
 if(sf){
  const stars=Number(sf.stars),level=Number(sf.level)
  if(stars===5)throw Error('A Lâmina já está na forja máxima.')
  if(!Number.isInteger(stars)||stars<2||stars>4||!Number.isInteger(level)||level<1||level>10||copies.length)throw Error('Estado da Lâmina divergente.')
  return {stars,level}
 }
 if(copies.length>1||copies.length===1&&(Number(copies[0].quantity)!==1||!Number.isInteger(Number(copies[0].level))||Number(copies[0].level)<2||Number(copies[0].level)>10))throw Error('Estado da Lâmina divergente.')
 return {stars:1,level:copies.length?Number(copies[0].level):1}
}
export async function advanceNatalNoelBlade(c,jid,{now=Date.now(),enabled=false,expectedStars}={}){
 const state=await prepareNatalNoelForge(c,jid,{now,enabled})
 if(state.stars!==expectedStars)throw Error('Forja da Lâmina divergente do histórico de compras.')
 const id=NATAL_NOEL_BLADE.id, stars=state.stars+1,level=state.level
 if(state.stars===1){
  if(level>1){
   const moved=await c.query('DELETE FROM equipment_upgrade_copies WHERE jid=$1 AND item_id=$2 AND level=$3 AND quantity=1 RETURNING 1',[jid,id,level])
   if(!moved.rowCount)throw Error('Cópia da Lâmina alterada.')
  }
  await c.query('INSERT INTO equipment_star_forges(jid,item_id,stars,level,updated_at) VALUES($1,$2,$3,$4,EXTRACT(EPOCH FROM NOW())::BIGINT)',[jid,id,stars,level])
 }else{
  const updated=await c.query('UPDATE equipment_star_forges SET stars=$3,updated_at=EXTRACT(EPOCH FROM NOW())::BIGINT WHERE jid=$1 AND item_id=$2 AND stars=$4 AND level=$5 RETURNING 1',[jid,id,stars,state.stars,level])
  if(!updated.rowCount)throw Error('Forja da Lâmina alterada.')
 }
 const effective=await syncEffectiveGear(c,jid,id)
 if(effective.stars!==stars||effective.level!==level)throw Error('Falha ao validar a forja natalina.')
 return {itemId:id,quantity:1,fromStars:state.stars,stars,level}
}
