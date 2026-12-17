// Offline only: diagnostic comparison of explicitly enumerated skill budgets.
// Each trial runs the unchanged legacy gates in a fresh process. Restore files
// in finally; never mutate the branch, database, or approval thresholds.
import {readFileSync,writeFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
const rolePath='src/neon/reboot-combat-progression.js',powersPath='src/neon/pvp-class-powers.js'
const originalRole=readFileSync(rolePath,'utf8'),originalPowers=readFileSync(powersPath,'utf8')
const env={...process.env,ALPHA_REBOOT_MODE:'classes_only'}
delete env.ALPHA_V2_TEN_CLASS_QA;delete env.ALPHA_V2_TEN_CLASS_PROFILE;delete env.ALPHA_V2_CLASS_ROSTER
function replace(s,a,b){if(s.split(a).length!==2)throw Error('Expected source: '+a);return s.replace(a,b)}
const cases=[
 ['candidato',.11,.08,false,0,0],
 ['necro-original',.12,.09,false,0,0],
 ['necro-d5',.11,.08,true,0,0],
 ['necro-d5-ataque',.11,.09,true,0,0],
 ['necro-d5-defesa',.12,.08,true,0,0],
 ['necro-d5-pal-def-1',.11,.08,true,.01,0],
 ['necro-d5-pal-def-2',.11,.08,true,.02,0],
 ['necro-d5-pal-def-3',.11,.08,true,.03,0],
 ['necro-d5-pal-atk-1',.11,.08,true,0,.01],
 ['necro-d5-pal-def-1-atk-1',.11,.08,true,.01,.01],
 ['necro-d5-pal-def-2-atk-1',.11,.08,true,.02,.01],
 ['necro-original-pal-def-1',.12,.09,false,.01,0],
 ['necro-original-pal-def-2',.12,.09,false,.02,0],
 ['necro-original-pal-def-1-atk-1',.12,.09,false,.01,.01],
]
const results=[]
try{
 for(const [name,attack,defense,early,palDef,palAtk] of cases){
  const role=replace(originalRole,'necromancer:Object.freeze({attack:.11,defense:.08})','necromancer:Object.freeze({attack:'+attack+',defense:'+defense+'})')
  let powers=originalPowers
  const atk='const roleBonus=Number(role.attack||0)*stage/5'
  const def='let reduction=Number(role.defense||0)*stage/5'
  powers=replace(powers,atk,'const roleBonus=(v2&&id==="necromancer"&&stage<5&&'+early+'?.12:Number(role.attack||0))*stage/5-(v2&&id==="paladin"&&stage===5?'+palAtk+':0)')
  powers=replace(powers,def,'let reduction=(classesOnlyRebootEnabled()&&id==="necromancer"&&stage<5&&'+early+'?.09:Number(role.defense||0))*stage/5-(classesOnlyRebootEnabled()&&id==="paladin"&&stage===5?'+palDef+':0)')
  writeFileSync(rolePath,role);writeFileSync(powersPath,powers)
  const r=spawnSync(process.execPath,['--test','test/reboot-four-class-combat.test.mjs'],{env,encoding:'utf8',timeout:90000,maxBuffer:8*1024*1024})
  const output=(r.stdout||'')+'\n'+(r.stderr||'')
  const fails=output.split('\n').filter(x=>/^not ok|Confronto desequilibrado:|Classe desequilibrada:|Equipamento não prevalece:/.test(x)||x.includes('error:')&&x.includes('[{')).map(x=>x.slice(0,4500))
  const result={name,attack,defense,early,palDef,palAtk,exit:r.status,failures:fails}
  results.push(result);console.log('CALIBRATION '+JSON.stringify(result))
  if(r.error)throw r.error
 }
}finally{writeFileSync(rolePath,originalRole);writeFileSync(powersPath,originalPowers)}
console.log('CALIBRATION_SUMMARY '+JSON.stringify(results.map(({name,exit,failures})=>({name,exit,failures:failures.filter(x=>x.startsWith('not ok')).length}))))
// This is a diagnostic experiment, not a passing release gate.
