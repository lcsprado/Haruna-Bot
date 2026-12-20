import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {V2_TRANSPORT,v2TransportFare,v2ManualPaidFleet,v2TransportOperating,
  v2CltTripNet,v2TravelSettlement} from '../src/neon/reboot-transport-policy.js';

test('V2 só remunera dois veículos por comando e preserva os outros para CLT',()=>{
  const fleet=[{id:'a',price:35_000},{id:'b',price:350_000},{id:'c',price:85_000},
    {id:'d',price:6_000_000}];
  assert.deepEqual(v2ManualPaidFleet(fleet,{enabled:true}).map(x=>x.id),['d','b']);
  assert.equal(fleet.length,4);
  assert.equal(v2ManualPaidFleet(fleet,{enabled:false}),fleet);
  assert.equal(V2_TRANSPORT.maxManualPaidVehicles,2);
});
test('iFood inclui a bicicleta e todas as motos livres na mesma rodada',()=>{
  const garage=[
    {id:'bicicleta',price:1_500},
    {id:'moto_125',price:8_000},
    {id:'moto_160',price:14_000},
    {id:'moto_300',price:30_000}
  ];
  assert.deepEqual(v2ManualPaidFleet(garage,{enabled:true,kind:'ifood'}),garage);
  assert.equal(v2ManualPaidFleet(garage,{enabled:true,kind:'ifood'}).length,4);
  const inClt=new Set(['moto_125']);
  const available=garage.filter(vehicle=>!inClt.has(vehicle.id));
  assert.deepEqual(v2ManualPaidFleet(available,{enabled:true,kind:'ifood'}).map(vehicle=>vehicle.id),
    ['bicicleta','moto_160','moto_300']);
  assert.deepEqual(v2ManualPaidFleet(garage,{enabled:false,kind:'ifood'}),garage);
  // O limite de dois carros no Uber permanece intacto.
  assert.deepEqual(v2ManualPaidFleet(garage,{enabled:true}).map(vehicle=>vehicle.id),
    ['moto_300','moto_160']);
  const src=readFileSync(new URL('../src/neon/progression.js',import.meta.url),'utf8');
  assert.match(src,/v2ManualPaidFleet\(garage\.filter\(x=>!busyIds\.has\(x\.id\)\),\{kind:'ifood'\}\)/);
});

