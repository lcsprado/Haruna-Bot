// Only gate RPG dispatch. Never drop raw Signal packets or change authentication.
export function inboundRejection(msg,type,receivedAt,liveSince){
  if(type!=='notify'&&type!=='append')return 'ignoredType'
  const ts=Number(msg?.messageTimestamp?.toNumber?.()??msg?.messageTimestamp??0)*1000
  if(type==='append'){
    if(!ts||Math.abs(receivedAt-ts)>45000)return 'staleAppend'
  }else if(ts&&(receivedAt-ts>120000||ts-receivedAt>60000)){
    return 'staleNotify'
  }
  // WhatsApp message timestamps have one-second resolution.
  if(liveSince===null || (Number.isFinite(liveSince) &&
     (!Number.isFinite(ts) || ts<Math.floor(liveSince/1000)*1000)))return 'staleBeforeConnection'
  if(!msg?.message)return 'emptyMessage'
  if(msg?.key?.fromMe)return 'selfMessage'
  return null
}
