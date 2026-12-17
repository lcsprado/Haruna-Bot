// Experimental candidate D. Never enabled on production or a remote database.
export const TEN_CLASS_IDS=Object.freeze(["paladin","necromancer","samurai","berserker","mage","archer","assassin","druid","monk","warrior"]);
export const TEN_CLASS_GROWTH=Object.freeze(Object.fromEntries(Object.entries({
  "mage": {
    "hp": 205,
    "atk": 36,
    "def": 12,
    "spd": 9
  },
  "archer": {
    "hp": 215,
    "atk": 39,
    "def": 16,
    "spd": 19
  },
  "assassin": {
    "hp": 165,
    "atk": 35,
    "def": 8,
    "spd": 28
  },
  "druid": {
    "hp": 300,
    "atk": 16,
    "def": 34,
    "spd": 4
  },
  "monk": {
    "hp": 250,
    "atk": 27,
    "def": 20,
    "spd": 16
  },
  "warrior": {
    "hp": 245,
    "atk": 15,
    "def": 24,
    "spd": 10
  }
}).map(([k,v])=>[k,Object.freeze(v)])));
export const TEN_CLASS_ROLES=Object.freeze(Object.fromEntries(Object.entries({
  "mage": {
    "attack": 0.14,
    "defense": 0.07
  },
  "archer": {
    "attack": 0.13,
    "defense": 0.07
  },
  "assassin": {
    "attack": 0.14,
    "defense": 0.06
  },
  "druid": {
    "attack": 0.07,
    "defense": 0.13
  },
  "monk": {
    "attack": 0.1,
    "defense": 0.1
  },
  "warrior": {
    "attack": 0.1,
    "defense": 0.1
  }
}).map(([k,v])=>[k,Object.freeze(v)])));
export const TEN_CLASS_BASE_OVERRIDES=Object.freeze(Object.fromEntries(Object.entries({
  "warrior": {
    "hp": 82,
    "atk": 17,
    "def": 13
  },
  "mage": {
    "hp": 55,
    "atk": 23,
    "def": 9
  },
  "archer": {
    "hp": 60,
    "atk": 19,
    "def": 10
  },
  "monk": {
    "hp": 72,
    "atk": 11
  },
  "druid": {
    "atk": 11
  },
  "assassin": {
    "def": 8
  }
}).map(([k,v])=>[k,Object.freeze(v)])));
const PHASE_CORRECTIONS=Object.freeze(Object.fromEntries(Object.entries({
  "paladin:mage": [
    0.06,
    0,
    0
  ],
  "mage:paladin": [
    0,
    0,
    0.06
  ],
  "paladin:archer": [
    0.09,
    0,
    0
  ],
  "archer:paladin": [
    0,
    0,
    0.09
  ],
  "assassin:paladin": [
    0.12,
    0.09,
    0.12
  ],
  "paladin:druid": [
    0.06,
    0,
    0.06
  ],
  "paladin:monk": [
    0.06,
    0.06,
    0
  ],
  "monk:paladin": [
    0,
    0,
    0.12
  ],
  "paladin:warrior": [
    0.09,
    0,
    0
  ],
  "necromancer:mage": [
    0,
    0.09,
    0.12
  ],
  "mage:necromancer": [
    0.03,
    0,
    0
  ],
  "necromancer:archer": [
    0.12,
    0.06,
    0.12
  ],
  "necromancer:assassin": [
    0.03,
    0,
    0.03
  ],
  "druid:necromancer": [
    0,
    0,
    0.09
  ],
  "necromancer:monk": [
    0.03,
    0.12,
    0.12
  ],
  "warrior:necromancer": [
    0,
    0.03,
    0.06
  ],
  "mage:samurai": [
    0,
    0.06,
    0.06
  ],
  "archer:samurai": [
    0,
    0.06,
    0.06
  ],
  "samurai:assassin": [
    0.06,
    0.12,
    0.03
  ],
  "monk:samurai": [
    0.12,
    0.09,
    0.06
  ],
  "samurai:warrior": [
    0.03,
    0,
    0
  ],
  "warrior:samurai": [
    0,
    0.03,
    0
  ],
  "berserker:mage": [
    0.09,
    0.03,
    0.09
  ],
  "berserker:archer": [
    0.09,
    0.06,
    0.03
  ],
  "assassin:berserker": [
    0.03,
    0.03,
    0.03
  ],
  "druid:berserker": [
    0.09,
    0.09,
    0
  ],
  "monk:berserker": [
    0,
    0,
    0.03
  ],
  "berserker:warrior": [
    0,
    0,
    0.06
  ],
  "warrior:berserker": [
    0.03,
    0,
    0
  ],
  "mage:archer": [
    0.09,
    0.09,
    0.06
  ],
  "mage:assassin": [
    0,
    0,
    0.06
  ],
  "druid:mage": [
    0.03,
    0.09,
    0
  ],
  "mage:monk": [
    0.03,
    0.12,
    0.06
  ],
  "warrior:mage": [
    0.12,
    0.09,
    0
  ],
  "assassin:archer": [
    0.03,
    0.03,
    0
  ],
  "druid:archer": [
    0.06,
    0.03,
    0.03
  ],
  "monk:archer": [
    0.12,
    0.12,
    0.12
  ],
  "warrior:archer": [
    0.09,
    0.12,
    0.06
  ],
  "assassin:druid": [
    0.09,
    0.06,
    0.03
  ],
  "monk:assassin": [
    0,
    0.03,
    0.06
  ],
  "assassin:warrior": [
    0.09,
    0,
    0
  ],
  "monk:druid": [
    0,
    0.03,
    0.03
  ],
  "druid:warrior": [
    0,
    0,
    0.03
  ],
  "warrior:druid": [
    0.03,
    0.03,
    0
  ],
  "warrior:monk": [
    0,
    0.12,
    0
  ]
}).map(([k,v])=>[k,Object.freeze(v)])));
// Candidate K: targeted correction only, including a separately measured
// Paladin/Samurai legacy matchup. Not a production rule.
const TARGETED_K=Object.freeze(Object.fromEntries(Object.entries({
  "paladin:monk": [
    0,
    0,
    0,
    0,
    0,
    0
  ],
  "monk:paladin": [
    0.08,
    0,
    0,
    0,
    0.04,
    0.12
  ],
  "paladin:archer": [
    0.04,
    0.08,
    0,
    0,
    0,
    0
  ],
  "archer:paladin": [
    0,
    0,
    0,
    0,
    0,
    0.09
  ],
  "berserker:druid": [
    0,
    0,
    0,
    0,
    0,
    0
  ],
  "druid:berserker": [
    0.08,
    0.08,
    0.09,
    0.09,
    0.12,
    0.08
  ],
  "necromancer:archer": [
    0.12,
    0.12,
    0.12,
    0.12,
    0.12,
    0.08
  ],
  "archer:necromancer": [
    0,
    0,
    0,
    0,
    0,
    0
  ],
  "paladin:mage": [
    0.06,
    0.06,
    0,
    0,
    0.04,
    0
  ],
  "mage:paladin": [
    0,
    0,
    0,
    0,
    0,
    0.12
  ],
  "paladin:druid": [
    0.08,
    0.08,
    0.04,
    0.08,
    0.06,
    0.04
  ],
  "druid:paladin": [
    0,
    0,
    0,
    0,
    0,
    0
  ],
  "druid:warrior": [
    0,
    0,
    0.04,
    0,
    0.03,
    0.04
  ],
  "warrior:druid": [
    0.08,
    0,
    0,
    0,
    0,
    0
  ],
  "necromancer:druid": [
    0,
    0,
    0.04,
    0,
    0,
    0
  ],
  "druid:necromancer": [
    0,
    0,
    0,
    0,
    0,
    0.04
  ],
  "mage:druid": [
    0,
    0,
    0,
    0,
    0,
    0
  ],
  "druid:mage": [
    0.08,
    0.08,
    0.04,
    0.04,
    0.04,
    0
  ],
  "mage:warrior": [
    0,
    0,
    0,
    0,
    0,
    0
  ],
  "warrior:mage": [
    0.12,
    0.08,
    0.08,
    0.09,
    0.08,
    0.04
  ],
  "archer:druid": [
    0,
    0,
    0,
    0,
    0,
    0
  ],
  "druid:archer": [
    0.04,
    0.06,
    0.12,
    0.08,
    0.03,
    0.04
  ],
  "necromancer:mage": [
    0.08,
    0,
    0,
    0.12,
    0.08,
    0.08
  ],
  "mage:necromancer": [
    0,
    0.03,
    0,
    0,
    0,
    0
  ],
  "paladin:samurai": [
    0,
    0,
    0,
    0,
    0,
    0
  ],
  "samurai:paladin": [
    0.04,
    0.04,
    0.08,
    0.12,
    0.08,
    0.08
  ]
}).map(([k,v])=>[k,Object.freeze(v)])));
// L: follow-up calibration, based on independent holdout. D and K preserved.
const TARGETED_L=Object.freeze(Object.fromEntries(Object.entries({
  "necromancer:mage": [
    0.08,
    0,
    0.12,
    0.12,
    0.08,
    0.08
  ],
  "mage:necromancer": [
    0,
    0.03,
    0.06,
    0,
    0,
    0
  ],
  "berserker:warrior": [
    0,
    0,
    0,
    0,
    0.06,
    0.06
  ],
  "warrior:berserker": [
    0.03,
    0.06,
    0,
    0,
    0,
    0
  ],
  "druid:monk": [
    0,
    0,
    0,
    0,
    0,
    0
  ],
  "monk:druid": [
    0,
    0.03,
    0.03,
    0.03,
    0.03,
    0.03
  ],
  "necromancer:monk": [
    0.03,
    0.03,
    0.12,
    0.12,
    0.12,
    0.09
  ],
  "monk:necromancer": [
    0,
    0,
    0,
    0,
    0,
    0.03
  ],
  "paladin:warrior": [
    0.09,
    0.09,
    0,
    0,
    0,
    0
  ],
  "warrior:paladin": [
    0,
    0,
    0,
    0,
    0,
    0.03
  ],
  "necromancer:samurai": [
    0.06,
    0,
    0,
    0,
    0,
    0
  ],
  "samurai:necromancer": [
    0,
    0,
    0,
    0,
    0,
    0
  ],
  "paladin:samurai": [
    0,
    0,
    0,
    0,
    0,
    0
  ],
  "samurai:paladin": [
    0.04,
    0.04,
    0.08,
    0.06,
    0.08,
    0.08
  ],
  "monk:warrior": [
    0,
    0,
    0,
    0,
    0,
    0
  ],
  "warrior:monk": [
    0,
    0,
    0.12,
    0.12,
    0.03,
    0
  ],
  "druid:warrior": [
    0,
    0,
    0.04,
    0,
    0.03,
    0.04
  ],
  "warrior:druid": [
    0.08,
    0,
    0,
    0,
    0,
    0
  ],
  "assassin:druid": [
    0.09,
    0.09,
    0.06,
    0.06,
    0.03,
    0.06
  ],
  "druid:assassin": [
    0,
    0,
    0,
    0,
    0,
    0
  ],
  "necromancer:warrior": [
    0,
    0,
    0,
    0,
    0,
    0.03
  ],
  "warrior:necromancer": [
    0,
    0,
    0.03,
    0.03,
    0.06,
    0
  ],
  "mage:archer": [
    0.09,
    0.09,
    0.09,
    0.09,
    0.06,
    0.09
  ],
  "archer:mage": [
    0,
    0,
    0,
    0,
    0,
    0
  ],
  "paladin:assassin": [
    0,
    0,
    0,
    0,
    0,
    0
  ],
  "assassin:paladin": [
    0.12,
    0.12,
    0.09,
    0.09,
    0.12,
    0.12
  ],
  "paladin:druid": [
    0.08,
    0.08,
    0.04,
    0.08,
    0.06,
    0.03
  ],
  "druid:paladin": [
    0,
    0,
    0,
    0,
    0,
    0
  ]
}).map(([k,v])=>[k,Object.freeze(v)])));
// Candidate M: four validated pairs only, both fighters at Awakening II.
// At Lv25 use the measured early bonus; taper to L at Lv50. No stored stat,
// PvE, initiative or unequal-awakening change.
const STAGE_II_M=Object.freeze({
 'berserker:warrior':0,'warrior:berserker':.12,
 'mage:monk':.04,'monk:mage':0,
 'monk:warrior':0,'warrior:monk':0,
 'samurai:assassin':0,'assassin:samurai':0
});
// N: only two independently improved matchups. Interpolate measured levels.
// No persisted stat or PvE changes; fail back to M without valid levels.
const N_CURVES=Object.freeze({
 'necromancer:mage:2':[[25,.06],[30,.12],[40,.12],[50,.12],[65,.12],[75,.12],[100,.12]],
 'mage:necromancer:2':[[25,.12],[30,.06],[40,0],[50,0],[65,0],[75,0],[100,0]],
 'druid:warrior:5':[[100,.03],[125,.03],[150,.06],[200,.06],[250,.04]],
 'warrior:druid:5':[[100,0],[125,0],[150,0],[200,0],[250,0]]
});
function nCurveValue(points,level){
 if(level<=points[0][0])return points[0][1];
 for(let i=1;i<points.length;i++){
  const [a,b]=points[i-1],[c,d]=points[i];
  if(level<=c)return b+(d-b)*(level-a)/(c-a);
 }
 return points.at(-1)[1];
}
export function tenClassHomologationEnabled(env=process.env){
 const flag=String(env?.ALPHA_V2_TEN_CLASS_QA||'');
 const profile=String(env?.ALPHA_V2_TEN_CLASS_PROFILE||'');
 if(profile&&(!flag||!['targeted-k','targeted-l','targeted-m','targeted-n','targeted-o','targeted-p'].includes(profile)))throw Error('Expansão de classes: perfil experimental inválido ou fora da homologação.');
 if(!flag)return false;
 if(flag!=='candidate-d'||env.ALPHA_REBOOT_MODE!=='classes_only'||env.ALPHA_REBOOT_DB_CONFIRMED!=='isolated-v2'||env.ALPHA_REBOOT_ALLOW_WHATSAPP==='cutover-approved')throw Error('Expansão de classes bloqueada fora da homologação descartável.');
 let url;
 try{url=new URL(env.DATABASE_URL||'')}catch{throw Error('Expansão de classes exige banco local descartável.')}
 if(!['postgres:','postgresql:'].includes(url.protocol)||url.hostname!=='127.0.0.1'||url.port!=='5432'||url.pathname!=='/alpha_reboot_ci'||url.search||url.hash)throw Error('Expansão de classes exige banco local descartável.');
 return true;
}
// Separate, explicit release switch. QA never works on a remote database.
// Preserve all existing V2 cutover requirements; do not reset or write data.
export function tenClassReleaseEnabled(env=process.env){
 const roster=String(env?.ALPHA_V2_CLASS_ROSTER||'');
 if(!roster)return false;
 if(roster!=='ten-p'||env.ALPHA_V2_TEN_CLASS_QA||env.ALPHA_V2_TEN_CLASS_PROFILE||
    env.ALPHA_REBOOT_MODE!=='classes_only'||env.ALPHA_REBOOT_DB_CONFIRMED!=='existing-aiven-cutover')
  throw Error('Liberação das dez classes bloqueada: configuração incompatível.');
 let url;
 try{url=new URL(env.DATABASE_URL||'')}catch{throw Error('Liberação das dez classes bloqueada: banco inválido.')}
 if(!['postgres:','postgresql:'].includes(url.protocol)||!url.hostname.endsWith('.aivencloud.com')||url.pathname!=='/alpha_prod_v2'||
    env.ALPHA_REBOOT_V1_STOPPED!=='confirmed'||env.ALPHA_REBOOT_BACKUP_VERIFIED!=='restore-verified'||
    !/^[a-f0-9]{64}$/.test(String(env.ALPHA_REBOOT_BACKUP_SHA256||''))||
    env.ALPHA_REBOOT_RESET_VERIFIED!=='manual-confirmed'||env.ALPHA_REBOOT_CUTOVER_APPROVED!=='yes-2.0')
  throw Error('Liberação das dez classes bloqueada: alvo ou pré-condições V2 inválidos.');
 return true;
}
export function tenClassRuntimeEnabled(env=process.env){
 return tenClassReleaseEnabled(env)||tenClassHomologationEnabled(env);
}
export function tenClassRuntimeProfile(env=process.env){
 return tenClassReleaseEnabled(env)?'targeted-p':String(env?.ALPHA_V2_TEN_CLASS_PROFILE||'');
}
export function tenClassMatchupCorrection(from,to,enabled=tenClassRuntimeEnabled()){
 if(!enabled||!from?.classApplied||!to?.classApplied||from.heroId||to.heroId||from.classId===to.classId)return 0;
 const stage=Math.min(Number(from.awakeningStage)||0,Number(to.awakeningStage)||0);
 const phase=stage<=1?0:stage<=3?1:2;
 const key=from.classId+':'+to.classId;
 const base=PHASE_CORRECTIONS[key]?.[phase]||0;
 const profile=tenClassRuntimeProfile();
 // Retire historical corrections which now amplify D0/D2/D5 outliers.
 // Keep the early existing Paladin/Druid counter, taper it as natural stats
 // and the corrected D5 intervention become dominant. No new matchup keys.
 if(profile==='targeted-p'){
  // F6: preserve the historical +3 p.p. Warrior counter and add up to 2 p.p.
  // only at equal D0 early levels. No pet-specific or adaptive rule.
  if(stage===0&&key==='warrior:berserker'&&Number(from.awakeningStage)===0&&Number(to.awakeningStage)===0){
   const levels=[Number(from.generalLevel),Number(to.generalLevel)];
   if(levels.every(n=>Number.isSafeInteger(n)&&n>=25))return .03+.02*Math.max(0,Math.min(1,(50-Math.min(...levels))/25));
  }
  // F5: early D0 Mage counter, taper by Lv50; no awakening mismatch or PvE effect.
  if(stage===0&&key==='mage:necromancer'&&Number(from.awakeningStage)===0&&Number(to.awakeningStage)===0){
   const levels=[Number(from.generalLevel),Number(to.generalLevel)];
   if(levels.every(n=>Number.isSafeInteger(n)&&n>=25))return .02*Math.max(0,Math.min(1,(50-Math.min(...levels))/25));
  }
  // F8 candidate: D0 Necromancer/Mage; reach F7's ceiling at Lv40, not Lv50.
  // Fixed bounded curve, no gear or PvE dependence, no effect on unequal awakening.
  if(stage===0&&key==='necromancer:mage'&&Number(from.awakeningStage)===0&&Number(to.awakeningStage)===0){
   const levels=[Number(from.generalLevel),Number(to.generalLevel)];
   if(levels.every(n=>Number.isSafeInteger(n)&&n>=25))return nCurveValue([[25,0],[35,.04],[40,.10],[50,.10]],Math.min(...levels));
  }
  if((stage===0&&key==='necromancer:mage')||(stage===2&&key==='druid:warrior')||(stage===5&&key==='monk:berserker'))return 0;
  if(stage===5&&key==='paladin:druid'){
   const levels=[Number(from.generalLevel),Number(to.generalLevel)];
   if(levels.every(n=>Number.isSafeInteger(n)&&n>=100))return .04*Math.max(0,Math.min(1,(310-Math.min(...levels))/210));
  }
  if(stage===5&&key==='druid:warrior'){
   const levels=[Number(from.generalLevel),Number(to.generalLevel)];
   if(levels.every(n=>Number.isSafeInteger(n)&&n>=310))return .04+.015*Math.max(0,Math.min(1,(Math.min(...levels)-310)/190));
  }
 }
 if(['targeted-k','targeted-l','targeted-m','targeted-n','targeted-o','targeted-p'].includes(profile)&&tenClassRuntimeEnabled()){
  const index=Math.max(0,Math.min(5,Math.floor(stage)));
  const l=(profile!=='targeted-k'?TARGETED_L[key]?.[index]:undefined)??TARGETED_K[key]?.[index]??base;
  if((['targeted-m','targeted-n','targeted-o','targeted-p'].includes(profile))&&Number(from.awakeningStage)===2&&Number(to.awakeningStage)===2&&Object.hasOwn(STAGE_II_M,key)){
   const levels=[Number(from.generalLevel),Number(to.generalLevel)];
   if(levels.every(n=>Number.isSafeInteger(n)&&n>=25)){
    const t=Math.max(0,Math.min(1,(Math.min(...levels)-25)/25));
    return STAGE_II_M[key]*(1-t)+l*t;
   }
  }
  if((['targeted-n','targeted-o','targeted-p'].includes(profile))&&Number(from.awakeningStage)===Number(to.awakeningStage)){
   const pts=N_CURVES[key+':'+index],levels=[Number(from.generalLevel),Number(to.generalLevel)];
   if(pts&&levels.every(n=>Number.isSafeInteger(n)&&n>=pts[0][0])){
    const level=Math.min(...levels),v=nCurveValue(pts,level);
    // P: minimal additional Warrior counter, fades out by Lv125.
    if(profile==='targeted-p'&&index===5&&key==='warrior:druid'){
     const t=Math.max(0,Math.min(1,(level-100)/25));
     return .015*(1-t)+v*t;
    }
    return v;
   }
  }
  return l;
 }
 return base;
}

