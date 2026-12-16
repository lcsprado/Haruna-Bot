// Relatório detalhado do PvP: não altera dano, regras nem recompensas.
import {PECADOS_HEROES} from './sete-pecados-catalog.js'
import {getPlayerClass} from './game-catalog.js'
const heroName=id=>PECADOS_HEROES.find(h=>h.species===id)?.name||'Herói'

const fmt=value=>Math.max(0,Number(value)||0).toLocaleString('pt-BR')
const percent=value=>(Math.max(0,Number(value)||0)*100).toLocaleString('pt-BR',{maximumFractionDigits:1})+'%'
const name=value=>String(value||'Jogador')
function openingLine(icon,p){
  if(!p)return `${icon} *Dados iniciais indisponíveis*`
  const bonus=p.petPvpBonus
  const pet=p.petName
    ?`🐾 ${p.petName} — PvP: 💥 +${percent(bonus?.damage)} dano • 🛡️ -${percent(bonus?.defense)} recebido • 🎯 +${percent(bonus?.crit)} p.p. CRIT • 🌀 ${percent(bonus?.dodge)} esquiva${Number(bonus?.speed||0)>0?` • 👢 +${fmt(bonus.speed)} VEL`:''}`
    :'🐾 Sem pet apto para bônus individuais no PvP'
  const hero=p.heroId?'\n🌈⚔️ Personagem: *'+heroName(p.heroId)+'* • Maestria '+fmt(p.heroMasteryStage||1)+'/5':''
  const classMode=!p.heroId&&p.classApplied&&p.classId
    ?'\n🧙 Classe: *'+(getPlayerClass(p.classId)?.name||p.classId)+'* • Despertar '+fmt(p.awakeningStage||0)+'/5'
    :''
  const equipment=(p.weaponName||p.armorName)
    ?'\n🗡️ Arma em uso: *'+(p.weaponName||'Nenhuma')+'* • 🥋 Armadura: *'+(p.armorName||'Nenhuma')+'*'
    :''
  const collab=p.heroId?p.heroGear:null
  // Capturas anteriores à V2 ainda podem ter o contrato legado (attack/defense);
  // preserve a leitura correta desses relatórios sem fingir bônus V2 retroativos.
  const weaponLabel=collab?.weapon
    ?('weaponDamage' in collab?'🗡️ Arma vinculada +'+percent(collab.weaponDamage)+' dano final':
      '🗡️ Arma correspondente +'+percent(collab.attack)+' dano')
    :'Arma correspondente não equipada'
  const armorLabel=collab?.armor
    ?('finalReduction' in collab?'🥋 Armadura vinculada -'+percent(collab.finalReduction)+' dano recebido':
      '🥋 Armadura correspondente -'+percent(collab.defense)+' dano recebido')
    :'Armadura correspondente não equipada'
  const gear=collab
    ?'\n🌈 Collab: '+weaponLabel+' • '+armorLabel+
      (collab.set?'\n🌈 Conjunto sagrado: +'+percent(collab.setDamage)+' dano final • +'+percent(collab.crit).replace('%',' p.p.')+' CRIT':'')
    :''
  const normalMax=Math.max(1,Number(p.vitalBaseMaxHp||p.maxHp||1))
  const normalCurrent=Math.max(0,Number(p.vitalBaseHp??p.hp)||0)
  const bonusMax=Math.max(0,Number(p.maxHp||0)-normalMax)
  const bonusCurrent=Math.max(0,Number(p.hp||0)-normalCurrent)
  const vital=bonusMax>0
    ?'\n🧬 HP normal: '+fmt(normalCurrent)+'/'+fmt(normalMax)+
      ' • Bônus temporário no PvP: +'+fmt(bonusMax)+' HP máximo (+'+fmt(bonusCurrent)+' HP atual, '+percent(p.vitalHpRate)+')'+
      '\n💚 Coração Eterno: '+(Number(p.vitalPulseRate||0)>0?'cura uma vez abaixo de 35%':'inativo')
    :''
  const shield=p.shieldName?'\n🛡️ Escudo: *'+p.shieldName+'* • -'+percent(p.shieldCritResist).replace('%',' p.p.')+' chance CRIT adversária • -'+percent(p.shieldCritGuard)+' bônus de dano CRIT':''
  return `${icon} *${name(p.name)}*${hero}${classMode}${gear}${equipment}\n❤️ HP no PvP: ${fmt(p.hp)}/${fmt(p.maxHp)} • ⚔️ ${fmt(p.atk)} • 🛡️ ${fmt(p.def)}\n🎯 ${percent(p.crit)} CRIT • 👢 ${fmt(p.spd)} VEL\n${pet}${vital}${shield}`
}
export function formatPvpBattleReport(r){
  if(!r?.ok||!r?.winner||!r?.loser)throw new Error('Resultado de PvP inválido.')
  const attacker=r.opening?.attacker||null
  const defender=r.opening?.defender||null
  const events=Array.isArray(r.log)?r.log:[]
  const roundCount=Math.max(0,Number(r.roundCount)||events.reduce((n,e)=>Math.max(n,Number(e.round)||0),0))
  const damage=new Map(),crits=new Map(),dodges=new Map(),petHeals=new Map(),classHeals=new Map()
  const petExtraDamage=new Map(),petDamageBlocked=new Map(),petCrits=new Map(),petDodges=new Map()
  const add=(map,key,value=1)=>map.set(key,(map.get(key)||0)+value)
  for(const e of events){
    if(e.petHeal){add(petHeals,e.fromJid||e.from,Number(e.heal)||0);continue}
    if(e.classHeal){add(classHeals,e.fromJid||e.from,Number(e.heal)||0);continue}
    add(damage,e.fromJid||e.from,Math.max(0,Number(e.actualDamage??e.dmg)||0))
    add(petExtraDamage,e.fromJid||e.from,Math.max(0,Number(e.petExtraDamage)||0))
    add(petDamageBlocked,e.toJid||e.to,Math.max(0,Number(e.petDamageBlocked)||0))
    if(e.petCrit)add(petCrits,e.fromJid||e.from)
    if(e.petDodge)add(petDodges,e.toJid||e.to)
    if(e.crit)add(crits,e.fromJid||e.from)
    if(e.dodged)add(dodges,e.toJid||e.to)
  }
  const lines=['⚔️ *BATALHA DO ALPHA BOT*','','📋 *CONDIÇÕES INICIAIS*',
    openingLine('🟢',attacker),'',openingLine('🔴',defender)]
  if(attacker&&defender){
    const first=attacker.spd>=defender.spd?attacker.name:defender.name
    lines.push(`⚡ Primeiro ataque: *${name(first)}*`)
  }
  lines.push('',`⚔️ *COMBATE — ${roundCount} RODADA(S)*`)
  let previousRound=null
  const visibleEvents=events.length>100?[...events.slice(0,24),{omitted:events.length-48},...events.slice(-24)]:events
  for(const e of visibleEvents){
    if(e.omitted){lines.push('',`… ${e.omitted} ações intermediárias omitidas no WhatsApp; totais completos abaixo.`);previousRound=null;continue}
    const round=Number(e.round)||1
    if(round!==previousRound){lines.push('',`🔹 *Rodada ${round}*`);previousRound=round}
    if(e.petHeal){
      lines.push(e.vitalPulse?`💚 Coração Eterno de ${name(e.from)} restaurou *+${fmt(e.heal)} HP* — ❤️ ${fmt(e.hp)}`:`💚 Pet de ${name(e.from)} curou *+${fmt(e.heal)} HP* — ❤️ ${fmt(e.hp)}`)
    }else if(e.classHeal){
      const who=[attacker,defender].find(p=>p&&(p.jid===e.fromJid||p.name===e.from))
      lines.push(`⚜️ ${name(e.from)} recuperou *+${fmt(e.heal)} HP* (${who?.heroId?'habilidade de '+heroName(who.heroId):'habilidade da classe'}) — ❤️ ${fmt(e.hp)}`)
    }else if(e.dodged){
      lines.push(`🌀 ${name(e.to)} esquivou de ${name(e.from)} — ❤️ ${fmt(e.hp)}`)
    }else{
      const prefix=e.crit?'💥 CRÍTICO! ':'⚔️ '
      lines.push(`${prefix}${name(e.from)} → ${name(e.to)}: *${fmt(e.dmg)} dano* — ❤️ ${fmt(e.hp)}`)
      if(e.heroTechnique)lines.push(`✨ Técnica: *${name(e.heroTechnique)}* — ${name(e.from)}`)
    }
    if(Number(e.fatigueDamage)>0)lines.push(`🔥 Fadiga de combate: +${fmt(e.fatigueDamage)} dano inevitável`)
    const classSkills=Array.isArray(e.classTechniques)&&e.classTechniques.length?e.classTechniques:e.classTechnique?[e.classTechnique]:[]
    if(classSkills.length){
      const effects=[]
      if(Number(e.classSkillBonusPct)>0&&!e.dodged)effects.push('+'+percent(e.classSkillBonusPct)+' de bônus da técnica')
      if(Number(e.classShieldCreated)>0)effects.push('+'+fmt(e.classShieldCreated)+' de escudo criado')
      if(e.dodged)effects.push('golpe esquivado')
      lines.push(`⚜️ ${name(e.from)}: *${classSkills.map(name).join(' / ')}*${effects.length?' • '+effects.join(' • '):''}`)
    }
    if(e.defenseTechnique)lines.push(`🛡️ ${name(e.to)} ativou *${name(e.defenseTechnique)}*${Number(e.defenseBlocked)>0?' • mitigação total no golpe: '+fmt(e.defenseBlocked)+' dano':''}${Number(e.shieldAbsorbed)>0?' • escudo absorveu '+fmt(e.shieldAbsorbed):''}`)
  }
  for(const p of [attacker,defender].filter(Boolean)){
    if(p.heroId==='pecado_ban'){
      const attacks=events.filter(e=>!e.petHeal&&!e.classHeal&&(e.fromJid||e.from)===(p.jid||p.name)).length
      if(attacks<6)lines.push(`ℹ️ Ban (${name(p.name)}): cura periódica começa no 3º ataque e pode repetir no 6º; nesta luta foram ${attacks}.`)
    }
  }
  lines.push('','📊 *RESUMO DO DUELO*')
  for(const p of [attacker,defender].filter(Boolean)){
    const key=p.jid||p.name
    const healed=(petHeals.get(key)||0)+(classHeals.get(key)||0)
    lines.push(`${name(p.name)}: 💥 ${fmt(damage.get(key)||0)} dano efetivo • 🎯 ${fmt(crits.get(key)||0)} crítico(s) • 🌀 ${fmt(dodges.get(key)||0)} esquiva(s) • 💚 +${fmt(healed)} HP curados`)
  }
  lines.push('','🐾 *RESULTADO REAL DOS PETS NO PVP*')
  for(const p of [attacker,defender].filter(Boolean)){
    const key=p.jid||p.name
    if(!p.petName){lines.push(`${name(p.name)}: sem pet principal apto.`);continue}
    lines.push(`${name(p.name)} (${name(p.petName)}): 💥 +${fmt(petExtraDamage.get(key)||0)} dano extra direto • 🛡️ ${fmt(petDamageBlocked.get(key)||0)} dano bloqueado • 🎯 ${fmt(petCrits.get(key)||0)} crítico(s) ativados pelo pet • 🌀 ${fmt(petDodges.get(key)||0)} esquiva(s) • 💚 ${fmt(petHeals.get(key)||0)} HP curados pelo pet`)
  }
  lines.push('_Dano extra direto não inclui o aumento adicional causado pelos críticos ativados pelo pet._')
  if(r.ending&&attacker&&defender){
    lines.push(`❤️ HP ao fim das trocas: ${name(attacker.name)} ${fmt(r.ending.attackerHp)} • ${name(defender.name)} ${fmt(r.ending.defenderHp)}`)
  }
  lines.push('ℹ️ Depois do duelo, o perdedor recupera 25% da vida normal. O HP zerado no golpe final é anterior à recuperação exibida no !perfil.')
  if(r.final?.noRoundLimit)lines.push('🚫 Sem poções durante o duelo • sem limite de rodadas • XP do duelo não cura ao subir de nível.')
  if(r.final&&attacker&&defender)lines.push(`❤️ HP salvo (sem bônus temporários): ${name(attacker.name)} ${fmt(r.final.attackerHp)}/${fmt(r.final.attackerMaxHp)} • ${name(defender.name)} ${fmt(r.final.defenderHp)}/${fmt(r.final.defenderMaxHp)}`)
  if(r.decidedByLimit){
    const aRate=attacker?Math.max(0,Number(r.ending?.attackerHp||0))/Math.max(1,Number(attacker.maxHp||1)):0
    const bRate=defender?Math.max(0,Number(r.ending?.defenderHp||0))/Math.max(1,Number(defender.maxHp||1)):0
    lines.push('⚖️ Limite de 20 rodadas: vencedor decidido pela porcentagem de HP restante, não pelo HP bruto.')
    if(attacker&&defender)lines.push(`❤️ Vida proporcional: ${name(attacker.name)} ${percent(aRate)} (${fmt(r.ending?.attackerHp)}/${fmt(attacker.maxHp)}) • ${name(defender.name)} ${percent(bRate)} (${fmt(r.ending?.defenderHp)}/${fmt(defender.maxHp)})`)
  }
  lines.push('',
    `🏆 *Vencedor: ${name(r.winner.name)}* — ❤️ ${fmt(r.winner.hp)} HP restante`,
    `💰 Prêmio: R$ ${fmt(r.reward)}`,
    `✨ EXP: +${fmt(r.winExp?.awardedGain??r.winXpGain??40)} vencedor / +${fmt(r.loseExp?.awardedGain??r.loseXpGain??15)} derrotado`)
  if(Number(r.winExp?.boostBonus||0)>0)lines.push(`⚡ Bônus pessoal de XP do vencedor: +${fmt(r.winExp.boostBonus)} (incluído no total)`)
  if(Number(r.loseExp?.boostBonus||0)>0)lines.push(`⚡ Bônus pessoal de XP do derrotado: +${fmt(r.loseExp.boostBonus)} (incluído no total)`)
  if(Number(r.eventMultiplier||1)>1)lines.push(`🔥 Evento de recompensa x${String(r.eventMultiplier).replace('.',',')} ativo`)
  if(Number(r.winExp?.levels||0)>0)lines.push(`⬆️ ${name(r.winner.name)} subiu ${fmt(r.winExp.levels)} nível(is)!`)
  if(Number(r.loseExp?.levels||0)>0)lines.push(`⬆️ ${name(r.loser.name)} subiu ${fmt(r.loseExp.levels)} nível(is)!`)
  return lines.join('\n')
}


