// Arena Alpha V2. Virtual opponents never become users or WhatsApp sessions.
export const ARENA_DAILY_LIMIT=6
export const ARENA_COOLDOWN_SECONDS=600
export const ARENA_MIN_LEVEL=21
export const ARENA_PET_ENERGY=2
export const ARENA_GUARDIANS=Object.freeze({
 easy:Object.freeze({id:'easy',name:'Kael — O Sentinela',label:'Fácil',classId:'paladin',targetLevel:270,gearLevel:10,stars:1,awakening:1,cash:5000,xp:500,petXp:50,fragments:2,achievement:'Desafiante da Arena',stones:[],armorLevel:1,armorStars:1}),
 medium:Object.freeze({id:'medium',name:'Drazhan — O Executor',label:'Médio',classId:'samurai',targetLevel:295,gearLevel:10,stars:2,awakening:5,cash:15000,xp:1500,petXp:150,fragments:5,achievement:'Executor dos Guardiões',stones:['pedra_forca_rara_alpha','pedra_fortaleza_rara_alpha'],armorLevel:10,armorStars:1}),
 hard:Object.freeze({id:'hard',name:'Valkhor — O Implacável',label:'Hard',classId:'berserker',targetLevel:450,gearLevel:10,stars:5,awakening:5,cash:50000,xp:5000,petXp:500,fragments:15,achievement:'Conquistador da Arena Alpha',stones:['pedra_forca_lendaria_alpha','pedra_furia_lendaria_alpha','pedra_potencia_lendaria_alpha','pedra_fortaleza_lendaria_alpha','pedra_protecao_lendaria_alpha','pedra_vitalidade_lendaria_alpha','pedra_precisao_lendaria_alpha','pedra_agilidade_lendaria_alpha'],armorLevel:10,armorStars:5})
})
const TIERS=Object.freeze([
 [1,'espada_madeira','armadura_couro','bota_leve',null,'escudo_madeira','lobo'],
 [10,'espada_aco','armadura_aco','bota_vento',null,'escudo_ferro','lobo'],
 [15,'foice_carmesim','manto_fenix','bota_cacador',null,'escudo_ferro','fenix_fogo'],
 [20,'lanca_solar','couraca_vulcanica','bota_cacador',null,'escudo_ferro','lobo_abismo'],
 [25,'garras_vazio','armadura_vazio','bota_relampago',null,'escudo_runico','rinoceronte_titanico'],
 [30,'espada_eclipse','armadura_eclipse','bota_relampago',null,'escudo_runico','cerbero_carmesim'],
 [40,'excalibur','armadura_titan','bota_celestial',null,'escudo_runico','leao_solar'],
 [50,'katana_divina','armadura_divina','bota_celestial',null,'escudo_runico','dragao_corrompido'],
 [60,'lamina_caos','couraca_caos','bota_celestial',null,'escudo_runico','fenix_alpha'],
 [65,'foice_abismo','manto_abismo_eterno','bota_celestial',null,'escudo_runico','fenix_alpha'],
 [70,'exterminadora_eclipse','armadura_deus_eclipse','bota_celestial','elmo_aurora','egide_celestial','fenix_alpha']
].map(Object.freeze))
const ENDGAME=Object.freeze({
 easy:Object.freeze({weapon:'katana_divina',armor:'armadura_titan',boots:'bota_relampago',helmet:'elmo_sentinela_cerco_20261128',shield:'escudo_runico',pet:'dragao_corrompido'}),
 medium:Object.freeze({weapon:'machado_trovao_astral_20261030',armor:'couraca_eclipse_real_20261030',boots:'bota_cacador',helmet:'elmo_sentinela_cerco_20261128',shield:'escudo_runico',pet:'fenix_alpha'}),
 hard:Object.freeze({weapon:'poco_lamina_abismo_20261116',armor:'poco_armadura_eclipse_20261116',boots:'poco_botas_vazio_20261116',helmet:'poco_elmo_soberano_20261116',shield:'poco_escudo_eternidade_20261116',pet:'fenix_alpha'})
})
export function arenaGuardian(difficulty){
 const key=String(difficulty||'')
 if(!Object.hasOwn(ARENA_GUARDIANS,key))throw Error('Dificuldade inválida da Arena.')
 return ARENA_GUARDIANS[key]
}
export function arenaLoadout(level,difficulty){
 const g=arenaGuardian(difficulty)
 const playerLevel=Math.max(1,Math.floor(Number(level)||1))
 // Easy/medium support new players; the endgame ceilings never move with the challenger.
 // Hard remains a fixed future progression goal for everyone.
 const n=difficulty==='hard'||playerLevel>=200?g.targetLevel:playerLevel
 const [tier,weapon,armor,boots,helmet,shield,pet]=TIERS.findLast(x=>x[0]<=n)
 const gear=n>=200?ENDGAME[difficulty]:{weapon,armor,boots,helmet,shield,pet}
 const gearLevel=n<200?(difficulty==='easy'?1:5):g.gearLevel
 const stars=n<200?1:g.stars
 const slots=Object.fromEntries(['weapon','armor','boots','helmet','shield'].map(slot=>[slot,{level:slot==='armor'?Math.min(gearLevel,g.armorLevel):gearLevel,stars:slot==='armor'?Math.min(stars,g.armorStars):stars}]))
 return {...g,...gear,level:n,playerLevel,tier,gearLevel,stars,slots,petLevel:Math.min(100,n),classLevel:Math.min(100,n)}
}
export function arenaBaseStats(level,cls){
 const n=Math.max(1,Math.floor(Number(level)||1))-1
 return {max_hp:100+8*n+Number(cls.hp||0),atk:10+2*n+Number(cls.atk||0),def:5+n+Number(cls.def||0),spd:10+n+Number(cls.spd||0)}
}
export const arenaVirtualJid=difficulty=>'arena-npc:'+arenaGuardian(difficulty).id
export function arenaQuota(previous,day){
 const used=previous?.day===day?Math.min(ARENA_DAILY_LIMIT,Math.max(0,Math.floor(Number(previous.used)||0))):0
 return {day,used,remaining:ARENA_DAILY_LIMIT-used}
}
export function arenaReward(difficulty,won){
 const g=arenaGuardian(difficulty)
 return {cash:won?g.cash:0,xp:won?g.xp:0,petXp:won?g.petXp:0,fragments:won?g.fragments:0}
}
export function isArenaBotMention(target,identities){
 const norm=x=>String(x||'').replace(/:\d+(?=@)/,'')
 return Boolean(target)&&identities.some(id=>id&&norm(id)===norm(target))
}

