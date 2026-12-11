import {reserveRouletteLoss,settleRouletteLoss,rouletteDailyLossCap,rouletteBrazilDay} from '../src/neon/roulette-loss-policy-v2.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {V2_ROULETTE,assertV2RouletteBet} from '../src/neon/reboot-economy-policy.js'

const source=readFileSync(new URL('../src/neon/games.js',import.meta.url),'utf8')
function load(name,deps){
 const start=source.indexOf('async function '+name+'('),end=source.indexOf('\n}\n',start)
 assert.ok(start>=0&&end>start,name)
 return new Function(...Object.keys(deps),'return ('+source.slice(start,end+2)+')')(...Object.values(deps))
}
function fixture(v2=true){
 const games=new Map(),credits=[],stakes=[],balances={alice:100000,bob:100000}
 let clock=1_800_000_000_000,roll=0
 const math=Object.create(Math);math.random=()=>roll
 const d={V2_ROULETTE,reserveRouletteLoss,settleRouletteLoss,Math:math,Date:{now:()=>clock},
  rebootEconomyEnabled:()=>v2,ensureUser:async()=>{},
  assertV2RouletteBet:(amount,choice)=>assertV2RouletteBet(amount,choice,{enabled:v2}),
  groupGamesEventMultiplier:async()=>1,lucky3xPlayerWins:()=>true,lucky3xMultiplier:()=>1}
 d.tx=async fn=>{
  const before=structuredClone({balances,games:[...games],credits,stakes})
  try{return await fn({query:async(sql,args)=>{
    if(sql.includes('SELECT level FROM users'))return {rows:[{level:200}]}
    if(sql.includes("'minigame_stake'"))stakes.push({jid:args[0],amount:args[1],kind:args[2]})
    return {rows:[]}
  }})}catch(err){
    Object.assign(balances,before.balances)
    games.clear();for(const [k,v] of before.games)games.set(k,v)
    credits.length=0;credits.push(...before.credits)
    stakes.length=0;stakes.push(...before.stakes)
    throw err
  }
 }
 d.loadGame=async(client,chat,type)=>structuredClone(games.get(chat+'|'+type)||null)
 d.saveGame=async(client,chat,type,state)=>{games.set(chat+'|'+type,structuredClone(state))}
 d.clearGame=async(client,chat,type)=>{games.delete(chat+'|'+type)}
 d.debit=async(client,jid,amount)=>{
  if(balances[jid]<amount)throw new Error('Saldo insuficiente.')
  balances[jid]-=amount
 }
 d.credit=async(client,jid,amount,note)=>{
  balances[jid]+=amount;credits.push({jid,amount,note})
 }
 for(const helper of ['consumeRouletteAttemptV2','lockRouletteRiskV2','reserveRouletteRiskV2','settleRouletteRiskV2','debitRouletteV2','gameTxWithExpiry','refundExpiredGameV2'])
  d[helper]=load(helper,d)
 for(const method of ['roulette','createGroupRoulette','joinGroupRoulette','spinGroupRoulette'])
  d[method]=load(method,d)
 return {d,games,balances,stakes,credits,setClock:n=>clock=n,setRoll:n=>roll=n}
}

test('V2: apostas sem teto por cor, com saldo e precisão preservados',async()=>{
 assert.equal(V2_ROULETTE.maxRoundsPerHour,5)
 for(const color of ['vermelho','preto','verde']) {
  assert.equal(assertV2RouletteBet(1000000,color,{enabled:true}),true)
  assert.throws(()=>assertV2RouletteBet(Number.MAX_SAFE_INTEGER,color,{enabled:true}),/precisão/)
 }
 for(const amount of [0,9,10.5,NaN,Infinity,-100])assert.throws(()=>assertV2RouletteBet(amount,'preto',{enabled:true}),/inválida/)
 assert.throws(()=>assertV2RouletteBet(1000,'azul',{enabled:true}),/Cor inválida/)
 const f=fixture()
 await assert.rejects(f.d.roulette('alice',100001,'preto'),/limite diário de perdas/)
 assert.equal(f.stakes.length,0)
 assert.equal(f.balances.alice,100000)
 f.setRoll(0)
 const green=await f.d.roulette('alice',10000,'verde')
 assert.equal(green.payout,360000)
 assert.equal(green.profit,350000)
 f.setRoll(1/37)
 const red=await f.d.roulette('alice',2000,'vermelho')
 assert.equal(red.payout,4000)
 assert.equal(red.profit,2000)
 f.setRoll(2/37)
 const black=await f.d.roulette('alice',3000,'preto')
 assert.equal(black.payout,6000)
 assert.deepEqual(f.stakes.map(x=>x.amount),[10000,2000,3000])
})

test('V2: 5 apostas por 60min compartilhadas entre roleta solo e coletiva',async()=>{
 const f=fixture()
 f.setRoll(0)
 for(let i=0;i<4;i++)await f.d.roulette('alice',10,'preto')
 await f.d.createGroupRoulette('one@g.us','alice',10,'vermelho')
 assert.equal(f.stakes.length,5)
 await assert.rejects(f.d.roulette('alice',10,'preto'),/5 apostas em 60 minutos/)
 await assert.rejects(f.d.createGroupRoulette('two@g.us','alice',10,'vermelho'),/5 apostas em 60 minutos/)
 assert.equal(f.stakes.length,5)
 await f.d.joinGroupRoulette('one@g.us','bob',10,'verde')
 assert.equal(f.stakes.length,6)
 f.setClock(1_800_003_600_001)
 await f.d.roulette('alice',10,'preto')
 assert.equal(f.stakes.length,7)
})

