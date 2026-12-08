// Segunda loja Natal Alpha 2026 — política isolada, ainda sem integração ao runtime.
// Nenhum SKU desta etapa é exposto na primeira loja nem concede recompensas sozinho.
import {NATAL_END} from './natal-alpha.js'
import {NATAL_NOEL_BLADE} from './natal-noel-blade-v2.js'

export const NATAL_PHASE2_START=NATAL_END
export const NATAL_PHASE2_END=Date.parse('2027-01-01T00:00:00-03:00')

const entries=[
 {id:'phase2_consumables',name:'Kit de consumíveis',price:10,limit:3,kind:'kit'},
 {id:'phase2_box',name:'Caixa especial',price:25,limit:3,kind:'box'},
 {id:'phase2_fragments',name:'Pacote de fragmentos',price:50,limit:2,kind:'fragments'},
 {id:'phase2_stone',name:'Pedra lendária',price:80,limit:2,kind:'stone'},
 {id:'phase2_hourglass',name:'Ampulheta',price:100,limit:1,kind:'hourglass'},
 {id:'phase2_noel_blade',name:'Lâmina de Noel',price:180,limit:1,kind:'weapon',itemId:NATAL_NOEL_BLADE.id,initialStars:NATAL_NOEL_BLADE.initialStars,initialLevel:NATAL_NOEL_BLADE.initialLevel},
 {id:'phase2_noel_reindeer',name:'Rena de Noel',price:250,limit:1,kind:'pet',synergy:'wildcard'}
]
export const NATAL_PHASE2_PRODUCTS=Object.freeze(Object.fromEntries(entries.map(p=>[p.id,Object.freeze(p)])))

export function natalPhase2Open(now=Date.now()){
 return Number.isFinite(now)&&now>=NATAL_PHASE2_START&&now<NATAL_PHASE2_END
}

export function natalPhase2Catalog({now=Date.now(),enabled=false}={}){
 return enabled&&natalPhase2Open(now)?Object.values(NATAL_PHASE2_PRODUCTS):[]
}

// Plano puro: a execução futura deve debitar e conceder atomicamente com lock e recibo.
export function natalPhase2PurchasePlan(id,{now=Date.now(),enabled=false,balance=0,purchases={}}={}){
 if(!enabled||!natalPhase2Open(now))throw Error('Segunda loja de Natal indisponível.')
 const p=Object.hasOwn(NATAL_PHASE2_PRODUCTS,id)?NATAL_PHASE2_PRODUCTS[id]:null
 if(!p)throw Error('Item indisponível.')
 const bought=purchases?.[id]??0
 if(!Number.isSafeInteger(bought)||bought<0||!Number.isSafeInteger(balance)||balance<0)throw Error('Estado da conta inválido.')
 if(bought>=p.limit)throw Error('Limite de compra atingido.')
 if(balance<p.price)throw Error('Estrelas insuficientes.')
 return {...p,balanceAfter:balance-p.price,purchasesAfter:{...purchases,[id]:bought+1}}
}
