import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DAILY_V3_START,DAILY_MAIN_TYPES,dailyV3MainMissions,dailyV3SpecialMission,dailySpecialActivity,dailyV2RebalancedRewards,DAILY_V2_COMPLETION,DAILY_V2_REWARD_START,DAILY_V2_SCALED_START,dailyV2ScaledBudget,dailyV2ScaledRewards,DAILY_V2_SCALED_STREAK}
  from '../src/neon/daily-mission-rotation.js';

const source=readFileSync(new URL('../src/neon/daily-v2.js',import.meta.url),'utf8');
const progression=readFileSync(new URL('../src/neon/progression.js',import.meta.url),'utf8');
const bot=readFileSync(new URL('../src/neon/index.js',import.meta.url),'utf8');
const combat=readFileSync(new URL('../src/neon/db.js',import.meta.url),'utf8');
const web=readFileSync(new URL('../src/neon/web-api.js',import.meta.url),'utf8');

const addDays=(day,count)=>{
 const d=new Date(day+'T12:00:00Z');
 d.setUTCDate(d.getUTCDate()+count);
 return d.toISOString().slice(0,10);
};

test('five distinct main quest activities rotate significantly each day',()=>{
 assert.equal(DAILY_V3_START,'2026-11-14');
 assert.equal(DAILY_MAIN_TYPES.length,8);
 let previous=null,distinctDays=0;
 for(let n=0;n<90;n++){
  const day=addDays(DAILY_V3_START,n);
  const quests=dailyV3MainMissions(day);
  assert.equal(quests.length,5,day);
  assert.equal(new Set(quests.map(x=>x.type)).size,5,day);
  for(const q of quests){
   assert.ok(DAILY_MAIN_TYPES.includes(q.type),day+' '+q.type);
   assert.ok(q.title.length>6&&Number.isInteger(q.target)&&q.target>0);
   assert.ok(q.cash>0&&(q.xp>0||q.petXp>0));
  }
  if(previous){
   const common=quests.filter(q=>previous.some(old=>old.type===q.type));
   assert.ok(common.length<=3,'Too many identical activity categories: '+day);
   assert.ok(common.some(q=>previous.find(old=>old.type===q.type)?.title!==q.title)
     ||common.length<3,'Goals remain cosmetically unchanged: '+day);
   distinctDays++;
  }
  previous=quests;
 }
 assert.equal(distinctDays,89);
});

test('special challenge alternates Raids and Boss, and low levels keep a Boss alternative',()=>{
 const kinds=new Set();
 for(let n=0;n<30;n++){
  const day=addDays(DAILY_V3_START,n);
  const mission=dailyV3SpecialMission(day,520);
  kinds.add(dailySpecialActivity(mission.title));
  assert.equal(mission.type,'legend_raid');
  assert.ok(mission.target>=10000&&mission.target<=50000);
  assert.equal(mission.cash,25000);
  assert.equal(mission.xp,1500);
  assert.equal(mission.petXp,500);
  const rookie=dailyV3SpecialMission(day,1);
  assert.equal(rookie.target,2500);
  assert.equal(dailySpecialActivity(rookie.title),'boss_damage');
 }
 assert.deepEqual([...kinds].sort(),['boss_damage','raid_damage']);
 assert.equal(dailySpecialActivity('🌟 Caçador de Lendas (Raids)'),'raid_damage');
});

