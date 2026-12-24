import test from 'node:test'
import assert from 'node:assert/strict'
import {NATAL_NOEL_BLADE,natalNoelBladeEquipment,natalNoelBladeStats,grantNatalNoelBlade} from '../src/neon/natal-noel-blade-v2.js'
import {equipmentGrowthMultiplier} from '../src/neon/equipment-growth-v2.js'
import {V2_NEW_RAID_WEAPONS} from '../src/neon/v2-raid-weapon-builds.js'
import {readFileSync} from 'node:fs'
test('Natal: estrela e nível são independentes; evolução normal V2',()=>{
 assert.equal(NATAL_NOEL_BLADE.initialStars,1)
 assert.equal(NATAL_NOEL_BLADE.initialLevel,1)
 assert.equal(NATAL_NOEL_BLADE.maxLevel,10)
 assert.deepEqual(natalNoelBladeEquipment(false),{})
 assert.equal(natalNoelBladeEquipment(true)[NATAL_NOEL_BLADE.id].atk,81)
 assert.deepEqual(natalNoelBladeStats(1),{level:1,stars:1,atk:81,def:0,hp:25,spd:0,crit:.01})
 assert.deepEqual(natalNoelBladeStats(1,5),{level:1,stars:5,atk:228,def:0,hp:70,spd:0,crit:.0281})
 assert.deepEqual(natalNoelBladeStats(10,5),{level:10,stars:5,atk:235,def:0,hp:73,spd:0,crit:.029})
 assert.ok(natalNoelBladeStats(1,5).atk<natalNoelBladeStats(10,5).atk)
 assert.throws(()=>natalNoelBladeStats(1,6),/inválida/)
 for(let lv=1;lv<=10;lv++)for(let st=2;st<=5;st++)assert.ok(natalNoelBladeStats(lv,st).atk>=natalNoelBladeStats(lv,st-1).atk)
 assert.throws(()=>natalNoelBladeStats(11),/inválido/)
})
test('Natal: dez lendárias de Raid V2 superam a Lâmina em ATK no mesmo nível e estrelas',()=>{
 // Bases legadas de Raid ainda válidas na V2, verificadas no catálogo e db.js.
 const base=[['exterminadora_eclipse',135],['espada_aurora',125],['foice_abismo',118],['machado_tita',110],['lamina_caos',102]]
 const candidates=[...base,...V2_NEW_RAID_WEAPONS.filter(w=>w.rarity==='legendary').map(w=>[w.id,w.atk])]
 const top=candidates.sort((a,b)=>b[1]-a[1]).slice(0,10)
 assert.equal(top.length,10)
 for(let level=1;level<=10;level++)for(const [id,atk] of top){
  assert.ok(Math.round(atk*equipmentGrowthMultiplier(level,5,true,id))>natalNoelBladeStats(level,5).atk,id)
 }
})
test('Natal: concessão não executa fora da janela ou sem autorização',async()=>{
 const c={query:()=>{throw Error('SQL não deveria ser chamado')}}
 await assert.rejects(grantNatalNoelBlade(c,'synthetic',{enabled:false,now:Date.parse('2026-12-25T03:00:00Z')}),/indisponível/)
 await assert.rejects(grantNatalNoelBlade(c,'synthetic',{enabled:true,now:Date.parse('2026-12-24T03:00:00Z')}),/indisponível/)
})
test('Natal: modelo usa catálogo e crescimento efetivos do motor V2',()=>{
 const db=readFileSync(new URL('../src/neon/db.js',import.meta.url),'utf8')
 assert.match(db,/\.\.\.natalNoelBladeEquipment\(classesOnlyRebootEnabled\(\)\)/)
})

test('Natal: ★5 Lv.10 fica entre ★2 e ★3 do Matador de Serafins, sem vantagem de ATK sobre as lendárias ofensivas de Raid superiores',()=>{
 const ref=V2_NEW_RAID_WEAPONS.find(w=>w.id==='raid_v2_machado_querubim')
 const atk=st=>Math.round(ref.atk*equipmentGrowthMultiplier(10,st,true,ref.id))
 assert.ok(natalNoelBladeStats(10,5).atk>atk(2));assert.ok(natalNoelBladeStats(10,5).atk<atk(3))
})
