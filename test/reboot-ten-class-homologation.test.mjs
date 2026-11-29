import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {tenClassHomologationEnabled,tenClassMatchupCorrection,TEN_CLASS_IDS} from '../src/neon/ten-class-homologation.js'
const env={ALPHA_V2_TEN_CLASS_QA:'candidate-d',ALPHA_REBOOT_MODE:'classes_only',ALPHA_REBOOT_DB_CONFIRMED:'isolated-v2',DATABASE_URL:'postgresql://test:test@127.0.0.1:5432/alpha_reboot_ci'};
test('somente banco PostgreSQL local descartável pode habilitar o candidato',()=>{
 assert.equal(tenClassHomologationEnabled({}),false)
 assert.equal(tenClassHomologationEnabled(env),true)
 assert.equal(tenClassHomologationEnabled({...env,ALPHA_V2_TEN_CLASS_PROFILE:'targeted-k'}),true)
 assert.throws(()=>tenClassHomologationEnabled({ALPHA_V2_TEN_CLASS_PROFILE:'targeted-k'}),/Expansão/)
 assert.throws(()=>tenClassHomologationEnabled({...env,ALPHA_V2_TEN_CLASS_PROFILE:'unknown'}),/Expansão/)
 assert.throws(()=>tenClassHomologationEnabled({...env,ALPHA_V2_TEN_CLASS_PROFILE:'targeted-k',DATABASE_URL:'postgresql://test:test@remote.example:5432/alpha_prod_v2'}),/Expansão/)
 for(const x of [{DATABASE_URL:'postgresql://test:test@remote.example:5432/alpha_prod_v2'},{DATABASE_URL:'postgresql://test:test@127.0.0.1:5432/postgres'},{ALPHA_REBOOT_MODE:''},{ALPHA_REBOOT_DB_CONFIRMED:'existing-aiven-cutover'},{ALPHA_REBOOT_ALLOW_WHATSAPP:'cutover-approved'},{ALPHA_V2_TEN_CLASS_QA:'true'}])assert.throws(()=>tenClassHomologationEnabled({...env,...x}),/Expansão/)
})
test('catálogo, progressão e papéis usam a mesma seleção experimental, sem collab',()=>{
 const program=`
 import assert from 'node:assert/strict';
 import {REBOOT_CLASS_IDS,assertRebootDatabaseTarget,assertRebootWhatsappPermission,eligiblePlayableHero,raidEnabledInReboot,assertRebootItemAllowed} from './src/neon/reboot-classes-policy.js';
 import {PLAYER_CLASSES,SELECTABLE_PLAYER_CLASS_IDS,getClassPassive,getAwakeningSkillDescriptions} from './src/neon/game-catalog.js';
 import {V2_CLASS_GROWTH,V2_PVP_ROLES} from './src/neon/reboot-combat-progression.js';
 const qa=Boolean(process.env.ALPHA_V2_TEN_CLASS_QA);
 assert.equal(REBOOT_CLASS_IDS.length,qa?10:4);assert.deepEqual(SELECTABLE_PLAYER_CLASS_IDS,REBOOT_CLASS_IDS);
 assert.equal(Object.keys(V2_CLASS_GROWTH).length,qa?10:4);assert.equal(Object.keys(V2_PVP_ROLES).length,qa?10:4);
 for(const id of REBOOT_CLASS_IDS){assert.ok(PLAYER_CLASSES[id]);assert.ok(getClassPassive(id));assert.equal(getAwakeningSkillDescriptions(id).length,5);}
 assert.equal(eligiblePlayableHero('pecado_ban'),null);assert.equal(raidEnabledInReboot({level:75,collab:true}),false);
 assert.throws(()=>assertRebootItemAllowed('pecado_ban'));
 if(qa){assert.equal(assertRebootDatabaseTarget().databaseName,'alpha_reboot_ci');assert.throws(()=>assertRebootWhatsappPermission());}
 `;
 for(const flag of ['', 'candidate-d']){
  const child=spawnSync(process.execPath,['--input-type=module','-e',program],{cwd:new URL('../',import.meta.url),env:{...process.env,...env,ALPHA_V2_TEN_CLASS_QA:flag,ALPHA_REBOOT_ALLOW_WHATSAPP:''},encoding:'utf8'});
  assert.equal(child.status,0,child.stderr||child.stdout)
 }
})
test('correções experimentais são limitadas, não afetam os quatro confrontos originais nem heróis',()=>{
 for(const a of TEN_CLASS_IDS)for(const b of TEN_CLASS_IDS)for(let s=0;s<=5;s++){
  const from={classId:a,classApplied:true,awakeningStage:s},to={classId:b,classApplied:true,awakeningStage:s};
  const n=tenClassMatchupCorrection(from,to,true)
  assert.ok(n>=0&&n<=.12)
  if(a===b||TEN_CLASS_IDS.indexOf(a)<4&&TEN_CLASS_IDS.indexOf(b)<4)assert.equal(n,0);
  assert.equal(tenClassMatchupCorrection(from,to,false),0);
  assert.equal(tenClassMatchupCorrection({...from,heroId:'pecado_ban'},to,true),0)
 }
})

