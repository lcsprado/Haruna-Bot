import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {formatProfileCombatBonuses,profileInteger,profilePercent} from '../src/neon/profile-combat-summary.js'
test('trunca visualmente sem modificar os valores originais',()=>{
  const values=[351.1777777777778,19.177777777777777,38.11111111111111,46.22222222222222,4.177777777777778,478.222]
  const original=values.slice()
  assert.deepEqual(values.map(profileInteger),['351','19','38','46','4','478'])
  assert.deepEqual(values,original)
  assert.equal(profilePercent(32.99999999999999),'33')
  assert.equal(profilePercent(0.4),'<1')
  assert.equal(profilePercent(0),'0')
})
test('resumo de combate sem frações e com bônus pequenos visíveis',()=>{
  const input={raidDamagePct:28.1,bossDamagePct:28.1,raidCritPct:33,bossCritPct:33,pvpCritPct:26.7,petDamagePct:12.5,petPvp:{damage:.038},petHpPvePct:32,petHpPvpPct:8.5,equipmentDodgePct:.5,petSpeed:4.1777}
  const before=JSON.stringify(input)
  const output=formatProfileCombatBonuses(input)
  for(const expected of ['+28%','26%','33%','+12%','+3%','+8%','+<1%','pet +4'])assert.ok(output.includes(expected),expected)
  assert.doesNotMatch(output,/\d[,.]\d/)
  assert.equal(JSON.stringify(input),before)
})
test('WA perfil e status usam formatadores; Web mantém formatação visual isolada',()=>{
  const wa=readFileSync(new URL('../src/neon/index.js',import.meta.url),'utf8')
  for(const v of ['effective_atk||0','effective_def||0','effective_spd||p.spd||0','equipment_spd||0'])assert.ok(wa.includes('profileInteger(Number(p.'+v+'))'),v)
  for(const v of ['atk','def','spd'])assert.ok(wa.includes('profileInteger(en.'+v+')'),v)
  assert.ok(wa.includes('profileInteger(p.effective_spd||p.spd)'))
  const web=readFileSync(new URL('../web/app.js',import.meta.url),'utf8')
  const formatters=web.slice(web.indexOf('const profileNum ='),web.indexOf('\n',web.indexOf('const profilePct =')))
  assert.deepEqual(vm.runInNewContext(formatters+'; JSON.stringify([profileNum(351.177777),profilePct(26.7),profilePct(.4)])'),'["351","26%","menos de 1%"]')
  assert.equal(web.match(/profilePct\(Number\(p.pvp_crit/g)?.length,2)
})
