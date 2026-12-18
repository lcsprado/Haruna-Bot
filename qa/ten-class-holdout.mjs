// Independent fixed-seed holdout of the actual ten-class combat loop.
// Synthetic equivalent builds: not an inventory/acquisition or production test.
import {readFileSync} from 'node:fs'
import {tenClassHomologationEnabled,TEN_CLASS_IDS} from '../src/neon/ten-class-homologation.js'
import {compileClassDuel,buildClassFighter} from '../scripts/reboot-four-class-combat.mjs'
if(!tenClassHomologationEnabled())throw Error('Requires isolated ten-class QA')
const duel=compileClassDuel(readFileSync(new URL('../src/neon/db.js',import.meta.url),'utf8')),ids=TEN_CLASS_IDS
function rng(seed){let x=seed>>>0;return()=>{x=(x+0x6d2b79f5)>>>0;let y=Math.imul(x^(x>>>15),1|x);y^=y+Math.imul(y^(y>>>7),61|y);return((y^(y>>>14))>>>0)/4294967296}}
function seedFor(...p){let h=2166136261;for(const n of p){h=Math.imul(h^(n>>>0),16777619);h^=h>>>13}return h>>>0}
const screen=process.argv.includes('--screen')
const points=screen?[[25,0],[25,2],[100,5],[200,5],[310,5],[500,5],[999,5]]:[[25,0],[25,1],[25,2],[50,3],[75,4],[100,5],[200,5],[310,5],[500,5],[999,5]]
const configs=['none','gear','petShield'],n=screen?100:400,rows=[]
const holdoutSeed=Number(process.env.ALPHA_BALANCE_HOLDOUT_SEED||98173117)
if(!Number.isSafeInteger(holdoutSeed)||holdoutSeed<=0)throw Error('Invalid holdout seed')
for(const [lv,stage] of points)for(const [si,scenario] of configs.entries()){
 const wins=Object.fromEntries(ids.map(id=>[id,0])),pairs=[],outliers=[],mirrors=[];let gearWins=0,gearTrials=0
 for(let i=0;i<ids.length;i++)for(let j=i;j<ids.length;j++){
  let w=0
  for(let k=0;k<n;k++)for(const flip of [0,1]){
   const a=ids[i],b=ids[j],x=buildClassFighter(a,lv,stage,scenario),y=buildClassFighter(b,lv,stage,scenario)
   const seed=seedFor(screen?73419201:holdoutSeed,lv,stage,si,i,j,k,flip)
   if(i===j){x.jid='a';y.jid='b';duel(flip?y:x,flip?x:y,rng(seed));w+=Number(x.hp>y.hp);continue}
   const r=duel(flip?y:x,flip?x:y,rng(seed));wins[r.winner]++;w+=Number(r.winner===a)
   if(scenario==='gear'){
    const g=duel(buildClassFighter(flip?b:a,lv,stage,scenario,1.25),buildClassFighter(flip?a:b,lv,stage,scenario),rng(seed))
    gearWins+=Number(g.winner===(flip?b:a));gearTrials++
   }
  }
  const rate=w/(2*n)
  if(i===j)mirrors.push({id:ids[i],rate});else {pairs.push({a:ids[i],b:ids[j],rate});if(rate<.25||rate>.75)outliers.push({a:ids[i],b:ids[j],rate})}
 }
 const rates=Object.fromEntries(ids.map(id=>[id,wins[id]/(18*n)])),gearRate=gearTrials?gearWins/gearTrials:null
 const flags={class:Object.entries(rates).filter(([,v])=>v<.35||v>.65),pair:outliers,gear:gearRate!==null&&gearRate<.75,mirror:mirrors.filter(x=>x.rate<.4||x.rate>.6)}
 const pass=!flags.class.length&&!flags.pair.length&&!flags.gear&&!flags.mirror.length
 const row={lv,stage,scenario,rates,gearRate,flags,pass,pairs,mirrors};rows.push(row)
 console.log('TEN_HOLDOUT '+JSON.stringify({lv,stage,scenario,rates,gearRate,flags,pass}))
}
console.log('TEN_HOLDOUT_SUMMARY '+JSON.stringify({seed:screen?73419201:holdoutSeed,scenarios:rows.length,duels:rows.length*55*2*n+points.length*45*2*n,failed:rows.filter(x=>!x.pass).length,failures:rows.filter(x=>!x.pass).map(({lv,stage,scenario,flags})=>({lv,stage,scenario,flags}))}))
if(rows.some(x=>!x.pass))process.exitCode=1
