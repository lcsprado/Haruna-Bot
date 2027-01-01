#!/usr/bin/env node
/**
 * Storage triage only. No DELETE, VACUUM, TRUNCATE, REINDEX, DROP, or migrations.
 * Execute ONLY when Aiven is RUNNING and the original alpha_prod_v2 is reachable.
 * Never print DATABASE_URL or player data. Cluster physical disk must be checked
 * separately using Aiven PRIMARY metrics; SQL sizes are not physical disk usage.
 */
import {Client} from 'pg'
import {pathToFileURL} from 'node:url'

export function capacityRisk(usedPercent){
 if(!Number.isFinite(usedPercent)||usedPercent<0||usedPercent>100)return 'UNKNOWN'
 return usedPercent>=85?'CRITICAL':usedPercent>=75?'HIGH':usedPercent>=65?'WARNING':'NORMAL'
}
export function mib(bytes){return Math.round((Number(bytes)||0)/1048576*100)/100}

const sql={
 identity:`SELECT current_database() db, current_user operator, pg_is_in_recovery() is_standby,
   current_setting('server_version') version, now() checked_at`,
 databases:`SELECT datname db, pg_database_size(oid)::bigint bytes
   FROM pg_database WHERE datallowconn ORDER BY bytes DESC`,
 top_tables:`SELECT s.schemaname, s.relname, s.n_live_tup::bigint live_estimate,
   s.n_dead_tup::bigint dead_estimate,
   s.last_autovacuum, s.last_autoanalyze,
   pg_total_relation_size(s.relid)::bigint total_bytes,
   pg_relation_size(s.relid)::bigint heap_bytes,
   pg_indexes_size(s.relid)::bigint index_bytes
   FROM pg_stat_user_tables s ORDER BY total_bytes DESC LIMIT 30`,
 top_indexes:`SELECT schemaname,tablename,indexname,pg_relation_size(indexrelid)::bigint bytes
   FROM pg_stat_user_indexes ORDER BY bytes DESC LIMIT 30`,
 wal_stats:`SELECT wal_records::bigint,wal_fpi::bigint,wal_bytes::numeric::text AS wal_bytes_since_reset,
   stats_reset FROM pg_stat_wal`,
 slots:`SELECT slot_name,slot_type,active,restart_lsn IS NOT NULL AS has_restart_lsn,
   CASE WHEN restart_lsn IS NOT NULL THEN pg_wal_lsn_diff(pg_current_wal_lsn(),restart_lsn)::numeric::text END AS retained_bytes_estimate
   FROM pg_replication_slots`,
 db_stats:`SELECT datname, temp_bytes::bigint, deadlocks::bigint,stats_reset FROM pg_stat_database
   WHERE datname=current_database()`,
}
export async function storageAudit(client){
 await client.query('BEGIN READ ONLY')
 try{
  await client.query("SET LOCAL statement_timeout = '7000ms'")
  const report={}
  const ident=(await client.query(sql.identity)).rows[0]
  if(ident.db!=='alpha_prod_v2'||ident.is_standby)throw Error('INVALID_TARGET: expected writable alpha_prod_v2')
  report.checkedAt=ident.checked_at
  report.database=ident.db
  report.source='SQL logical sizes, NOT Aiven physical disk; no filesystem/WAL archive visibility'
  for(const [name,query] of Object.entries(sql)){
   if(name==='identity')continue
   await client.query('SAVEPOINT audit_optional_view')
   try{
    const rows=(await client.query(query)).rows
    report[name]=rows.map(row=>Object.fromEntries(Object.entries(row).map(([k,v])=>{
     const isBytes=k.endsWith('_bytes')||k==='bytes'||k==='retained_bytes_estimate'
     return isBytes?[k+'_mib',mib(v)]:[k,v]
    })))
    await client.query('RELEASE SAVEPOINT audit_optional_view')
   }catch(err){
    await client.query('ROLLBACK TO SAVEPOINT audit_optional_view')
    await client.query('RELEASE SAVEPOINT audit_optional_view')
    // Some managed views require privileges. One failure must not abort all others.
    if(['42501','42703','42P01','42883'].includes(err.code)){
     report[name]={unavailable:true,reason:'restricted or unsupported PostgreSQL view'}
    }else throw err
   }
  }
  await client.query('COMMIT')
  return report
 }catch(err){await client.query('ROLLBACK').catch(()=>{});throw err}
}
async function main(){
 if(!process.env.DATABASE_URL){console.error('DATABASE_URL is required; no secrets printed');process.exitCode=2;return}
 const client=new Client({connectionString:process.env.DATABASE_URL,connectionTimeoutMillis:7000,application_name:'alpha-storage-audit-readonly'})
 try{await client.connect();console.log(JSON.stringify(await storageAudit(client),null,2))}
 catch(err){console.error('AUDIT_UNAVAILABLE:',err.code||err.message?.replace(/postgres(?:ql)?:\/\/[^\s]+/g,'[REDACTED_URI]')||'unknown');process.exitCode=1}
 finally{await client.end().catch(()=>{})}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main()
