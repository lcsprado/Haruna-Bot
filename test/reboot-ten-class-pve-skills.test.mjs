import test from 'node:test'
import assert from 'node:assert/strict'
test('dez classes: habilidades PvE limitadas nos seis estágios e três contextos',async()=>{
 const previous=process.env.ALPHA_REBOOT_MODE;process.env.ALPHA_REBOOT_MODE='classes_only';
 try{
  const {PLAYER_CLASSES,classAttack,classDefense,classCritBonus}=await import('../src/neon/game-catalog.js');
  let cases=0,rounds=0;
  for(const context of ['raid','boss','dungeon'])for(const id of Object.keys(PLAYER_CLASSES))for(let stage=0;stage<=5;stage++)for(const ratio of [.15,.45,.85,1]){
   let state={},last=0;
   const maxHp=2400,hp=Math.floor(maxHp*ratio),baseDamage=600,baseIncoming=110;
   for(let i=1;i<=120;i++){
    const roll=((i*7919+stage*31)%1009)/1009,critical=roll<.18+classCritBonus(id,true,stage,context);
    const atk=classAttack({classId:id,applied:true,damage:Math.round(baseDamage*(critical?1.5:1)),critical,hp,maxHp,attackIndex:i,context,lastProcAttack:last,roll,awakeningStage:stage,awakeningState:state});
    state=atk.awakeningState;last=atk.lastProcAttack;
    const def=classDefense({classId:id,applied:true,damage:baseIncoming,hp,maxHp,context,roll:((i*379+stage*17)%997)/997,awakeningStage:stage,awakeningState:state});
    state=def.awakeningState;rounds++;
    const msg=[id,context,stage,ratio,i].join('/');
    assert.ok(Number.isFinite(atk.damage)&&atk.damage>=1&&atk.damage<=baseDamage*3,msg);
    assert.ok(Number.isFinite(atk.heal)&&atk.heal>=0&&atk.heal<=maxHp-hp,msg);
    assert.ok(Number.isFinite(def.damage)&&def.damage>=0&&def.damage<=baseIncoming,msg);
    assert.ok(Number.isFinite(Number(def.healAfter||0))&&Number(def.healAfter||0)>=0,msg);
   }
   cases++;
  }
  assert.equal(cases,720);assert.equal(rounds,86400);
 }finally{if(previous===undefined)delete process.env.ALPHA_REBOOT_MODE;else process.env.ALPHA_REBOOT_MODE=previous;}
})
