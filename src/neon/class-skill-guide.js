// Read-only: PvE catalog and the separate V2 PvP adaptation.
// Descriptions follow pvp-class-powers.js; no combat formulas are changed.
import {PLAYER_CLASSES,getClassPassive,getAwakeningSkillDescriptions} from './game-catalog.js'
import {PVP_AWAKENING_ROLES} from './pvp-class-powers.js'
import {classesOnlyRebootEnabled} from './reboot-classes-policy.js'
import {tenClassRuntimeEnabled,tenClassRuntimeProfile} from './ten-class-homologation.js'
import {pvpRebalanceQaEnabled,druidQaSustain,paladinQaMiracleFloor} from './pvp-rebalance-qa.js'
const ROMAN=['I','II','III','IV','V']
const PVP={
 warrior:[
  '+1% de bônus de técnica no ataque.',
  'Abaixo de 50% HP, +1 ponto percentual de redução de dano.',
  'A cada 4 ataques acumula 1 carga de +1% dano, até 3.',
  'A cada 5 golpes recebidos, +8 p.p. de redução e prepara contra-ataque de +6%.',
  'Contra-ataque de Guerra sobe a +10%; abaixo de 30% HP cria escudo de 4% HP máximo uma vez.'
 ],
 assassin:[
  '+1 p.p. de chance crítica adicional.',
  'Após 3 críticos, prepara Execução: +12% dano no próximo golpe.',
  'Chance crítica adicional de 3 p.p.; Execução ativa dois golpes de Ferida Sombria (+2% cada, contando o golpe de execução).',
  'Após Execução, Passo Fantasma reduz o próximo golpe em 6 p.p.',
  'Execução após 2 críticos: +20% dano, conserva 1 carga; chance crítica adicional de 5 p.p.'
 ],
 mage:[
  'Arcano Amplificado: +2% de dano quando a passiva Explosão Arcana ativa.',
  'Explosão Arcana: +10% dano a cada 8 ataques.',
  'Até 2 cargas, geradas a cada 6 ataques ou proc; Explosão consome uma carga para +5% adicional.',
  'Proc da passiva cria escudo de 3% HP máximo.',
  'Explosão a cada 4 ataques: +12%, mais 9% se consumir uma carga.'
 ],
 archer:[
  '+1% de bônus de técnica no ataque.',
  'Flecha Perfurante: +8% dano a cada 6 ataques.',
  'Cada ataque ganha uma marca, até 3; crítico consome marcas para +2% por marca.',
  'Ao consumir 3 marcas prepara guarda; não há redução adicional por essa guarda no motor PvP atual.',
  'No sexto ataque, com 3 marcas ainda disponíveis, Flecha Celestial consome as marcas para +13% dano.'
 ],
 paladin:[
  'Bênção Restauradora: cura 1% HP máximo a cada 4 ataques abaixo de 50% HP.',
  'Julgamento Divino: +5% dano a cada 4 ataques.',
  'Égide Celestial: a cada 4 ataques abaixo de 50% HP, cria escudo de 1,5% HP máximo.',
  'Aura Consagrada: +1 p.p. de redução de dano recebido.',
  'Intervenção Divina: uma vez no duelo, ao receber golpe fatal, limita o golpe para preservar pelo menos 5% HP máximo se já tiver essa vida.'
 ],
 berserker:[
  'Fúria Controlada: +1% dano de técnica abaixo de 45% HP.',
  'Instinto de Sobrevivência: +3% dano adicional abaixo de 30% HP.',
  'Até 3 cargas de +1% dano por ataque abaixo de 45% HP; zera acima de 50%.',
  'Tomar dano abaixo de 45% HP prepara Retaliação Sangrenta: +3% no próximo ataque abaixo de 45%.',
  'Frenesi Mortal: +4% dano abaixo de 60% HP; abaixo de 25% acumula até 3 cargas de +1%, zeradas ao sair do limite.'
 ],
 monk:[
  'Reflexos Aperfeiçoados: esquiva da classe sobe de 3% para 4%.',
  'Após esquivar, próximo ataque +10% dano (exibido como Punho Celestial).',
  'Esquiva ou cada 8 ataques gera Chi, até 2 cargas; abaixo de 90% HP consome cargas e cura 1,5% HP máximo por carga.',
  'Após esquivar, Defesa Fluida reduz próximo golpe em 8 p.p.',
  'Punho Celestial: contra-ataque sobe a +18%; Chi cura 2% HP máximo por carga.'
 ],
 necromancer:[
  'Drenagem de Almas: a cada 4 ataques, cura 5% do dano-base da classe, limitada a 3% HP máximo.',
  'Maldição: +4% dano a cada 4 ataques.',
  'Drenagem gera até 3 almas, cada uma concede +0,8% dano nos ataques seguintes.',
  'Drenagem cria escudo de 2% HP máximo.',
  'Drenagem a cada 3 ataques: 18% do dano-base da classe, limitada a 8% HP máximo; Colheita Final consome 3 almas no quarto ataque para +12% dano.'
 ],
 druid:[
  'Natureza Viva: cura 2% HP máximo a cada 8 ataques.',
  'Casca Espiritual: +2 p.p. de redução de dano abaixo de 60% HP.',
  'Semente Curativa: a cada 6 ataques cura 2,5% HP máximo e cria escudo de 2%.',
  'Escudo rompido prepara Raízes Antigas: próximo golpe recebe 8 p.p. de redução adicional.',
  'Forma Ancestral: a cada 4 ataques cura 3% HP máximo (4% abaixo de 35% HP) e cria escudo de 3%.'
 ],
 samurai:[
  'Lâmina Aperfeiçoada: +2% de bônus de técnica nos críticos, além da passiva.',
  '+1 p.p. de chance crítica adicional.',
  'Postura Iai: não-críticos acumulam até 3 focos; crítico consome focos para +2,8% dano por foco. Golpe normal com 3 focos usa parte deles para +3%.',
  'Crítico focado prepara Parada Perfeita: próximo golpe recebido tem 8 p.p. de redução adicional.',
  'Corte da Lua: crítico com 3 focos concede +15% dano, em vez de +8,4%, e consome os focos.'
 ]
}
const stageOf=n=>Math.max(0,Math.min(5,Math.trunc(Number(n)||0)))
export function buildClassSkillGuide(profile,{heroActive=false,v2=classesOnlyRebootEnabled()}={}){
 const id=String(profile?.class_id||'').toLowerCase()
 if(!profile?.class_applied||!PLAYER_CLASSES[id])return null
 const stage=stageOf(profile.awakening_stage)
 const passive=getClassPassive(id,true)
 const role=PVP_AWAKENING_ROLES[id]||{}
 const skills=getAwakeningSkillDescriptions(id).map((pve,i)=>({stage:i+1,roman:ROMAN[i],unlocked:i<stage,name:pve.split(':')[0],pve,pvp:v2?PVP[id]?.[i]||null:null}))
 if(v2&&id==='archer'&&pvpRebalanceQaEnabled()){
  skills[1].pvp='Flecha Perfurante: +8% a cada 6 ataques até D4; no D5, +4% a 5% a cada 4 ataques conforme nível geral.'
  skills[3].pvp='Ao consumir 3 marcas, prepara Guarda de Caça: reduz o próximo golpe em 2,5 a 5 p.p. conforme nível geral.'
  skills[4].pvp='A cada 4 ataques, com 3 marcas ainda disponíveis, Flecha Celestial consome as marcas para +7% a 9% de dano conforme nível geral.'
 }
 if(v2&&id==='druid'&&druidQaSustain(5))skills[4].pvp='Forma Ancestral: a cada 3 ataques cura 2% HP máximo (2,7% abaixo de 35% HP) e cria escudo de 2%.'
 if(v2&&id==='paladin'&&paladinQaMiracleFloor(310,5)<.05)skills[4].pvp='Intervenção Divina: uma vez por duelo, limita o golpe fatal com piso de 1% a 5% HP máximo conforme nível geral, se já tiver essa vida.'
 if(v2&&id==='assassin'&&tenClassRuntimeEnabled()&&['targeted-o','targeted-p'].includes(tenClassRuntimeProfile())){
  skills[4].pvp+=' Contra Paladino D5 com escudo anticrítico ativo, pode ativar Execução a cada 5 ataques sem exigir cargas.'
 }
 return {classId:id,className:PLAYER_CLASSES[id].name,stage,active:!heroActive,passive:passive?{name:passive.name,description:passive.description}:null,
  pveContext:v2?'Boss / Raid / Dungeon (conforme contexto)':'Boss / Raid',
  pvpRole:{attack:Number(role.attack||0)*stage/5,defense:Number(role.defense||0)*stage/5},
  pvpNote:v2?'Bônus adicionais de técnica somados até 22%; redução adicional de função/técnica até 24%; até 2 criações de escudo de Despertar por duelo, escudo até 6% HP máximo. Curas limitadas à vida faltante.'+(pvpRebalanceQaEnabled()?' QA: habilidades e compensações PvP experimentais; não autorizado em produção.':''):'Consulte !status classe para o bônus de função PvP da versão.',
  skills}
}
const pct=n=>(Number(n||0)*100).toLocaleString('pt-BR',{maximumFractionDigits:2})+'%'
export function formatClassSkillGuide(guide){
 if(!guide)return '🧙 Você ainda não escolheu uma classe. Use *!classe*.'
 const g=guide
 return ['📜 *HABILIDADES — '+g.className.toUpperCase()+'*','🌌 Despertar: *'+g.stage+'/5*'+(g.active?'':' • Classe preservada, inativa'),
  ...(g.passive?['⚜️ *Passiva — '+g.passive.name+'*',g.passive.description]:[]),
  '⚔️ PvP: bônus de função +'+pct(g.pvpRole.attack)+' dano / -'+pct(g.pvpRole.defense)+' dano recebido.',
  ...g.skills.flatMap(s=>s.unlocked?['','✅ *Despertar '+s.roman+' — '+s.name+'*','🐉 '+g.pveContext+': '+s.pve,...(s.pvp?['⚔️ PvP / Arena: '+s.pvp]:[])]:['🔒 Despertar '+s.roman+' — '+s.name]),
  '',g.pvpNote,'📈 !despertar — consultar requisitos e evolução.'].join('\n')
}