// O: shielded Paladin vs Assassin, both Awakening V only. The fifth attack
// uses the existing Execution (not a critical hit or shield bypass).
export function tenClassAssassinExecutionFallback({classId,applied,stage,index,opponentClassId,opponentStage,opponentApplied,opponentShield}={}){
 if(!['targeted-o','targeted-p'].includes(tenClassRuntimeProfile())||!tenClassRuntimeEnabled())return false;
 return classId==='assassin'&&applied===true&&stage===5&&opponentClassId==='paladin'&&opponentApplied===true&&opponentStage===5&&opponentShield===true&&Number.isSafeInteger(index)&&index>0&&index%5===0;
}

// D5 residual matchup curves, selected using isolated screening (seed 72614911).
// Signed values benefit the first class if positive, the second if negative.
// Fixed, public coefficients; no live win-rate adaptation or equipment check.
// Preserve unequal awakenings, earlier stages, heroes and the legacy roster.
const D5_RESIDUAL_CURVES=Object.freeze({
 'archer:assassin':[[100,0],[999,.06]],
 'paladin:archer':[[100,.04],[310,0]],
 'necromancer:archer':[[100,.05],[310,0]],
 'mage:archer':[[100,.02]],
 'paladin:necromancer':[[100,-.01],[999,-.03]],
 'necromancer:berserker':[[100,.01],[500,-.07]],
 'paladin:druid':[[100,.03],[200,.005],[310,0]]
});
export function tenClassD5ResidualCorrection(from,to){
 if(!tenClassRuntimeEnabled()||tenClassRuntimeProfile()!=='targeted-p'||!from?.classApplied||!to?.classApplied||from.heroId||to.heroId||
   Number(from.awakeningStage)!==5||Number(to.awakeningStage)!==5)return 0;
 const levels=[Number(from.generalLevel),Number(to.generalLevel)];
 if(!levels.every(n=>Number.isSafeInteger(n)&&n>=100))return 0;
 const level=Math.min(...levels),key=from.classId+':'+to.classId,reverse=to.classId+':'+from.classId;
 const value=Object.hasOwn(D5_RESIDUAL_CURVES,key)?nCurveValue(D5_RESIDUAL_CURVES[key],level):
   Object.hasOwn(D5_RESIDUAL_CURVES,reverse)?-nCurveValue(D5_RESIDUAL_CURVES[reverse],level):0;
 return Math.max(0,Math.min(.08,value));
}
