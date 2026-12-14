// Global V2 player admission. A deferred constraint checks the final transaction,
// so canonical identity consolidation can replace an existing alias even at capacity.
// Every actual insert serializes on the single quota row, including direct SQL and Web.
export const DEFAULT_PLAYER_LIMIT=15;
export async function initPlayerAdmission(db){
 await db.query(`
 CREATE TABLE IF NOT EXISTS alpha_v2_admission (
   singleton BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK(singleton),
   player_limit INTEGER NOT NULL CHECK(player_limit BETWEEN 1 AND 1000),
   revision BIGINT NOT NULL DEFAULT 0
 );
 INSERT INTO alpha_v2_admission(singleton,player_limit) VALUES(TRUE,${DEFAULT_PLAYER_LIMIT})
 ON CONFLICT(singleton) DO NOTHING;
 CREATE OR REPLACE FUNCTION alpha_v2_check_player_admission() RETURNS trigger
 LANGUAGE plpgsql VOLATILE AS $$
 DECLARE cap INTEGER; used BIGINT;
 BEGIN
   -- UPDATE serializes concurrent commits; stronger isolation levels fail safely
   -- with a serialization error instead of counting a stale snapshot.
   UPDATE alpha_v2_admission SET revision=revision+1
    WHERE singleton=TRUE RETURNING player_limit INTO cap;
   IF NOT FOUND THEN RAISE EXCEPTION 'Controle de vagas indisponível.'; END IF;
   SELECT count(*) INTO used FROM users;
   IF used>cap THEN
     RAISE EXCEPTION USING ERRCODE='P1515',
       MESSAGE='Cadastro fechado: todas as vagas do Alpha Bot estão ocupadas.';
   END IF;
   RETURN NULL;
 END;
 $$;
 DO $$ BEGIN
   IF NOT EXISTS (SELECT 1 FROM pg_trigger
      WHERE tgrelid='users'::regclass AND tgname='alpha_v2_player_admission') THEN
     CREATE CONSTRAINT TRIGGER alpha_v2_player_admission
       AFTER INSERT ON users DEFERRABLE INITIALLY DEFERRED
       FOR EACH ROW EXECUTE FUNCTION alpha_v2_check_player_admission();
   END IF;
 END $$;
 `);
}
export async function readPlayerAdmission(db){
 const {rows:[row]}=await db.query(`SELECT player_limit,
   (SELECT count(*) FROM users)::integer AS registered
   FROM alpha_v2_admission WHERE singleton=TRUE`);
 if(!row)throw new Error('Controle de vagas indisponível.');
 const limit=Number(row.player_limit),registered=Number(row.registered);
 return {limit,registered,available:Math.max(0,limit-registered)};
}
export async function setPlayerAdmissionLimit(db,limit){
 if(!Number.isSafeInteger(limit)||limit<1||limit>1000)
   throw new Error('Informe um limite inteiro de 1 a 1000.');
 const client=await db.connect();
 try{
   await client.query('BEGIN');
   const result=await client.query('UPDATE alpha_v2_admission SET revision=revision+1 WHERE singleton=TRUE');
   if(result.rowCount!==1)throw new Error('Controle de vagas indisponível.');
   const current=await readPlayerAdmission(client);
   if(limit<current.registered)throw new Error('O limite não pode ser inferior às contas já cadastradas.');
   await client.query('UPDATE alpha_v2_admission SET player_limit=$1 WHERE singleton=TRUE',[limit]);
   await client.query('COMMIT');
   return {...current,limit,available:limit-current.registered};
 }catch(err){await client.query('ROLLBACK');throw err}
 finally{client.release()}
}
