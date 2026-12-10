import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {freeStoneSales,isSaleStone} from '../src/neon/stone-sale-v2.js'
const row=(item_id,rarity,quantity=3)=>({item_id,rarity,quantity,sellable:true,sellable_quantity:quantity,sell_unit:100})
const rows=[row('pedra_forca_alpha','common'),row('pedra_potencia_rara_alpha','rare',2),row('pedra_vitalidade_epica_alpha','epic',1),row('pedra_protecao_lendaria_alpha','legendary',5),row('pocao_grande','common'),{...row('pedra_furia_alpha','common'),sellable:false},{...row('pedra_agilidade_alpha','common'),sellable_quantity:0}]
test('venda só de pedras livres por raridade e lendárias protegidas nos atalhos',()=>{
 assert.equal(isSaleStone('pocao_grande'),false)
 assert.equal(freeStoneSales(rows,'choose').length,4)
 assert.deepEqual(freeStoneSales(rows,'low').map(r=>r.itemId),['pedra_forca_alpha','pedra_potencia_rara_alpha'])
 assert.equal(freeStoneSales(rows,'nonlegendary').length,3)
 assert.equal(freeStoneSales(rows,'legendary')[0].maxAll,5)
 assert.deepEqual(freeStoneSales(rows,'duplicates').map(r=>r.duplicates),[2,1])
 assert.equal(freeStoneSales(rows,'unknown').length,0)
})
test('limites, cópia protegida e dados inválidos',()=>{
 assert.equal(freeStoneSales([{...row('pedra_forca_alpha','common',12000)}])[0].maxAll,9999)
 assert.equal(freeStoneSales([{...row('pedra_forca_alpha','common',1),equipped:true}]).length,0)
 assert.equal(freeStoneSales([{...row('pedra_forca_alpha','common'),sellable_quantity:NaN}]).length,0)
})
test('WA e Web conectam prévia explícita ao motor de venda existente',()=>{
 const wa=readFileSync(new URL('../src/neon/index.js',import.meta.url),'utf8')
 const web=readFileSync(new URL('../web/app.js',import.meta.url),'utf8')
 assert.match(wa,/inventory_stone_sale_menu/)
 assert.match(wa,/venderpedras/)
 assert.match(wa,/freeStoneSales\(await getInventory\(sender\),mode\)/)
 assert.match(web,/data-stone-sale-submit/)
 assert.match(web,/doAction\('item\.sellBatch'/)
 assert.match(web,/ui\.data\?\.rebootV2&&isFreeStoneId/)
})

test('Web: catálogo e seleção real rejeitam quantidades antigas ou inválidas',()=>{
 const web=readFileSync(new URL('../web/app.js',import.meta.url),'utf8')
 const take=(a,b)=>web.slice(web.indexOf('function '+a+'('),web.indexOf('function '+b+'('))
 const ctx={ui:{data:{rebootV2:true,inventory:rows},relicStatus:null}}
 const result=runInNewContext(take('inventorySaleLimit','sellInventoryItem')+take('isFreeStoneId','fillStoneSale')+';({rows:freeStoneRows(),selection:stoneSaleSelection(freeStoneRows(),{"pedra_forca_alpha":2,"pedra_potencia_rara_alpha":5,"pedra_vitalidade_epica_alpha":0.5,"pedra_protecao_lendaria_alpha":1})})',ctx)
 assert.equal(result.rows.length,4)
 assert.deepEqual(Array.from(result.selection,x=>[x.itemId,x.qty]),[['pedra_forca_alpha',2],['pedra_protecao_lendaria_alpha',1]])
})
