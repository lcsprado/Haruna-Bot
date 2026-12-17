import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {classPvpAttack,classPvpDefense,pvpAwakeningRole} from '../src/neon/pvp-class-powers.js'
import {classesOnlyRebootEnabled} from '../src/neon/reboot-classes-policy.js'
import {tenClassRuntimeEnabled,tenClassD5ResidualCorrection,tenClassMatchupCorrection} from '../src/neon/ten-class-homologation.js'
import {classDefense} from '../src/neon/game-catalog.js'
import {V2_PVP_ROLES} from '../src/neon/reboot-combat-progression.js'
const defense={maxHp:4000,hp:500,roll:.99,awakeningStage:5,applied:true}
test('Intervenção preserva a carga após mitigação, escudo e defesa do pet',()=>{
 const args={...defense,classId:'paladin',damage:650,awakeningState:{shield:100},postDefenseReduction:.18}
 const result=classPvpDefense(args)
 assert.ok(!result.awakeningState.miracle)
 assert.equal(result.shieldAbsorbed,100)
})
test('Intervenção protege golpe letal e roda uma vez',()=>{
 const args={...defense,classId:'paladin',damage:2000}
 const result=classPvpDefense(args)
 assert.equal(result.technique,'Intervenção Divina')
 assert.ok(result.damage<args.hp)
 assert.equal(classPvpDefense({...args,awakeningState:result.awakeningState}).technique,null)
})
test('guarda do Arqueiro consome somente no impacto válido',()=>{
 const args={...defense,classId:'archer',awakeningStage:4,damage:1000}
 const unguarded=classPvpDefense(args)
 const guarded=classPvpDefense({...args,awakeningState:{guard:true}})
 assert.equal(guarded.damage,unguarded.damage-80)
 assert.equal(guarded.awakeningState.guard,false)
 assert.equal(classPvpDefense({...args,damage:0,awakeningState:{guard:true}}).awakeningState.guard,true)
})
test('esquiva do pet não altera estado de classe em PvP, Raid ou Boss',()=>{
 const args={...defense,classId:'monk',roll:.035,damage:0,awakeningState:{guard:true,chi:1}}
 for(const result of [classPvpDefense(args),...['raid','boss'].map(context=>classDefense({...args,context}))]){
  assert.equal(result.dodged,false)
  assert.deepEqual(result.awakeningState,args.awakeningState)
 }
 assert.equal(classPvpDefense({...args,damage:900}).awakeningState.counter,true)
})
test('desempate usa sorteio somente com velocidades iguais',()=>{
 const code=fs.readFileSync(new URL('../src/neon/db.js',import.meta.url),'utf8')
 const expr=code.match(/^let first=(.*)$/m)[1]
 const choose=new Function('A','B','Math','return '+expr)
 const a={spd:80},b={spd:80}
 assert.equal(choose(a,b,{random:()=>.1}),a)
 assert.equal(choose(a,b,{random:()=>.9}),b)
 assert.equal(choose(a,{spd:79},{random:()=>assert.fail('sorteio indevido')}),a)
})
test('orçamento, foco e Chi correspondem ao candidato',()=>{
 assert.deepEqual(V2_PVP_ROLES.necromancer,{attack:.12,defense:.09})
 if(classesOnlyRebootEnabled()){
  assert.ok(Math.abs(pvpAwakeningRole('paladin',5).defense-(tenClassRuntimeEnabled()?.105:.11))<1e-9)
  assert.ok(Math.abs(pvpAwakeningRole('necromancer',4).defense-.072)<1e-9)
  assert.deepEqual(pvpAwakeningRole('necromancer',5),{attack:.12,defense:.09})
  for(const id of ['paladin','necromancer','samurai','berserker','mage','archer','assassin','druid','monk','warrior']){
   if(!tenClassRuntimeEnabled()&&!['paladin','necromancer','samurai','berserker'].includes(id))continue
   const prev=pvpAwakeningRole(id,4),next=pvpAwakeningRole(id,5)
   assert.ok(next.attack>=prev.attack&&next.defense>=prev.defense,id+' D5 regression')
  }
 }
 const args={damage:1000,roll:.99,hp:2500,maxHp:4000,awakeningStage:5,applied:true}
 const lunar=classPvpAttack({...args,classId:'samurai',critical:true,attackIndex:3,awakeningState:{focus:2}})
 assert.equal(lunar.technique,'Corte da Lua')
 assert.equal(lunar.awakeningState.focus,0)
 assert.equal(classPvpAttack({...args,classId:'monk',attackIndex:7}).heal,100)
})

test('Intervenção com pet preserva a mesma reserva de HP, sem proteção duplicada',()=>{
 const hp=800,maxHp=4000,pet=.2
 const result=classPvpDefense({...defense,classId:'paladin',damage:2000,hp,maxHp,postDefenseReduction:pet})
 assert.equal(result.technique,'Intervenção Divina')
 assert.equal(hp-Math.round(result.damage*(1-pet)),200)
 const low=classPvpDefense({...defense,classId:'paladin',damage:2000,hp:20,maxHp,postDefenseReduction:pet})
 assert.equal(low.damage,0)
})