test('perfil K: correção limitada por estágio, somente QA, D preservado',()=>{
 const code=`
 import assert from 'node:assert/strict';
 import {tenClassMatchupCorrection,TEN_CLASS_IDS} from './src/neon/ten-class-homologation.js';
 const f=(id,s)=>({classId:id,classApplied:true,awakeningStage:s});
 const k=process.env.ALPHA_V2_TEN_CLASS_PROFILE==='targeted-k';
 assert.equal(tenClassMatchupCorrection(f('samurai',5),f('paladin',5)),k?.08:0);
 assert.equal(tenClassMatchupCorrection(f('monk',0),f('paladin',0)),k?.08:0);
 for(const a of TEN_CLASS_IDS)for(const b of TEN_CLASS_IDS)for(let s=0;s<=5;s++){
  const v=tenClassMatchupCorrection(f(a,s),f(b,s));
  assert.ok(Number.isFinite(v)&&v>=0&&v<=.12);
  if(a===b||TEN_CLASS_IDS.indexOf(a)<4&&TEN_CLASS_IDS.indexOf(b)<4&&!(k&&a==='samurai'&&b==='paladin'))assert.equal(v,0);
  assert.equal(tenClassMatchupCorrection({...f(a,s),heroId:'pecado_ban'},f(b,s)),0);
 }
 `;
 for(const profile of ['', 'targeted-k']){
  const r=spawnSync(process.execPath,['--input-type=module','-e',code],{cwd:new URL('../',import.meta.url),env:{...process.env,...env,ALPHA_V2_TEN_CLASS_PROFILE:profile,ALPHA_REBOOT_ALLOW_WHATSAPP:''},encoding:'utf8'});
  assert.equal(r.status,0,r.stderr||r.stdout);
 }
})

