import {pvpCritChance} from './pvp-crit.js';
import {pvpDefenseCoefficient,v2PvpMatchupAdjustment} from './pvp-equipment-counter-policy.js';
import {effectiveShieldedCritChance,shieldedCriticalMultiplier} from './anti-crit-shields.js';
import {profilePvpHp} from './profile-pvp-hp.js';

const num=n=>Number(n)||0;
const fmt=n=>Math.round(n).toLocaleString('pt-BR');
const pct=n=>(n*100).toLocaleString('pt-BR',{maximumFractionDigits:1})+'%';
const clean=s=>String(s||'Jogador').replace(/[\r\n*_`~]/g,' ').trim().slice(0,50)||'Jogador';

// V2: read-only projection of the opening combat stats. No battle simulation.
export function comparisonSheet(p,{petBonus=null,petSpeed=0,synergy={}}={}){
 const awakeningStage=Math.max(0,Math.min(5,num(p.awakening_stage)));
 const hp=profilePvpHp({hp:p.effective_hp,maxHp:p.effective_max_hp,petHpRate:num(petBonus?.hp),teamHpRate:num(synergy.hp)});
 return {name:clean(p.push_name),level:num(p.level),className:clean(p.class_info?.name||'Sem classe'),
   classId:p.class_id,classApplied:Boolean(p.class_applied),awakeningStage,
   hp:hp.hp,maxHp:hp.maxHp,atk:num(p.effective_atk),def:num(p.effective_def),
   spd:num(p.effective_spd)+num(petSpeed)+num(synergy.speed),
   crit:pvpCritChance({equipmentCrit:p.equipment_crit,classId:p.class_id,classApplied:p.class_applied,awakeningStage,collabCrit:synergy.collabCrit,petCrit:petBonus?.crit}),
   shieldCritResist:num(p.shield_crit_resist),shieldCritGuard:num(p.shield_crit_guard),
   enchantDamage:num(p.enchant_damage),collabDamage:num(synergy.collabAttack),petDamage:num(petBonus?.damage)};
}
export function comparisonHit(from,to){
 const raw=Math.max(1,Math.round(from.atk-to.def*pvpDefenseCoefficient(true,from,to)));
 const normal=Math.max(1,Math.round(raw*(1+v2PvpMatchupAdjustment(from,to,true)+from.enchantDamage+from.collabDamage+from.petDamage)));
 return {normal,critical:Math.round(normal*shieldedCriticalMultiplier(1.6,to.shieldCritGuard)),
   crit:effectiveShieldedCritChance(from.crit,to.shieldCritResist)};
}
export function formatPvpComparison(a,b){
 const ab=comparisonHit(a,b),ba=comparisonHit(b,a);
 const row=(label,x,y)=>label+' '+x+' × '+y;
 return ['⚔️ *COMPARATIVO PvP*',
   '🔵 '+a.name+' (Nv.'+a.level+' • '+a.className+')',
   '🔴 '+b.name+' (Nv.'+b.level+' • '+b.className+')','',
   row('❤️ HP:',fmt(a.hp)+'/'+fmt(a.maxHp),fmt(b.hp)+'/'+fmt(b.maxHp)),
   row('⚔️ ATK:',fmt(a.atk),fmt(b.atk)),
   row('🛡️ DEF:',fmt(a.def),fmt(b.def)),
   row('💨 VEL:',fmt(a.spd),fmt(b.spd)),
   row('🎯 CRIT efetivo:',pct(ab.crit),pct(ba.crit)),
   row('💥 Dano normal est.:',fmt(ab.normal),fmt(ba.normal)),
   row('🔥 Dano crítico est.:',fmt(ab.critical),fmt(ba.critical)),
   '', 'Ordem: 🔵 você × 🔴 adversário.',
   'Dano com variância neutra, antes de passivas, esquiva e reduções de defesa adicionais.'].join('\n');
}
