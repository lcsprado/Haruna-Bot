import test from 'node:test';
import assert from 'node:assert/strict';
// This file runs in its own node --test worker. Explicit, local-only QA policy
// before importing modules that capture V2 flags at module initialization.
Object.assign(process.env,{
 DATABASE_URL:'postgresql://qa:qa_only@127.0.0.1:5432/alpha_reboot_ci',
 ALPHA_REBOOT_MODE:'classes_only',
 ALPHA_REBOOT_DB_CONFIRMED:'isolated-v2',
 ALPHA_V2_TEN_CLASS_QA:'candidate-d',
 ALPHA_V2_TEN_CLASS_PROFILE:'targeted-p'
});
delete process.env.ALPHA_V2_CLASS_ROSTER;
delete process.env.ALPHA_REBOOT_ALLOW_WHATSAPP;
const {classPvpAttack,classPvpDefense,classPvpCritBonus,pvpAwakeningRole}=await import('../src/neon/pvp-class-powers.js');
const {buildClassSkillGuide}=await import('../src/neon/class-skill-guide.js');
const {classAttack,classDefense}=await import('../src/neon/game-catalog.js');
const {TEN_CLASS_IDS,tenClassRuntimeEnabled}=await import('../src/neon/ten-class-homologation.js');
const a=(classId,awakeningStage,attackIndex=1,opts={})=>classPvpAttack({classId,awakeningStage,attackIndex,damage:1000,hp:1000,maxHp:4000,roll:.99,...opts});
const d=(classId,awakeningStage,opts={})=>classPvpDefense({classId,awakeningStage,damage:1000,hp:1000,maxHp:4000,roll:.99,...opts});
test('Guerreiro: momentum, aparo, riposte e estandarte',()=>{
 assert.equal(a('warrior',3,4).awakeningState.momentum,1);
 const parry=d('warrior',4,{awakeningState:{hits:4}});
 assert.equal(parry.technique,'Aparar de Ferro');assert.equal(parry.awakeningState.riposte,true);
 const hit=a('warrior',5,1,{awakeningState:parry.awakeningState});
 assert.equal(hit.awakeningState.riposte,false);assert.equal(hit.awakeningState.banner,true);
 assert.equal(hit.awakeningState.shield,160);
 assert.equal(a('warrior',5,2,{awakeningState:hit.awakeningState}).shieldCreated,0);
});
test('Assassino: críticos, execução, ferida e fumaça',()=>{
 assert.ok(classPvpCritBonus('assassin',true,5)>classPvpCritBonus('assassin',true,0));
 let state=a('assassin',5,1,{critical:true}).awakeningState;
 state=a('assassin',5,2,{critical:true,awakeningState:state}).awakeningState;
 assert.equal(state.executionReady,true);
 const hit=a('assassin',5,3,{awakeningState:state});
 assert.equal(hit.technique,'Execução');assert.equal(hit.awakeningState.bleed,1);assert.equal(hit.awakeningState.smoke,true);
 const smoke=d('assassin',5,{awakeningState:hit.awakeningState});
 assert.equal(smoke.technique,'Passo Fantasma');assert.equal(smoke.awakeningState.smoke,false);
});
test('Mago: carga, explosão e escudo',()=>{
 const s=a('mage',3,6).awakeningState;assert.equal(s.charges,1);
 const burst=a('mage',5,8,{awakeningState:s});
 assert.equal(burst.technique,'Explosão Arcana');assert.equal(burst.awakeningState.charges,0);
 const proc=a('mage',4,12,{roll:0});
 assert.equal(proc.proc,true);assert.equal(proc.awakeningState.shield,120);
});
test('Arqueiro: flecha perfurante, marca, guarda e flecha celestial',()=>{
 assert.equal(a('archer',2,6).technique,'Flecha Perfurante');
 const mark=a('archer',4,3,{critical:true,awakeningState:{marks:2}});
 assert.equal(mark.technique,'Marca de Caça');assert.equal(mark.awakeningState.guard,true);
 const guard=d('archer',4,{awakeningState:mark.awakeningState});
 assert.equal(guard.technique,'Guarda do Arqueiro');assert.equal(guard.awakeningState.guard,false);
 assert.equal(a('archer',5,6,{awakeningState:{marks:2}}).technique,'Flecha Celestial');
});
test('Paladino: cura, julgamento, égide, aura e intervenção',()=>{
 assert.equal(a('paladin',1,4).heal,40);
 assert.equal(a('paladin',2,4).technique,'Julgamento Divino');
 assert.equal(a('paladin',3,4).awakeningState.shield,60);
 assert.ok(d('paladin',4).damage<d('paladin',3).damage);
 const rescue=d('paladin',5,{damage:5000});
 assert.equal(rescue.technique,'Intervenção Divina');assert.equal(1000-rescue.damage,200);
 assert.notEqual(d('paladin',5,{damage:5000,awakeningState:rescue.awakeningState}).technique,'Intervenção Divina');
});
test('Berserker: fúria, retaliação e frenesi',()=>{
 const s=a('berserker',3,1,{hp:800}).awakeningState;assert.equal(s.fury,1);
 const retaliation=d('berserker',4,{hp:800,awakeningState:s});
 assert.equal(retaliation.awakeningState.retaliation,true);
 const hit=a('berserker',5,2,{hp:800,awakeningState:retaliation.awakeningState});
 assert.equal(hit.awakeningState.retaliation,false);assert.equal(hit.awakeningState.frenzy,1);
 assert.equal(a('berserker',5,3,{hp:3000,awakeningState:hit.awakeningState}).awakeningState.frenzy,0);
});
test('Monge: esquiva própria, contra-ataque, Chi e defesa fluida',()=>{
 assert.equal(d('monk',0,{roll:.035}).dodged,false);
 assert.equal(d('monk',1,{roll:.035}).dodged,true);
 const dodge=d('monk',5,{roll:.035});assert.equal(dodge.awakeningState.counter,true);
 assert.equal(dodge.awakeningState.chi,1);assert.equal(dodge.awakeningState.guard,true);
 const hit=a('monk',5,1,{awakeningState:dodge.awakeningState});
 assert.equal(hit.technique,'Punho Celestial');assert.equal(hit.heal,100);assert.equal(hit.awakeningState.counter,false);
 assert.equal(d('monk',5,{awakeningState:hit.awakeningState}).technique,'Defesa Fluida');
});
test('Necromante: drenagem, maldição, almas, escudo e colheita',()=>{
 assert.ok(a('necromancer',1,4).heal>0);
 assert.equal(a('necromancer',2,4).technique,'Maldição');
 assert.equal(a('necromancer',3,4).awakeningState.souls,1);
 assert.equal(a('necromancer',4,4).awakeningState.shield,80);
 const final=a('necromancer',5,4,{awakeningState:{souls:3}});
 assert.equal(final.technique,'Colheita Final');assert.equal(final.awakeningState.souls,0);
});
test('Druida: cura, casca, semente, raízes e forma ancestral',()=>{
 assert.equal(a('druid',1,8).heal,80);
 assert.ok(d('druid',2).damage<d('druid',1).damage);
 const seed=a('druid',3,6);assert.equal(seed.awakeningState.shield,80);
 const broken=d('druid',4,{awakeningState:seed.awakeningState});
 assert.equal(broken.awakeningState.roots,true);
 assert.equal(d('druid',4,{awakeningState:broken.awakeningState}).technique,'Raízes Antigas');
 assert.equal(a('druid',5,4).heal,160);
});
test('Samurai: crítico, foco, parada e corte da lua',()=>{
 assert.equal(a('samurai',1,1,{critical:true}).technique,'Lâmina Aperfeiçoada');
 assert.ok(classPvpCritBonus('samurai',true,2)>classPvpCritBonus('samurai',true,1));
 const focus=a('samurai',3,1).awakeningState;assert.equal(focus.focus,1);
 const cut=a('samurai',5,3,{critical:true,awakeningState:{focus:2}});
 assert.equal(cut.technique,'Corte da Lua');assert.equal(cut.awakeningState.focus,0);
 assert.equal(d('samurai',5,{awakeningState:cut.awakeningState}).technique,'Parada Perfeita');
});
test('Guias: todas as classes e etapas, bloqueio, função e PvE/PvP',()=>{
 assert.equal(tenClassRuntimeEnabled(),true);
 for(const classId of TEN_CLASS_IDS)for(let stage=0;stage<=5;stage++){
  const guide=buildClassSkillGuide({class_id:classId,class_applied:true,awakening_stage:stage},{v2:true});
  assert.equal(guide.skills.length,5);assert.equal(guide.skills.filter(s=>s.unlocked).length,stage);
  assert.deepEqual(guide.pvpRole,pvpAwakeningRole(classId,stage));
  assert.ok(guide.skills.every(s=>s.pve&&s.pvp));
  assert.equal(buildClassSkillGuide({class_id:classId,class_applied:false,awakening_stage:stage}),null);
 }
});
test('PvE/PvP: 10 classes × D0–D5 × 4 contextos, estado imutável e saída finita',()=>{
 for(const classId of TEN_CLASS_IDS)for(let stage=0;stage<=5;stage++)for(const context of ['pvp','raid','boss','dungeon']){
  let state={},lastProcAttack=0;
  for(let attackIndex=1;attackIndex<=24;attackIndex++){
   const args={classId,awakeningStage:stage,damage:1000,hp:800,maxHp:4000,attackIndex,lastProcAttack,critical:attackIndex%3===0,roll:attackIndex%4===0?0:.99,awakeningState:state,context};
   const before=structuredClone(state);
   const hit=context==='pvp'?classPvpAttack(args):classAttack(args);
   assert.deepEqual(state,before);
   const guard=context==='pvp'?classPvpDefense({...args,awakeningState:hit.awakeningState}):classDefense({...args,awakeningState:hit.awakeningState});
   for(const value of [hit.damage,hit.heal,guard.damage])assert.ok(Number.isFinite(value)&&value>=0);
   assert.ok(guard.damage<=args.damage);
   state=guard.awakeningState;lastProcAttack=hit.lastProcAttack;
  }
 }
});
