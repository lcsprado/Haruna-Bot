// Edição única aprovada em 30/11/2026; não altera o Bingo semanal legado.
import {classesOnlyRebootEnabled,assertRebootDatabaseTarget,assertRebootWhatsappPermission} from './reboot-classes-policy.js';
export const BINGO_FLASH=Object.freeze({id:'bingo_v2_20261130_relampago',ticket:1000,numberCount:75,intervalMs:15000,maxEmission:55000,
  prizes:Object.freeze([{amount:30000,item:'caixa_epica',quantity:3},{amount:15000,item:'caixa_rara',quantity:2},{amount:10000,item:'caixa_rara',quantity:1}].map(Object.freeze))});
export function flashRules(env=process.env){
  if(!classesOnlyRebootEnabled(env)||env.ALPHA_REBOOT_DB_CONFIRMED!=='existing-aiven-cutover')return false;
  assertRebootDatabaseTarget(env);assertRebootWhatsappPermission(env);return true;
}
// Edição de 13/12: mesmas regras aprovadas da V2, novo identificador e janela única.
export const BINGO_FLASH_DEC13_ID='bingo_v2_20261213_relampago';
export const isFlashBingoId=id=>id===BINGO_FLASH.id||id===BINGO_FLASH_DEC13_ID;
export function flashLaunchId(now,env=process.env){
  if(!flashRules(env))return null;
  if(now>=Date.parse('2026-12-13T15:00:00-03:00')&&now<Date.parse('2026-12-13T19:00:00-03:00'))return BINGO_FLASH_DEC13_ID;
  if(now>=Date.parse('2026-11-30T00:00:00-03:00')&&now<Date.parse('2026-11-30T19:30:00-03:00'))return BINGO_FLASH.id;
  return null;
}
export function flashLaunchAllowed(now,env=process.env){return Boolean(flashLaunchId(now,env));}
export function flashRanks(state,rng){
  const existing=Object.values(state.prizes||{}),used=new Set(existing.map(p=>p.jid)),drawn=new Set(state.drawn||[]);
  const eligible=Object.entries(state.players||{}).filter(([jid,p])=>!used.has(jid)&&p.card.length===9&&p.card.every(n=>n===null||drawn.has(n)));
  const out=[];
  while(eligible.length&&existing.length+out.length<BINGO_FLASH.prizes.length){
    const index=rng(eligible.length);
    if(!Number.isInteger(index)||index<0||index>=eligible.length)throw Error('Desempate inválido');
    const [jid]=eligible.splice(index,1)[0];
    const rank=existing.length+out.length+1;out.push({jid,rank,...BINGO_FLASH.prizes[rank-1]});
  }
  return out;
}
