import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {carPaybackQuote,formatCarPayback,carPaybackAssumptions,uberCltBaseTripNet,UBER_RIDE_TYPES,UBER_MANUAL_COOLDOWN_SECONDS,UBER_CLT_SHIFT_SECONDS} from '../src/neon/car-payback.js'
import {V2_ASSET_PRICES} from '../src/neon/reboot-assets-policy.js'
import {v2CltTripNet,cltNewShiftTripNet} from '../src/neon/reboot-transport-policy.js'

const progression=readFileSync(new URL('../src/neon/progression.js',import.meta.url),'utf8')
const menu=readFileSync(new URL('../src/neon/index.js',import.meta.url),'utf8')
const cars=[...progression.split('export const CARS=')[1].split('export const MOTORCYCLES=')[0].matchAll(/id:'([^']+)',name:'([^']+)',price:(\d+)/g)].map(m=>({id:m[1],name:m[2],price:V2_ASSET_PRICES[m[1]]}))
const tiers=Object.fromEntries([...progression.split('export const UBER_TIERS=')[1].split('export const CLT_UBER_TYPES=')[0].matchAll(/(\w+):\{category:'[^']+',min:(\d+),max:(\d+)\}/g)].map(m=>[m[1],{min:+m[2],max:+m[3]}]))
const drivers=[...progression.split('export const CLT_UBER_TYPES=')[1].split('const CLT_UBER_SHIFT_SECONDS=')[0].matchAll(/id:'([^']+)',name:'([^']+)',price:(\d+),intervalMin:(\d+),efficiency:([.\d]+),commission:([.\d]+)/g)].map(m=>({id:m[1],name:m[2],price:+m[3],intervalMin:+m[4],efficiency:+m[5],commission:+m[6]}))
const driver=drivers.find(x=>x.id==='executivo')
test('catalogo completo: retorno inteiro e líquido para todos os 13 veículos, níveis e motoristas',()=>{
  assert.equal(cars.length,13);assert.equal(Object.keys(tiers).length,13);assert.equal(drivers.length,3)
  assert.equal(UBER_MANUAL_COOLDOWN_SECONDS,540);assert.equal(UBER_CLT_SHIFT_SECONDS,28800)
  for(const car of cars) for(const d of drivers) for(const level of [1,29,30,60,90,120,150,199,200,312]){
    const q=carPaybackQuote(car,tiers[car.id],d,level)
    for(const value of Object.values(q))assert.ok(Number.isSafeInteger(value)&&value>0)
    assert.ok((q.manualTrips-1)*q.manualNet<car.price&&q.manualTrips*q.manualNet>=car.price)
    assert.equal(q.manualHours,Math.ceil(q.manualTrips*9/60))
    assert.equal(q.cltInvestment,car.price+d.price)
    assert.equal(q.cltCarShifts,Math.ceil(car.price/q.cltNetShift))
    assert.equal(q.cltShifts,Math.ceil(q.cltInvestment/q.cltNetShift))
    assert.ok(q.cltShifts>=q.cltCarShifts)
    assert.ok(!/[0-9],[0-9]/.test(formatCarPayback(q)))
  }
})
test('base CLT idêntica à fórmula anterior e previsão alinhada ao novo turno real',()=>{
  assert.deepEqual(UBER_RIDE_TYPES.map(r=>r.factor),[.85,1,1.25,1.6])
  for(const car of cars) for(const d of drivers) for(const enabled of [false,true]){
    const tier=tiers[car.id]
    const old=v2CltTripNet((tier.min+tier.max)/2*((.85+1+1.25+1.6)/4)*(1+.22*.125)*d.efficiency,d.commission,'uber',{enabled})
    assert.equal(uberCltBaseTripNet(tier,d,{enabled}),old)
    const realTrip=cltNewShiftTripNet(old,'uber',car.id,312,{enabled})
    assert.equal(carPaybackQuote(car,tier,d,312,{enabled}).cltNetShift,Math.floor(480/d.intervalMin)*realTrip)
  }
})
test('exemplos do nível 312 e sem arredondamento quebrado na apresentação',()=>{
  const corsa=carPaybackQuote(cars[0],tiers.popular,driver,312)
  assert.deepEqual(corsa,{manualNet:425,manualTrips:83,manualHours:13,cltNetShift:8560,cltInvestment:235000,cltCarShifts:5,cltShifts:28})
  assert.match(formatCarPayback(corsa),/5 dias \(28 com contratação\)/)
  assert.match(formatCarPayback(corsa),/8\.560\/turno/)
  const mclaren=carPaybackQuote(cars[11],tiers.mclaren_p1,driver,312)
  assert.equal(mclaren.cltNetShift,176000); assert.equal(mclaren.cltCarShifts,23)
  assert.match(carPaybackAssumptions(312,driver),/312.*9min.*8h\/dia.*200\.000/)
})
test('menu integrado em !carros, !comprarcarro e confirmação; consulta somente de leitura',()=>{
  assert.match(menu,/\['carros','concessionaria','concessionária'\][\s\S]{0,220}await carCatalogText\(sender,/)
  assert.match(menu,/\['comprarcarro'\][\s\S]{0,220}await carCatalogText\(sender,/)
  assert.match(menu,/await carCatalogText\(sender,'🚗 \*CONFIRMAR COMPRA\*',item\)/)
  const func=progression.split('export async function carCatalogText(')[1].split('// Fix the rate')[0]
  assert.match(func,/SELECT level FROM users WHERE jid=\$1/)
  assert.doesNotMatch(func,/\b(?:INSERT|DELETE|UPDATE)\b/)
  assert.match(func,/if\(enabled\)text\+=formatCarPayback/)
})

test('rebalanceamento aprovado: somente CLT dos três carros topo; payback e retorno marginal',()=>{
  const expected=[
    [9,82800,16,4702],[10,128000,21,6554],[11,176000,23,7774],[12,232000,22,10171],
  ]
  for(const [i,net,days,manual] of expected){
    const car=cars[i],q=carPaybackQuote(car,tiers[car.id],driver,312)
    assert.equal(q.cltNetShift,net);assert.equal(q.cltCarShifts,days);assert.equal(q.manualNet,manual)
  }
  const quotes=cars.slice(9).map(c=>carPaybackQuote(c,tiers[c.id],driver,312))
  const tradeDays=quotes.slice(1).map((q,i)=>Math.ceil((cars[i+10].price-Math.floor(cars[i+9].price*.7))/(q.cltNetShift-quotes[i].cltNetShift)))
  assert.deepEqual(tradeDays,[38,44,41])
  const after30=quotes.map((q,i)=>30*q.cltNetShift-cars[i+9].price)
  assert.deepEqual(after30,[1184000,1240000,1380000,1960000])
})
