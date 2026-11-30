// Edição única V2, sem ressuscitar eventos antigos.
export const ECLIPSE=Object.freeze({id:'eclipse_noturno_20261130',name:'Sentinela do Eclipse Noturno',
 start:Date.parse('2026-11-30T03:33:00-03:00'),end:Date.parse('2026-11-30T04:18:00-03:00'),
 hp:1000000,atk:220,cash:40000,xp:15000,fragments:100,minDamage:20000,
 insignia:'insignia_eclipse_noturno_20261130',box:'caixa_eclipse_noturno',collar:'coleira_eclipse_noturno',pickaxe:'obsidiana'})
export function eclipseAvailable(s,now=Date.now()){return s?.eventId===ECLIPSE.id&&s.mode==='event'&&s.active===true&&Number(s.hp)>0&&now>=ECLIPSE.start&&now<ECLIPSE.end}
export function eclipseRewards(participants={},defeated=false){
 const ranked=Object.entries(participants).map(([jid,p])=>({jid,name:String(p.name||'Jogador'),damage:Math.max(0,Math.floor(Number(p.damage)||0))})).filter(p=>p.damage>0).sort((a,b)=>b.damage-a.damage||a.jid.localeCompare(b.jid))
 let remaining=ECLIPSE.hp
 return ranked.map((p,i)=>{
 const damage=Math.min(remaining,p.damage);remaining-=damage
 const eligible=damage>=ECLIPSE.minDamage||(!defeated&&i<2&&damage>0)
 const drops=[]
 if(eligible){
 if(i===0)drops.push({id:ECLIPSE.insignia,name:'Insígnia do Eclipse Noturno',rarity:'Evento Único',quantity:1})
 if(defeated&&i<2)drops.push({id:ECLIPSE.box,name:'Caixa do Eclipse Noturno',rarity:'Evento Único',quantity:1})
 if((defeated&&i===2)||(!defeated&&i<2))drops.push({id:'caixa_epica',name:defeated?'Caixa Épica':'5 Caixas Épicas',rarity:'Épico',quantity:defeated?1:5})
 const fragments=defeated?Math.floor(ECLIPSE.fragments*damage/ECLIPSE.hp):0
 if(fragments)drops.push({id:'fragmento_universal_raid',name:fragments+' Fragmentos Universais de Raid',rarity:'Material',quantity:fragments})
 }
 return {...p,damage,position:i+1,eligible,share:damage/ECLIPSE.hp,cash:eligible?Math.floor(ECLIPSE.cash*damage/ECLIPSE.hp):0,exp:eligible?Math.floor(ECLIPSE.xp*damage/ECLIPSE.hp):0,drops}
 }).filter(p=>p.damage>0)
}
export const ECLIPSE_NOTICE='🌑 *SENTINELA DO ECLIPSE NOTURNO*\n\n📅 30/11 • *03h33 às 04h18* (Brasília)\n❤️ 1.000.000 HP global • ⚔️ ATK 220\n🌐 Mesmo Boss e ranking em todos os grupos.\n💰 Até R$ 40.000 + 15.000 EXP por dano efetivo.\n\n🏆 *SE VENCER:*\n🥇 Insígnia exclusiva + Caixa do Eclipse\n🥈 Caixa do Eclipse\n🥉 1 Caixa Épica\n🧩 Até 100 fragmentos universais por dano; mínimo 20.000 dano para prêmios.\n\n💀 *SE RESISTIR:*\n🥇 Insígnia + 5 Caixas Épicas\n🥈 5 Caixas Épicas\n💰 Dinheiro e EXP por dano real; top 2 com qualquer dano positivo.\n\n🏅 Insígnia: +1% ATK, DEF e HP; +1 p.p. CRIT (Boss/Raid, uma equipada).\n🎁 Caixa: 50% Coleira do Eclipse (-14% dano ao pet) ou 50% Picareta de Obsidiana (13% pedra/5min, 15 usos). Se já possui Obsidiana, recebe a coleira. Abra com *!caixaeclipse*.\n⚔️ Use *!boss* e *!atacar* a partir das 03h33. Prepare poções!'
export function eclipseStats(stats,relic){
 const pct=Math.max(0,Number(relic?.eclipseStatRate||0))
 if(!pct)return stats
 const maxHp=Math.max(1,Math.round(stats.maxHp*(1+pct)))
 return {...stats,atk:Math.round(stats.atk*(1+pct)),def:Math.round(stats.def*(1+pct)),maxHp,hp:Math.min(maxHp,Math.round(stats.hp*maxHp/Math.max(1,stats.maxHp)))}
}
