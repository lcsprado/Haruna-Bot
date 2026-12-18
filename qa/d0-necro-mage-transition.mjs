// Independent validation of the actual D0 progression curve, including
// intermediate levels missed by diagonal checkpoints. No production I/O.
import {readFileSync} from 'node:fs';
import {compileClassDuel,buildClassFighter} from '../scripts/reboot-four-class-combat.mjs';
import {tenClassHomologationEnabled} from '../src/neon/ten-class-homologation.js';
if(!tenClassHomologationEnabled())throw Error('isolated QA required');
const duel=compileClassDuel(readFileSync(new URL('../src/neon/db.js',import.meta.url),'utf8'));
function rng(seed){let x=seed>>>0;return()=>{x=(x+0x6d2b79f5)>>>0;let y=Math.imul(x^(x>>>15),1|x);y^=y+Math.imul(y^(y>>>7),61|y);return((y^(y>>>14))>>>0)/4294967296}}
function seedFor(...p){let h=2166136261;for(const n of p){h=Math.imul(h^(n>>>0),16777619);h^=h>>>13}return h>>>0}
const levels=[25,30,35,36,37,38,39,40,41,42,43,44,45,50,75,100,200,310,500,999],n=10000,rows=[];
for(const lv of levels)for(const [si,scenario] of ['none','gear','petShield'].entries()){
 let wins=0;
 for(let k=0;k<n;k++){
  const a=k%2?'necromancer':'mage',b=k%2?'mage':'necromancer';
  const r=duel(buildClassFighter(a,lv,0,scenario),buildClassFighter(b,lv,0,scenario),rng(seedFor(91367529,lv,si,k)));
  wins+=Number(r.winner==='necromancer');
 }
 const rate=wins/n,row={lv,scenario,n,rate,pass:rate>=.25&&rate<=.75};
 rows.push(row);console.log('D0_TRANSITION '+JSON.stringify(row));
}
const failed=rows.filter(x=>!x.pass);
console.log('D0_TRANSITION_SUMMARY '+JSON.stringify({duels:rows.length*n,scenarios:rows.length,failed,seed:91367529}));
if(failed.length)process.exitCode=1;
