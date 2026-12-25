import test from 'node:test'
import assert from 'node:assert/strict'
import {TEMP_BOSS_ID,TEMP_BOSS_HP,TEMP_BOSS_REGEN,tempBossAvailable,tempBossHit,tempBossRanking} from '../src/neon/temp-invincible-boss.js'
const env={ALPHA_DATASET_MODE:'TEMPORARY_20261225'},chat='12345@g.us',s={eventId:TEMP_BOSS_ID,mode:'event',active:true,originChat:chat,hp:TEMP_BOSS_HP,maxHp:TEMP_BOSS_HP,startedAt:100,endsAt:1000}
test('isolamento de dataset, grupo, prazo e estado',()=>{
 assert.equal(tempBossAvailable(s,chat,500,env),true)
 assert.equal(tempBossAvailable(s,chat,500,{}),false)
 assert.equal(tempBossAvailable(s,'99999@g.us',500,env),false)
 assert.equal(tempBossAvailable(s,chat,1000,env),false)
 assert.equal(tempBossAvailable(s,chat,99,env),false)
 assert.equal(tempBossAvailable({...s,active:false},chat,500,env),false)
})
test('regenera e nunca chega a zero mesmo com dano extremo',()=>{
 assert.deepEqual(tempBossHit(TEMP_BOSS_HP,11000),{damage:1000,hp:TEMP_BOSS_HP})
 assert.equal(tempBossHit(1,1e15).hp,1+TEMP_BOSS_REGEN)
 assert.ok(tempBossHit(TEMP_BOSS_HP,1e15).hp>0)
 assert.equal(tempBossHit(TEMP_BOSS_HP,1e15).damage,TEMP_BOSS_HP-1)
 assert.deepEqual(tempBossRanking({participants:{a:{name:'A',damage:1},b:{name:'B',damage:999}}}).map(p=>p.name),['B','A'])
})