test('guarda D5 e orçamento do elenco de dez não atingem legado',()=>{
 const args={...defense,classId:'archer',damage:1000,awakeningStage:5}
 const base=classPvpDefense(args),guard=classPvpDefense({...args,awakeningState:{guard:true}})
 assert.equal(base.damage-guard.damage,tenClassRuntimeEnabled()&&classesOnlyRebootEnabled()?120:80)
})

test('curvas D5 são limitadas, simétricas, sem efeito em heróis ou estágios diferentes',()=>{
 const f=(classId,generalLevel=100,awakeningStage=5)=>({classId,generalLevel,awakeningStage,classApplied:true});
 const correction=(a,b)=>tenClassD5ResidualCorrection(a,b);
 if(!tenClassRuntimeEnabled())return assert.equal(correction(f('paladin'),f('archer')),0);
 assert.equal(correction(f('paladin'),f('archer')),.04);
 assert.equal(correction(f('archer'),f('paladin')),0);
 assert.equal(correction(f('paladin',310),f('archer',310)),0);
 assert.equal(correction(f('berserker',999),f('necromancer',999)),.07);
 assert.equal(correction(f('paladin',100,4),f('archer')),0);
 assert.equal(correction({...f('paladin'),heroId:'hero'},f('archer')),0);
 assert.equal(correction({...f('paladin'),classApplied:false},f('archer')),0);
 assert.equal(correction(f('paladin',99),f('archer')),0);
 assert.equal(correction(f('paladin'),f('monk')),0);
})


test('F5 D0 Mago/Necromante: ajuste limitado ao começo da progressão',()=>{
 const f=(classId,generalLevel=25,awakeningStage=0)=>({classId,generalLevel,awakeningStage,classApplied:true});
 const m=f('mage'),n=f('necromancer');
 if(!tenClassRuntimeEnabled())return assert.equal(tenClassMatchupCorrection(m,n,false),0);
 assert.equal(tenClassMatchupCorrection(m,n),.02);
 assert.equal(tenClassMatchupCorrection(n,m),0);
 assert.equal(tenClassMatchupCorrection(f('mage',50),f('necromancer',50)),0);
 assert.equal(tenClassMatchupCorrection({...m,heroId:'hero'},n),0);
 assert.equal(tenClassMatchupCorrection({...m,classApplied:false},n),0);
 assert.equal(tenClassMatchupCorrection(m,n,false),0);
 assert.equal(tenClassMatchupCorrection(f('mage',25,1),n),0);
})

test('F6 D0 Guerreiro/Berserker preserva os counters anteriores fora da faixa',()=>{
 const f=(classId,generalLevel=25,awakeningStage=0)=>({classId,generalLevel,awakeningStage,classApplied:true});
 const w=f('warrior'),b=f('berserker');
 if(!tenClassRuntimeEnabled())return assert.equal(tenClassMatchupCorrection(w,b,false),0);
 assert.equal(tenClassMatchupCorrection(w,b),.05);
 assert.equal(tenClassMatchupCorrection(b,w),0);
 assert.equal(tenClassMatchupCorrection(f('warrior',50),f('berserker',50)),.03);
 assert.equal(tenClassMatchupCorrection(f('warrior',25,1),b),.03);
 assert.equal(tenClassMatchupCorrection({...w,heroId:'hero'},b),0);
 assert.equal(tenClassMatchupCorrection({...w,classApplied:false},b),0);
 assert.equal(tenClassMatchupCorrection(w,b,false),0);
})


test('F8 curva D0 Necromante/Mago, sem efeitos nos outros estágios',()=>{
 const f=(classId,generalLevel=25,awakeningStage=0)=>({classId,generalLevel,awakeningStage,classApplied:true});
 if(!tenClassRuntimeEnabled())return assert.equal(tenClassMatchupCorrection(f('necromancer',50),f('mage',50),false),0);
 assert.equal(tenClassMatchupCorrection(f('necromancer'),f('mage')),0);
 assert.equal(tenClassMatchupCorrection(f('necromancer',40),f('mage',40)),.10);
 assert.equal(tenClassMatchupCorrection(f('necromancer',50),f('mage',50)),.10);
 assert.ok(Math.abs(tenClassMatchupCorrection(f('necromancer',38),f('mage',38))-.076)<1e-9);
 assert.ok(Math.abs(tenClassMatchupCorrection(f('necromancer',35),f('mage',35))-.04)<1e-9);
 assert.equal(tenClassMatchupCorrection(f('necromancer',50,1),f('mage',50)),0);
 assert.equal(tenClassMatchupCorrection({...f('necromancer',50),heroId:'hero'},f('mage',50)),0);
 assert.equal(tenClassMatchupCorrection(f('necromancer',50),f('mage',50),false),0);
})
