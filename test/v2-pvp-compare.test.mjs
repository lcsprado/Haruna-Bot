import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {comparisonSheet,comparisonHit,formatPvpComparison} from '../src/neon/pvp-compare.js';
const base={push_name:'Jogador A',level:300,class_id:'warrior',class_applied:false,awakening_stage:5,effective_hp:900,effective_max_hp:1000,effective_atk:100,effective_def:50,effective_spd:40,equipment_crit:.20,enchant_damage:.10};
test('compares actual opening stats and shield-adjusted damage, without mutation',()=>{
 const a=comparisonSheet(base);
 const b=comparisonSheet({...base,push_name:'Jogador B',shield_crit_resist:.10,shield_crit_guard:.20});
 const hit=comparisonHit(a,b);
 assert.equal(hit.normal,83);assert.equal(hit.critical,123);assert.ok(Math.abs(hit.crit-.20)<1e-10);
 assert.equal(a.hp,900);assert.equal(a.maxHp,1000);
 const msg=formatPvpComparison(a,b);
 assert.match(msg,/Jogador A/);assert.match(msg,/Jogador B/);assert.match(msg,/CRIT efetivo: 20% × 30%/);
 assert.match(msg,/Dano normal est.: 83 × 83/);assert.match(msg,/antes de passivas/);
 assert.equal(base.effective_hp,900);
});
test('pet and team bonuses are included in opening speed, HP, crit and damage',()=>{
 const a=comparisonSheet(base,{petBonus:{hp:.10,crit:.05,damage:.10},petSpeed:10,synergy:{speed:5,collabCrit:.02,collabAttack:.03}});
 assert.equal(a.spd,55);assert.ok(a.maxHp>1000);assert.ok(Math.abs(a.crit-.37)<1e-10);
 assert.ok(comparisonHit(a,comparisonSheet(base)).normal>83);
});
test('command is gated, requires exactly one mention and uses read-only profile',()=>{
 const wa=readFileSync(new URL('../src/neon/index.js',import.meta.url),'utf8');
 const db=readFileSync(new URL('../src/neon/db.js',import.meta.url),'utf8');
 const command=wa.slice(wa.indexOf("} else if(['compare','comparar'].includes(cmd))"),wa.indexOf("} else if(['status'].includes(cmd))"));
 assert.match(command,/marked\.length!==1/);assert.match(command,/target===sender/);
 assert.match(command,/resolvePlayerJid/);assert.match(command,/getPvpComparisonSheet/);assert.doesNotMatch(command,/\b(?:battle|ensureUser|consolidateUserIdentity)\(/);
 assert.match(wa,/'rpg','status','compare','comparar'/);
 assert.match(db,/getCombatProfile\(jid,\{readOnly:true\}\)/);
 assert.match(db,/if\(!readOnly&&Number\(p\.hp\|\|0\)>persistentMaxHp\)/);
});
