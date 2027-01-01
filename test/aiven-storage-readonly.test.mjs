import {test} from 'node:test'
import assert from 'node:assert/strict'
import {capacityRisk,mib} from '../scripts/audit-aiven-storage-readonly.mjs'

test('classifies fresh primary physical usage independently of standby or logical sizes',()=>{
 assert.equal(capacityRisk(64.9),'NORMAL')
 assert.equal(capacityRisk(65),'WARNING')
 assert.equal(capacityRisk(75),'HIGH')
 assert.equal(capacityRisk(85),'CRITICAL')
 assert.equal(capacityRisk(99.46),'CRITICAL')
 for(const x of [-1,NaN,Infinity,101,'75',null])assert.equal(capacityRisk(x),'UNKNOWN')
})
test('formats raw SQL byte sizes as MiB',()=>{
 assert.equal(mib(1048576),1)
 assert.equal(mib(543688588),518.5)
 assert.equal(mib(0),0)
})
