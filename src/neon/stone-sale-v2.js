import {STONES} from './enchantment-stones-catalog.js'
export const isSaleStone=id=>Object.hasOwn(STONES,String(id||''))
export function freeStoneSales(items,mode='choose'){
 const rarities={common:['common'],rare:['rare'],epic:['epic'],legendary:['legendary'],low:['common','rare'],nonlegendary:['common','rare','epic'],duplicates:['common','rare','epic'],choose:['common','rare','epic','legendary']}[mode]
 if(!rarities)return []
 return (items||[]).filter(i=>isSaleStone(i.item_id)&&i.sellable!==false&&rarities.includes(STONES[i.item_id].rarity)).map(i=>{
  const quantity=Number(i.quantity),limit=Number(i.sellable_quantity)
  const maxAll=Number.isSafeInteger(quantity)&&Number.isSafeInteger(limit)?Math.min(9999,Math.max(0,quantity-(i.equipped?1:0)),Math.max(0,limit)):0
  const duplicates=Math.min(maxAll,Math.max(0,quantity-1))
  return {...i,rarity:STONES[i.item_id].rarity,quantity,sellable_quantity:maxAll,maxAll,duplicates,regularSellable:maxAll,itemId:i.item_id,unit:Number(i.sell_unit||0)}
 }).filter(i=>i.maxAll>0&&(mode!=='duplicates'||i.duplicates>0))
}