test('already generated day remains immutable and all 8 new categories can gain verified progress',()=>{
 assert.match(source,/if\(Number\(ur\.rows\[0\]\.mission_count\|\|0\)===6\)return/);
 assert.match(source,/today>=DAILY_V3_START\?dailyV3MainMissions\(today\):dailyRotatedDefinitions\(today\)/);
 for(const kind of ['game','shop','raid_damage','boss_damage','battle','dungeon','work','pet_train']){
  assert.ok(source.includes("'"+kind+"'"),'Missing valid mission type: '+kind);
 }
 for(const [type,hook] of [['game',"'game'"],['shop',"'shop'"],['dungeon',"'dungeon'"],['pet_train',"'pet_train'"]]){
  assert.ok(bot.includes('progressDailyMission(sender,'+hook)||bot.includes('creditDailyActivity(sender,'+hook),
   'No real gameplay progress hook: '+type);
 }
 // PvP uses the actual winner and the receipt in the shared transaction, never two channel-level credits.
 assert.ok(combat.includes("progressDailyMissionV2InTransaction(client,winner.jid,'battle',1,'pvp:'+victoryReceipt.rows[0].id)"));
 assert.doesNotMatch(bot,/creditDailyActivity\(sender,'battle'/);
 assert.doesNotMatch(web,/progressDailyMission\(jid,'battle'/);
 for(const type of ['raid_damage','boss_damage']){
  assert.ok(bot.includes("'"+type+"'"),'No combat activity hook: '+type);
 }
 assert.match(source,/specialActivity==='raid_damage'/);
 assert.match(source,/specialActivity==='boss_damage'/);
 assert.match(source,/ctx\.today<DAILY_V3_START\?\['boss_damage'\]/);
 assert.match(source,/reward_type='all_five'/);
 assert.match(source,/level_snapshot/);
 assert.match(source,/ON CONFLICT\(jid,day_key,mission_type\) DO NOTHING/);
 assert.match(progression,/CREATE TABLE IF NOT EXISTS daily_missions/);
});

test('V2 historical 20k budget and snapshot-based completion remain supported',()=>{
 assert.equal(DAILY_V2_REWARD_START,'2026-11-27');
 for(let n=0;n<365;n++){
   const day=addDays(DAILY_V2_REWARD_START,n);
   for(const lv of [1,50,100,200,500]){
     const raw=[...dailyV3MainMissions(day),dailyV3SpecialMission(day,lv)];
     const board=dailyV2RebalancedRewards(raw);
     assert.equal(board.reduce((v,m)=>v+m.cash,DAILY_V2_COMPLETION.cash),20000);
     assert.equal(board.reduce((v,m)=>v+m.xp,DAILY_V2_COMPLETION.xp),20000);
     assert.deepEqual(board.map(m=>[m.type,m.title,m.target]),raw.map(m=>[m.type,m.title,m.target]));
     assert.ok(board.every(m=>m.cash>0&&m.xp>0));
   }
 }
 assert.equal(DAILY_V2_COMPLETION.fragments,10);
 assert.match(source,/reward_type='all_six'/);
 assert.match(source,/const bonus=completionFor\(ctx.today,ctx.expected\?ctx.level:Number\(frozen\?\.level_snapshot\|\|ctx.level\)\)/);
 assert.match(source,/creditBox\(c,jid,bonus.item,bonus.fragments\)/);
});

test('V2 from 28/11: exact daily cash and XP budgets at all frozen level boundaries',()=>{
 assert.equal(DAILY_V2_SCALED_START,'2026-11-28');
 const tiers=[
  [1,30,10000,5000,5,'caixa_rara',1],
  [31,60,15000,10000,10,'caixa_epica',1],
  [61,100,25000,20000,15,'caixa_epica',1],
  [101,150,35000,30000,20,'caixa_epica',2],
  [151,200,45000,40000,25,'caixa_epica',2],
  [201,999,55000,50000,30,'caixa_epica',3]
 ];
 for(const [lo,hi,cash,xp,fragments,boxId,boxQty] of tiers){
  for(const level of [lo,hi]){
   const budget=dailyV2ScaledBudget(level);
   assert.deepEqual([budget.cash,budget.xp,budget.fragments,budget.boxId,budget.boxQty],[cash,xp,fragments,boxId,boxQty]);
   for(let n=0;n<365;n++){
    const day=addDays(DAILY_V2_SCALED_START,n);
    const raw=[...dailyV3MainMissions(day),dailyV3SpecialMission(day,level)];
    const board=dailyV2ScaledRewards(raw,level);
    assert.equal(board.length,6);
    assert.equal(board.reduce((v,m)=>v+m.cash,budget.completion.cash),cash);
    assert.equal(board.reduce((v,m)=>v+m.xp,budget.completion.xp),xp);
    assert.deepEqual(board.map(m=>[m.type,m.title,m.petXp]),raw.map(m=>[m.type,m.title,m.petXp]));
    assert.ok(board.every(m=>Number.isSafeInteger(m.target)&&m.target>=1&&m.cash>0&&m.xp>0));
   }
  }
 }
 assert.deepEqual(DAILY_V2_SCALED_STREAK,{
  3:{cash:5000},7:{cash:15000,item:'caixa_rara',qty:1},
  14:{cash:30000,item:'caixa_epica',qty:1},21:{cash:50000,item:'caixa_epica',qty:2},
  30:{cash:100000,item:'caixa_epica',qty:3}
 });
});
test('V2 daily snapshot: display and all-six settlement select the frozen level, earlier dates retain old policy',()=>{
 assert.match(source,/scaledDay=day=>rebootEconomyEnabled\(\)&&day>=DAILY_V2_SCALED_START/);
 assert.match(source,/completionFor=\(day,level\)=>scaledDay\(day\)\?dailyV2ScaledBudget\(level\)\.completion:DAILY_V2_COMPLETION/);
 assert.match(source,/if\(scaled\)return ensureScaledBoard\(c,jid,today,level,ur.rows\[0\].mission_rows\)/);
 assert.match(source,/const plan=dailyV2ScaledRewards\(\[\.\.\.dailyV3MainMissions\(today\),dailyV3SpecialMission\(today,level\)\],level\)/);
 assert.match(source,/const insert=rebalanced\?dailyV2RebalancedRewards\(base\):base/);
 assert.match(source,/const bonus=completionFor\(ctx.today,ctx.expected\?ctx.level:Number\(rows\[0\]\?\.level_snapshot\|\|ctx.level\)\)/);
 assert.match(source,/const bonus=completionFor\(ctx.today,ctx.expected\?ctx.level:Number\(frozen\?\.level_snapshot\|\|ctx.level\)\)/);
 assert.match(source,/if\(bonus.boxId&&bonus.boxQty\)\{await creditBox\(c,jid,bonus.boxId,bonus.boxQty\)/);
 assert.match(source,/WHERE jid=\$1 AND day_key=\$2 AND mission_type=\$3 AND claimed=FALSE AND level_snapshot=0/);
 assert.match(source,/const extra=milestone\(streak,day\)/);
 assert.match(source,/next:nextMark\(streak,day\)/);
});
