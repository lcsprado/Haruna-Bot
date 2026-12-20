// Estimativa informativa: não credita dinheiro nem altera tarifas ou eventos.
import {levelIncomeGross} from './economy-income-v21.js'
import {v2TransportFare,v2TravelSettlement,v2CltTripNet,cltNewShiftTripNet} from './reboot-transport-policy.js'

export const UBER_MANUAL_COOLDOWN_SECONDS=9*60
export const UBER_RIDE_TYPES=Object.freeze([
  {name:'curta',factor:.85},{name:'média',factor:1},
  {name:'longa',factor:1.25},{name:'premium',factor:1.6}
].map(Object.freeze))
export const UBER_TIP_CHANCE=.22
export const UBER_TIP_MIN=.08
export const UBER_TIP_RANGE=.17
export const UBER_CLT_SHIFT_SECONDS=8*60*60
const averageRide=UBER_RIDE_TYPES.reduce((sum,ride)=>sum+ride.factor,0)/UBER_RIDE_TYPES.length

// Mesma tarifa base do turno real; a média histórica de gorjeta CLT é .125,
// intencionalmente preservada (não é a média da gorjeta do Uber manual).
export function uberCltBaseTripNet(tier,driver,{enabled}={}){
  const avgBase=(Number(tier.min)+Number(tier.max))/2
  const avgTipFactor=1+(.22*.125)
  const gross=avgBase*averageRide*avgTipFactor*driver.efficiency
  return v2CltTripNet(gross,driver.commission,'uber',{enabled})
}

export function carPaybackQuote(car,tier,driver,level,{enabled=true}={}){
  // Média aproximada por carro, ignorando bônus temporários e arredondamentos
  // de cada sorteio individual. Mesmos descontos e bônus de nível do runtime.
  const fare=Math.round((tier.min+tier.max)/2*averageRide)
  const tip=Math.round(fare*UBER_TIP_CHANCE*(UBER_TIP_MIN+UBER_TIP_RANGE/2))
  const base=v2TransportFare(fare,'uber',{enabled})+v2TransportFare(tip,'uber',{enabled})
  const gross=enabled?levelIncomeGross(base,level):base
  const manualNet=v2TravelSettlement(gross,{enabled}).total
  const manualTrips=Math.ceil(car.price/manualNet)
  const manualHours=Math.ceil(manualTrips*UBER_MANUAL_COOLDOWN_SECONDS/3600)
  const tripBase=uberCltBaseTripNet(tier,driver,{enabled})
  const tripNet=cltNewShiftTripNet(tripBase,'uber',car.id,level,{enabled})
  const cltNetShift=Math.floor(UBER_CLT_SHIFT_SECONDS/(driver.intervalMin*60))*tripNet
  const cltInvestment=car.price+driver.price
  return {manualNet,manualTrips,manualHours,cltNetShift,cltInvestment,
    cltCarShifts:Math.ceil(car.price/cltNetShift),cltShifts:Math.ceil(cltInvestment/cltNetShift)}
}

const fmt=n=>n.toLocaleString('pt-BR')
export function formatCarPayback(q){
  return `   💵 Uber: ~R$ ${fmt(q.manualNet)}/corrida • retorno ~${fmt(q.manualTrips)} corridas (${fmt(q.manualHours)}h)\n   📊 CLT: R$ ${fmt(q.cltNetShift)}/turno • retorno ~${fmt(q.cltCarShifts)} dias (${fmt(q.cltShifts)} com contratação)\n`
}

export function carPaybackAssumptions(level,driver){
  return `📌 Estimativas líquidas no seu nível (${level}), sem eventos. Uber: 9min entre corridas, até 2 carros livres mais caros. Horas de atividade, não horas corridas do calendário. CLT: 1 turno de 8h/dia, ${driver.name} (R$ ${fmt(driver.price)}); primeiro prazo: só carro; segundo: carro + contratação.\n`
}
