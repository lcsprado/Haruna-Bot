import {db,ensureUser} from './db.js'
import {weeklyInsigniaFromId} from './weekly-boss-insignias.js'
import {HALLOWEEN_INSIGNIA_ID} from './halloween-altar.js'
import {classesOnlyRebootEnabled,isRebootCollabItemId,assertRebootItemAllowed} from './reboot-classes-policy.js'
const RELICS={
  insignia_soberano_eclipse_noturno_20261130:{name:'Insígnia — Soberano do Eclipse',effect:'+2% ATK, DEF, HP e +2 p.p. CRIT em Boss/Raid (sem PvP)',eclipseStatRate:.02,bossCrit:.02,raidCrit:.02},
  insignia_eclipse_noturno_20261130:{name:'Insígnia — Guardião do Eclipse',effect:'+1% ATK, DEF, HP e +1 p.p. CRIT em Boss/Raid (sem PvP)',eclipseStatRate:.01,bossCrit:.01,raidCrit:.01},
  reliquia_mercado_negro_20261105:{name:'🗝️ Insígnia do Mercado Negro',effect:'🗝️ +6% dano e +2,5 p.p. CRIT Boss/Raid; -1,5% dano recebido em Raid (sem PvP; não acumula com outra insígnia)',boss:0.06,raidAttack:0.06,bossCrit:0.025,raidCrit:0.025,raid:0.015},
  insignia_primeiros_conquistadores_20261102:{name:'👑 Insígnia dos Primeiros Conquistadores',effect:'👑 +7% dano e +3 p.p. CRIT Boss/Raid; -2% dano recebido em Raid (sem PvP)',boss:0.07,raidAttack:0.07,bossCrit:0.03,raidCrit:0.03,raid:0.02},
  [HALLOWEEN_INSIGNIA_ID]:{name:'💀 Insígnia da Noite Eterna',effect:'🎃 +6% dano e +2 p.p. CRIT Boss/Raid (sem PvP)',boss:0.06,raidAttack:0.06,bossCrit:0.02,raidCrit:0.02},
  insignia_ultima_vigilia_20261031:{name:'🏅 Insígnia da Última Vigília',effect:'🌑 +2,5% dano e -1,5% dano recebido em Boss/Raid (sem PvP)',boss:0.025,raidAttack:0.025,bossDefense:0.015,raid:0.015},
  insignia_cacador_mimics_20261024:{name:'👹 Insígnia Caçador Lendário',effect:'👹 +2% dano contra Bosses e Raids (sem PvP)',boss:0.02,raidAttack:0.02},
  insignia_senhor_baus_mimics_20261024:{name:'🥉 Insígnia Senhor dos Baús',effect:'🥉 +3% dano contra Bosses e Raids (sem PvP)',boss:0.03,raidAttack:0.03},
  insignia_mestre_mimics_20261024:{name:'🥈 Insígnia Mestre dos Mimics',effect:'🥈 +4% dano Boss/Raid e +1 p.p. CRIT Boss (sem PvP)',boss:0.04,raidAttack:0.04,bossCrit:0.01},
  insignia_rei_mimics_20261024:{name:'👑 Insígnia Rei dos Mimics',effect:'👑 +5% dano Boss/Raid e +2 p.p. CRIT Boss (sem PvP)',boss:0.05,raidAttack:0.05,bossCrit:0.02},

  insignia_nem_cirurgia_derrubou_lenda:{name:'Insígnia Nem a Cirurgia Derrubou a Lenda',effect:'🦶 +1% dano contra Bosses e Raids (sem PvP)',boss:0.01,raidAttack:0.01},
  insignia_matador_titas:{name:'Insígnia Matador de Titãs',effect:'⚔️ +1% dano Boss/Raid (sem PvP)',boss:0.01,raidAttack:0.01},
  insignia_eco_ancestral:{name:'Insígnia do Eco Ancestral',effect:'🪨 +1% dano contra Bosses e Raids (sem PvP)',boss:0.01,raidAttack:0.01},
  insignia_tita_ancestral:{name:'Insígnia do Titã Ancestral',effect:'🗿 +3% dano e +1pp crítico contra Bosses e Raids (sem PvP)',boss:0.03,raidAttack:0.03,bossCrit:0.01,raidCrit:0.01},
  insignia_eclipse:{name:'Insígnia do Eclipse',effect:'🌘 +2% dano contra Bosses (sem PvP)',boss:0.02},
  insignia_sete_pecados:{name:'Insígnia dos Sete Pecados',effect:'🌑 +2% dano e +1pp crítico contra Bosses e Raids (sem PvP)',boss:0.02,raidAttack:0.02,bossCrit:0.01,raidCrit:0.01},
  insignia_guardiao_ruptura:{name:'Insígnia Guardião da Ruptura',effect:'🌌 -1% dano recebido em Raids (sem PvP)',raid:0.01},
  marca_insone:{name:'Marca do Insone',effect:'🌙 +2% EXP de pet em atividades e combates (sem PvP)',petXp:0.02}
}
export async function initRelics(){
  await db.query(`CREATE TABLE IF NOT EXISTS player_active_relics(
    jid TEXT PRIMARY KEY REFERENCES users(jid) ON DELETE CASCADE,
    item_id TEXT NOT NULL,
    updated_at BIGINT NOT NULL DEFAULT EXTRACT(EPOCH FROM NOW())::BIGINT
  )`)
  // Mantém o catálogo persistido em sincronia com o efeito real da relíquia.
  // Não altera inventários, titularidade nem a insígnia ativa dos jogadores.
  await db.query(
    'UPDATE items SET description=$1, name=$3, stackable=FALSE WHERE id=$2',
    ['+6% dano Boss/Raid; +2,5 p.p. de crítico Boss/Raid; -1,5% de dano recebido em Raid. Equipe em !reliquias. Não acumula com outra insígnia; sem PvP.',
      'reliquia_mercado_negro_20261105', 'Insígnia do Mercado Negro']
  )
}
export async function activeRelic(queryable,jid){
  const r=await queryable.query('SELECT item_id FROM player_active_relics WHERE jid=$1',[jid])
  const id=r.rows[0]?.item_id
  if(classesOnlyRebootEnabled()&&isRebootCollabItemId(id))return null
  const relic=RELICS[id]||weeklyInsigniaFromId(id)
  return relic?{id,...relic}:null
}
export async function relicStatus(jid){
  await ensureUser(jid)
  const [owned,active]=await Promise.all([
    db.query("SELECT item_id,quantity FROM inventories WHERE jid=$1 AND quantity>0 AND (item_id=ANY($2::text[]) OR item_id LIKE 'insignia_semanal_%')",[jid,Object.keys(RELICS)]),
    activeRelic(db,jid)
  ])
  return {active,items:owned.rows.filter(r=>!classesOnlyRebootEnabled()||!isRebootCollabItemId(r.item_id)).map(r=>({id:r.item_id,...(RELICS[r.item_id]||weeklyInsigniaFromId(r.item_id)),qty:Number(r.quantity)})).filter(r=>r.name)}
}
export async function selectRelic(jid,itemId){
  assertRebootItemAllowed(itemId)
  await ensureUser(jid)
  if(itemId==='nenhuma'||itemId==='0'){
    await db.query('DELETE FROM player_active_relics WHERE jid=$1',[jid])
    return null
  }
  const relic=RELICS[itemId]||weeklyInsigniaFromId(itemId)
  if(!relic)throw Error('Insígnia inválida. Use !reliquias.')
  const c=await db.connect()
  try{
    await c.query('BEGIN')
    const owned=(await c.query('SELECT quantity FROM inventories WHERE jid=$1 AND item_id=$2 FOR UPDATE',[jid,itemId])).rows[0]
    if(Number(owned?.quantity||0)<1)throw Error('Você não possui essa insígnia.')
    await c.query(`INSERT INTO player_active_relics(jid,item_id) VALUES($1,$2)
      ON CONFLICT(jid) DO UPDATE SET item_id=EXCLUDED.item_id,updated_at=EXTRACT(EPOCH FROM NOW())::BIGINT`,[jid,itemId])
    await c.query('COMMIT')
    return {id:itemId,...relic}
  }catch(e){await c.query('ROLLBACK');throw e}finally{c.release()}
}
export const relicCatalog=RELICS
