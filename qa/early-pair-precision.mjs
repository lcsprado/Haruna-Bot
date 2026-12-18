// Independent paired random numbers, real combat loop, synthetic builds.
// F5 is reconstructed by removing the F6 and F7 additive counters.
import {readFileSync} from 'node:fs';
import {compileClassDuel,buildClassFighter} from '../scripts/reboot-four-class-combat.mjs';
import {v2PvpMatchupAdjustment} from '../src/neon/pvp-equipment-counter-policy.js';
import {tenClassHomologationEnabled} from '../src/neon/ten-class-homologation.js';
if(!tenClassHomologationEnabled())throw Error('isolated QA required');
const src=readFileSync(new URL('../src/neon/db.js',import.meta.url),'utf8');
const current=compileClassDuel(src);
const f8Curve=lv=>lv<=25?0:lv<=35?(lv-25)*.004:lv<=40?.04+(lv-35)*.012:.10;

const f5=compileClassDuel(src,{matchupAdjustment:(a,b,...rest)=>{
 const delta=a.classId==='warrior'&&b.classId==='berserker'&&a.awakeningStage===0&&b.awakeningStage===0
 ?.02*Math.max(0,Math.min(1,(50-Math.min(a.generalLevel,b.generalLevel))/25)):0;
 const necro=a.classId==='necromancer'&&b.classId==='mage'&&a.awakeningStage===0&&b.awakeningStage===0?f8Curve(Math.min(a.generalLevel,b.generalLevel)):0;
 return v2PvpMatchupAdjustment(a,b,...rest)-delta-necro;
}});
function rng(seed){let x=seed>>>0;return()=>{x=(x+0x6d2b79f5)>>>0;let y=Math.imul(x^(x>>>15),1|x);y^=y+Math.imul(y^(y>>>7),61|y);return((y^(y>>>14))>>>0)/4294967296}}
function seedFor(...p){let h=2166136261;for(const n of p){h=Math.imul(h^(n>>>0),16777619);h^=h>>>13}return h>>>0}
function wilson(w,n){const p=w/n,z=1.95996398454,d=1+z*z/n,m=(p+z*z/(2*n))/d,r=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d;return [m-r,m+r]}
const n=20000,rows=[];
for(const [pi,pair] of [['berserker','warrior'],['necromancer','mage']].entries()){
 for(const lv of [25,35,50])for(const [si,scenario] of ['none','gear','petShield'].entries()){
  let oldWins=0,newWins=0;
  for(let k=0;k<n;k++){
   const [a,b]=k%2?pair:[pair[1],pair[0]],seed=seedFor(45139873,pi,lv,si,k);
   for(const [di,duel] of [f5,current].entries()){
    const r=duel(buildClassFighter(a,lv,0,scenario),buildClassFighter(b,lv,0,scenario),rng(seed));
    if(r.winner===pair[0]){if(di) newWins++;else oldWins++;}
   }
  }
  const row={pair,lv,scenario,n,f5:oldWins/n,f8:newWins/n,f8Wilson95:wilson(newWins,n)};
  console.log('EARLY_PAIR '+JSON.stringify(row));rows.push(row);
 }
}
const invalid=rows.filter(r=>r.f8<.25||r.f8>.75);
console.log('EARLY_PAIR_SUMMARY '+JSON.stringify({duels:rows.length*n*2,rows:rows.length,invalid,seed:45139873}));
if(invalid.length)process.exitCode=1;
