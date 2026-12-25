import {tempSelfAdminMode} from './temp-self-admin.js'
export const TEMP_BOSS_ID='temp_invincible_20261225'
export const TEMP_BOSS_HP=1_000_000_000
export const TEMP_BOSS_ATK=50_000
export const TEMP_BOSS_DEF=100_000
export const TEMP_BOSS_REGEN=10_000_000
export function tempBossAvailable(s,chat,now=Date.now(),env=process.env){
 return tempSelfAdminMode(env)&&s?.eventId===TEMP_BOSS_ID&&s.mode==='event'&&s.active===true&&s.originChat===chat&&String(chat||'').endsWith('@g.us')&&Number(s.maxHp)===TEMP_BOSS_HP&&Number(s.hp)>0&&now>=Number(s.startedAt)&&now<Number(s.endsAt)
}
// Defense reduces effective scored damage, then a hard 1 HP floor prevents victory even at Lv 999.
export function tempBossHit(hp,rawDamage){
 const before=Math.min(TEMP_BOSS_HP,Math.max(1,Math.floor(Number(hp)||1)))
 const raw=Math.max(0,Math.floor(Number(rawDamage)||0))
 const damage=Math.min(before-1,Math.max(raw>0?1:0,Math.floor(raw/(1+TEMP_BOSS_DEF/10_000))))
 return {damage,hp:Math.min(TEMP_BOSS_HP,Math.max(1,before-damage)+TEMP_BOSS_REGEN)}
}
export function tempBossRanking(s){
 return Object.values(s?.participants||{}).map(p=>({name:String(p.name||'Jogador').replace(/[\r\n*_~@]/g,' ').slice(0,48),damage:Math.max(0,Math.floor(Number(p.damage)||0))})).sort((a,b)=>b.damage-a.damage).slice(0,4)
}
export function tempBossNotice(){
 return '👹 *ALPHA — O INVENCÍVEL*\n\n❤️ 1.000.000.000 HP\n⚔️ 50.000 ATK • 🛡️ 100.000 DEF\n♻️ Regenera 10 milhões de HP a cada golpe.\n⏳ 24 horas de desafio. Não pode ser derrotado.\n🏆 Ranking por dano: *!bossrank*\n⚔️ Use *!boss* e escolha o alvo com *!atacar 1*.'
}
