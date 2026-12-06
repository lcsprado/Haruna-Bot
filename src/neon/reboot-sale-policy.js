// Alpha Bot 2.0 — limita ganho de dinheiro ao vender drops e abrir caixas.
// Só V2: o sistema anterior preserva preços e quantidade de operações.
import {classesOnlyRebootEnabled} from './reboot-classes-policy.js';
import {RAID_WEAPON_BUILD_TIERS} from './v2-raid-weapon-builds.js';
export const V2_DROP_RESALE=Object.freeze({
 legendary:8_000,epic:2_000,rare:800,uncommon:250,common:100
});
export const V2_BOX_CASH=Object.freeze({
 caixa_sorte:Object.freeze([100,400]),
 caixa_rara:Object.freeze([400,1_200]),
 caixa_epica:Object.freeze([800,2_000])
});
// Valores de revenda aprovados para armas da V2, iguais por nível de Raid.
export const V2_RAID_WEAPON_RESALE=Object.freeze({
 15:14_400,20:17_000,25:23_000,30:26_400,40:35_000,
 50:45_000,60:55_000,65:65_000,70:75_000
});
const RAID_WEAPON_RESALE_BY_ID=new Map(RAID_WEAPON_BUILD_TIERS.flatMap(tier=>
 [...Object.values(tier.existing),...tier.weapons.map(w=>w.id)]
  .map(id=>[id,{value:V2_RAID_WEAPON_RESALE[tier.level],rarity:tier.level<40?'epic':'legendary'}])
));
const SUPERIOR_BOX_WEAPON_IDS=new Set([
 'espada_juizo_celestial_20261030','lanca_arauto_eclipse_20261030','machado_trovao_astral_20261030'
]);
export const V2_SUPERIOR_BOX_WEAPON_RESALE=90_000;
// Materiais de Raid nunca são equipamentos lendários: manter a revenda original.
const RAID_MATERIALS=new Set(['nucleo_pedra','escama_vulcanica','olho_abissal','nucleo_titan','essencia_rei_abissal','fragmento_celestial','nucleo_alpha_corrompido','fragmento_caos','coroa_abissal','essencia_eclipse']);
export function rebootResaleUnit(item,{enabled=classesOnlyRebootEnabled()}={}){
 if(!enabled)return null;
 if(item?.sellable===false)return 0;
 if(RAID_MATERIALS.has(String(item?.id||item?.item_id||'')))return 100;
 const price=Number(item?.price);
 if(!Number.isSafeInteger(price)||price<0)throw new RangeError('Preço inválido');
 const id=String(item?.id||item?.item_id||'');
 const rarity=String(item?.rarity||'common').toLowerCase();
 if(item?.category==='weapon'){
  const raid=RAID_WEAPON_RESALE_BY_ID.get(id);
  if(raid?.rarity===rarity)return raid.value;
  if(rarity==='legendary'&&SUPERIOR_BOX_WEAPON_IDS.has(id))return V2_SUPERIOR_BOX_WEAPON_RESALE;
 }
 if(price>0)return Math.max(1,Math.floor(price*.5));
 return V2_DROP_RESALE[String(item?.rarity||'common').toLowerCase()]??100;
}
export function rebootBoxCashRange(boxId,original,{enabled=classesOnlyRebootEnabled()}={}){
 if(!Array.isArray(original)||original.length!==2||
    !original.every(Number.isSafeInteger)||original[0]<0||original[1]<original[0])
   throw new RangeError('Faixa de caixa inválida');
 return enabled?(V2_BOX_CASH[boxId]||[0,0]):original;
}
export function rebootBoxBatchLimit({enabled=classesOnlyRebootEnabled()}={}){
 return enabled?25:5000;
}