test('tarifas V2 reduzem sem prejudicar as mesmas ações na V1',()=>{
  assert.equal(v2TransportFare(1000,'uber',{enabled:true}),550);
  assert.equal(v2TransportFare(1000,'ifood',{enabled:true}),600);
  assert.equal(v2TransportFare(1000,'uber',{enabled:false}),1000);
  assert.throws(()=>v2TransportFare(-1,'uber'),RangeError);
});
test('custo de combustível/desgaste e TAXADE não duplicam nem tornam valor negativo',()=>{
  const v2=v2TravelSettlement(10_000,{enabled:true,legacyTaxMultiplier:3});
  assert.deepEqual(v2,{gross:10_000,tax:1_000,taxRate:10,operating:1_500,total:7_500});
  assert.deepEqual(v2TravelSettlement(10_000,{enabled:false}),{
    gross:10_000,tax:1000,taxRate:10,operating:0,total:9000
  });
  assert.equal(v2TransportOperating(10000,{enabled:false}),0);
  assert.equal(v2TransportOperating(10000,{enabled:true}),1500);
});
test('CLT Uber/iFood têm no máximo 8h por turno e não recebem superlucro na V2',()=>{
  assert.equal(v2CltTripNet(1000,.35,'uber',{enabled:false}),585);
  assert.equal(v2CltTripNet(1000,.35,'uber',{enabled:true}),268);
  assert.equal(v2CltTripNet(1000,.35,'ifood',{enabled:true}),292);
  assert.equal(V2_TRANSPORT.maxShiftHours,8);
  assert.throws(()=>v2CltTripNet(1000,-1,'uber'),RangeError);
});
test('caminhos da V2 evitam bônus de eventos, rastreiam custos e preservam a V1',()=>{
  const src=readFileSync(new URL('../src/neon/progression.js',import.meta.url),'utf8');
  assert.equal((src.match(/rebootEconomyEnabled\(\)\?1:Math\.max\(await getDoubleEventMultiplier/g)||[]).length,2);
  assert.equal((src.match(/v2ManualPaidFleet\(/g)||[]).length,2);
  assert.equal((src.match(/v2TravelSettlement\(gross,/g)||[]).length,2);
  assert.equal((src.match(/'transport_operation'/g)||[]).length,2);
  const sharedUber=readFileSync(new URL('../src/neon/car-payback.js',import.meta.url),'utf8');
  assert.match(src,/return uberCltBaseTripNet\(tier,d,\{enabled:rebootEconomyEnabled\(\)\}\)/);
  assert.match(sharedUber,/return v2CltTripNet\(gross,driver\.commission,'uber',\{enabled\}\)/);
  assert.match(src,/return v2CltTripNet\(gross,d\.commission,'ifood'\)/);
  assert.match(src,/const CLT_IFOOD_SHIFT_SECONDS=8\*3600/);
  assert.match(src,/const CLT_UBER_SHIFT_SECONDS=UBER_CLT_SHIFT_SECONDS/);
  assert.match(sharedUber,/const UBER_CLT_SHIFT_SECONDS=8\*60\*60/);
});


test('Mensagens do WhatsApp informam operação V2 sem alterar os avisos V1',()=>{
  const src=readFileSync(new URL('../src/neon/index.js',import.meta.url),'utf8');
  assert.equal((src.match(/Operação\/desgaste:/g)||[]).length,2);
  assert.match(src,/operatingTotal\+=Number\(r\.operating\|\|0\)/);
  assert.match(src,/\?\`TAXADE das atividades\`|TAXADE das atividades/);
  assert.match(src,/Custo operacional:/);
});


import {cltLevelIncomePercent,cltNewShiftTripNet,cltFrozenTripNet} from '../src/neon/reboot-transport-policy.js';
test('CLT V2.1: faixas exatas, sem bônus antes do nível 30',()=>{
  const boundaries=[[1,0],[29,0],[30,5],[59,5],[60,10],[89,10],[90,15],[119,15],[120,20],[149,20],[150,25],[199,25],[200,30],[500,30]];
  for(const [level,bonus] of boundaries)assert.equal(cltLevelIncomePercent(level),bonus);
  for(const invalid of [0,-1,NaN,1.5])assert.throws(()=>cltLevelIncomePercent(invalid),RangeError);
});
test('CLT V2.1: ajuste inicial e preservação de veículos comuns e V1',()=>{
  const examples=[['uber','popular',115],['uber','sedan_esportivo',110],['uber','superesportivo',100],
    ['ifood','bicicleta',150],['ifood','moto_125',125],['ifood','moto_160',110],['ifood','moto_1000',100]];
  for(const [kind,vehicle,pct] of examples){
    assert.equal(cltNewShiftTripNet(1000,kind,vehicle,1,{enabled:true}),pct*10);
    assert.equal(cltNewShiftTripNet(1000,kind,vehicle,200,{enabled:true}),pct*13);
    assert.equal(cltNewShiftTripNet(1000,kind,vehicle,200,{enabled:false}),1000);
  }
  assert.throws(()=>cltNewShiftTripNet(0,'uber','popular',1,{enabled:true}),RangeError);
});
test('CLT V2.1: tarifa anterior e tarifa congelada sobrevivem a resgates parciais e subida de nível',()=>{
  const oldNet=83, frozen=cltNewShiftTripNet(oldNet,'uber','popular',150,{enabled:true});
  assert.equal(frozen,119);
  assert.equal(cltFrozenTripNet(null,oldNet),83);
  assert.equal(cltFrozenTripNet('119',oldNet),119);
  assert.equal((9+15)*cltFrozenTripNet(frozen,oldNet),24*frozen);
  assert.equal(cltFrozenTripNet(frozen,cltNewShiftTripNet(oldNet,'uber','popular',200,{enabled:true})),119);
  assert.throws(()=>cltFrozenTripNet(0,oldNet),RangeError);
});
test('CLT V2.1: os três caminhos de abertura gravam a tarifa e os dois resgates usam o snapshot',()=>{
  const src=readFileSync(new URL('../src/neon/progression.js',import.meta.url),'utf8');
  assert.equal((src.match(/ADD COLUMN IF NOT EXISTS shift_trip_net BIGINT;/g)||[]).length,2);
  assert.equal((src.match(/credited_trips=0,shift_trip_net=\$5 WHERE id=\$4/g)||[]).length,3);
  assert.match(src,/trips\*cltFrozenTripNet\(row\.shift_trip_net,cltUberTripNet/);
  assert.match(src,/diff\*cltFrozenTripNet\(r\.shift_trip_net,cltIfoodNet/);
  assert.equal((src.match(/estimated8h:[^\n]+cltFrozenTripNet\(frozenNet,legacyNet\)/g)||[]).length,3);
  assert.match(src,/credited_trips=0,accrued=0,shift_trip_net=NULL/);
});

import {carPaybackQuote} from '../src/neon/car-payback.js';
test('Payback do catálogo: valores líquidos V2, retorno do veículo e da contratação',()=>{
  const car={id:'popular',price:35000};
  const tier={min:320,max:620};
  const driver={price:200000,intervalMin:12,efficiency:.75,commission:.18};
  const quote=carPaybackQuote(car,tier,driver,312);
  assert.equal(quote.manualNet,425);
  assert.equal(quote.manualTrips,83);
  assert.equal(quote.manualHours,13);
  assert.equal(quote.cltNetShift,8560);
  assert.equal(quote.cltCarShifts,5);
  assert.equal(quote.cltShifts,28);
});

test('CLT premium V2: três multiplicadores apenas em novos turnos Uber, V1/iFood e snapshot preservados',()=>{
  const rates={lamborghini_revuelto:[2220,2886,3200],mclaren_p1:[2634,3424,4400],hipercarro:[3445,4479,5800]};
  for(const [id,[base,oldNet,newNet]] of Object.entries(rates)){
    assert.equal(cltNewShiftTripNet(base,'uber',id,200,{enabled:true}),newNet);
    assert.equal(cltNewShiftTripNet(base,'uber',id,200,{enabled:false}),base);
    assert.equal(cltNewShiftTripNet(base,'ifood',id,200,{enabled:true}),Math.round(base*1.3));
    assert.equal(cltFrozenTripNet(oldNet,base),oldNet);
    assert.equal(cltFrozenTripNet(null,base),base);
    assert.equal(20*cltFrozenTripNet(String(oldNet),base)+20*cltFrozenTripNet(String(oldNet),base),40*oldNet);
    assert.equal(40*cltFrozenTripNet(String(newNet),base),40*newNet);
  }
  for(const [id,net] of [['popular',1495],['sedan_esportivo',1430],['superesportivo',1300],['porsche_911',1300]])
    assert.equal(cltNewShiftTripNet(1000,'uber',id,200,{enabled:true}),net)
});
