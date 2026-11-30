import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {renderProfileCard} from '../src/neon/profile-card.js'
import {v2TravelSettlement} from '../src/neon/reboot-transport-policy.js'

test('card de perfil renderiza os sistemas atuais',async()=>{
  const png=await renderProfileCard({
    name:'Jogador',title:'Veterano',badge:'Fundador',level:42,exp:2100,
    hp:90,maxHp:120,atk:55,def:40,spd:30,wins:12,losses:3,
    combatRank:2,economyRank:4,players:100,balance:50000,patrimony:250000,
    streak:8,bestStreak:20,weapon:'Espada',armor:'Armadura',clan:'Trevo',
    home:'Mansão',cars:5,motorcycles:6,businesses:3,career:'Gerente',
    pet:'Alpha (dragao, nv. 10)',achievements:['⚔️ LUTADOR']
  })
  assert.ok(Buffer.isBuffer(png))
  assert.deepEqual([...png.subarray(0,8)],[137,80,78,71,13,10,26,10])
  assert.ok(png.length>10000)
})

test('aliases documentados da roleta coletiva possuem dispatch',async()=>{
  const source=await readFile(new URL('../src/neon/index.js',import.meta.url),'utf8')
  assert.match(source,/\['roleta','roletagrupo'\]/)
  assert.match(source,/\['apostar','entrarroleta'\]/)
  assert.match(source,/\['girar','girarroleta'\]/)
})

test('statuspet é documentado e usa o mesmo status de meupet',async()=>{
  const source=await readFile(new URL('../src/neon/index.js',import.meta.url),'utf8')
  assert.match(source,/\*!meupet\* \/ \*!statuspet\*/)
  assert.match(source,/cmd==='meupet'\|\|cmd==='statuspet'/)
})

