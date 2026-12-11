import {classesOnlyRebootEnabled} from './reboot-classes-policy.js'
import {brazilProgressionDay} from './reboot-combat-progression.js'

// Caller holds both users' row locks in canonical order, in the battle transaction.
export function pvpLevelGapTier(attackerLevel,defenderLevel){
 const gap=Number(attackerLevel)-Number(defenderLevel)
 return gap>50?'blocked':gap>30?'daily':'normal'
}
export function pvpPairVictoryKey(attackerJid,defenderJid){
 return 'v2_pvp_pair_win:'+JSON.stringify([attackerJid,defenderJid])
}
export async function checkV2PvpPair(client,attacker,defender,{enabled=classesOnlyRebootEnabled(),now=new Date()}={}){
 if(!enabled)return null
 const tier=pvpLevelGapTier(attacker.level,defender.level)
 if(tier==='blocked')throw new Error('🛡️ PROTEÇÃO DE COMBATE\n\nEste jogador está protegido devido à diferença de nível.\n⚔️ Procure um adversário compatível com seu nível.')
 const day=brazilProgressionDay(now),key=pvpPairVictoryKey(attacker.jid,defender.jid)
 if(tier==='daily'){
  const old=(await client.query('SELECT value FROM trevo_settings WHERE key=$1 FOR UPDATE',[key])).rows[0]?.value
  if(old?.day===day)throw new Error('🛡️ PROTEÇÃO DE COMBATE\n\nVocê já venceu este adversário hoje. Com essa diferença de nível, o próximo desafio é liberado amanhã.')
 }
 return {key,day}
}
export async function recordV2PvpPairVictory(client,receipt,attackerJid,winnerJid){
 if(!receipt||attackerJid!==winnerJid)return
 await client.query(
  "INSERT INTO trevo_settings(key,value,updated_at) VALUES($1,$2::jsonb,EXTRACT(EPOCH FROM NOW())::BIGINT) ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value,updated_at=EXCLUDED.updated_at",
  [receipt.key,JSON.stringify({day:receipt.day})]
 )
}
