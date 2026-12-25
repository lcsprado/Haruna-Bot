import http from 'node:http'

// The Oregon instance must NEVER connect to WhatsApp until the Ohio instance
// is stopped and its exact database/auth configuration has been copied.
// This entrypoint is intentionally inert by default.
if(process.env.ALPHA_WHATSAPP_ENABLE!=='1'){
  const port=Number(process.env.PORT||10000)
  http.createServer((request,response)=>{
    const ready=request.url?.split('?')[0]==='/ready'
    response.writeHead(ready?503:200,{
      'content-type':'application/json; charset=utf-8',
      'cache-control':'no-store'
    })
    response.end(JSON.stringify({
      ok:!ready,service:'alpha-bot-whatsapp-oregon',
      state:'STANDBY',whatsappConnected:false
    }))
  }).listen(port,'0.0.0.0',()=>{
    console.log('[Oregon Standby] Serviço online SEM iniciar WhatsApp')
  })
}else{
  const required=['DATABASE_URL','OWNER_NUMBER','SESSION_ID']
  const missing=required.filter(key=>!String(process.env[key]||'').trim())
  if(missing.length)throw new Error('[Oregon Standby] bloqueado: configure '+missing.join(', '))
  console.log('[Oregon Cutover] inicialização habilitada; exclusividade da sessão deve estar garantida')
  // Baileys 6.7.24 can reject its background retry request after a failed
  // decrypt (WA bad-request 400). Do not terminate the bot for this retry only.
  // All other unhandled errors retain Node's fatal behavior.
  process.on('unhandledRejection',reason=>{
    const stack=String(reason?.stack||'')
    if(reason?.message==='bad-request'&&reason?.data===400&&reason?.isBoom===true&&
       stack.includes('sendRetryRequest')&&stack.includes('sendPeerDataOperationMessage')&&stack.includes('baileys/lib/Socket/messages-recv.js')){
      console.warn('[WhatsApp] retry de recuperação rejeitado pelo servidor (400); sessão preservada.')
      return
    }
    throw reason instanceof Error?reason:new Error('Unhandled rejection',{cause:reason})
  })
  await import('./render-whatsapp.js')
}
