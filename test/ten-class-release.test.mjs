import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {tenClassReleaseEnabled,tenClassRuntimeEnabled,tenClassRuntimeProfile} from '../src/neon/ten-class-homologation.js'
import {assertRebootDatabaseTarget,assertRebootWhatsappPermission} from '../src/neon/reboot-classes-policy.js'
const production={ALPHA_V2_CLASS_ROSTER:'ten-p',ALPHA_REBOOT_MODE:'classes_only',ALPHA_REBOOT_DB_CONFIRMED:'existing-aiven-cutover',DATABASE_URL:'postgresql://fixture:fixture@fixture.aivencloud.com:5432/alpha_prod_v2',ALPHA_REBOOT_V1_STOPPED:'confirmed',ALPHA_REBOOT_BACKUP_VERIFIED:'restore-verified',ALPHA_REBOOT_BACKUP_SHA256:'a'.repeat(64),ALPHA_REBOOT_RESET_VERIFIED:'manual-confirmed',ALPHA_REBOOT_CUTOVER_APPROVED:'yes-2.0',ALPHA_V2_TEN_CLASS_QA:'',ALPHA_V2_TEN_CLASS_PROFILE:'',ALPHA_REBOOT_ALLOW_WHATSAPP:''}
const qa={...production,ALPHA_V2_CLASS_ROSTER:'',ALPHA_REBOOT_DB_CONFIRMED:'isolated-v2',DATABASE_URL:'postgresql://fixture:fixture@127.0.0.1:5432/alpha_reboot_ci',ALPHA_V2_TEN_CLASS_QA:'candidate-d',ALPHA_V2_TEN_CLASS_PROFILE:'targeted-p'}
test('release opt-in, production target exact, no QA and no bypass of WhatsApp permission',()=>{
 assert.equal(tenClassRuntimeEnabled({}),false);
 assert.equal(tenClassReleaseEnabled(qa),false);
 assert.equal(tenClassRuntimeEnabled(qa),true);
 assert.equal(tenClassReleaseEnabled(production),true);
 assert.equal(tenClassRuntimeProfile(production),'targeted-p');
 assert.equal(assertRebootDatabaseTarget(production).cutover,true);
 assert.throws(()=>assertRebootWhatsappPermission(production),/WhatsApp real proibido/);
 assert.equal(assertRebootWhatsappPermission({...production,ALPHA_REBOOT_ALLOW_WHATSAPP:'cutover-approved'}),true);
 assert.throws(()=>assertRebootWhatsappPermission(qa),/experimental/);
 for(const x of [{ALPHA_V2_CLASS_ROSTER:'true'},{ALPHA_V2_TEN_CLASS_QA:'candidate-d'},{ALPHA_V2_TEN_CLASS_PROFILE:'targeted-p'},{ALPHA_REBOOT_MODE:''},{ALPHA_REBOOT_DB_CONFIRMED:'isolated-v2'},{DATABASE_URL:'postgresql://x:x@127.0.0.1:5432/alpha_reboot_ci'},{DATABASE_URL:'postgresql://x:x@fixture.aivencloud.com.evil/alpha_prod_v2'},{DATABASE_URL:'postgresql://x:x@fixture.aivencloud.com/defaultdb'},{ALPHA_REBOOT_BACKUP_VERIFIED:''},{ALPHA_REBOOT_BACKUP_SHA256:''},{ALPHA_REBOOT_CUTOVER_APPROVED:''},{ALPHA_REBOOT_RESET_VERIFIED:''},{ALPHA_REBOOT_V1_STOPPED:''}]){
  assert.throws(()=>tenClassRuntimeEnabled({...production,...x}),/Liberação/);
 }
})
test('production flag is byte-identical to approved QA P catalog, growth, roles, corrections and Execution',()=>{
 const code=`
 import {SELECTABLE_PLAYER_CLASS_IDS,PLAYER_CLASSES} from './src/neon/game-catalog.js';
 import {V2_CLASS_GROWTH,V2_PVP_ROLES} from './src/neon/reboot-combat-progression.js';
 import {tenClassMatchupCorrection as c,tenClassAssassinExecutionFallback as e} from './src/neon/ten-class-homologation.js';
 import {eligiblePlayableHero,raidEnabledInReboot} from './src/neon/reboot-classes-policy.js';
 const ids=SELECTABLE_PLAYER_CLASS_IDS,f=(id,l,s)=>({classId:id,classApplied:true,generalLevel:l,awakeningStage:s});
 const cases=[];
 for(const a of ids)for(const b of ids)for(const l of [21,25,27,30,35,40,50,75,100,110,125,150,200,250,500])for(let s=0;s<=5;s++)for(let t=0;t<=5;t++)cases.push(c(f(a,l,s),f(b,l,t)));
 console.log(JSON.stringify({ids,classes:PLAYER_CLASSES,growth:V2_CLASS_GROWTH,roles:V2_PVP_ROLES,cases,execution:[5,6,10].map(index=>e({classId:'assassin',applied:true,stage:5,index,opponentClassId:'paladin',opponentStage:5,opponentApplied:true,opponentShield:true})),hero:eligiblePlayableHero('pecado_ban'),raid75:raidEnabledInReboot({level:75,collab:true})}));
 `;
 function run(env){const r=spawnSync(process.execPath,['--input-type=module','-e',code],{cwd:new URL('../',import.meta.url),env:{...process.env,...env},encoding:'utf8',maxBuffer:4*1024*1024});assert.equal(r.status,0,r.stderr);return r.stdout}
 const q=run(qa),p=run(production);assert.equal(p,q);const v=JSON.parse(p);assert.equal(v.ids.length,10);assert.deepEqual(v.execution,[true,false,true]);assert.equal(v.hero,null);assert.equal(v.raid75,false);
 const off=JSON.parse(run({...production,ALPHA_V2_CLASS_ROSTER:''}));assert.equal(off.ids.length,4);
})
