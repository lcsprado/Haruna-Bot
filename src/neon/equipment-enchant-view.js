import {stoneRowValue} from './stone-upgrade-policy.js'
// Apresentação: os encantamentos pertencem ao modelo e continuam após forjar.
// Nunca altera atributos persistidos, pedras ou o estado de jogo.
const displayFields=new Set(['atk','def','spd','crit','atkPct','defPct','hpPct','damage','dodge'])
export function gearStatsWithEnchants(base={},rows=[],stones={}){
  const out={...base}
  for(const row of rows||[]){
    const stone=stones[row?.stone_id]
    if(!stone||!displayFields.has(stone.stat))continue
    out[stone.stat]=Number(out[stone.stat]||0)+stoneRowValue(stone.value,row)
  }
  return out
}

/**
 * Uma consulta para todos os modelos apresentados no menu.
 * Encantamentos pertencem ao (jogador, modelo), nao a cada nivel/copia.
 */
export async function equipmentEnchantmentsByItem(queryable,jid,itemIds=[]){
  const ids=[...new Set((itemIds||[]).filter(Boolean))]
  const byItem=new Map()
  if(!ids.length)return byItem
  const {rows}=await queryable.query(
    "SELECT item_id,stone_id,quantity,COALESCE(to_jsonb(e)->'upgrade_levels','[]'::jsonb) AS upgrade_levels FROM equipment_enchantments e WHERE jid=$1 AND item_id=ANY($2::text[])",
    [jid,ids]
  )
  for(const row of rows){
    if(!ids.includes(row.item_id))continue
    if(!byItem.has(row.item_id))byItem.set(row.item_id,[])
    byItem.get(row.item_id).push(row)
  }
  return byItem
}

// Deriva somente a visualização, usando as pedras individuais já consultadas
// na sessão autenticada. A base de cada cópia permanece intacta para ordenação.
export function inventoryWithCurrentGearStats(inventory=[],applied=[],stones={}){
  const byItem=new Map()
  for(const stone of applied){
    if(!stone?.itemId||!stones[stone.stoneId])continue
    if(!byItem.has(stone.itemId))byItem.set(stone.itemId,[])
    byItem.get(stone.itemId).push({stone_id:stone.stoneId,quantity:1,upgrade_levels:[stone.level]})
  }
  return inventory.map(item=>{
    if(!['weapon','armor','boots','helmet','shield'].includes(item.category)||!Array.isArray(item.upgrade_distribution))return item
    const rows=byItem.get(item.item_id)||[]
    return {...item,upgrade_distribution:item.upgrade_distribution.map(tier=>tier.stats
      ?{...tier,currentStats:gearStatsWithEnchants(tier.stats,rows,stones)}
      :tier)}
  })
}
