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


// V2 WhatsApp scoreboard. Fixed attacker/defender columns, independent of initiative.
// No combat math: all values come from the actual event log.
export function formatCompactPvpBattleReport(r){
  if(!r?.ok||!r.winner||!r.loser)throw new Error('Resultado de PvP inválido.')
  const a=r.opening?.attacker,b=r.opening?.defender
  if(!a||!b)return formatPvpBattleReport(r)
  const players=[a,b],events=Array.isArray(r.log)?r.log:[]
  const rounds=Number(r.roundCount)||events.reduce((n,e)=>Math.max(n,Number(e.round)||0),0)
  const identity=(jid,label)=>jid?players.find(p=>p.jid===jid):players.filter(p=>p.name===label).length===1?players.find(p=>p.name===label):undefined
  const index=p=>players.indexOf(p)
  const short=p=>(String(p.name||'').match(/[\p{L}\p{N}]+/u)?.[0]||'').toLocaleUpperCase('pt-BR').slice(0,10)
  let labels=players.map(short)
  if(!labels[0]||!labels[1]||labels[0]===labels[1])labels=['JOGADOR A','JOGADOR B']
  const role=p=>p.classApplied&&p.classId?(getPlayerClass(p.classId)?.name||p.classId)+' D'+fmt(p.awakeningStage||0):'Sem classe'
  const cell=x=>String(x).padStart(11)
  const row=(label,l,h)=>label.padEnd(5)+cell(l)+' '+cell(h)
  const header=()=>row('',...labels)
  const mono=rows=>'\x60\x60\x60\n'+rows.join('\n')+'\n\x60\x60\x60'
  const lines=['⚔️ *DUELO ALPHA* • '+fmt(rounds)+(rounds===1?' rodada':' rodadas'),'',
    '*'+name(a.name)+'* × *'+name(b.name)+'*',role(a)+' × '+role(b),
    mono([header(),row('HP',fmt(a.hp),fmt(b.hp)),row('MAX',fmt(a.maxHp),fmt(b.maxHp)),row('ATK',fmt(a.atk),fmt(b.atk)),row('DEF',fmt(a.def),fmt(b.def))])]
  for(const [i,p] of players.entries()){
    const gear=[p.weaponName?'🗡️ '+p.weaponName:'',p.armorName?'🥋 '+p.armorName:'',p.shieldName?'🛡️ '+p.shieldName:'',p.petName?'🐾 '+p.petName:''].filter(Boolean)
    if(gear.length)lines.push('*'+labels[i]+':* '+gear.join(' • '))
  }
  const totals=players.map(()=>({damage:0,crits:0,dodges:0,heal:0,petDamage:0,petBlock:0,petCrit:0,petDodge:0,petHeal:0}))
  const hp=players.map(p=>Math.max(0,Number(p.hp)||0))
  const add=(i,field,n)=>{if(i>=0)totals[i][field]+=Math.max(0,Number(n)||0)}
  const groups=new Map()
  for(const e of events){
    const round=Number(e.round)||1
    if(!groups.has(round))groups.set(round,[])
    groups.get(round).push(e)
  }
  const entries=[...groups.entries()]
  // Keep whole rounds, not arbitrary actions, and process hidden rounds to preserve HP/totals.
  const truncate=events.length>20&&entries.length>8
  let omitted=0
  for(const [position,[round,actions]] of entries.entries()){
    const before=hp.slice(),hits=[null,null],notes=[]
    for(const e of actions){
      const from=index(identity(e.fromJid,e.from)),to=index(identity(e.toJid,e.to))
      const who=from>=0?labels[from]:name(e.from),target=to>=0?labels[to]:name(e.to)
      if(e.petHeal||e.classHeal){
        add(from,'heal',e.heal);if(e.petHeal)add(from,'petHeal',e.heal)
        if(from>=0&&Number.isFinite(Number(e.hp)))hp[from]=Math.max(0,Number(e.hp))
        notes.push((e.petHeal?'🐾 ':'✨ ')+who+' — '+(e.vitalPulse?'Coração Eterno':e.petHeal?'Cura do pet':'Cura da classe')+' +'+fmt(e.heal)+' HP')
        continue
      }
      if(to>=0&&Number.isFinite(Number(e.hp)))hp[to]=Math.max(0,Number(e.hp))
      if(from>=0)hits[from]=(hits[from]??0)+Math.max(0,Number(e.dmg)||0)
      add(from,'damage',e.actualDamage??e.dmg);add(from,'crits',e.crit?1:0);add(to,'dodges',e.dodged?1:0)
      add(from,'petDamage',e.petExtraDamage);add(to,'petBlock',e.petDamageBlocked)
      add(from,'petCrit',e.petCrit?1:0);add(to,'petDodge',e.petDodge?1:0)
      if(e.crit)notes.push('🔥 '+who+' — Crítico ('+fmt(e.dmg)+' dano total)')
      if(e.dodged)notes.push('🌀 '+target+' — Esquiva')
      if(Number(e.actualDamage??e.dmg)!==Number(e.dmg))notes.push('⚔️ '+who+' — '+fmt(e.actualDamage??e.dmg)+' efetivo')
      const skills=Array.isArray(e.classTechniques)&&e.classTechniques.length?e.classTechniques:e.classTechnique?[e.classTechnique]:[]
      for(const skill of [...skills,e.heroTechnique].filter(Boolean))notes.push('✨ '+who+' — '+name(skill))
      if(e.defenseTechnique)notes.push('🛡️ '+target+' — '+name(e.defenseTechnique))
      if(Number(e.classShieldCreated)>0)notes.push('🛡️ '+who+' — Escudo +'+fmt(e.classShieldCreated))
      if(Number(e.shieldAbsorbed)>0)notes.push('🛡️ '+target+' — Absorveu '+fmt(e.shieldAbsorbed))
      if(Number(e.fatigueDamage)>0)notes.push('🔥 '+who+' — Fadiga +'+fmt(e.fatigueDamage))
    }
    if(truncate&&position>=4&&position<entries.length-4){omitted++;continue}
    if(omitted){lines.push('','… '+fmt(omitted)+' rodadas intermediárias (totais completos)');omitted=0}
    lines.push('','⚔️ *RODADA '+String(round).padStart(2,'0')+'*',
      mono([header(),row('HP',...before.map(fmt)),row('DANO',...hits.map(v=>v===null?'—':fmt(v))),row('HP',...hp.map(fmt))]),...notes)
  }
  lines.push('','📊 *DANO EFETIVO*')
  for(const [i,p] of players.entries()){
    const t=totals[i],fields=[fmt(t.damage)+' dano efetivo']
    if(t.crits)fields.push('🔥 '+fmt(t.crits)+' crítico(s)')
    if(t.dodges)fields.push('🌀 '+fmt(t.dodges)+' esquiva')
    if(t.heal)fields.push('💚 +'+fmt(t.heal)+' HP')
    lines.push(labels[i]+': '+fields.join(' • '))
    const pet=[t.petDamage?'+'+fmt(t.petDamage)+' dano direto':'',t.petBlock?fmt(t.petBlock)+' bloqueado':'',t.petCrit?fmt(t.petCrit)+' crítico':'',t.petDodge?fmt(t.petDodge)+' esquiva':'',t.petHeal?'+'+fmt(t.petHeal)+' HP':''].filter(Boolean)
    if(pet.length)lines.push('🐾 '+(p.petName||'Pet')+' ('+labels[i]+'): '+pet.join(' • '))
  }
  if(r.decidedByLimit)lines.push('⚖️ Decisão por percentual de HP restante.')
  lines.push('','🏆 *'+name(r.winner.name)+' venceu!*',
    '💰 R$ '+fmt(r.reward)+' • ✨ +'+fmt(r.winExp?.awardedGain??r.winXpGain??40)+' / +'+fmt(r.loseExp?.awardedGain??r.loseXpGain??15)+' EXP (vencedor/derrotado)')
  if(r.final)lines.push('❤️ *HP após o duelo:* '+labels[0]+' '+fmt(r.final.attackerHp)+'/'+fmt(r.final.attackerMaxHp)+' • '+labels[1]+' '+fmt(r.final.defenderHp)+'/'+fmt(r.final.defenderMaxHp))
  else lines.push('❤️ HP final: '+fmt(r.winner.hp))
  for(const [p,x] of [[r.winner,r.winExp],[r.loser,r.loseExp]])if(Number(x?.levels||0)>0)lines.push('⬆️ '+name(p.name)+' +'+fmt(x.levels)+' nível(is)')
  return lines.join('\n')
}
