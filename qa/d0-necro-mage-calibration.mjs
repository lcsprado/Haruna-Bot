// Calibration of one confirmed off-diagonal checkpoint. No runtime mutations.
import {readFileSync} from 'node:fs';
import {compileClassDuel,buildClassFighter} from '../scripts/reboot-four-class-combat.mjs';
import {v2PvpMatchupAdjustment} from '../src/neon/pvp-equipment-counter-policy.js';
import {tenClassHomologationEnabled} from '../src/neon/ten-class-homologation.js';
if(!tenClassHomologationEnabled())throw Error('isolated QA required');
const src=readFileSync(new URL('../src/neon/db.js',import.meta.url),'utf8');
function rng(seed){let x=seed>>>0;return()=>{x=(x+0x6d2b79f5)>>>0;let y=Math.imul(x^(x>>>15),1|x);y^=y+Math.imul(y^(y>>>7),61|y);return((y^(y>>>14))>>>0)/4294967296}}
function seedFor(...p){let h=2166136261;for(const n of p){h=Math.imul(h^(n>>>0),16777619);h^=h>>>13}return h>>>0}
const n=4000,rows=[];
const f8Curve=lv=>lv<=25?0:lv<=35?(lv-25)*.004:lv<=40?.04+(lv-35)*.012:.10;

for(const bonus of [0,.04,.06,.08,.10,.12,.14]){
 const duel=compileClassDuel(src,{matchupAdjustment:(a,b,...rest)=>{
  const delta=a.classId==='necromancer'&&b.classId==='mage'&&a.awakeningStage===0&&b.awakeningStage===0?bonus*Math.max(0,Math.min(1,(Math.min(a.generalLevel,b.generalLevel)-25)/25))-f8Curve(Math.min(a.generalLevel,b.generalLevel)):0;
  return v2PvpMatchupAdjustment(a,b,...rest)+delta;
 }});
 const data=[];
 for(const lv of [25,35,40,50,75,100])for(const [si,scenario] of ['none','gear','petShield'].entries()){
  let wins=0;
  for(let k=0;k<n;k++){
   const a=k%2?'necromancer':'mage',b=k%2?'mage':'necromancer';
   const r=duel(buildClassFighter(a,lv,0,scenario),buildClassFighter(b,lv,0,scenario),rng(seedFor(72538121,lv,si,k)));
   wins+=Number(r.winner==='necromancer');
  }
  data.push({lv,scenario,rate:wins/n});
 }
 rows.push({bonus,data,failed:data.filter(x=>x.rate<.25||x.rate>.75).length});
 console.log('D0_VARIANT '+JSON.stringify(rows.at(-1)));
}
console.log('D0_VARIANT_SUMMARY '+JSON.stringify({duels:rows.length*18*n,rows:rows.map(({bonus,failed})=>({bonus,failed}))}));
