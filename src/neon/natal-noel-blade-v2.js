// Alpha V2: exclusive Natal weapon; acquisition only through the future phase 2 transaction.
import {equipmentGrowthMultiplier} from './equipment-growth-v2.js'
import {syncEffectiveGear} from './equipment-star-logic.js'
import {classesOnlyRebootEnabled} from './reboot-classes-policy.js'

export const NATAL_NOEL_BLADE=Object.freeze({
 id:'natal_lamina_noel_20261225',name:'Lâmina de Noel',category:'weapon',rarity:'event',
 atk:100,def:0,hp:25,spd:0,crit:.01,
 initialStars:5,initialLevel:1,maxLevel:10
})
export function natalNoelBladeEquipment(enabled=classesOnlyRebootEnabled()){
 if(!enabled)return {}
 const {id,name,category,atk,def,hp,spd,crit}=NATAL_NOEL_BLADE
 return {[id]:{name,category,atk,def,hp,spd,crit}}
}
export function natalNoelBladeStats(level=NATAL_NOEL_BLADE.initialLevel){
 const b=NATAL_NOEL_BLADE
 if(!Number.isInteger(level)||level<1||level>b.maxLevel)throw Error('Nível inválido.')
 const mult=equipmentGrowthMultiplier(level,b.initialStars,true,b.id)
 return {level,stars:b.initialStars,atk:Math.round(b.atk*mult),def:0,hp:Math.round(b.hp*mult),spd:0,crit:Number((b.crit*mult).toFixed(6))}
}
// Must be called inside the same transaction as the star debit and idempotent receipt.
// No wallet charge, donor, paid upgrade copy or inherited enchantment is created.
export async function prepareNatalNoelBlade(c,jid,{now=Date.now(),enabled=false}={}){
 const b=NATAL_NOEL_BLADE
 if(!enabled||!classesOnlyRebootEnabled()||!Number.isFinite(now)||now<Date.parse('2026-12-25T00:00:00-03:00')||now>=Date.parse('2027-01-01T00:00:00-03:00'))throw Error('Lâmina de Noel indisponível.')
 const user=await c.query('SELECT jid FROM users WHERE jid=$1 FOR UPDATE',[jid])
 if(!user.rowCount)throw Error('Conta inválida.')
 await c.query('INSERT INTO items(id,name,description,category,price,rarity) VALUES($1,$2,$3,$4,0,$5) ON CONFLICT(id) DO NOTHING',[b.id,b.name,'Espada de Natal em formato de bengala doce. Resgate exclusivo ★★★★★ Lv.1.',b.category,b.rarity])
 const item=(await c.query('SELECT category,rarity,price FROM items WHERE id=$1',[b.id])).rows[0]
 if(item?.category!==b.category||item?.rarity!==b.rarity||Number(item?.price)!==0)throw Error('Catálogo da Lâmina de Noel divergente.')
 await c.query('INSERT INTO inventories(jid,item_id,quantity) VALUES($1,$2,0) ON CONFLICT DO NOTHING',[jid,b.id])
 const inv=(await c.query('SELECT quantity FROM inventories WHERE jid=$1 AND item_id=$2 FOR UPDATE',[jid,b.id])).rows[0]
 if(!inv||Number(inv.quantity)!==0)throw Error('Você já possui a Lâmina de Noel.')
 const prior=await c.query('SELECT 1 FROM equipment_star_forges WHERE jid=$1 AND item_id=$2 UNION ALL SELECT 1 FROM equipment_upgrade_copies WHERE jid=$1 AND item_id=$2 UNION ALL SELECT 1 FROM equipment_enchantments WHERE jid=$1 AND item_id=$2',[jid,b.id])
 if(prior.rowCount)throw Error('Estado anterior da Lâmina de Noel divergente.')
}
export async function grantNatalNoelBlade(c,jid,{now=Date.now(),enabled=false}={}){
 const b=NATAL_NOEL_BLADE
 await prepareNatalNoelBlade(c,jid,{now,enabled})
 const added=await c.query('UPDATE inventories SET quantity=1 WHERE jid=$1 AND item_id=$2 AND quantity=0 RETURNING quantity',[jid,b.id])
 if(!added.rowCount)throw Error('Inventário alterado durante o resgate.')
 await c.query('INSERT INTO equipment_star_forges(jid,item_id,stars,level,updated_at) VALUES($1,$2,$3,$4,EXTRACT(EPOCH FROM NOW())::BIGINT)',[jid,b.id,b.initialStars,b.initialLevel])
 const effective=await syncEffectiveGear(c,jid,b.id)
 if(effective.stars!==5||effective.level!==1)throw Error('Falha ao validar a forja inicial.')
 return {itemId:b.id,quantity:1,stars:5,level:1}
}