test('energia do pet possui descanso e custo transacional no Boss',async()=>{
  const dbSource=await readFile(new URL('../src/neon/db.js',import.meta.url),'utf8')
  const gamesSource=await readFile(new URL('../src/neon/games.js',import.meta.url),'utf8')
  const indexSource=await readFile(new URL('../src/neon/index.js',import.meta.url),'utf8')
  assert.match(dbSource,/descansar:\{hunger:-5,hygiene:0,energy:30,xp:0,rest:true\}/)
  assert.match(dbSource,/last_rest BIGINT NOT NULL DEFAULT 0/)
  assert.match(gamesSource,/Number\(petRow\.energy\)<2/)
  assert.match(gamesSource,/async function persistBossCombatPet\(c,jid,pet\)\{\s*return persistIdentifiedCombatPet\(c,jid,pet\)/)
  assert.match(gamesSource,/pet.energy=Number\(pet.energy\)-2\s*await persistBossCombatPet\(c,jid,pet\)/)
  assert.match(gamesSource,/UPDATE pets SET hp=LEAST\(max_hp,\$1\),energy=LEAST\(\$4\+GREATEST\(0,level-1\)\*2,\$2\) WHERE jid=\$3 AND species=\$5/)
  assert.match(gamesSource,/UPDATE pet_collection SET hp=LEAST\(max_hp,\$1\),energy=LEAST\(\$5\+GREATEST\(0,level-1\)\*2,\$2\) WHERE id=\$3 AND jid=\$4 AND species=\$6/)
  assert.match(indexSource,/\*!descansar\* — recupera energia e HP do pet/)
  assert.match(dbSource,/export function petMaxHp\(level=1,xp=0,species='cachorro'\)/)
  assert.match(dbSource,/const profile=PET_HP_PROFILES/)
  assert.match(dbSource,/profile\.base\+\(lv-1\)\*profile\.growth/)
  assert.match(indexSource,/petMaxHp\(p\.level,p\.xp,p\.species\)/)
})

test('Boss distribui dinheiro, XP e drops por colocação na mesma transação',async()=>{
  const dbSource=await readFile(new URL('../src/neon/db.js',import.meta.url),'utf8')
  const gamesSource=await readFile(new URL('../src/neon/games.js',import.meta.url),'utf8')
  assert.match(dbSource,/armadura_golem.*Armadura do Golem Ancestral/)
  assert.match(dbSource,/martelo_golem.*Martelo do Golem Ancestral/)
  assert.match(gamesSource,/const BOSS_PLACEMENT=/)
  assert.match(gamesSource,/150000\*share/)
  assert.match(gamesSource,/grantExpInTransaction\(c,p\.jid,await halloweenPveXp\(c,p\.jid,exp\)\)/)
  assert.match(gamesSource,/caixa_epica/)
  assert.match(gamesSource,/giveBossDrops\(c,p\.jid,position,pb\.drop,'weekly-boss:'/)
  assert.match(gamesSource,/mode:'weekly'/)
  assert.match(gamesSource,/mode:'common'/)
  assert.match(gamesSource,/weeklyCompleted:s\.mode==='weekly'/)
  assert.match(gamesSource,/weekly\?'boss_weekend':\(eventMode\?'boss_event_eclipse_v2':'boss_common'\)/)
  assert.doesNotMatch(gamesSource,/await clearGame\(c,chat,'boss'\)[\s\S]{0,100}dead:true/)
})

test('Boss legado é normalizado antes de permitir outra sessão semanal',async()=>{
  const games=await readFile(new URL('../src/neon/games.js',import.meta.url),'utf8')
  assert.match(games,/async function loadWeeklyBoss\(c,weekend/)
  assert.match(games,/s\.mode='weekly'; s\.weeklyCompleted=false/)
  assert.match(games,/!s\.mode&&Number\(s\.maxHp\)>=25000/)
})

test('Boss permite preservar o pet e petaventura consome toda a energia',async()=>{
  const dbSource=await readFile(new URL('../src/neon/db.js',import.meta.url),'utf8')
  const gamesSource=await readFile(new URL('../src/neon/games.js',import.meta.url),'utf8')
  const indexSource=await readFile(new URL('../src/neon/index.js',import.meta.url),'utf8')
  assert.match(gamesSource,/attackBoss\(chat,jid,name,usePet=true,options=\{\}\)/)
  assert.match(indexSource,/atacar sempet/)
  assert.match(indexSource,/normalizeItemText\(args\[0\]\|\|''\)/)
  assert.doesNotMatch(indexSource,/\bnormalize\(args\[0\]/)
  assert.match(gamesSource,/const petUnavailable=petNoEnergy\|\|petNoHp\|\|Boolean\(usePet&&!petRow\)/)
  assert.match(gamesSource,/let pet=petUnavailable\?null:petRow/)
  assert.doesNotMatch(gamesSource,/pet\.energy\)<2\) throw new Error/)
  assert.match(indexSource,/continuará atacando sozinho, sem o bônus dele/)
  assert.match(indexSource,/petAdventure\(sender\)/)
  assert.match(dbSource,/export async function petAdventure\(jid\)/)
  assert.match(dbSource,/energySpent:energy/)
  assert.match(dbSource,/UPDATE pets SET energy=LEAST/)
  assert.match(dbSource,/pet_adventure/)
})

test('rendas de trabalho, frotas e negócios descontam imposto de 10%',async()=>{
  const dbSource=await readFile(new URL('../src/neon/db.js',import.meta.url),'utf8')
  const progression=await readFile(new URL('../src/neon/progression.js',import.meta.url),'utf8')
  const indexSource=await readFile(new URL('../src/neon/index.js',import.meta.url),'utf8')
  assert.match(dbSource,/const taxRate=classesOnlyRebootEnabled\(\)\?10:Math\.min\(100,10\*Math\.max\(1,Number\(taxMultiplier\)\|\|1\)\)/)
  assert.match(dbSource,/const tax=Math\.floor\(gross\*\(taxRate\/100\)\)/)
  assert.match(dbSource,/income_tax[\s\S]{0,180}TAXADE te pegou \$\{taxRate\}% \| trabalho/)
  assert.equal((progression.match(/v2TravelSettlement\(gross,\{legacyTaxMultiplier:taxMultiplier\}\)/g)||[]).length,2)
  assert.deepEqual(v2TravelSettlement(1000,{enabled:false}),{gross:1000,tax:100,taxRate:10,operating:0,total:900})
  assert.deepEqual(v2TravelSettlement(1000,{enabled:true}),{gross:1000,tax:100,taxRate:10,operating:150,total:750})
  assert.match(progression,/TAXADE te pegou \$\{taxRate\}% \| iFood/)
  assert.match(progression,/TAXADE te pegou \$\{taxRate\}% \| Uber/)
  assert.match(progression,/TAXADE te pegou 10% \| negócios/)
  assert.match(indexSource,/TAXADE te pegou/)
})

test('depositar total resolve o saldo dentro da transação',async()=>{
  const dbSource=await readFile(new URL('../src/neon/db.js',import.meta.url),'utf8')
  const indexSource=await readFile(new URL('../src/neon/index.js',import.meta.url),'utf8')
  assert.match(dbSource,/depositAll=\['total','tudo'\]/)
  assert.match(dbSource,/FOR UPDATE[\s\S]{0,160}if\(depositAll\) amount=Number\(w\?\.cash\|\|0\)/)
  assert.match(indexSource,/depositAll\?\s*'total':parseAmount/)
  assert.match(indexSource,/\*!depositar total\*/)
})

test('nomepet troca o nome por R$ 1.000 de forma transacional',async()=>{
  const dbSource=await readFile(new URL('../src/neon/db.js',import.meta.url),'utf8')
  const indexSource=await readFile(new URL('../src/neon/index.js',import.meta.url),'utf8')
  assert.match(dbSource,/export async function renamePet\(jid,name,petId=null\)/)
  assert.match(dbSource,/const fee=1000/)
  assert.match(dbSource,/SELECT \* FROM pets WHERE jid=\$1 FOR UPDATE/)
  assert.match(dbSource,/SELECT \* FROM pet_collection WHERE jid=\$1 AND active=TRUE/)
  assert.match(dbSource,/type,note\)[\s\S]{0,80}'pet_rename'/)
  assert.match(indexSource,/\*!nomepet NovoNome\* \/ \*!petnome NovoNome\* — troca o nome por R\$ 1\.000/)
  assert.match(indexSource,/renamePet\(sender,newName\)/)
})

test('dormir protege de batalha e roubo antes do cooldown e concede XP ao acordar',async()=>{
  const dbSource=await readFile(new URL('../src/neon/db.js',import.meta.url),'utf8')
  const gamesSource=await readFile(new URL('../src/neon/games.js',import.meta.url),'utf8')
  const indexSource=await readFile(new URL('../src/neon/index.js',import.meta.url),'utf8')
  assert.match(dbSource,/CREATE TABLE IF NOT EXISTS player_sleep/)
  assert.match(dbSource,/export async function startPlayerSleep\(jid,hours=1\)/)
  assert.match(dbSource,/export async function resolvePlayerSleep\(jid\)/)
  assert.match(dbSource,/recoverPetEnergyFromSleep/)
  assert.match(dbSource,/playerHpGained/)
  assert.match(dbSource,/petHpGained/)
  assert.match(dbSource,/UPDATE stats SET hp=\$1,updated_at=/)
  assert.match(indexSource,/Você: \*\+1 HP por minuto dormido\*/)
  assert.match(indexSource,/Pet: \*\+1 HP e \+1 energia por minuto dormido\*/)
  assert.ok(dbSource.indexOf("dormindo e não pode ser atacada")<dbSource.indexOf("claimCooldown(client,`battle:"))
  assert.ok(dbSource.indexOf("dormindo e não pode ser roubada")<dbSource.indexOf("claimCooldown(client,`rob:"))
  assert.match(indexSource,/\*!dormir\* — descansa protegido/)
  assert.match(indexSource,/sleepAllowed=new Set/)
  assert.match(indexSource,/startPlayerSleep\(sender,hours\)/)
  const sleepDispatch=indexSource.indexOf("if(['dormir','sono'].includes(cmd))")
  const licenseGate=indexSource.indexOf("if(isGroup && !isOwner && !['termos'")
  assert.ok(sleepDispatch>0 && sleepDispatch<licenseGate,'!dormir deve ser despachado antes da licença do grupo')
  assert.match(indexSource,/if\(sleep\?\.woke\) continue/)
  assert.match(gamesSource,/dormindo e não pode atacar o Boss agora/)
  assert.match(dbSource,/dormindo e não pode disputar duelo de pets agora/)
})
test('regressões conhecidas de escopo não reaparecem',async()=>{
  const source=await readFile(new URL('../src/neon/index.js',import.meta.url),'utf8')
  assert.match(source,/const text=fixed\[cmd\][\s\S]{0,160}mentions:\[target\]/)
  assert.match(source,/handleQuickGameFlow\(\{sock,chat,sender,body,reply,msg,isOwner,isGroup\}\)/)
  assert.ok(
    source.indexOf('function petStatusBonus') < source.indexOf('async function start()'),
    'petStatusBonus precisa estar no escopo do dispatcher principal'
  )
  assert.match(source,/async function showMainMenu\(chat,sender,reply\)/)
  assert.doesNotMatch(source,/await mainMenu\(\)/)
})


test('roleta não mostra aviso de giro programado em nenhum caminho',async()=>{
  const source=await readFile(new URL('../src/neon/index.js',import.meta.url),'utf8')
  const games=await readFile(new URL('../src/neon/games.js',import.meta.url),'utf8')
  assert.doesNotMatch(source,/GIRO ESPECIAL PROGRAMADO/i)
  assert.match(source,/🎉 Você ganhou R\$ \$\{fmt\(r\.payout\)\}! Lucro: R\$ \$\{fmt\(r\.profit\)\}/)
  assert.match(source,/🏆 ganhou R\$ \$\{fmt\(x\.payout\)\}/)
  assert.match(source,/💸 Você perdeu R\$ \$\{fmt\(r\.amount\)\}/)
  assert.match(games,/if\(payout\) await credit\(c,jid,payout,'roleta'\)/)
})
