import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const source=readFileSync(new URL('../src/neon/clan-siege.js',import.meta.url),'utf8');
const runtime=readFileSync(new URL('../src/neon/render-whatsapp.js',import.meta.url),'utf8');
const pure=source.replace(/^import .*;\s*$/gm,'');
const {siegeDailySchedule,resolveSiegeRound}=await import('data:text/javascript;charset=utf-8,'+encodeURIComponent(pure));
const ms=iso=>Date.parse(iso);

test('cerco excepcional domingo 08/11 as 19h e sabados regulares as 21h30 BRT',()=>{
  const ms=iso=>Date.parse(iso);
  const cancelled=siegeDailySchedule(ms('2026-11-07T21:30:00-03:00'));
  assert.equal(cancelled.opening,false);
  const before=siegeDailySchedule(ms('2026-11-08T18:59:59-03:00'));
  const onTime=siegeDailySchedule(ms('2026-11-08T19:00:00-03:00'));
  const grace=siegeDailySchedule(ms('2026-11-08T19:14:59-03:00'));
  const late=siegeDailySchedule(ms('2026-11-08T19:15:00-03:00'));
  assert.equal(before.opening,false);
  assert.equal(onTime.opening,true);
  assert.equal(grace.opening,true);
  assert.equal(late.opening,false);
  assert.equal(onTime.day,'2026-11-08');
  assert.equal(onTime.isSaturday,false);
  assert.equal(onTime.startsAt,ms('2026-11-08T19:00:00-03:00'));
  for(const day of ['2026-11-09','2026-11-10','2026-11-11','2026-11-12','2026-11-13']){
    assert.equal(siegeDailySchedule(ms(day+'T21:30:00-03:00')).opening,false,day);
  }
  assert.equal(siegeDailySchedule(ms('2026-11-14T21:29:59-03:00')).opening,false);
  assert.equal(siegeDailySchedule(ms('2026-11-14T21:30:00-03:00')).opening,true);
  assert.equal(siegeDailySchedule(ms('2026-11-15T00:30:00Z')).opening,true);
  assert.equal(siegeDailySchedule(ms('2026-11-14T21:30:00Z')).opening,false);
  assert.match(source,/opening:eligibleDate&&\(\(nowMs>=startsAt&&nowMs<startsAt\+DAILY_OPEN_GRACE_MS\)\|\|recovery\)/);
  assert.equal(siegeDailySchedule(ms('2026-11-28T22:00:00-03:00')).opening,true);
  assert.equal(siegeDailySchedule(ms('2026-11-28T22:14:59-03:00')).recovery,true);
  assert.equal(siegeDailySchedule(ms('2026-11-28T22:15:00-03:00')).opening,false);
  assert.equal(siegeDailySchedule(ms('2026-12-05T22:00:00-03:00')).opening,false);
  assert.match(source,/EXTRA_SIEGE_DATE='2026-11-08'/);
});

test('cerco semanal: mantém 6 rodadas de 5 min e recompensa historica encerrada',()=>{
  assert.match(source,/const LIMIT_HP=2000, MAX_ROUNDS=6, ROUND_MS=5\*60\*1000, MAX_REPAIR=2/);
  assert.match(source,/match\.created_by===DAILY_CREATED_BY\|\|moves\.length<4/);
  assert.match(source,/match\.created_by===DAILY_CREATED_BY\?Number\(match\.round_ends_at\)\+ROUND_MS/);
  assert.doesNotMatch(source,/grantFirstSiegeInsignias\(conn,updated\)/);
  assert.match(source,/grantSiegeEventRewards\(conn,updated\)/);
  const round=resolveSiegeRound({blue_clan_id:'5',red_clan_id:'7',
    blue_hp:2000,red_hp:2000,blue_repairs:0,red_repairs:0,blue_spy:0,round:1},[]);
  assert.equal(round.finished,false);
  assert.deepEqual(round.hp,{blue:2000,red:2000});
});