test('perfil L mantém isolamento e teto de 12% e preserva K',()=>{
 assert.equal(tenClassHomologationEnabled({...env,ALPHA_V2_TEN_CLASS_PROFILE:'targeted-l'}),true);
 assert.throws(()=>tenClassHomologationEnabled({ALPHA_V2_TEN_CLASS_PROFILE:'targeted-l'}),/Expansão/);
 assert.throws(()=>tenClassHomologationEnabled({...env,ALPHA_V2_TEN_CLASS_PROFILE:'targeted-l',DATABASE_URL:'postgresql://test:test@remote.example:5432/alpha_prod_v2'}),/Expansão/);
 const code=`
 import assert from 'node:assert/strict';
 import {tenClassMatchupCorrection,TEN_CLASS_IDS} from './src/neon/ten-class-homologation.js';
 const f=(id,s)=>({classId:id,classApplied:true,awakeningStage:s});
 assert.equal(tenClassMatchupCorrection(f('necromancer',2),f('mage',2)),.12);
 assert.equal(tenClassMatchupCorrection(f('mage',2),f('necromancer',2)),.06);
 assert.equal(tenClassMatchupCorrection(f('samurai',3),f('paladin',3)),.06);
 assert.equal(tenClassMatchupCorrection(f('necromancer',0),f('samurai',0)),.06);
 for(const a of TEN_CLASS_IDS)for(const b of TEN_CLASS_IDS)for(let s=0;s<=5;s++){
  const n=tenClassMatchupCorrection(f(a,s),f(b,s));
  assert.ok(Number.isFinite(n)&&n>=0&&n<=.12);
  if(a===b)assert.equal(n,0);
  assert.equal(tenClassMatchupCorrection({...f(a,s),heroId:'pecado_ban'},f(b,s)),0);
  assert.equal(tenClassMatchupCorrection(f(a,s),f(b,s),false),0);
 }
 `;
 const r=spawnSync(process.execPath,['--input-type=module','-e',code],{cwd:new URL('../',import.meta.url),env:{...process.env,...env,ALPHA_V2_TEN_CLASS_PROFILE:'targeted-l',ALPHA_REBOOT_ALLOW_WHATSAPP:''},encoding:'utf8'});
 assert.equal(r.status,0,r.stderr||r.stdout);
})

test('M: somente quatro pares em Despertar II bilateral, nível real, limite e fallback',()=>{
 assert.equal(tenClassHomologationEnabled({...env,ALPHA_V2_TEN_CLASS_PROFILE:'targeted-m'}),true);
 assert.throws(()=>tenClassHomologationEnabled({ALPHA_V2_TEN_CLASS_PROFILE:'targeted-m'}),/Expansão/);
 const code=`
 import assert from 'node:assert/strict';
 import {tenClassMatchupCorrection as c,TEN_CLASS_IDS} from './src/neon/ten-class-homologation.js';
 const f=(id,level,stage=2)=>({classId:id,classApplied:true,awakeningStage:stage,generalLevel:level});
 const m=process.env.ALPHA_V2_TEN_CLASS_PROFILE==='targeted-m';
 const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-10);
 close(c(f('warrior',25),f('berserker',25)),m?.12:0);
 close(c(f('warrior',35),f('berserker',35)),m?.072:0);
 close(c(f('warrior',50),f('berserker',50)),0);
 close(c(f('mage',25),f('monk',25)),m?.04:.12);
 close(c(f('mage',50),f('monk',50)),.12);
 close(c(f('warrior',25),f('monk',25)),m?0:.12);
 close(c(f('samurai',25),f('assassin',25)),m?0:.12);
 close(c(f('necromancer',25),f('mage',25)),.12);
 close(c(f('warrior',25),f('berserker',25,3)),0);
 close(c(f('warrior',undefined),f('berserker',25)),0);
 close(c(f('warrior',24),f('berserker',24)),0);
 for(const a of TEN_CLASS_IDS)for(const b of TEN_CLASS_IDS)for(const l of [25,30,40,50,100])for(let s=0;s<=5;s++){
  const v=c(f(a,l,s),f(b,l,s));
  assert.ok(Number.isFinite(v)&&v>=0&&v<=.12+1e-12);
  if(a===b)assert.equal(v,0);
 }
 `;
 for(const profile of ['targeted-l','targeted-m']){
 const r=spawnSync(process.execPath,['--input-type=module','-e',code],{cwd:new URL('../',import.meta.url),env:{...process.env,...env,ALPHA_V2_TEN_CLASS_PROFILE:profile,ALPHA_REBOOT_ALLOW_WHATSAPP:''},encoding:'utf8'});
 assert.equal(r.status,0,r.stderr||r.stdout);
 }
})

