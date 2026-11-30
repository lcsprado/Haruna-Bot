import test from 'node:test'
import assert from 'node:assert/strict'
import {gatheringOverlap,gatheringBonus,readGatheringOverlap,refreshGatheringEvent,GATHERING_KEY} from '../src/neon/gathering-event-v2.js'
const t=Date.parse('2026-11-30T22:50:00Z')/1000
const event={startsAt:t,endsAt:t+1800}
test('exactly 30 minutes overlap, no double entire long session',()=>{
 assert.equal(gatheringOverlap(t-3600,t,event),null)
 assert.deepEqual(gatheringOverlap(t,t+1800,event),{from:0,to:1800,seconds:1800})
 assert.equal(gatheringBonus(700,3600,gatheringOverlap(t,t+3600,event)),350)
 assert.equal(gatheringBonus(11500,43200,gatheringOverlap(t-3600,t+39600,event)),479)
 assert.equal(gatheringOverlap(t+1800,t+3600,event),null)
 assert.equal(gatheringOverlap(t,t+3600,{...event,endsAt:t+3600}),null)
})
test('historic payout remains eligible after event, disabled and out-of-window do not query',async()=>{
 const c={query:async(sql,args)=>{assert.deepEqual(args,[GATHERING_KEY]);return {rows:[{value:event}]}}}
 assert.equal((await readGatheringOverlap(c,t,t+3600,true)).seconds,1800)
 assert.equal(await readGatheringOverlap(null,t,t+3600,false),null)
 assert.equal(await readGatheringOverlap(null,t+7200,t+10800,true),null)
})
test('pending record alone activates once, expiry and announcements are durable',async()=>{
 let value={pending:true},messages=[]
 const db={query:async(sql,args)=>{
  assert.equal(args[0],GATHERING_KEY)
  if(sql.startsWith('SELECT'))return {rows:[{value}]}
  if(sql.includes('jsonb_build_object')){
   if(value.pending){value={...value,pending:false,startsAt:args[1],endsAt:args[1]+1800}}
   return {rowCount:1}
  }
  if(value[args[1]])return {rowCount:0}
  value[args[1]]=true;return {rowCount:1}
 }}
 const send=async msg=>messages.push(msg)
 assert.deepEqual(await refreshGatheringEvent(db,send,t,true),[(t+1800)*1000+500])
 await refreshGatheringEvent(db,send,t+60,true)
 await refreshGatheringEvent(db,send,t+1800,true)
 await refreshGatheringEvent(db,send,t+1801,true)
 assert.equal(messages.length,2)
 assert.equal(value.startsAt,t);assert.equal(value.endsAt,t+1800)
 assert.match(messages[0],/30 minutos/);assert.match(messages[1],/ENCERRADO/)
})
