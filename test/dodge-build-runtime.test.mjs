import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {dodgeRuntimeEnabled} from '../src/neon/dodge-build-runtime.js'
const envQA={ALPHA_REBOOT_MODE:'classes_only',ALPHA_REBOOT_DB_CONFIRMED:'isolated-v2',ALPHA_V2_TEN_CLASS_QA:'candidate-d',ALPHA_V2_TEN_CLASS_PROFILE:'targeted-p',ALPHA_V2_CLASS_ROSTER:'',ALPHA_REBOOT_ALLOW_WHATSAPP:'',DATABASE_URL:'postgresql://qa:qa_only@127.0.0.1:5432/alpha_reboot_ci'}
test('ativação exclusiva QA, bloqueia roster real e banco remoto',()=>{
 assert.equal(dodgeRuntimeEnabled({}),false)
 const e={...envQA,ALPHA_V2_DODGE_QA:'candidate-b'}
 assert.equal(dodgeRuntimeEnabled(e),true)
 for(const c of [{ALPHA_V2_CLASS_ROSTER:'ten-p'},{ALPHA_REBOOT_DB_CONFIRMED:'existing-aiven-cutover'},{DATABASE_URL:'postgresql://qa:qa@remote.example:5432/alpha_prod_v2'},{ALPHA_REBOOT_ALLOW_WHATSAPP:'cutover-approved'},{ALPHA_V2_DODGE_QA:'candidate-c'},{ALPHA_V2_TEN_CLASS_PROFILE:'targeted-o'}])assert.throws(()=>dodgeRuntimeEnabled({...e,...c}))
})
const program=`
 import assert from 'node:assert/strict'
 import {DODGE_RUNTIME_GEAR,equippedDodge,dodgeRuntimeDefense} from './src/neon/dodge-build-runtime.js'
 import {STONES,STONE_EFFECTS,planStoneApplication,isPercentageStoneStat} from './src/neon/enchantment-stones-catalog.js'
 import {stoneLevelValue,stoneLevelLabel} from './src/neon/stone-upgrade-policy.js'
 import {classPvpDefense,classPvpAttack} from './src/neon/pvp-class-powers.js'
 import {classDefense,classAttack} from './src/neon/game-catalog.js'
 const enabled=Boolean(process.env.ALPHA_V2_DODGE_QA||process.env.ALPHA_V2_CLASS_ROSTER),near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10)
 const boot='botas_passos_do_vazio_20261217',armor='manto_veu_evanescente_20261217',stone='pedra_esquiva_lendaria_alpha',common='pedra_esquiva_alpha'
 assert.equal(Object.keys(DODGE_RUNTIME_GEAR).length,enabled?2:0)
 assert.equal(Boolean(STONES[stone]),enabled)
 near(equippedDodge(boot,armor,.042),enabled?.132:0)
 if(enabled){
  assert.deepEqual(STONE_EFFECTS[stone],['dodge',.03])
  assert.equal(isPercentageStoneStat('dodge'),true)
  near(stoneLevelValue(STONES[stone].value,10),.042)
  assert.match(stoneLevelLabel(STONES[stone],10),/4,2.*esquiva/)
  assert.deepEqual(STONES[stone].categories,['boots'])
  assert.equal(planStoneApplication([{stone_id:common,quantity:1}],common),null)
  assert.equal(planStoneApplication([{stone_id:common,quantity:1}],stone).replaceId,common)
  assert.equal(planStoneApplication([{stone_id:stone,quantity:1}],common),null)
  assert.equal(planStoneApplication([{stone_id:'pedra_precisao_alpha',quantity:2}],stone),null)
  const d=dodgeRuntimeDefense({classId:'monk',applied:true,stage:5,context:'pvp',petDodge:.03,equipmentDodge:.132})
  near(d.threshold,.04+.96*.08)
  near(d.total,.143296)
 }
 const opts={classId:'monk',applied:true,damage:500,hp:600,maxHp:1000,awakeningStage:5,awakeningState:{},equipmentDodge:.132,petDodge:.03}
 let p=classPvpDefense({...opts,roll:.10})
 assert.equal(p.dodged,enabled)
 if(enabled){assert.equal(p.awakeningState.counter,true);assert.equal(p.awakeningState.chi,undefined);assert.equal(p.awakeningState.guard,undefined);assert.equal(p.dodgeSource,'equipment')}
 let a=classPvpAttack({classId:'monk',applied:true,damage:500,hp:600,maxHp:1000,awakeningStage:5,awakeningState:p.awakeningState,attackIndex:1,critical:false,roll:.9})
 if(enabled)assert.equal(a.heal,0)
 // The pet dodged upstream. A zero-damage strike must not create procs or consume guard.
 if(enabled){
  let d=classPvpDefense({...opts,damage:0,roll:.035,awakeningState:{guard:true}})
  assert.equal(d.dodged,false);assert.deepEqual(d.awakeningState,{guard:true})
 }
 let pal=classPvpDefense({...opts,classId:'paladin',roll:.06})
 assert.equal(pal.dodged,enabled);assert.equal(pal.awakeningState.counter,undefined)
 assert.equal(classPvpDefense({...opts,applied:false,roll:.10}).dodged,false)
 for(const context of ['raid','boss','dungeon']){
  const m=classDefense({...opts,context,petDodge:.10,roll:.12})
  assert.equal(m.dodged,enabled)
  if(enabled){assert.equal(m.awakeningState.counterReady,true);assert.equal(m.awakeningState.monkChi,undefined);assert.equal(m.awakeningState.monkGuardReady,undefined);assert.equal(m.dodgeSource,'equipment')}
  const x=classDefense({...opts,context,damage:0,roll:.01,awakeningState:{monkGuardReady:true}})
  assert.equal(x.dodged,false);assert.deepEqual(x.awakeningState,{monkGuardReady:true})
  const q=classDefense({...opts,context,classId:'paladin',roll:.06})
  assert.equal(q.dodged,enabled);assert.equal(q.awakeningState.counterReady,undefined)
 }
 // Native chance unchanged for builds with no new items.
 const old=classPvpDefense({...opts,equipmentDodge:0,roll:.035})
 assert.equal(old.dodged,true);assert.equal(old.awakeningState.chi,1);assert.equal(old.awakeningState.guard,true);assert.equal(old.dodgeSource,'class')
 assert.equal(classPvpDefense({...opts,equipmentDodge:0,roll:.10}).dodged,false)
`
test('catálogo, slots, níveis e habilidades reais nos motores com flag off/on',()=>{
 for(const flag of ['', 'candidate-b']){
  const r=spawnSync(process.execPath,['--input-type=module','-e',program],{cwd:new URL('../',import.meta.url),env:{...process.env,...envQA,ALPHA_V2_DODGE_QA:flag},encoding:'utf8'})
  assert.equal(r.status,0,r.stderr||r.stdout)
 }
})
