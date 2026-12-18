import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
test('v7 mining preserves v6 rewards and number of drops; only new sessions include dodge',()=>{
 const code=`
 import assert from 'node:assert/strict'
 import {MINING_POLICY_VERSION,MINING_DODGE_VERSION,miningSessionOutcome,modernMiningPolicy} from './src/neon/mining-session-v2.js'
 import {STONES} from './src/neon/enchantment-stones-catalog.js'
 assert.equal(MINING_POLICY_VERSION,7);assert.equal(MINING_DODGE_VERSION,7);assert.ok(modernMiningPolicy(6)&&modernMiningPolicy(7))
 let count=0,dodge=0
 for(let i=1;i<=512;i++){
  const row={pickaxe_id:'aco',started_at:100000,ends_at:143200,roll_seed:i.toString(16).padStart(64,'0')}
  const a=miningSessionOutcome({...row,policy_version:6},143200),b=miningSessionOutcome({...row,policy_version:7},143200)
  assert.equal(a.cash,b.cash);assert.equal(a.xp,b.xp);assert.equal(a.ticks,b.ticks)
  const total=x=>Object.values(x.stones).reduce((n,q)=>n+q,0)
  assert.equal(total(a),total(b))
  assert.ok(Object.keys(a.stones).every(id=>!id.startsWith('pedra_esquiva')))
  for(const [id,q] of Object.entries(b.stones)){assert.ok(STONES[id],id);count+=q;if(id.startsWith('pedra_esquiva'))dodge+=q}
 }
 assert.ok(dodge/count>.06&&dodge/count<.10,JSON.stringify({count,dodge}))
 console.log({count,dodge})
 `
 const r=spawnSync(process.execPath,['--input-type=module','-e',code],{cwd:new URL('../',import.meta.url),env:{...process.env,ALPHA_V2_CLASS_ROSTER:'',ALPHA_REBOOT_MODE:'classes_only',ALPHA_REBOOT_DB_CONFIRMED:'isolated-v2',ALPHA_V2_TEN_CLASS_QA:'candidate-d',ALPHA_V2_TEN_CLASS_PROFILE:'targeted-p',ALPHA_V2_DODGE_QA:'candidate-b',DATABASE_URL:'postgresql://qa:qa_only@127.0.0.1:5432/alpha_reboot_ci'},encoding:'utf8'})
 assert.equal(r.status,0,r.stderr||r.stdout)
})
