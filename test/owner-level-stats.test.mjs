import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {ownerLevelStats} from '../src/neon/owner-level-stats.js'
const paladin={max_hp:1965,atk:440,def:260,spd:205}
const stored=x=>({max_hp:x.maxHp,atk:x.atk,def:x.def,spd:x.spd})
test('Despertar V e bônus de classe ficam intactos ao subir, descer ou repetir nível',()=>{
 assert.deepEqual(ownerLevelStats(paladin,191,192),{maxHp:1973,atk:442,def:261,spd:206})
 const low=ownerLevelStats(paladin,191,100)
 assert.deepEqual(low,{maxHp:1237,atk:258,def:169,spd:114})
 assert.deepEqual(stored(ownerLevelStats(stored(low),100,191)),paladin)
 assert.deepEqual(stored(ownerLevelStats(paladin,191,191)),paladin)
})
test('preserva outros atributos permanentes sem duplicar nem recalcular classe',()=>{
 const s={max_hp:183,atk:19,def:11,spd:22}
 assert.deepEqual(ownerLevelStats(s,2,5),{maxHp:207,atk:25,def:14,spd:25})
 assert.deepEqual(ownerLevelStats({max_hp:100,atk:10,def:5,spd:10},1,25),{maxHp:292,atk:58,def:29,spd:34})
})
test('recusa dados inconsistentes e entradas inválidas',()=>{
 assert.throws(()=>ownerLevelStats({max_hp:1,atk:1,def:1,spd:1},100,1))
 assert.throws(()=>ownerLevelStats(paladin,191,0))
 assert.throws(()=>ownerLevelStats(paladin,191,1000))
})
test('ownerSetLevel locks users then stats and leaves stage, class and gear unchanged',()=>{
 const source=readFileSync(new URL('../src/neon/db.js',import.meta.url),'utf8')
 const body=source.slice(source.indexOf('export async function ownerSetLevel('),source.indexOf('export async function ownerHeal('))
 assert.ok(body.indexOf('SELECT level FROM users WHERE jid=$1 FOR UPDATE')<body.indexOf('SELECT max_hp,atk,def,spd FROM stats WHERE jid=$1 FOR UPDATE'))
 assert.match(body,/ownerLevelStats\(st,current,level\)/)
 assert.match(body,/SET max_hp=\$1,hp=\$1,atk=\$2,def=\$3,spd=\$4/)
 assert.doesNotMatch(body,/player_awakenings|class_hp_bonus|weapon_id/)
})