test('N: curvas bilaterais limitadas e preservação de M',()=>{
 assert.equal(tenClassHomologationEnabled({...env,ALPHA_V2_TEN_CLASS_PROFILE:'targeted-n'}),true);
 assert.throws(()=>tenClassHomologationEnabled({ALPHA_V2_TEN_CLASS_PROFILE:'targeted-n'}),/Expansão/);
 assert.throws(()=>tenClassHomologationEnabled({...env,ALPHA_V2_TEN_CLASS_PROFILE:'targeted-n',DATABASE_URL:'postgresql://test:test@remote.example:5432/alpha_prod_v2'}),/Expansão/);
 const code=`
 import assert from 'node:assert/strict';
 import {tenClassMatchupCorrection as c,TEN_CLASS_IDS} from './src/neon/ten-class-homologation.js';
 const f=(id,level,stage=2)=>({classId:id,classApplied:true,awakeningStage:stage,generalLevel:level});
 const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10);
 near(c(f('necromancer',25),f('mage',25)),.06);
 near(c(f('necromancer',27),f('mage',30)),.084);
 near(c(f('mage',35),f('necromancer',35)),.03);
 near(c(f('mage',50),f('necromancer',50)),0);
 near(c(f('necromancer',25),f('mage',25,3)),.12);
 near(c(f('necromancer',undefined),f('mage',25)),.12);
 near(c(f('druid',100,5),f('warrior',100,5)),.03);
 near(c(f('druid',150,5),f('warrior',200,5)),.06);
 near(c(f('druid',300,5),f('warrior',300,5)),.04);
 near(c(f('warrior',25),f('berserker',25)),.12);
 near(c(f('assassin',150,5),f('paladin',150,5)),.12);
 for(const a of TEN_CLASS_IDS)for(const b of TEN_CLASS_IDS)for(const l of [25,27,35,50,100,150,250,500])for(let s=0;s<=5;s++){
  const n=c(f(a,l,s),f(b,l,s));
  assert.ok(Number.isFinite(n)&&n>=0&&n<=.12+1e-12);
  if(a===b)assert.equal(n,0);
  assert.equal(c(f(a,l,s),f(b,l,s),false),0);
 }
 `;
 const r=spawnSync(process.execPath,['--input-type=module','-e',code],{cwd:new URL('../',import.meta.url),env:{...process.env,...env,ALPHA_V2_TEN_CLASS_PROFILE:'targeted-n',ALPHA_REBOOT_ALLOW_WHATSAPP:''},encoding:'utf8'});
 assert.equal(r.status,0,r.stderr||r.stdout);
})

test('O: execução alternativa restrita, sem crítico obrigatório, sem aumentar o limite de dano',()=>{
 assert.equal(tenClassHomologationEnabled({...env,ALPHA_V2_TEN_CLASS_PROFILE:'targeted-o'}),true);
 assert.throws(()=>tenClassHomologationEnabled({ALPHA_V2_TEN_CLASS_PROFILE:'targeted-o'}),/Expansão/);
 const code=`
 import assert from 'node:assert/strict';
 import {tenClassAssassinExecutionFallback as fallback,tenClassMatchupCorrection as c} from './src/neon/ten-class-homologation.js';
 import {classPvpAttack} from './src/neon/pvp-class-powers.js';
 const o=process.env.ALPHA_V2_TEN_CLASS_PROFILE==='targeted-o';
 const args={classId:'assassin',applied:true,stage:5,index:5,opponentClassId:'paladin',opponentStage:5,opponentApplied:true,opponentShield:true};
 assert.equal(fallback(args),o);
 for(const v of [{index:4},{index:0},{stage:4},{opponentStage:4},{opponentApplied:false},{opponentShield:false},{opponentClassId:'archer'},{classId:'mage'},{applied:false}])assert.equal(fallback({...args,...v}),false);
 const input={classId:'assassin',applied:true,awakeningStage:5,attackIndex:5,critical:false,damage:1000,hp:100,maxHp:100,roll:.99,awakeningState:{},opponentClassId:'paladin',opponentStage:5,opponentApplied:true,opponentShield:true};
 const result=classPvpAttack(input);
 assert.equal(result.techniques.includes('Execução'),o);
 assert.ok(result.skillBonusPct<=.22);
 assert.equal(classPvpAttack({...input,opponentShield:false}).techniques.includes('Execução'),false);
 assert.equal(classPvpAttack({...input,opponentClassId:'archer'}).techniques.includes('Execução'),false);
 const f=(id,l,s)=>({classId:id,classApplied:true,generalLevel:l,awakeningStage:s});
 assert.ok(Math.abs(c(f('necromancer',25,2),f('mage',25,2))-.06)<1e-10);
 assert.ok(Math.abs(c(f('warrior',25,2),f('berserker',25,2))-.12)<1e-10);
 `;
 for(const profile of ['targeted-n','targeted-o']){
  const r=spawnSync(process.execPath,['--input-type=module','-e',code],{cwd:new URL('../',import.meta.url),env:{...process.env,...env,ALPHA_V2_TEN_CLASS_PROFILE:profile,ALPHA_REBOOT_ALLOW_WHATSAPP:''},encoding:'utf8'});
  assert.equal(r.status,0,r.stderr||r.stdout);
 }
})

