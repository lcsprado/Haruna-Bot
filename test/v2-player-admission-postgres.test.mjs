import test from 'node:test';
import assert from 'node:assert/strict';
import pg from 'pg';
import {initPlayerAdmission,readPlayerAdmission,setPlayerAdmissionLimit} from '../src/neon/v2-player-admission.js';

const url=process.env.ALPHA_ADMISSION_TEST_DATABASE_URL;
test('global admission: concurrent last slot, existing accounts, identity merge and admin limit', {skip:!url}, async()=>{
 assert.equal(new URL(url).pathname,'/alpha_admission_test','Use only the dedicated disposable test database');
 const pool=new pg.Pool({connectionString:url,max:5});
 try{
   await pool.query('CREATE TABLE users(jid TEXT PRIMARY KEY)');
   await initPlayerAdmission(pool);
   await pool.query("INSERT INTO users SELECT 'player-'||n FROM generate_series(1,14) n");
   assert.deepEqual(await readPlayerAdmission(pool),{limit:15,registered:14,available:1});
   const attempts=await Promise.allSettled([
     pool.query("INSERT INTO users VALUES('candidate-a')"),
     pool.query("INSERT INTO users VALUES('candidate-b')")
   ]);
   assert.equal(attempts.filter(x=>x.status==='fulfilled').length,1);
   assert.equal(attempts.find(x=>x.status==='rejected').reason.code,'P1515');
   assert.deepEqual(await readPlayerAdmission(pool),{limit:15,registered:15,available:0});
   await pool.query("INSERT INTO users VALUES('player-1') ON CONFLICT(jid) DO UPDATE SET jid=EXCLUDED.jid");
   await assert.rejects(pool.query("INSERT INTO users VALUES('overflow')"),e=>e.code==='P1515');
   // Identity consolidation inserts the canonical JID and removes an old alias atomically.
   const client=await pool.connect();
   try{
     await client.query('BEGIN');
     await client.query("INSERT INTO users VALUES('canonical-1')");
     await client.query("DELETE FROM users WHERE jid='player-1'");
     await client.query('COMMIT');
   }catch(err){await client.query('ROLLBACK');throw err}
   finally{client.release()}
   assert.equal((await readPlayerAdmission(pool)).registered,15);
   await assert.rejects(setPlayerAdmissionLimit(pool,14),/inferior/);
   await assert.rejects(setPlayerAdmissionLimit(pool,0),/inteiro/);
   await setPlayerAdmissionLimit(pool,16);
   await initPlayerAdmission(pool);
   assert.equal((await readPlayerAdmission(pool)).limit,16);
   await pool.query("INSERT INTO users VALUES('last-slot')");
   assert.deepEqual(await readPlayerAdmission(pool),{limit:16,registered:16,available:0});
   await assert.rejects(pool.query("INSERT INTO users VALUES('overflow-again')"),e=>e.code==='P1515');
   console.log('ALPHA_V2_PLAYER_ADMISSION_OK');
 }finally{await pool.end()}
});
