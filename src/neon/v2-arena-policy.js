// Arena Alpha V2. Virtual opponents never become users or WhatsApp sessions.
export const ARENA_DAILY_LIMIT=5
export const ARENA_COOLDOWN_SECONDS=600
export const ARENA_MIN_LEVEL=21
export const ARENA_PET_ENERGY=2
export const ARENA_GUARDIANS=Object.freeze({
 easy:Object.freeze({id:'easy',name:'Kael — O Sentinela',label:'Fácil',classId:'paladin',gearLevel:1,stars:1,awakening:1,cash:0,xp:0,stones:[]}),
 medium:Object.freeze({id:'medium',name:'Drazhan — O Executor',label:'Médio',classId:'samurai',gearLevel:5,stars:3,awakening:3,cash:2500,xp:150,stones:['pedra_forca_rara_alpha','pedra_fortaleza_rara_alpha']}),
 hard:Object.freeze({id:'hard',name:'Valkhor — O Implacável',label:'Hard',classId:'berserker',gearLevel:10,stars:5,awakening:5,cash:7500,xp:450,stones:['pedra_potencia_lendaria_alpha','pedra_protecao_lendaria_alpha','pedra_vitalidade_lendaria_alpha']})
})
// Actual raid unlock tiers. Same armor for the three opponents at a given level;
// only the genuine upgrade/forge system changes its stats.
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
export function arenaGuardian(difficulty){
 const key=String(difficulty||'')
 if(!Object.hasOwn(ARENA_GUARDIANS,key))throw Error('Dificuldade inválida da Arena.')
 return ARENA_GUARDIANS[key]
}
export function arenaLoadout(level,difficulty){
 const g=arenaGuardian(difficulty)
 const n=Math.max(1,Math.floor(Number(level)||1))
 const [tier,weapon,armor,boots,helmet,shield,pet]=TIERS.findLast(x=>x[0]<=n)
 return {...g,level:n,tier,weapon,armor,boots,helmet,shield,pet,petLevel:Math.min(100,n)}
}
export const arenaVirtualJid=difficulty=>'arena-npc:'+arenaGuardian(difficulty).id
export function arenaQuota(previous,day){
 const used=previous?.day===day?Math.min(ARENA_DAILY_LIMIT,Math.max(0,Math.floor(Number(previous.used)||0))):0
 return {day,used,remaining:ARENA_DAILY_LIMIT-used}
}
export function arenaReward(difficulty,won){
 const g=arenaGuardian(difficulty)
 return {cash:won?g.cash:0,xp:won?g.xp:0}
}
export function isArenaBotMention(target,identities){
 const norm=x=>String(x||'').replace(/:\d+(?=@)/,'')
 return Boolean(target)&&identities.some(id=>id&&norm(id)===norm(target))
}
