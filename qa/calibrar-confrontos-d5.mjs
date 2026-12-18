// Isolated diagnostic: screen small, symmetric matchup adjustments on D5.
// Never modifies the production code, equipment, stats or acceptance gates.
// Prefer one constant, then the simplest smooth curve; fresh seeds are required.
import {readFileSync} from 'node:fs'
import {compileClassDuel,buildClassFighter} from '../scripts/reboot-four-class-combat.mjs'
import {v2PvpMatchupAdjustment} from '../src/neon/pvp-equipment-counter-policy.js'
import {tenClassHomologationEnabled} from '../src/neon/ten-class-homologation.js'
if(!tenClassHomologationEnabled())throw Error('Requires isolated QA')
const [a,b]=String(process.argv[2]||'').split(':')
const permitted=['paladin:archer','paladin:druid','necromancer:archer','archer:assassin','paladin:necromancer','mage:archer','necromancer:berserker']
if(!permitted.includes(a+':'+b))throw Error('Unknown pair')
const source=readFileSync(new URL('../src/neon/db.js',import.meta.url),'utf8')
let shift=0
const duel=compileClassDuel(source,{matchupAdjustment:(from,to,enabled)=>{
 const base=v2PvpMatchupAdjustment(from,to,enabled)
 return base+((from.classId===a&&to.classId===b)?Math.max(0,shift):(from.classId===b&&to.classId===a)?Math.max(0,-shift):0)
}})
function rng(seed){let x=seed>>>0;return()=>{x=(x+0x6d2b79f5)>>>0;let y=Math.imul(x^(x>>>15),1|x);y^=y+Math.imul(y^(y>>>7),61|y);return((y^(y>>>14))>>>0)/4294967296}}
const levels=[100,200,310,500,999],configs=['none','gear','petShield'],n=240,grid=Array.from({length:17},(_,i)=>(i-8)/100)
const cells=[]
for(const lv of levels){
 const results=[]
 for(const delta of grid){
  shift=delta
  const rates=[]
  for(const [si,scenario] of configs.entries()){
   let w=0
   for(let k=0;k<n;k++)for(const flip of [0,1]){
    const x=buildClassFighter(a,lv,5,scenario),y=buildClassFighter(b,lv,5,scenario)
    w+=Number(duel(flip?y:x,flip?x:y,rng(72614911+lv*10000+si*100000+k*2+flip)).winner===a)
   }
   rates.push(w/(2*n))
  }
  results.push({delta,rates})
 }
 cells.push({lv,results})
}
const lookup=(cell,d)=>cell.results.reduce((best,r)=>Math.abs(r.delta-d)<Math.abs(best.delta-d)?r:best)
const choices=[]
const add=(knots)=>{
 const rows=cells.map(cell=>{
  let d=knots.at(-1)[1]
  if(cell.lv<=knots[0][0])d=knots[0][1]
  else for(let i=1;i<knots.length;i++)if(cell.lv<=knots[i][0]){const [l,x]=knots[i-1],[h,y]=knots[i];d=x+(y-x)*(cell.lv-l)/(h-l);break}
  return {lv:cell.lv,...lookup(cell,d)}
 })
 const rates=rows.flatMap(r=>r.rates),worst=Math.max(...rates.map(r=>Math.abs(r-.5)))
 const magnitude=rows.reduce((n,r)=>n+Math.abs(r.delta),0)/rows.length
 choices.push({knots,rows,worst,score:Math.max(0,worst-.185)*20+magnitude+knots.length*.007})
}
for(const d of grid)add([[100,d]])
for(const d of grid)for(const e of grid)if(Math.abs(d-e)<=.12+1e-9)for(const end of [310,500,999])add([[100,d],[end,e]])
for(const d of grid)for(const e of grid)for(const f of grid)if(Math.abs(d-e)<=.08+1e-9&&Math.abs(e-f)<=.08+1e-9)add([[100,d],[310,e],[999,f]])
choices.sort((a,b)=>a.score-b.score)
console.log('PAIR_CURVE '+JSON.stringify({pair:a+':'+b,seed:72614911,n,selected:choices[0],alternatives:choices.slice(1,4),baseline:cells.map(c=>({lv:c.lv,...lookup(c,0)}))}))
