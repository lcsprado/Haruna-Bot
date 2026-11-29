#!/usr/bin/env node
// Experimento isolado; não altera catálogos reais, não abre DB nem usa credenciais.
// node scripts/reboot-ten-class-candidate.mjs [A|B|C] [--gate]
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const ids=['paladin','necromancer','samurai','berserker','mage','archer','assassin','druid','monk','warrior'];
const four="['paladin','necromancer','samurai','berserker']";
const growthA={mage:{hp:190,atk:40,def:12,spd:9},archer:{hp:205,atk:31,def:14,spd:19},assassin:{hp:165,atk:35,def:8,spd:28},druid:{hp:320,atk:8,def:32,spd:4},monk:{hp:250,atk:24,def:20,spd:16},warrior:{hp:260,atk:23,def:24,spd:10}};
const growthB={mage:{hp:205,atk:36,def:12,spd:9},archer:{hp:215,atk:39,def:16,spd:19},assassin:{hp:165,atk:35,def:8,spd:28},druid:{hp:300,atk:16,def:34,spd:4},monk:{hp:250,atk:27,def:20,spd:16},warrior:{hp:245,atk:15,def:24,spd:10}};
const roles={mage:{attack:.14,defense:.07},archer:{attack:.13,defense:.07},assassin:{attack:.14,defense:.06},druid:{attack:.07,defense:.13},monk:{attack:.10,defense:.10},warrior:{attack:.10,defense:.10}};
const baseOverrides={warrior:{hp:82,atk:17,def:13},mage:{hp:55,atk:23,def:9},archer:{hp:60,atk:19,def:10},monk:{hp:72,atk:11},druid:{atk:11},assassin:{def:8}};
const counters={"mage:paladin":.028,"archer:paladin":.052,"assassin:paladin":.083,"paladin:druid":.063,"monk:paladin":.043,"necromancer:mage":.044,"necromancer:archer":.08,"necromancer:monk":.04,"mage:samurai":.042,"archer:samurai":.05,"samurai:assassin":.05,"monk:samurai":.048,"warrior:samurai":.018,"berserker:mage":.078,"berserker:archer":.057,"druid:berserker":.068,"berserker:monk":.017,"mage:archer":.077,"mage:assassin":.02,"druid:mage":.022,"mage:monk":.058,"warrior:mage":.067,"druid:archer":.04,"monk:archer":.088,"warrior:archer":.057,"assassin:druid":.032,"monk:assassin":.037,"assassin:warrior":.038,"warrior:monk":.033};
const files=['ten-class-homologation.js','game-catalog.js','reboot-classes-policy.js','reboot-combat-progression.js','class-combat-balance.js','pvp-class-powers.js','pvp-equipment-counter-policy.js','pvp-outcome-policy.js','v2-pvp-hp-policy.js','vital-pets.js','anti-crit-shields.js','reboot-pet-economy.js','sete-pecados-catalog.js','reboot-pve-policy.js','equipment-growth-v2.js','poco-abismo-gear.js','reboot-gear-economy.js'];
const candidate=process.argv[2]||'C';
if(!['A','B','C'].includes(candidate))throw Error('Escolha A, B ou C');
const points=[[21,0,'gear'],[25,1,'gear'],[50,3,'gear'],[75,4,'gear'],[100,5,'gear'],[100,5,'petShield']];
const n=candidate==='C'?60:30,seedBase=candidate==='C'?9281627:20261129;
function replaceOne(s,pattern,replacement){if(!s.includes(pattern))throw Error('Fonte mudou: '+pattern);return s.replace(pattern,replacement)}
function rng(seed){let x=seed>>>0;return()=>{x=(x+0x6d2b79f5)>>>0;let y=Math.imul(x^(x>>>15),1|x);y^=y+Math.imul(y^(y>>>7),61|y);return((y^(y>>>14))>>>0)/4294967296}}
const dir=mkdtempSync(join(tmpdir(),'alpha-ten-class-audit-'));
const previous=process.env.ALPHA_REBOOT_MODE;
const previousQa=process.env.ALPHA_V2_TEN_CLASS_QA;
try{
 process.env.ALPHA_REBOOT_MODE='classes_only';
 delete process.env.ALPHA_V2_TEN_CLASS_QA;
 mkdirSync(join(dir,'src','neon'),{recursive:true});mkdirSync(join(dir,'scripts'));
 writeFileSync(join(dir,'package.json'),'{"type":"module"}');
 for(const f of files){
  let s=readFileSync(new URL('../src/neon/'+f,import.meta.url),'utf8');
  if(f==='reboot-classes-policy.js')s=replaceOne(s,four,JSON.stringify(ids));
  if(f==='reboot-combat-progression.js'){
   const g=candidate==='A'?growthA:growthB;
   for(const [name,obj] of [['V2_CLASS_GROWTH',g],['V2_PVP_ROLES',roles]]){
    const start='export const '+name+'=Object.freeze({';
    s=replaceOne(s,start,start+JSON.stringify(obj).slice(1,-1)+',');
   }
  }
  if(f==='game-catalog.js'&&candidate!=='A'){
   for(const [id,props] of Object.entries(baseOverrides)){
    const re=new RegExp('('+id+':Object\\.freeze\\(\\{[^\\n]+)');
    if(!re.test(s))throw Error('Cadastro mudou: '+id);
    s=s.replace(re,line=>{for(const [k,v] of Object.entries(props)){const attr=new RegExp('\\b'+k+':\\d+');if(!attr.test(line))throw Error('Atributo ausente: '+id+'/'+k);line=line.replace(attr,k+':'+v)}return line});
   }
  }
  if(f==='pvp-equipment-counter-policy.js'&&candidate==='C'){
   const old='return rawMatchupAdjustment(from,to,enabled)*(earlyMatch(from,to)?.7:1)+(enabled?tenClassMatchupCorrection(from,to):0)';
   s=replaceOne(s,old,"const correction=enabled&&from?.classApplied&&to?.classApplied&&!from.heroId&&!to.heroId?("+JSON.stringify(counters)+")[from.classId+':'+to.classId]||0:0; "+old+"+correction");
  }
  writeFileSync(join(dir,'src','neon',f),s);
 }
 const audit=readFileSync(new URL('./reboot-four-class-combat.mjs',import.meta.url),'utf8');
 const file=join(dir,'scripts','reboot-four-class-combat.mjs');
 writeFileSync(file,replaceOne(audit,four,JSON.stringify(ids)));
 const {compileClassDuel,buildClassFighter:build}=await import(pathToFileURL(file).href);
 const duel=compileClassDuel(readFileSync(new URL('../src/neon/db.js',import.meta.url),'utf8'));
 const scenarios=[];
 for(const [level,stage,scenario] of points){
  const wins=Object.fromEntries(ids.map(x=>[x,0]));const pairs=[];let better=0,total=0,maxRounds=0;
  for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
   let w=0;
   for(let k=0;k<n;k++)for(const flip of [false,true]){
    const seed=seedBase+level*10000+stage*2000+i*500+j*200+k;
    const a=ids[flip?j:i],b=ids[flip?i:j];
    const o=duel(build(a,level,stage,scenario),build(b,level,stage,scenario),rng(seed));
    if(!ids.includes(o.winner))throw Error('Combatente não autorizado');
    w+=Number(o.winner===ids[i]);wins[o.winner]++;maxRounds=Math.max(maxRounds,o.rounds);
    if(scenario==='gear'){
     better+=Number(duel(build(a,level,stage,scenario,1.25),build(b,level,stage,scenario),rng(seed)).winner===a);total++;
    }
   }
   pairs.push({a:ids[i],b:ids[j],rate:w/(2*n)});
  }
  const rates=Object.fromEntries(ids.map(x=>[x,wins[x]/((ids.length-1)*n*2)]));
  const outliers=pairs.filter(p=>p.rate<.25||p.rate>.75);
  const passed=outliers.length===0&&Object.values(rates).every(v=>v>=.35&&v<=.65)&&(!total||better/total>=.75);
  scenarios.push({level,stage,scenario,rates,pairs,outliers,betterRate:total?better/total:null,betterDuels:total,equalDuels:45*2*n,maxRounds,passed});
 }
 const passed=scenarios.every(x=>x.passed);
 console.log(JSON.stringify({candidate,seedBase,n,passed,equalDuels:scenarios.reduce((s,r)=>s+r.equalDuels,0),betterDuels:scenarios.reduce((s,r)=>s+r.betterDuels,0),scenarios,caveat:'Triagem experimental: equipamento sintético, sem sinergia completa e PvE. Não autoriza ativação.'},null,2));
 if(process.argv.includes('--gate')&&!passed)process.exitCode=1;
}finally{
 if(previous===undefined)delete process.env.ALPHA_REBOOT_MODE;else process.env.ALPHA_REBOOT_MODE=previous;
 if(previousQa===undefined)delete process.env.ALPHA_V2_TEN_CLASS_QA;else process.env.ALPHA_V2_TEN_CLASS_QA=previousQa;
 rmSync(dir,{recursive:true,force:true});
}
