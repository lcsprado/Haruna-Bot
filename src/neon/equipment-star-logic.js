// One forged piece per model; unstarred duplicates keep independent upgrade levels.
import {antiCritShieldStats} from './anti-crit-shields.js'
import {equipmentGrowthMultiplier} from './equipment-growth-v2.js'
import {classesOnlyRebootEnabled} from './reboot-classes-policy.js'
export function selectEffectiveGear(normal=1,forgedLevel=0,stars=1,itemId='',enabled=classesOnlyRebootEnabled()){
 const regular=Math.max(1,Math.min(10,Number(normal)||1))
 const level=Math.max(0,Math.min(10,Number(forgedLevel)||0))
 const count=Math.max(1,Math.min(5,Number(stars)||1))
 // Shields have an independent Lv.1-Lv.10 growth curve and capped crit defenses.
 // Compare the actual effective stats rather than using weapon/armor scaling.
 const plainShield=antiCritShieldStats(itemId,regular,1,enabled)
 const forgedShield=level>0?antiCritShieldStats(itemId,level,count,enabled):null
 const preferForge=plainShield&&forgedShield
  ? forgedShield.critResist>plainShield.critResist ||
    (forgedShield.critResist===plainShield.critResist&&(forgedShield.critGuard>plainShield.critGuard||(enabled&&count>=3&&forgedShield.critGuard===plainShield.critGuard)))
  : level>0&&equipmentGrowthMultiplier(level,count,enabled,itemId)>equipmentGrowthMultiplier(regular,1,enabled,itemId)
 return preferForge?{level,stars:count}:{level:regular,stars:1}
}
export async function syncEffectiveGear(client,jid,itemId){
 const normal=(await client.query('SELECT COALESCE(MAX(level),1)::int level FROM equipment_upgrade_copies WHERE jid=$1 AND item_id=$2',[jid,itemId])).rows[0]
 const forge=(await client.query('SELECT level,stars FROM equipment_star_forges WHERE jid=$1 AND item_id=$2',[jid,itemId])).rows[0]
 const best=selectEffectiveGear(normal?.level,forge?.level,forge?.stars,itemId)
 await client.query(`INSERT INTO equipment_upgrades(jid,item_id,level,updated_at) VALUES($1,$2,$3,EXTRACT(EPOCH FROM NOW())::BIGINT)
 ON CONFLICT(jid,item_id) DO UPDATE SET level=EXCLUDED.level,updated_at=EXCLUDED.updated_at`,[jid,itemId,best.level])
 return best
}
