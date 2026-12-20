// Economia de transporte da V2 — pura, sem acesso a banco e DESLIGADA na V1.
import {rebootEconomyEnabled} from './reboot-economy-policy.js';

export const V2_TRANSPORT=Object.freeze({
  fareFactors:Object.freeze({uber:.55,ifood:.60}),
  taxRate:.10,operatingRate:.15,
  maxManualPaidVehicles:2,maxShiftHours:8
});
function factor(kind){
  const x=V2_TRANSPORT.fareFactors[kind];
  if(!Number.isFinite(x))throw new Error('Modalidade de transporte desconhecida.');
  return x;
}
export function v2TransportFare(amount,kind,{enabled=rebootEconomyEnabled()}={}){
  if(!Number.isSafeInteger(amount)||amount<0)throw new RangeError('Tarifa inválida');
  return enabled?Math.floor(amount*factor(kind)):amount;
}
export function v2ManualPaidFleet(garage,{enabled=rebootEconomyEnabled(),kind='uber'}={}){
  if(!Array.isArray(garage))throw new TypeError('Garagem inválida');
  // No iFood todos os veículos disponíveis entregam; motos em turno CLT
  // já são excluídas pelo serviço antes desta seleção. Uber mantém o teto V2.
  if(!enabled||kind==='ifood')return garage;
  // Carros excedentes continuam disponíveis para reservas/CLT, mas não
  // multiplicam a emissão do Uber a cada 9 minutos.
  return [...garage].sort((a,b)=>Number(b.price||0)-Number(a.price||0))
    .slice(0,V2_TRANSPORT.maxManualPaidVehicles);
}
export function v2TransportOperating(gross,{enabled=rebootEconomyEnabled()}={}){
  if(!Number.isSafeInteger(gross)||gross<0)throw new RangeError('Receita inválida');
  return enabled?Math.floor(gross*V2_TRANSPORT.operatingRate):0;
}
export function v2CltTripNet(gross,commission,kind,{enabled=rebootEconomyEnabled()}={}){
  if(!Number.isFinite(gross)||gross<0||!Number.isFinite(commission)||commission<0||commission>=1)
    throw new RangeError('Projeção CLT inválida');
  if(!enabled)return Math.max(1,Math.round(gross*(1-commission)*.90));
  const cash=gross*factor(kind)*(1-commission);
  return Math.max(1,Math.floor(cash*(1-V2_TRANSPORT.taxRate-V2_TRANSPORT.operatingRate)));
}
export function v2TravelSettlement(gross,{enabled=rebootEconomyEnabled(),legacyTaxMultiplier=1}={}){
  if(!Number.isSafeInteger(gross)||gross<0)throw new RangeError('Receita inválida');
  const taxRate=enabled?10:Math.min(100,10*Math.max(1,Number(legacyTaxMultiplier)||1));
  const tax=Math.floor(gross*taxRate/100);
  const operating=v2TransportOperating(gross,{enabled});
  return {gross,tax,taxRate,operating,total:gross-tax-operating};
}

 // V2.1 CLT: only new shifts receive a frozen net rate. Do not reuse the manual income/event multiplier.
export function cltLevelIncomePercent(level){
  const n=Number(level)
  if(!Number.isSafeInteger(n)||n<1)throw new RangeError('Nível CLT inválido')
  return n>=200?30:n>=150?25:n>=120?20:n>=90?15:n>=60?10:n>=30?5:0
}
export const CLT_ENTRY_FARE_PERCENT=Object.freeze({uber:Object.freeze({popular:15,sedan_esportivo:10}),ifood:Object.freeze({bicicleta:50,moto_125:25,moto_160:10})})
// Rebalanceamento V2 dos supercarros: somente a tarifa líquida de NOVOS
// turnos CLT Uber. Base legada, Uber manual, iFood e snapshots não mudam.
export const CLT_LUXURY_UBER_RATE_BPS=Object.freeze({lamborghini_revuelto:11088,mclaren_p1:12850,hipercarro:12949})
export function cltNewShiftTripNet(baseNet,kind,vehicleId,level,{enabled=rebootEconomyEnabled()}={}){
  if(!Number.isSafeInteger(baseNet)||baseNet<1)throw new RangeError('Tarifa CLT inválida')
  if(!enabled)return baseNet
  if(!Object.hasOwn(CLT_ENTRY_FARE_PERCENT,kind))throw new Error('Modalidade CLT inválida')
  const entry=Object.hasOwn(CLT_ENTRY_FARE_PERCENT[kind],vehicleId)?CLT_ENTRY_FARE_PERCENT[kind][vehicleId]:0
  const levelNet=Math.round(baseNet*(100+entry)*(100+cltLevelIncomePercent(level))/10000)
  const luxuryBps=kind==='uber'&&Object.hasOwn(CLT_LUXURY_UBER_RATE_BPS,vehicleId)?CLT_LUXURY_UBER_RATE_BPS[vehicleId]:10000
  const value=luxuryBps===10000?levelNet:Math.round(levelNet*luxuryBps/10000)
  if(!Number.isSafeInteger(value))throw new RangeError('Tarifa CLT fora da precisão')
  return value
}
export function cltFrozenTripNet(frozen,legacyNet){
  const net=frozen==null?legacyNet:Number(frozen)
  if(!Number.isSafeInteger(net)||net<1)throw new RangeError('Tarifa CLT armazenada inválida')
  return net
}
