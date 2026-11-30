// Edição única V2 aprovada para 30/11 às 20h (Brasília).
export const ECLIPSE=Object.freeze({id:'eclipse_noturno_20261130',name:'Sentinela do Eclipse Noturno',
 start:Date.parse('2026-11-30T20:00:00-03:00'),end:Date.parse('2026-11-30T20:45:00-03:00'),durationMs:45*60*1000,
 hp:700000,atk:220,cash:40000,xp:15000,lossCash:20000,lossXp:7500,fragments:60,minDamage:30000,
 insignia:'insignia_eclipse_noturno_20261130',sovereign:'insignia_soberano_eclipse_noturno_20261130',box:'caixa_eclipse_noturno',collar:'coleira_eclipse_noturno',pickaxe:'obsidiana'})
export const ECLIPSE_PHASES=Object.freeze([
 {phase:1,name:'Despertar',atk:220},{phase:2,name:'Fúria',atk:250},{phase:3,name:'Destruição',atk:280},{phase:4,name:'Colapso',atk:320}
].map(Object.freeze))
export function eclipsePhase(hp,maxHp=ECLIPSE.hp){
 const ratio=Math.max(0,Number(hp))/Math.max(1,Number(maxHp))
 return ECLIPSE_PHASES[ratio<=.25?3:ratio<=.5?2:ratio<=.75?1:0]
}
export function eclipseScheduled(schedule=ECLIPSE){return Number.isSafeInteger(schedule.start)&&schedule.start>0&&Number.isSafeInteger(schedule.end)&&schedule.end-schedule.start===ECLIPSE.durationMs}
export function eclipseAvailable(s,now=Date.now(),schedule=ECLIPSE){return eclipseScheduled(schedule)&&s?.eventId===ECLIPSE.id&&s.mode==='event'&&s.active===true&&Number(s.hp)>0&&now>=schedule.start&&now<schedule.end}
export function eclipseRewards(participants={},defeated=false){
 const ranked=Object.entries(participants).map(([jid,p])=>({jid,name:String(p.name||'Jogador'),damage:Math.max(0,Math.floor(Number(p.damage)||0))})).filter(p=>p.damage>0).sort((a,b)=>b.damage-a.damage||a.jid.localeCompare(b.jid))
 let remaining=ECLIPSE.hp
 return ranked.map((p,i)=>{
 const damage=Math.min(remaining,p.damage);remaining-=damage
 const eligible=damage>=ECLIPSE.minDamage
 const drops=[]
 if(eligible){
 if(defeated) drops.push({id:i===0?ECLIPSE.sovereign:ECLIPSE.insignia,name:i===0?'Insígnia — Soberano do Eclipse':'Insígnia — Guardião do Eclipse',rarity:'Evento Único',quantity:1})
 if(defeated&&i<2)drops.push({id:ECLIPSE.box,name:'Caixa do Eclipse Noturno',rarity:'Evento Único',quantity:1})
 const epics=(defeated?[5,3,3,2]:[2,1,1,1])[i]||0
 if(epics)drops.push({id:'caixa_epica',name:epics+' Caixa(s) Épica(s)',rarity:'Épico',quantity:epics})
 const fragments=defeated?Math.floor(ECLIPSE.fragments*damage/ECLIPSE.hp):0
 if(fragments)drops.push({id:'fragmento_universal_raid',name:fragments+' Fragmentos Universais de Raid',rarity:'Material',quantity:fragments})
 }
 return {...p,damage,position:i+1,eligible,share:damage/ECLIPSE.hp,cash:eligible?Math.floor((defeated?ECLIPSE.cash:ECLIPSE.lossCash)*damage/ECLIPSE.hp):0,exp:eligible?Math.floor((defeated?ECLIPSE.xp:ECLIPSE.lossXp)*damage/ECLIPSE.hp):0,drops}
 }).filter(p=>p.damage>0)
}
export function eclipseScheduleLabel(schedule=ECLIPSE){
 if(!eclipseScheduled(schedule))return 'Horário a definir'
 const fmt=t=>new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}).format(t)
 return fmt(schedule.start)+' → '+fmt(schedule.end)+' (Brasília)'
}
export const ECLIPSE_NOTICE='🌑 *SENTINELA DO ECLIPSE NOTURNO*\n\n📅 '+eclipseScheduleLabel()+'\n❤️ 700.000 HP global • ⚔️ ATK 220/250/280/320 (fases 100/75/50/25%)\n🌐 Mesmo Boss e ranking em todos os grupos.\n🎯 Mínimo 30.000 dano individual.\n\n🏆 *SE VENCER:*\n🥇 Soberano + Caixa do Eclipse + 5 épicas\n🥈 Guardião + Caixa do Eclipse + 3 épicas\n🥉 Guardião + 3 épicas\n4º Guardião + 2 épicas\n💰 Até R$ 40.000 + 15.000 EXP + 60 fragmentos universais por dano real.\n\n💀 *SE RESISTIR:*\n🥇 2 épicas; 2º ao 4º: 1 épica cada.\n💰 Até R$ 20.000 + 7.500 EXP por HP removido; sem insígnias, caixa exclusiva ou fragmentos.\n\n🏅 Guardião +1% ATK, DEF, HP e +1 p.p. CRIT. Soberano +2% e +2 p.p. CRIT. Apenas Boss/Raid, uma equipada.\n🎁 Caixa: 50% Coleira do Eclipse (-14% dano ao pet) ou 50% Picareta de Obsidiana (13% pedra/5min, 15 usos). Se já possui Obsidiana, recebe a coleira. Abra com *!caixaeclipse*.\n⚔️ Use *!boss* e *!atacar* no início do evento.'
export function eclipseStats(stats,relic){
 const pct=Math.max(0,Number(relic?.eclipseStatRate||0))
 if(!pct)return stats
 const maxHp=Math.max(1,Math.round(stats.maxHp*(1+pct)))
 return {...stats,atk:Math.round(stats.atk*(1+pct)),def:Math.round(stats.def*(1+pct)),maxHp,hp:Math.min(maxHp,Math.round(stats.hp*maxHp/Math.max(1,stats.maxHp)))}
}