test('V2: coletiva reserva apostas, credita o vencedor e mantém rastro contábil',async()=>{
 const f=fixture()
 f.setRoll(0)
 await f.d.createGroupRoulette('g@g.us','alice',10000,'vermelho')
 await f.d.joinGroupRoulette('g@g.us','bob',2000,'verde')
 const result=await f.d.spinGroupRoulette('g@g.us','alice')
 assert.equal(result.color,'verde')
 assert.equal(result.results[0].payout,0)
 assert.equal(result.results[1].payout,72000)
 assert.equal(f.balances.alice,90000)
 assert.equal(f.balances.bob,170000)
 assert.deepEqual(f.stakes.map(x=>[x.jid,x.amount,x.kind]),
  [['alice',10000,'roleta-coletiva'],['bob',2000,'roleta-coletiva']])
 assert.deepEqual(f.credits,[{jid:'bob',amount:72000,note:'roleta-coletiva'}])
 await assert.rejects(f.d.spinGroupRoulette('g@g.us','alice'),/Não existe roleta/)
})

test('V1 permanece com apostas e multiplicadores originais',async()=>{
 const f=fixture(false)
 f.setRoll(0)
 const result=await f.d.roulette('alice',2000,'verde')
 assert.equal(result.payout,72000)
 assert.equal(f.stakes.length,0)
})

test('V2: quota anterior é preservada e recarga informa o próximo slot real',async()=>{
 const f=fixture()
 const now=1_800_000_000_000,minute=60_000
 const key='alice|roulette-hourly-v2'
 f.games.set(key,{attempts:Array.from({length:8},(_,i)=>now-(55-i*5)*minute)})
 // Eight prior bets, four need to expire before the next one is available.
 await assert.rejects(f.d.roulette('alice',10,'preto'),/20 min\./)
 assert.equal(f.stakes.length,0)
 f.setClock(now+20*minute-1)
 await assert.rejects(f.d.roulette('alice',10,'preto'),/1 min\./)
 f.setClock(now+20*minute)
 await f.d.roulette('alice',10,'preto')
 assert.equal(f.stakes.length,1)
 assert.equal(f.games.get(key).attempts.length,5)
})

test('V2: falha de saldo não consome aposta e entrada coletiva usa a mesma cota',async()=>{
 const f=fixture()
 f.balances.alice=50
 await assert.rejects(f.d.roulette('alice',100,'preto'),/Saldo insuficiente/)
 f.balances.alice=100000
 f.setRoll(0)
 for(let i=0;i<5;i++)await f.d.roulette('alice',10,'preto')
 await f.d.createGroupRoulette('g@g.us','bob',10,'vermelho')
 await assert.rejects(f.d.joinGroupRoulette('g@g.us','alice',10,'verde'),/5 apostas em 60 minutos/)
 assert.equal(f.stakes.filter(x=>x.jid==='alice').length,5)
 assert.equal(f.games.get('alice|roulette-hourly-v2').attempts.length,5)
})

test('V2 loss limits by level; two consecutive exhausted days block 12h across midnight',async()=>{
 assert.equal(rouletteDailyLossCap(181),15000)
 assert.equal(rouletteDailyLossCap(29),2000)
 assert.equal(rouletteDailyLossCap(30),4000)
 const f=fixture(),first=Date.parse('2026-12-10T22:00:00-03:00'),second=first+86400000
 f.setRoll(0);f.setClock(first)
 await f.d.roulette('alice',20000,'preto')
 await assert.rejects(f.d.roulette('alice',10,'preto'),/limite diário/)
 f.setClock(second);await f.d.roulette('alice',20000,'preto')
 f.setClock(second+3*3600000)
 await assert.rejects(f.d.roulette('alice',10,'preto'),/bloqueio de proteção/)
 f.setClock(second+12*3600000)
 await f.d.roulette('alice',10,'preto')
 assert.equal(f.games.get('alice|roulette-loss-v2').blockedUntil,second+12*3600000)
})
test('V2 wins do not replenish losses; pending group stakes share ceiling; expiry releases risk without loss',async()=>{
 const f=fixture(),t=Date.parse('2026-12-10T10:00:00-03:00')
 f.setClock(t);f.setRoll(0)
 await f.d.roulette('alice',10000,'preto')
 await f.d.roulette('alice',1000,'verde')
 await f.d.createGroupRoulette('g@g.us','alice',9000,'preto')
 await assert.rejects(f.d.roulette('alice',1001,'preto'),/limite diário/)
 f.setClock(t+120001)
 await f.d.roulette('alice',10000,'preto')
 const s=f.games.get('alice|roulette-loss-v2')
 assert.equal(s.days[rouletteBrazilDay(t)].loss,20000)
 await assert.rejects(f.d.spinGroupRoulette('g@g.us','alice'),/expirou/)
 assert.equal(f.games.get('alice|roulette-loss-v2').days[rouletteBrazilDay(t)].loss,20000)
})
test('nonconsecutive exhausted days do not trigger suspension; group loss belongs to reservation date',()=>{
 const t=Date.parse('2026-12-10T23:59:30-03:00')
 let r=reserveRouletteLoss(null,{now:t,level:1,amount:2000,id:'g',expiresAt:t+120000})
 let s=settleRouletteLoss(r.state,r.ticket,{now:t+45000,lost:true})
 assert.equal(s.days['2026-12-10'].loss,2000)
 r=reserveRouletteLoss(s,{now:t+2*86400000,level:1,amount:2000,id:'solo',expiresAt:t+2*86400000+120000})
 s=settleRouletteLoss(r.state,r.ticket,{now:t+2*86400000,lost:true})
 assert.equal(s.blockedUntil,0)
})
