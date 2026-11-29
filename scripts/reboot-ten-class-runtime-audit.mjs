#!/usr/bin/env node
// Uses actual QA modules (not rewritten source). No DB import or network.
import {readFileSync} from 'node:fs'
import {tenClassHomologationEnabled,TEN_CLASS_IDS} from '../src/neon/ten-class-homologation.js'
import {compileClassDuel,buildClassFighter} from './reboot-four-class-combat.mjs'
if(!tenClassHomologationEnabled())throw Error('Ative somente o ambiente QA descartável')
const ids=TEN_CLASS_IDS,duel=compileClassDuel(readFileSync(new URL('../src/neon/db.js',import.meta.url),'utf8'))
function rng(seed){let x=seed>>>0;return()=>{x=(x+0x6d2b79f5)>>>0;let y=Math.imul(x^(x>>>15),1|x);y^=y+Math.imul(y^(y>>>7),61|y);return((y^(y>>>14))>>>0)/4294967296}}
const points=[[21,0],[25,1],[50,2],[50,3],[75,3],[75,4],[100,5],[150,5],[200,5]],scenarios=['none','gear','petShield'];
const records=[];let count=0;
for(const seed of [92817213,5789923])for(const [level,stage] of points)for(const scenario of scenarios){
 const wins=Object.fromEntries(ids.map(id=>[id,0])),outliers=[];let better=0,betterTotal=0,maxRounds=0;
 for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
  let w=0;const n=100;
  for(let k=0;k<n;k++)for(const flip of [false,true]){
   const a=ids[flip?j:i],b=ids[flip?i:j],sd=seed+i*10000+j*200+k+level*1009+stage*7919;
   const r=duel(buildClassFighter(a,level,stage,scenario),buildClassFighter(b,level,stage,scenario),rng(sd));
   wins[r.winner]++;w+=Number(r.winner===ids[i]);maxRounds=Math.max(maxRounds,r.rounds);count++;
   if(scenario==='gear'){const q=duel(buildClassFighter(a,level,stage,scenario,1.25),buildClassFighter(b,level,stage,scenario),rng(sd));better+=Number(q.winner===a);betterTotal++;count++}
  }
  const rate=w/(2*n);if(rate<.25||rate>.75)outliers.push({a:ids[i],b:ids[j],rate,baseline:j<4})
 }
 const rates=Object.fromEntries(ids.map(id=>[id,wins[id]/1800]));
 records.push({seed,level,stage,scenario,rates,outliers,betterRate:betterTotal?better/betterTotal:null,maxRounds,passed:!outliers.length&&Object.values(rates).every(v=>v>=.35&&v<=.65)&&(!betterTotal||better/betterTotal>=.75)})
}
const passed=records.every(x=>x.passed)
console.log(JSON.stringify({passed,count,failedScenarios:records.filter(x=>!x.passed).length,records},null,2))
if(!passed)process.exitCode=1
