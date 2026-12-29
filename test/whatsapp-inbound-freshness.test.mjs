import test from 'node:test'
import assert from 'node:assert/strict'
import {inboundRejection} from '../src/neon/whatsapp-inbound-freshness.js'

const openedAt=1700000000750
const receivedAt=openedAt+2000
const message=seconds=>({messageTimestamp:seconds,message:{conversation:'!perfil'}})
const openSecond=Math.floor(openedAt/1000)

test('descarta histórico recente e mensagens entregues antes da abertura',()=>{
 for(const type of ['notify','append']){
  assert.equal(inboundRejection(message(openSecond-1),type,receivedAt,openedAt),'staleBeforeConnection')
  assert.equal(inboundRejection(message(openSecond),type,receivedAt,null),'staleBeforeConnection')
 }
 assert.equal(inboundRejection(message(undefined),'notify',receivedAt,openedAt),'staleBeforeConnection')
})

test('aceita comandos da conexão atual, inclusive recuperação recente',()=>{
 for(const type of ['notify','append']){
  assert.equal(inboundRejection(message(openSecond),type,receivedAt,openedAt),null)
  assert.equal(inboundRejection(message(openSecond+1),type,receivedAt,openedAt),null)
 }
 assert.equal(inboundRejection(message(openSecond-121),'notify',receivedAt,openedAt),'staleNotify')
 assert.equal(inboundRejection(message(openSecond-46),'append',receivedAt,openedAt),'staleAppend')
 assert.equal(inboundRejection({...message(openSecond),key:{fromMe:true}},'notify',receivedAt,openedAt),'selfMessage')
})