test('cerco semanal: exige 4 autorizados e impede duplicidade da partida',()=>{
  const block=source.split('export async function startDailyClanSiege(nowMs=now())')[1]?.split('async function openMatch(conn,chat,locked=false)')[0]||'';
  assert.match(block,/dailySiegeTeams\(conn\)/);
  assert.match(block,/siegeBetaAuthorizedSet\(conn\)/);
  assert.match(block,/t\.jids\.some\(jid=>!approved\.has\(String\(jid\)\)\)/);
  assert.match(block,/pg_advisory_xact_lock/);
  assert.match(block,/created_by=\$2 AND created_at>=\$3 AND created_at<\$4/);
  assert.match(block,/if\(existing\)return \{started:false,reason:'match_open'\}/);
  assert.doesNotMatch(block,/web_sessions/);
  assert.match(block,/alpha_siege_roster/);
  assert.match(block,/alpha_web_action_outbox|notice\(conn,chat/);
});

test('cerco semanal: agendamento no processo mesmo sem navegador aberto',()=>{
  assert.match(runtime,/setInterval\(\(\)=>/);
  assert.match(runtime,/void settleClanSiege\(\)/);
  assert.match(runtime,/\.then\(\(\)=>startDailyClanSiege\(\)\)/);
});


test('V2: sábados às 13h a partir de 12/12, janela de 15 minutos e UTC',()=>{
  for(const day of ['2026-12-19','2027-01-02']){
    const schedule=siegeDailySchedule(ms(day+'T13:00:00-03:00'));
    assert.equal(schedule.startsAt,ms(day+'T16:00:00Z'));
    assert.equal(schedule.opening,true);
    assert.equal(siegeDailySchedule(ms(day+'T12:00:00-03:00')).opening,false);
    assert.equal(siegeDailySchedule(ms(day+'T12:59:59-03:00')).opening,false);
    assert.equal(siegeDailySchedule(ms(day+'T13:14:59-03:00')).opening,true);
    assert.equal(siegeDailySchedule(ms(day+'T13:15:00-03:00')).opening,false);
    assert.equal(siegeDailySchedule(ms(day+'T21:30:00-03:00')).opening,false);
  }
  assert.equal(siegeDailySchedule(ms('2026-12-13T13:00:00-03:00')).opening,false);
  const web=readFileSync(new URL('../web/clan-siege-ui.js',import.meta.url),'utf8');
  assert.match(web,/SÁBADO ÀS 13H/);
  assert.doesNotMatch(web,/21h30|21H30/);
});


test('V2: sábado 12/12 cancelado, reposição domingo 13/12 às 21h BRT sem duplicar',()=>{
  const day='2026-12-12';
  for(let minute=0;minute<1440;minute++){
    const t=ms(day+'T00:00:00-03:00')+minute*60000;
    assert.equal(siegeDailySchedule(t).opening,false);
  }
  const sunday='2026-12-13';
  for(const time of ['13:00:00','19:59:59','20:00:00','20:14:59','20:15:00','20:20:00','20:59:59','21:15:00','21:30:00'])assert.equal(siegeDailySchedule(ms(sunday+'T'+time+'-03:00')).opening,false,time);
  const start=siegeDailySchedule(ms(sunday+'T21:00:00-03:00'));
  assert.equal(start.startsAt,ms('2026-12-14T00:00:00Z'));
  assert.equal(start.opening,true);
  assert.equal(start.dedupeFrom,ms(day+'T00:00:00-03:00'));
  assert.equal(siegeDailySchedule(ms(sunday+'T21:14:59-03:00')).opening,true);
  assert.equal(siegeDailySchedule(ms('2026-12-19T20:00:00-03:00')).opening,false);
  assert.equal(siegeDailySchedule(ms('2026-12-19T13:00:00-03:00')).opening,true);
  assert.equal(siegeDailySchedule(ms('2026-12-20T20:00:00-03:00')).opening,false);
  assert.match(source,/\[chat,DAILY_CREATED_BY,schedule\.dedupeFrom,schedule\.endsAt\]/);
  const web=readFileSync(new URL('../web/clan-siege-ui.js',import.meta.url),'utf8');
  assert.match(web,/DOMINGO 13\/12 ÀS 21H/);
  const version=JSON.parse(readFileSync(new URL('../web/version.json',import.meta.url),'utf8'));
  assert.equal(version.nextSiege,'2026-12-13T21:00:00-03:00');
});
