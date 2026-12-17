// Offline calibration only. All runtime edits are local to the isolated
// checkout and restored in finally. Selection must be followed by fresh seeds.
import {readFileSync,writeFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
const name=process.argv[2]
const variants={
 'current':null,
 'production':null,
 'retire':{},
 'budget-a':{paladin:[.07,.10],druid:[.09,.12],archer:[.14,.07],assassin:[.13,.06],monk:[.10,.09]},
 'budget-b':{paladin:[.06,.10],druid:[.10,.12],archer:[.15,.08],assassin:[.125,.06],monk:[.10,.09]},
 'budget-c':{paladin:[.06,.10],druid:[.10,.11],archer:[.15,.08],assassin:[.12,.06],monk:[.10,.09],necromancer:[.12,.09]},
 'budget-d':{paladin:[.065,.10],druid:[.095,.12],archer:[.14,.075],assassin:[.13,.06],monk:[.10,.09]},
 'budget-e':{paladin:[.06,.10],druid:[.105,.12],archer:[.15,.08],assassin:[.13,.06],monk:[.10,.09],necromancer:[.12,.085]}
}
if(!Object.hasOwn(variants,name))throw Error('Unknown calibration')
const files=['src/neon/pvp-class-powers.js','src/neon/ten-class-homologation.js','src/neon/reboot-combat-progression.js','src/neon/game-catalog.js','src/neon/db.js']
const saved=Object.fromEntries(files.map(p=>[p,readFileSync(p,'utf8')]))
function replace(s,a,b){if(s.split(a).length!==2)throw Error('Expected source '+a);return s.replace(a,b)}
try{
 if(name==='production'){
  for(const p of files){const r=spawnSync('git',['show','4ba547e9d001533bc626ebb7bde454577e504b4a:'+p],{encoding:'utf8',maxBuffer:8*1024*1024});if(r.status!==0)throw Error(r.stderr);writeFileSync(p,r.stdout)}
 }else if(name!=='current'){
  const budgets=variants[name]
  let source=saved[files[0]]
  if(Object.keys(budgets).length){
   source=replace(source,'  if(classesOnlyRebootEnabled()&&stage===5){','  if(classesOnlyRebootEnabled()&&stage===5){\n    if(tenClassPvp){const candidate='+JSON.stringify(budgets)+'[id];if(candidate)return {attack:candidate[0],defense:candidate[1]}}')
  }
  if(name==='budget-d')source=replace(source,"    reduction+=.08;state.guard=false;technique='Guarda do Arqueiro'","    reduction+=.12;state.guard=false;technique='Guarda do Arqueiro'")
  writeFileSync(files[0],source)
  let ten=saved[files[1]]
  ten=replace(ten,' const profile=tenClassRuntimeProfile();',' const profile=tenClassRuntimeProfile();\n if(profile==="targeted-p"&&((stage===0&&key==="necromancer:mage")||(stage===2&&key==="druid:warrior")||(stage===5&&(key==="paladin:druid"||key==="monk:berserker"))))return 0;')
  writeFileSync(files[1],ten)
 }
 const r=spawnSync(process.execPath,['qa/ten-class-holdout.mjs','--screen'],{encoding:'utf8',timeout:600000,maxBuffer:16*1024*1024})
 if(r.error)throw r.error
 const output=(r.stdout||'')+'\n'+(r.stderr||'')
 console.log(output)
 if(!output.includes('TEN_HOLDOUT_SUMMARY '))throw Error('Calibration did not complete: '+name)
 console.log('CALIBRATION_VARIANT '+name+' status='+r.status)
}finally{for(const p of files)writeFileSync(p,saved[p])}
