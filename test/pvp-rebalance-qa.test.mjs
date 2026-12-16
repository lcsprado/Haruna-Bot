import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {pvpRebalanceQaEnabled,pvpEndgameWeight} from '../src/neon/pvp-rebalance-qa.js'
const qa={ALPHA_REBOOT_MODE:'classes_only',ALPHA_REBOOT_DB_CONFIRMED:'isolated-v2',ALPHA_V2_TEN_CLASS_QA:'candidate-d',ALPHA_V2_TEN_CLASS_PROFILE:'targeted-p',ALPHA_V2_CLASS_ROSTER:'',ALPHA_REBOOT_ALLOW_WHATSAPP:'',ALPHA_V2_PVP_BALANCE_QA:'candidate-q',DATABASE_URL:'postgresql://qa:qa_only@127.0.0.1:5432/alpha_reboot_ci'}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9)
test('Q é opt-in, rejeita produção, DB remoto, perfil errado e flag desconhecida',()=>{
 assert.equal(pvpRebalanceQaEnabled({}),false)
 assert.equal(pvpRebalanceQaEnabled(qa),true)
 for(const flag of ['candidate-r','candidate-s','candidate-t']){
  assert.equal(pvpRebalanceQaEnabled({...qa,ALPHA_V2_PVP_BALANCE_QA:flag}),true)
  assert.throws(()=>pvpRebalanceQaEnabled({...qa,ALPHA_V2_PVP_BALANCE_QA:flag,ALPHA_V2_CLASS_ROSTER:'ten-p'}))
 }
 assert.throws(()=>pvpRebalanceQaEnabled({...qa,ALPHA_V2_PVP_BALANCE_QA:'candidate-r',ALPHA_V2_CLASS_ROSTER:'ten-p'}))
 for(const change of [{ALPHA_V2_CLASS_ROSTER:'ten-p'},{ALPHA_V2_TEN_CLASS_PROFILE:'targeted-o'},{ALPHA_REBOOT_DB_CONFIRMED:'existing-aiven-cutover'},{DATABASE_URL:'postgresql://qa:qa_only@remote.example:5432/alpha_prod_v2'},{ALPHA_REBOOT_ALLOW_WHATSAPP:'cutover-approved'},{ALPHA_V2_PVP_BALANCE_QA:'unknown'},{ALPHA_REBOOT_MODE:''}])assert.throws(()=>pvpRebalanceQaEnabled({...qa,...change}))
 for(const [level,value] of [[21,0],[100,0],[205,.5],[310,1],[500,1],[999,1],[1000,0],[NaN,0]])near(pvpEndgameWeight(level),value)
})
const program=`
 import assert from 'node:assert/strict'
 import {TEN_CLASS_IDS} from './src/neon/ten-class-homologation.js'
 import {archerRebalance,pvpEndgameMatchupDelta,pvpQaDamageFactor,druidQaSustain,paladinQaMiracleFloor,pvpQaRefinementDelta} from './src/neon/pvp-rebalance-qa.js'
 import {classPvpAttack,classPvpDefense} from './src/neon/pvp-class-powers.js'
 import {buildClassSkillGuide} from './src/neon/class-skill-guide.js'
 import {getAwakeningSkillDescriptions} from './src/neon/game-catalog.js'
 import {V2_PVP_COUNTERS} from './src/neon/pvp-equipment-counter-policy.js'
 const enabled=Boolean(process.env.ALPHA_V2_PVP_BALANCE_QA),near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9)
 assert.deepEqual(V2_PVP_COUNTERS,{paladin:'samurai',samurai:'necromancer',necromancer:'berserker',berserker:'paladin'})
 const f=(classId,generalLevel=310,awakeningStage=5)=>({classId,generalLevel,awakeningStage,classApplied:true})
 const variant=process.env.ALPHA_V2_PVP_BALANCE_QA
 const r=['candidate-r','candidate-s','candidate-t'].includes(variant),st=['candidate-s','candidate-t'].includes(variant)
 const t=variant==='candidate-t'
 near(paladinQaMiracleFloor(310,5),t?.01:.05)
 near(paladinQaMiracleFloor(205,5),t?.03:.05)
 near(paladinQaMiracleFloor(100,5),.05)
 near(paladinQaMiracleFloor(310,4),.05)
 assert.equal(druidQaSustain(4),null)
 assert.deepEqual(druidQaSustain(5),st?{cadence:3,heal:.02,lowHeal:.027,shield:.02}:null)
 near(pvpQaRefinementDelta(f('assassin',21,0),f('mage',21,0)),st?.025:0)
 near(pvpQaRefinementDelta(f('warrior',25,2),f('druid',25,2)),st?.025:0)
 near(pvpQaRefinementDelta(f('druid'),f('paladin')),st?-.02:0)
 near(pvpQaRefinementDelta(f('druid',205),f('paladin')),st?-.01:0)
 assert.equal(pvpQaRefinementDelta(f('warrior',25,2),f('druid',25,3)),0)
 assert.equal(pvpQaRefinementDelta({...f('druid'),heroId:'hero'},f('paladin')),0)
 assert.equal(pvpQaRefinementDelta(f('druid'),f('paladin'),false),0)
 const druid3=classPvpAttack({classId:'druid',applied:true,damage:100,hp:200,maxHp:1000,attackIndex:3,roll:.9,awakeningStage:5,awakeningState:{},generalLevel:310})
 assert.equal(druid3.heal,st?27:0)
 assert.equal(druid3.shieldCreated,st?20:0)
 const druid4=classPvpAttack({classId:'druid',applied:true,damage:100,hp:200,maxHp:1000,attackIndex:4,roll:.9,awakeningStage:5,awakeningState:{},generalLevel:310})
 assert.equal(druid4.heal,st?0:40)
 assert.equal(druid4.shieldCreated,st?0:30)
 near(pvpQaDamageFactor(f('paladin'),f('archer')),r?.90:1)
 near(pvpQaDamageFactor(f('archer'),f('paladin',205)),r?.95:1)
 near(pvpQaDamageFactor(f('paladin',205),f('archer')),r?.95:1)
 near(pvpQaDamageFactor(f('paladin'),f('paladin')),r?.90:1)
 assert.equal(pvpQaDamageFactor(f('paladin',100),f('archer')),1)
 assert.equal(pvpQaDamageFactor(f('paladin'),f('archer',310,4)),1)
 assert.equal(pvpQaDamageFactor({...f('paladin'),heroId:'hero'},f('archer')),1)
 assert.equal(pvpQaDamageFactor(f('paladin'),f('archer'),false),1)
 assert.equal(pvpQaDamageFactor(f('paladin',NaN),f('archer')),1)
 near(pvpEndgameMatchupDelta(f('assassin'),f('archer')),enabled?-.04:0)
 near(pvpEndgameMatchupDelta(f('assassin',205),f('archer')),enabled?-.02:0)
 assert.equal(pvpEndgameMatchupDelta(f('assassin',310,4),f('archer')),0)
 assert.equal(pvpEndgameMatchupDelta(f('assassin'),f('assassin')),0)
 assert.equal(pvpEndgameMatchupDelta({...f('assassin'),heroId:'hero'},f('archer')),0)
 assert.equal(pvpEndgameMatchupDelta(f('assassin'),f('archer'),false),0)
 assert.equal(pvpEndgameMatchupDelta(f('assassin'),f('archer',100)),0)
 for(const x of TEN_CLASS_IDS)for(const y of TEN_CLASS_IDS)for(const level of [21,100,205,310,500,999]){
  const v=pvpEndgameMatchupDelta(f(x,level),f(y,level))
  assert.ok(Number.isFinite(v)&&Math.abs(v)<=.06+1e-10)
 }
 if(enabled){
  near(archerRebalance(100,5).piercing,.04);near(archerRebalance(310,5).celestial,.09)
  assert.equal(archerRebalance(310,4).cadence,6);assert.equal(archerRebalance(310,3),null)
 }else assert.equal(archerRebalance(310,5),null)
 assert.equal(archerRebalance(undefined,5),null)
 const attack=(idx,state={},stage=5,level=310,critical=false)=>classPvpAttack({classId:'archer',applied:true,damage:200,critical,hp:1000,maxHp:1000,attackIndex:idx,roll:.5,awakeningStage:stage,awakeningState:state,generalLevel:level})
 let state={},a
 for(let i=1;i<=4;i++){a=attack(i,state);state=a.awakeningState}
 near(a.skillBonusPct,enabled?.15:.01)
 assert.equal(a.technique,enabled?'Flecha Celestial':null)
 const def=classPvpDefense({classId:'archer',applied:true,damage:200,hp:1000,maxHp:1000,roll:.5,awakeningStage:5,awakeningState:state,generalLevel:310})
 const def2=classPvpDefense({classId:'archer',applied:true,damage:200,hp:1000,maxHp:1000,roll:.5,awakeningStage:5,awakeningState:def.awakeningState,generalLevel:310})
 assert.equal(def.technique,enabled?'Guarda de Caça':null)
 if(enabled){assert.equal(def.awakeningState.guard,false);assert.ok(def.damage<def2.damage);const miss=classPvpDefense({classId:'archer',applied:true,damage:0,hp:1000,maxHp:1000,roll:.5,awakeningStage:5,awakeningState:state,generalLevel:310});assert.equal(miss.awakeningState.guard,true);assert.equal(miss.damage,0)}
 // D4 só prepara guarda ao gastar três marcas; D3 não concede guarda.
 assert.equal(attack(3,{marks:2},3,310,true).awakeningState.guard,undefined)
 assert.equal(attack(3,{marks:2},4,310,true).awakeningState.guard,true)
 let before={},out
 for(let i=1;i<=6;i++){out=attack(i,before,2);before=out.awakeningState}
 near(out.skillBonusPct,.09)
 // Intervenção original não alterada: uso único.
 const pal={classId:'paladin',applied:true,damage:900,hp:300,maxHp:1000,roll:.5,awakeningStage:5,generalLevel:310}
 const saved=classPvpDefense(pal)
 assert.equal(saved.technique,'Intervenção Divina');assert.equal(saved.awakeningState.miracle,true)
 assert.notEqual(classPvpDefense({...pal,awakeningState:saved.awakeningState}).technique,'Intervenção Divina')
 // Guia compartilhado, PvE intacto.
 for(const id of TEN_CLASS_IDS){
  const g=buildClassSkillGuide({class_id:id,class_applied:true,awakening_stage:5},{v2:true})
  assert.deepEqual(g.skills.map(s=>s.pve),getAwakeningSkillDescriptions(id))
  if(id==='archer')assert.match(g.skills[4].pvp,enabled?/4 ataques/:/sexto ataque/)
 }
`
test('Q, R e controle P: integração, limites, guarda, cadência e PvE',()=>{
 for(const flag of ['', 'candidate-q', 'candidate-r', 'candidate-s', 'candidate-t']){
  const r=spawnSync(process.execPath,['--input-type=module','-e',program],{cwd:new URL('../',import.meta.url),env:{...process.env,...qa,ALPHA_V2_PVP_BALANCE_QA:flag},encoding:'utf8'})
  assert.equal(r.status,0,r.stderr||r.stdout)
 }
})