// Restore the compact chronological V2 report after rejecting the two-column layout.
// Invisible separators break numeric tokens that some WhatsApp clients render as links.
export const formatPvpPlainNumber=value=>fmt(value).replace(/\d(?=[\d.])/g,'$&\u200B')
export function formatCompactPvpBattleReport(r){
  // Break automatic number detection in WhatsApp without changing visible digits.
  // Keep numeric formatting local to the V2 report and never change combat values.
  const fmt=value=>formatPvpPlainNumber(value)
  if(!r?.ok||!r.winner||!r.loser)throw new Error('Resultado de PvP inválido.')
  const a=r.opening?.attacker,b=r.opening?.defender,players=[a,b].filter(Boolean)
  const events=Array.isArray(r.log)?r.log:[]
  const rounds=Number(r.roundCount)||events.reduce((n,e)=>Math.max(n,Number(e.round)||0),0)
  const identity=(jid,label)=>players.find(p=>jid&&p.jid===jid)||players.find(p=>p.name===label)
  const key=p=>p?.jid||p?.name
  const side=(jid,label)=>{const p=identity(jid,label);return p&&p===a?'🔵':p&&p===b?'🔴':name(label)}
  const totals=new Map(players.map(p=>[key(p),{damage:0,crits:0,dodges:0,heal:0,petDamage:0,petBlock:0,petCrit:0,petDodge:0,petHeal:0}]))
  const add=(p,field,n)=>{const t=totals.get(key(p));if(t)t[field]+=Math.max(0,Number(n)||0)}
  for(const e of events){
    const from=identity(e.fromJid,e.from),to=identity(e.toJid,e.to)
    if(e.petHeal||e.classHeal){add(from,'heal',e.heal);if(e.petHeal)add(from,'petHeal',e.heal);continue}
    add(from,'damage',e.actualDamage??e.dmg);add(from,'crits',e.crit?1:0);add(to,'dodges',e.dodged?1:0)
    add(from,'petDamage',e.petExtraDamage);add(to,'petBlock',e.petDamageBlocked)
    add(from,'petCrit',e.petCrit?1:0);add(to,'petDodge',e.petDodge?1:0)
  }
  const lines=['⚔️ *DUELO ALPHA* • '+fmt(rounds)+(rounds===1?' rodada':' rodadas'),'']
  for(const p of players){
    const tag=p===a?'🔵':'🔴'
    const role=p.classApplied&&p.classId?(getPlayerClass(p.classId)?.name||p.classId)+' • D'+fmt(p.awakeningStage||0):'Sem classe'
    lines.push(tag+' *'+name(p.name)+'* | '+role,
      '❤️ '+fmt(p.hp)+'/'+fmt(p.maxHp)+' • ⚔️ '+fmt(p.atk)+' • 🛡️ '+fmt(p.def))
    const gear=[p.weaponName?'🗡️ '+p.weaponName:'',p.armorName?'🥋 '+p.armorName:'',p.shieldName?'🛡️ '+p.shieldName:'',p.petName?'🐾 '+p.petName:''].filter(Boolean)
    if(gear.length)lines.push(gear.join(' • '))
  }
  lines.push('','⚔️ *COMBATE*')
  // Short battles remain complete; lengthy ones include the opening and ending,
  // but the summary always accounts for every recorded event.
  const shown=events.length>20?[...events.slice(0,8),{omitted:events.length-16},...events.slice(-8)]:events
  let previous=null
  for(const e of shown){
    if(e.omitted){lines.push('… '+fmt(e.omitted)+' ações intermediárias');previous=null;continue}
    const round=Number(e.round)||1
    if(round!==previous){lines.push('*Rodada '+round+'*');previous=round}
    const from=side(e.fromJid,e.from),to=side(e.toJid,e.to)
    if(e.petHeal||e.classHeal)lines.push(from+' 🩹 +'+fmt(e.heal)+' HP ('+(e.vitalPulse?'Coração Eterno':e.petHeal?'pet':'classe')+') • ❤️ '+fmt(e.hp))
    else if(e.dodged)lines.push(to+' 🌀 esquivou de '+from+' • ❤️ '+fmt(e.hp))
    else {
      const hit=fmt(e.dmg),actual=fmt(e.actualDamage??e.dmg)
      lines.push(from+' '+(e.crit?'🔥':'⚔️')+' '+hit+(e.crit?' crítico':' dano')+' → '+to+' ❤️ '+fmt(e.hp)+(actual!==hit?' ('+actual+' efetivo)':''))
    }
    const skills=Array.isArray(e.classTechniques)&&e.classTechniques.length?e.classTechniques:e.classTechnique?[e.classTechnique]:[]
    const effects=[...skills,e.heroTechnique].filter(Boolean)
    if(skills.length&&Number(e.classSkillBonusPct)>0&&!e.dodged)effects.push('+'+percent(e.classSkillBonusPct)+' bônus da técnica')
    if(Number(e.classShieldCreated)>0)effects.push('escudo +'+fmt(e.classShieldCreated))
    if(effects.length)lines.push('  ✨ '+from+' '+effects.join(' • '))
    const defense=[e.defenseTechnique].filter(Boolean)
    if(e.defenseTechnique&&Number(e.defenseBlocked)>0)defense.push(fmt(e.defenseBlocked)+' bloqueado no golpe (total)')
    if(Number(e.shieldAbsorbed)>0)defense.push('escudo absorveu '+fmt(e.shieldAbsorbed))
    if(defense.length)lines.push('  🛡️ '+to+' '+defense.join(' • '))
    if(Number(e.fatigueDamage)>0)lines.push('  🔥 fadiga +'+fmt(e.fatigueDamage))
  }
  lines.push('','📊 *DESEMPENHO*')
  for(const p of players){
    const t=totals.get(key(p)),tag=p===a?'🔵':'🔴'
    const fields=[fmt(t.damage)+' dano efetivo']
    if(t.crits)fields.push('🎯 '+fmt(t.crits)+' CRIT')
    if(t.dodges)fields.push('🌀 '+fmt(t.dodges)+' esquiva')
    if(t.heal)fields.push('🩹 +'+fmt(t.heal)+' HP')
    lines.push(tag+' '+fields.join(' • '))
    const pet=[t.petDamage?'+'+fmt(t.petDamage)+' dano direto':'',t.petBlock?fmt(t.petBlock)+' bloqueado':'',t.petCrit?fmt(t.petCrit)+' crítico':'',t.petDodge?fmt(t.petDodge)+' esquiva':'',t.petHeal?'+'+fmt(t.petHeal)+' HP':''].filter(Boolean)
    if(pet.length)lines.push('🐾 '+(p.petName||'Pet')+': '+pet.join(' • '))
  }
  if(r.decidedByLimit)lines.push('⚖️ Decisão por percentual de HP restante.')
  lines.push('','🏆 *'+name(r.winner.name)+' venceu!*',
    '💰 R$ '+fmt(r.reward)+' • ✨ +'+fmt(r.winExp?.awardedGain??r.winXpGain??40)+' / +'+fmt(r.loseExp?.awardedGain??r.loseXpGain??15)+' EXP (vencedor/derrotado)')
  if(r.final&&a&&b)lines.push('❤️ *HP salvo:* 🔵 '+fmt(r.final.attackerHp)+'/'+fmt(r.final.attackerMaxHp)+' • 🔴 '+fmt(r.final.defenderHp)+'/'+fmt(r.final.defenderMaxHp))
  else lines.push('❤️ HP final: '+fmt(r.winner.hp))
  for(const [p,x] of [[r.winner,r.winExp],[r.loser,r.loseExp]])if(Number(x?.levels||0)>0)lines.push('⬆️ '+name(p.name)+' +'+fmt(x.levels)+' nível(is)')
  return lines.join('\n')
}
