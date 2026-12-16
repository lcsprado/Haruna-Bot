// Q: candidato de homologação, NÃO autorizado para produção.
import {tenClassHomologationEnabled} from './ten-class-homologation.js'

// Fail closed: o candidato só pode funcionar no perfil P em QA local descartável.
// Nenhuma identidade, inventário, dados persistidos ou configuração de produção.
export function pvpRebalanceQaEnabled(env=process.env){
 const flag=String(env?.ALPHA_V2_PVP_BALANCE_QA||'')
 if(!flag)return false
 if(!['candidate-q','candidate-r','candidate-s','candidate-t'].includes(flag)||env.ALPHA_V2_CLASS_ROSTER||
    env.ALPHA_V2_TEN_CLASS_PROFILE!=='targeted-p'||!tenClassHomologationEnabled(env))
  throw Error('PvP QA: candidato permitido somente em QA descartável, perfil P.')
 return true
}
const active=pvpRebalanceQaEnabled()
const variant=active?process.env.ALPHA_V2_PVP_BALANCE_QA:''
const refinement=['candidate-s','candidate-t'].includes(variant)
const validLevel=n=>Number.isSafeInteger(n)&&n>=21&&n<=999
export function pvpEndgameWeight(level){
 return validLevel(level)?Math.max(0,Math.min(1,(level-100)/210)):0
}
// D4 torna a guarda funcional. D5 troca cadência e orçamento de dano.
// Escala suave, sem degrau de poder ao atingir o nível 310.
export function archerRebalance(level,stage){
 if(!active||!validLevel(level)||!Number.isSafeInteger(stage)||stage<4||stage>5)return null
 const t=pvpEndgameWeight(level)
 return {cadence:stage===5?4:6,piercing:stage===5?.04+.01*t:.08,
  celestial:.07+.02*t,guard:.025+.025*t}
}
const CLASS_DELTA=Object.freeze({assassin:-.04,warrior:-.02,necromancer:-.008,
 berserker:.025,druid:.035,mage:.02,monk:-.01})
const PAIR_DELTA=Object.freeze({'paladin:samurai':.025,'samurai:necromancer':.015,
 'necromancer:berserker':.02,'berserker:paladin':-.035,'mage:archer':.02,
 'assassin:warrior':.02,'druid:paladin':.02,'necromancer:mage':.02,
 'berserker:mage':-.025,'warrior:paladin':.025})
const IDS=new Set(['paladin','necromancer','samurai','berserker','mage','archer','assassin','druid','monk','warrior'])
// Compensações experimentais no dano-base, sem redefinir os counters originais.
// D5 bilateral, menor nível dos dois, sem heróis ou espelhos.
export function pvpEndgameMatchupDelta(from,to,enabled=true){
 if(!active||!enabled||!from?.classApplied||!to?.classApplied||from.heroId||to.heroId||
    !IDS.has(from.classId)||!IDS.has(to.classId)||from.classId===to.classId||
    from.awakeningStage!==5||to.awakeningStage!==5||
    !validLevel(from.generalLevel)||!validLevel(to.generalLevel))return 0
 const t=pvpEndgameWeight(Math.min(from.generalLevel,to.generalLevel))
 if(t===0)return 0
 return t*((CLASS_DELTA[from.classId]||0)+(PAIR_DELTA[from.classId+':'+to.classId]||0))
}

// R: redução simétrica do dano-base, exclusivamente PvP QA, D5 bilateral.
// Menor nível dos dois evita favorecer o veterano por uma regra unilateral.
// Não altera HP, DEF, inventário, escalas de cura, fadiga ou PvE.
export function pvpQaDamageFactor(from,to,enabled=true){
 if(!active||!['candidate-r','candidate-s','candidate-t'].includes(variant)||!enabled||
    !from?.classApplied||!to?.classApplied||from.heroId||to.heroId||
    !IDS.has(from.classId)||!IDS.has(to.classId)||
    from.awakeningStage!==5||to.awakeningStage!==5||
    !validLevel(from.generalLevel)||!validLevel(to.generalLevel))return 1
 return 1-.10*pvpEndgameWeight(Math.min(from.generalLevel,to.generalLevel))
}

// S/T: hipóteses separadas, para medir sustentação sem mudar atributos de gear.
// D5: cadência de 3 em vez de 4; menor cura e escudo por ativação.
export function druidQaSustain(stage){
 return refinement&&stage===5?{cadence:3,heal:.02,lowHeal:.027,shield:.02}:null
}
// T mantém o salvamento único, mas testa um piso menor na fórmula original.
// Não muda a ordem do cálculo (já reprovada em bateria anterior).
export function paladinQaMiracleFloor(level,stage){
 return variant==='candidate-t'&&stage===5?.05-.04*pvpEndgameWeight(level):.05
}
// Quatro desvios iniciais confirmados na matriz. Nenhum dos quatro pertence
// ao ciclo de counters original. Apenas estágios bilaterais específicos.
const EARLY=Object.freeze({'assassin:mage:0':.025,'assassin:warrior:2':.02,'warrior:druid:2':.025,'monk:warrior:3':.02})
export function pvpQaRefinementDelta(from,to,enabled=true){
 if(!refinement||!enabled||!from?.classApplied||!to?.classApplied||from.heroId||to.heroId||
  !IDS.has(from.classId)||!IDS.has(to.classId)||from.classId===to.classId||
  !validLevel(from.generalLevel)||!validLevel(to.generalLevel)||
  !Number.isSafeInteger(from.awakeningStage)||from.awakeningStage!==to.awakeningStage)return 0
 const level=Math.min(from.generalLevel,to.generalLevel)
 if(from.awakeningStage<=3){
  const n=EARLY[from.classId+':'+to.classId+':'+from.awakeningStage]||0
  return n*Math.max(0,Math.min(1,(100-level)/50))
 }
 // Reduzir a compensação adicional ao Druida contra Paladino em R; não
 // introduz novo counter. O efeito cresce com a progressão.
 if(from.awakeningStage===5&&from.classId==='druid'&&to.classId==='paladin'){
  const t=pvpEndgameWeight(level)
  return t===0?0:-.02*t
 }
 return 0
}