test('P: ajuste mínimo bilateral V Guerreiro/Druida, herda O e não altera os outros pares',()=>{
 assert.equal(tenClassHomologationEnabled({...env,ALPHA_V2_TEN_CLASS_PROFILE:'targeted-p'}),true);
 assert.throws(()=>tenClassHomologationEnabled({ALPHA_V2_TEN_CLASS_PROFILE:'targeted-p'}),/Expansão/);
 assert.throws(()=>tenClassHomologationEnabled({...env,ALPHA_V2_TEN_CLASS_PROFILE:'targeted-p',DATABASE_URL:'postgresql://test:test@remote.example:5432/alpha_prod_v2'}),/Expansão/);
 const code=`
 import assert from 'node:assert/strict';
 import {tenClassMatchupCorrection as c,tenClassAssassinExecutionFallback as fallback,TEN_CLASS_IDS} from './src/neon/ten-class-homologation.js';
 const p=process.env.ALPHA_V2_TEN_CLASS_PROFILE==='targeted-p';
 const f=(id,l,s=5)=>({classId:id,classApplied:true,generalLevel:l,awakeningStage:s});
 const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10);
 near(c(f('warrior',100),f('druid',100)),p?.015:0);
 near(c(f('warrior',110),f('druid',110)),p?.009:0);
 near(c(f('warrior',124),f('druid',150)),p?.0006:0);
 near(c(f('warrior',125),f('druid',125)),0);
 near(c(f('druid',100),f('warrior',100)),.03);
 near(c(f('warrior',25,2),f('berserker',25,2)),.12);
 near(c(f('necromancer',25,2),f('mage',25,2)),.06);
 assert.equal(fallback({classId:'assassin',applied:true,stage:5,index:5,opponentClassId:'paladin',opponentStage:5,opponentApplied:true,opponentShield:true}),true);
 for(const a of TEN_CLASS_IDS)for(const b of TEN_CLASS_IDS)for(const l of [100,110,125,150,300])for(let s=0;s<=5;s++){
  const n=c(f(a,l,s),f(b,l,s));
  assert.ok(Number.isFinite(n)&&n>=0&&n<=.12+1e-12);
  if(a===b)assert.equal(n,0);
 }
 `;
 for(const profile of ['targeted-o','targeted-p']){
  const r=spawnSync(process.execPath,['--input-type=module','-e',code],{cwd:new URL('../',import.meta.url),env:{...process.env,...env,ALPHA_V2_TEN_CLASS_PROFILE:profile,ALPHA_REBOOT_ALLOW_WHATSAPP:''},encoding:'utf8'});
  assert.equal(r.status,0,r.stderr||r.stdout);
 }
})