// Flavor only: no combat, account, reward or quota changes.
export const ALPHA_ARENA_TAUNTS=Object.freeze([
 '👑 Meu caro, batalhar contra você não vale o meu esforço. Treine mais.',
 '😏 Coragem você tem. Poder de combate, nem tanto.',
 '⚔️ Derrote meus três guardiões primeiro. Depois conversamos.',
 '🥱 Isso é um desafio ou um pedido de ajuda?',
 '🔥 Não confunda seu nível com o meu poder.',
 '💀 Já enfrentei poções de cura mais ameaçadoras que você.',
 '👑 Você ainda não conquistou o direito de me enfrentar.',
 '😏 Meu trono não está em disputa. Comece pela Arena.',
 '⚔️ Minha espada nem saiu da bainha e você já quer desafiar o Alpha?',
 '👑 Um guerreiro digno precisa de mais que um comando no WhatsApp.',
 '🐉 Até meus guardiões estão curiosos para ver quanto tempo você aguenta.',
 '🔥 Antes de desafiar o rei, aprenda a atravessar os portões.',
 '🛡️ Kael, Drazhan e Valkhor cuidam dos aspirantes. Boa sorte.',
 '🥱 Vou continuar no trono. Avise quando terminar o treinamento.',
 '⚔️ A Arena é sua prova. Meu respeito, você terá que conquistar.'
])
export function alphaArenaTaunt(random=Math.random){
 return ALPHA_ARENA_TAUNTS[Math.floor(random()*ALPHA_ARENA_TAUNTS.length)]
}
