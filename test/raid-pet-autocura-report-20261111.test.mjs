import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// A contagem do boletim representa poções debitadas, não desmaios.
// A prova transacional é o contexto "raid-preventive" na auditoria.
const source=readFileSync(new URL('../src/neon/index.js',import.meta.url),'utf8')

test('Raid e Boss identificam contagem como autocuras, nunca como quedas',()=>{
  assert.match(source,/const tallyRaidPetHeals=\(\)=>/)
  assert.match(source,/const petHealSummary=\(\)=>/)
  assert.equal(source.split('autocuras: *${v.count}* •').length-1,2)
  assert.doesNotMatch(source,/caiu \*\$\{v\.count\}x\* •/)
})

test('boletim da Raid contabiliza somente eventos com poção realmente usada',()=>{
  assert.match(source,/if\(e\.type!=='boss'\|\|!e\.autoPetHeal\)continue/)
  assert.match(source,/v\.count\+\+/)
  assert.match(source,/if\(raidPetHealTally\.size\)text\+='\\n\\n🐾🧪 \*BOLETIM DE AUTOCURA DOS PETS\*'/)
})

const boss=source.slice(source.indexOf('async function runBossSession('),source.indexOf('let bossAutoWatchdog=null'))
test('Boss automático não envia mensagens de autocura preventiva nem recarga bem-sucedida',()=>{
 assert.doesNotMatch(boss,/AUTOCURA DO PET!|lastPetHealNoticeAt|ENERGIA DO PET RECARREGADA AUTOMATICAMENTE!/)
 assert.match(boss,/if\(Number\(r\.autoPetHeal\.before\)===0\)/)
 assert.match(boss,/petEnergyTally\.set\(/)
 assert.match(boss,/!r\.autoPetHeal&&!r\.petSwitch&&!petFaintWarned/)
})
test('boletim final de Boss inclui consumíveis e é emitido somente uma vez por runner',()=>{
 const start=boss.indexOf('const petHealSummary=()=>'),end=boss.indexOf('\ntry{',start)
 const tally=new Map([['Dragão',{count:2,potions:new Map([['Suprema',2]])}]])
 const make=new Function('name','petHealTally','petEnergyTally','petHeals','petEnergyUses','let petReportSent=false;'+boss.slice(start,end)+';return petCareReport;')
 const report=make('Jogador',tally,new Map([['Dragão',1]]),['Suprema','Suprema'],1)
 assert.match(report(),/BOLETIM FINAL DOS PETS/)
 assert.equal(report(),'')
 const empty=make('Jogador',new Map(),new Map(),[],0)
 assert.equal(empty(),'')
 assert.match(boss,/if\(!runner\.replaced\)\{const report=petCareReport\(\);if\(report\)await reply/)
 assert.match(source,/petSwitches\.length \|\| petFalls\.length \|\| vitalHeals\.length/)
})
