// Pet exclusivo da V2; não pertence a altar, loja comum ou pool de drops.
import {classesOnlyRebootEnabled} from './reboot-classes-policy.js'
export const NATAL_NOEL_REINDEER=Object.freeze({
 species:'rena_noel_20261225',name:'Rena de Noel',level:1,maxLevel:100,power:240,
 hpBase:270,hpGrowth:20,energyBase:400,
 specialty:Object.freeze({damage:3,defense:4,crit:2})
})
export async function prepareNatalNoelReindeer(c,jid){
 const existing=await c.query('SELECT id FROM pet_collection WHERE jid=$1 AND species=$2 FOR UPDATE',[jid,NATAL_NOEL_REINDEER.species])
 if(existing.rowCount)throw Error('Você já possui a Rena de Noel.')
}
export async function grantNatalNoelReindeer(c,jid,{now=Date.now(),enabled=false}={}){
 if(!enabled||!classesOnlyRebootEnabled()||!Number.isFinite(now)||now<Date.parse('2026-12-25T00:00:00-03:00')||now>=Date.parse('2027-01-01T00:00:00-03:00'))throw Error('Rena de Noel indisponível.')
 const p=NATAL_NOEL_REINDEER
 await prepareNatalNoelReindeer(c,jid)
 const r=await c.query('INSERT INTO pet_collection(jid,species,name,level,xp,energy,power,hp,max_hp,active) VALUES($1,$2,$3,1,0,$4,$5,$6,$6,FALSE) RETURNING id',[jid,p.species,p.name,p.energyBase,p.power,p.hpBase])
 if(!r.rows[0]?.id)throw Error('Falha ao registrar a Rena de Noel.')
 return {species:p.species,collectionId:r.rows[0].id,level:1}
}
