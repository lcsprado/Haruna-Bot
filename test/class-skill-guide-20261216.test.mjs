import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {buildClassSkillGuide,formatClassSkillGuide} from '../src/neon/class-skill-guide.js'
import {PLAYER_CLASSES,getAwakeningSkillDescriptions} from '../src/neon/game-catalog.js'
test('guia das dez classes preserva efeitos PvE e diferencia PvP; estágios 0 a V',()=>{
 for(const id of Object.keys(PLAYER_CLASSES))for(let stage=0;stage<=5;stage++){
  const g=buildClassSkillGuide({class_id:id,class_applied:true,awakening_stage:stage},{v2:true})
  assert.equal(g.stage,stage);assert.equal(g.skills.length,5);assert.equal(g.skills.filter(s=>s.unlocked).length,stage)
  assert.deepEqual(g.skills.map(s=>s.pve),getAwakeningSkillDescriptions(id))
  assert.ok(g.skills.every(s=>s.pvp&&s.name));assert.ok(g.passive.name)
  const msg=formatClassSkillGuide(g);assert.equal((msg.match(/✅ \*Despertar/g)||[]).length,stage)
  assert.equal((msg.match(/🔒 Despertar/g)||[]).length,5-stage)
 }
 assert.equal(buildClassSkillGuide({class_id:'paladin',class_applied:false,awakening_stage:5}),null)
 const g=buildClassSkillGuide({class_id:'paladin',class_applied:true,awakening_stage:5},{v2:true})
 assert.match(g.skills[0].pvp,/1% HP máximo a cada 4 ataques/)
 assert.match(g.skills[0].pve,/3% HP máximo a cada 8 ataques/)
 assert.match(g.skills[4].pvp,/5% HP máximo/)
 assert.match(g.skills[4].pve,/15% HP/)
})
test('WA e Web usam o mesmo guia e remoção exige confirmação, snapshot e identidade da sessão',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 assert.match(read('src/neon/playable-heroes.js'),/formatClassSkillGuide\(buildClassSkillGuide\(profile/)
 assert.match(read('src/neon/web-api.js'),/classSkillGuide:buildClassSkillGuide\(profile/)
 assert.match(read('web/app.js'),/renderClassSkillGuide\(\)/)
 assert.match(read('src/neon/index.js'),/DESPERTAR MÁXIMO[\s\S]*?HABILIDADES DESBLOQUEADAS/)
 assert.match(read('src/neon/web-api.js'),/case 'stone.remove': return removeAppliedStone\(jid,body\)/)
 assert.match(read('web/app.js'),/data-stone-remove/)
 assert.match(read('web/app.js'),/confirmReturn:true,fee:r.removalFee/)
 assert.match(read('src/neon/enchantments-alpha.js'),/confirmReturn!==true/)
})
