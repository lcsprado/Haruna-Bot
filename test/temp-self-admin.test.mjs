import test from 'node:test'
import assert from 'node:assert/strict'
import {tempSelfAdminMode,tempSelfAdminAuthorized,tempSelfAdminFlowAllowed,tempSelfAdminTargetAllowed,TEMP_SELF_ADMIN_DATABASE,TEMP_SELF_ADMIN_KEY} from '../src/neon/temp-self-admin.js'
const actor='5511999999999@s.whatsapp.net',other='5511888888888@s.whatsapp.net'
const env={ALPHA_DATASET_MODE:'TEMPORARY_20261225'}
test('exact dataset and canonical enrolled actor required; only verified Alpha group',async()=>{
 let calls=0
 const db={query:async(sql,args)=>{calls++;assert.match(sql,/current_database\(\)=\$3/);assert.match(sql,/NOT u.banned/);assert.match(sql,/t.value \? u.jid/);assert.match(sql,/support_blocked_alpha_group_jid/);assert.deepEqual(args.slice(0,3),[actor,TEMP_SELF_ADMIN_KEY,TEMP_SELF_ADMIN_DATABASE]);return {rowCount:!args[3]||args[4]==='12345@g.us'?1:0}}}
 assert.equal(tempSelfAdminMode({ALPHA_DATASET_MODE:'TEMPORARY_other'}),false)
 assert.equal(await tempSelfAdminAuthorized(db,{actor,isGroup:false,env:{}}),false)
 assert.equal(await tempSelfAdminAuthorized(db,{actor,isGroup:true,env}),false)
 assert.equal(await tempSelfAdminAuthorized(db,{actor:'1234@lid',isGroup:false,env}),false)
 assert.equal(calls,0)
 assert.equal(await tempSelfAdminAuthorized(db,{actor,isGroup:false,env}),true)
 assert.equal(calls,1)
 assert.equal(await tempSelfAdminAuthorized(db,{actor,isGroup:true,chat:'12345@g.us',env}),true)
 assert.equal(await tempSelfAdminAuthorized(db,{actor,isGroup:true,chat:'99999@g.us',env}),false)
 assert.equal(await tempSelfAdminAuthorized({query:async()=>({rowCount:0})},{actor,isGroup:false,env}),false)
})
test('reject cross-account flow and global commands even when stored',()=>{
 for(const stage of ['admin_main','admin_groups','admin_events','admin_settings','admin_orders','admin_admission','admin_player_target','admin_v2_roster','admin_v2_web_summon_confirm'])assert.equal(tempSelfAdminFlowAllowed({stage,data:{target:actor}},actor),false,stage)
 for(const action of ['activategroup','blockgroup','approveorder','setprice','setlink','daritem'])assert.equal(tempSelfAdminFlowAllowed({stage:'admin_confirm',data:{target:actor,action}},actor),false,action)
 for(const stage of ['admin_players','admin_v2_pet_action','admin_v2_grant_confirm','admin_v2_mission_confirm']){assert.equal(tempSelfAdminFlowAllowed({stage,data:{target:actor}},actor),true);assert.equal(tempSelfAdminFlowAllowed({stage,data:{target:other}},actor),false)}
 assert.equal(tempSelfAdminFlowAllowed({stage:'admin_confirm',data:{target:actor,action:'setnivel'}},actor),true)
 assert.equal(tempSelfAdminTargetAllowed({actor,selfOnly:true},other),false)
 assert.equal(tempSelfAdminTargetAllowed({actor,selfOnly:true},actor),true)
 assert.equal(tempSelfAdminTargetAllowed({actor,isOwner:true},other),true)
})
