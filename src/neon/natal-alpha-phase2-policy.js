// Segunda loja Natal Alpha 2026. A Lâmina e suas quatro forjas são compras sazonais separadas.
import {NATAL_NOEL_REINDEER} from './natal-noel-reindeer-v2.js'
import {NATAL_NOEL_BLADE} from './natal-noel-blade-v2.js'

export const NATAL_PHASE2_START=Date.parse('2026-12-25T00:00:00-03:00')
export const NATAL_PHASE2_END=Date.parse('2027-01-01T00:00:00-03:00')

const entries=[
 {id:'phase2_consumables',name:'Kit de consumíveis',price:10,limit:3,kind:'kit',detail:'5 Poções Grandes, 2 Elixires Supremos e 3 Poções Full de Pet',grants:Object.freeze([{itemId:'pocao_g',quantity:5},{itemId:'elixir_supremo',quantity:2},{itemId:'pocao_pet_full',quantity:3}].map(Object.freeze))},
 {id:'phase2_box',name:'Caixa especial',price:75,limit:3,kind:'box',detail:'1 Caixa Lendária',grants:Object.freeze([Object.freeze({itemId:'caixa_lendaria',quantity:1})])},
 {id:'phase2_fragments',name:'Pacote de fragmentos',price:50,limit:2,kind:'fragments',detail:'25 Fragmentos Universais de Raid (altares de pets)',grants:Object.freeze([Object.freeze({itemId:'fragmento_universal_raid',quantity:25})])},
 {id:'phase2_stone',name:'Pedra lendária',price:80,limit:2,kind:'stone',detail:'1 pedra lendária aleatória entre 8 famílias'},
 {id:'phase2_hourglass',name:'Ampulheta',price:100,limit:1,kind:'hourglass',detail:'Suprema de Natal: 60 min, 2× XP, Pet e Sorte',holdingId:'supreme'},
 {id:'phase2_noel_blade',name:'Lâmina de Noel',price:150,limit:1,kind:'weapon',itemId:NATAL_NOEL_BLADE.id,initialStars:NATAL_NOEL_BLADE.initialStars,initialLevel:NATAL_NOEL_BLADE.initialLevel,detail:'★1 Lv.1 · 81 ATK · 25 HP · 1% CRIT · vinculada. Cada forja adicional custa 10 estrelas; ★5 total 190.'},
 {id:'phase2_noel_reindeer',name:'Rena de Noel',price:250,limit:1,kind:'pet',synergy:'wildcard',species:NATAL_NOEL_REINDEER.species,detail:'Coringa · Lv.1 · 270 HP · 400 energia · 240 poder'},
 {id:'phase2_noel_forge',name:'Forja da Lâmina de Noel',price:10,limit:4,kind:'forge',detail:'Avance uma estrela sem perder nível nem encantamentos; máximo ★5.'}
]
export const NATAL_PHASE2_PRODUCTS=Object.freeze(Object.fromEntries(entries.map(p=>[p.id,Object.freeze(p)])))

export function natalPhase2Open(now=Date.now()){
 return Number.isFinite(now)&&now>=NATAL_PHASE2_START&&now<NATAL_PHASE2_END
}

export function natalPhase2Catalog({now=Date.now(),enabled=false,purchases={}}={}){
 if(!enabled||!natalPhase2Open(now))return []
 return Object.values(NATAL_PHASE2_PRODUCTS).filter(p=>p.kind!=='forge'||purchases.phase2_noel_blade===1).map(p=>{
  if(p.kind!=='forge')return p
  const bought=Number(purchases.phase2_noel_forge||0)
  return {...p,detail:bought>=4?'Forja máxima ★5 atingida.':'★'+(bought+1)+' → ★'+(bought+2)+' · mantém nível e encantamentos.'}
 })
}

// Plano puro: a execução futura deve debitar e conceder atomicamente com lock e recibo.
export function natalPhase2PurchasePlan(id,{now=Date.now(),enabled=false,balance=0,purchases={}}={}){
 if(!enabled||!natalPhase2Open(now))throw Error('Segunda loja de Natal indisponível.')
 const p=Object.hasOwn(NATAL_PHASE2_PRODUCTS,id)?NATAL_PHASE2_PRODUCTS[id]:null
 if(!p)throw Error('Item indisponível.')
 const bought=purchases?.[id]??0
 if(!Number.isSafeInteger(bought)||bought<0||!Number.isSafeInteger(balance)||balance<0)throw Error('Estado da conta inválido.')
 if(p.kind==='forge'&&purchases.phase2_noel_blade!==1)throw Error('Compre a Lâmina de Noel primeiro.')
 if(bought>=p.limit)throw Error('Limite de compra atingido.')
 if(balance<p.price)throw Error('Estrelas insuficientes.')
 return {...p,balanceAfter:balance-p.price,purchasesAfter:{...purchases,[id]:bought+1}}
}

export const NATAL_PHASE2_STONE_IDS=Object.freeze(['forca','fortaleza','agilidade','precisao','furia','potencia','protecao','vitalidade'].map(s=>'pedra_'+s+'_lendaria_alpha'))
