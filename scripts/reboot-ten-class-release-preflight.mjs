#!/usr/bin/env node
// Manual, read-only release preflight. Never called from a deploy workflow.
// Uses the existing verified TLS configuration in db.js, no schema init.
import {tenClassReleaseEnabled} from '../src/neon/ten-class-homologation.js'
import {PLAYER_CLASSES,SELECTABLE_PLAYER_CLASS_IDS} from '../src/neon/game-catalog.js'
if(!tenClassReleaseEnabled()||SELECTABLE_PLAYER_CLASS_IDS.length!==10)throw Error('Pré-flight exige configuração candidata explícita (ten-p).')
const {db}=await import('../src/neon/db.js')
let c;
try{
 c=await db.connect();
 await c.query('BEGIN TRANSACTION READ ONLY');
 const {rows}=await c.query(`SELECT class_id,class_hp_bonus,class_atk_bonus,class_def_bonus,class_spd_bonus,COUNT(*)::int AS players
 FROM stats WHERE class_applied=TRUE GROUP BY 1,2,3,4,5 ORDER BY 1`);
 const classes=Object.fromEntries(SELECTABLE_PLAYER_CLASS_IDS.map(id=>[id,0])),mismatches=[];
 for(const r of rows){
  if(Object.hasOwn(classes,r.class_id))classes[r.class_id]+=Number(r.players);
  const p=PLAYER_CLASSES[r.class_id];
  if(!p||!Object.hasOwn(classes,r.class_id)||['hp','atk','def','spd'].some(k=>Number(r['class_'+k+'_bonus'])!==Number(p[k])))mismatches.push({class:r.class_id,players:Number(r.players)});
 }
 const {rows:[busy]}=await c.query(`SELECT
 (SELECT COUNT(*)::int FROM raid_lote_jobs WHERE status IN ('queued','running')) AS active_packages,
 (SELECT COUNT(*)::int FROM trevo_games WHERE (game_type='raid' OR game_type LIKE 'raid:%') AND
 (state->>'status'='active' OR (state->>'status'='lobby' AND CASE WHEN jsonb_typeof(state->'expiresAt')='number' THEN (state->>'expiresAt')::numeric>$1 ELSE FALSE END))) AS active_raids`,[Date.now()]);
 await c.query('ROLLBACK');
 const passed=!mismatches.length&&!Number(busy.active_packages)&&!Number(busy.active_raids);
 console.log(JSON.stringify({passed,classes,bonusMismatches:mismatches,activePackages:busy.active_packages,activeRaids:busy.active_raids,readOnly:true},null,2));
 if(!passed)process.exitCode=1;
}catch(e){if(c)await c.query('ROLLBACK').catch(()=>{});console.error('Pré-flight falhou; nenhuma alteração aplicada. Código:',e?.code||'indisponível');process.exitCode=1}
finally{if(c)c.release();await db.end()}
