#!/usr/bin/env node
// Independent fixed-sample precision audit. No connection or production writes.
// Keep the original two-seed gate unchanged; this adds legal Awakening II at
// Lv25, intermediate levels and disjoint trial keys including attacker order.
import {readFileSync} from 'node:fs'
import {tenClassHomologationEnabled,TEN_CLASS_IDS} from '../src/neon/ten-class-homologation.js'
import {compileClassDuel,buildClassFighter} from './reboot-four-class-combat.mjs'
if(!tenClassHomologationEnabled())throw Error('QA descartável obrigatório')
const ids=TEN_CLASS_IDS,duel=compileClassDuel(readFileSync(new URL('../src/neon/db.js',import.meta.url),'utf8'))
function rng(seed){let x=seed>>>0;return()=>{x=(x+0x6d2b79f5)>>>0;let y=Math.imul(x^(x>>>15),1|x);y^=y+Math.imul(y^(y>>>7),61|y);return((y^(y>>>14))>>>0)/4294967296}}
function seedFor(...parts){let h=2166136261;for(const p of parts){h=Math.imul(h^(p>>>0),16777619);h^=h>>>13}return h>>>0}
function wilson(w,n){const p=w/n,z=1.96,d=1+z*z/n,c=(p+z*z/(2*n))/d,r=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d;return [Math.max(0,c-r),Math.min(1,c+r)]}
const points=[[21,0],[25,1],[25,2],[30,2],[40,2],[50,2],[50,3],[75,3],[75,4],[100,5],[150,5],[200,5]],scenarios=['none','gear','petShield'];
const n=300,results=[];let count=0;
for(const [pi,[level,stage]] of points.entries())for(const [si,scenario] of scenarios.entries()){
 const wins=Object.fromEntries(ids.map(id=>[id,0])),bad=[];let gear=0,gt=0,maxRounds=0;
 for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
  let w=0;
  for(let k=0;k<n;k++)for(const flip of [0,1]){
   const x=ids[flip?j:i],y=ids[flip?i:j],sd=seedFor(116283719,pi,si,i,j,k,flip);
   const r=duel(buildClassFighter(x,level,stage,scenario),buildClassFighter(y,level,stage,scenario),rng(sd));
   w+=Number(r.winner===ids[i]);wins[r.winner]++;maxRounds=Math.max(maxRounds,r.rounds);count++;
   if(scenario==='gear'){gear+=Number(duel(buildClassFighter(x,level,stage,scenario,1.25),buildClassFighter(y,level,stage,scenario),rng(sd)).winner===x);gt++;count++}
  }
  const rate=w/(2*n);
  if(rate<.25||rate>.75){const [lo,hi]=wilson(w,2*n);bad.push({a:ids[i],b:ids[j],rate,interval95:[lo,hi],confirmedOutside:hi<.25||lo>.75})}
 }
 const rates=Object.fromEntries(ids.map(id=>[id,wins[id]/(18*n)])),betterRate=gt?gear/gt:null;
 results.push({level,stage,scenario,rates,outliers:bad,betterRate,maxRounds,passed:!bad.length&&Object.values(rates).every(v=>v>=.35&&v<=.65)&&(betterRate===null||betterRate>=.75)})
}
const passed=results.every(r=>r.passed);
console.log(JSON.stringify({profile:process.env.ALPHA_V2_TEN_CLASS_PROFILE||'D',passed,count,failedScenarios:results.filter(r=>!r.passed).length,records:results},null,2));
if(!passed)process.exitCode=1;
