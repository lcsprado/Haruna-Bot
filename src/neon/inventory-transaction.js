import {retryBossDeadlock} from './boss-deadlock-retry.js'

// The Raid round locks users before stats/inventory. Match that order for
// box opening and sales, including cash-only or item-only rewards.
// Retry the entire unit only for a confirmed PostgreSQL deadlock rollback.
// No WhatsApp replies, external actions or cached flow mutations belong here.
export async function runInventoryTransaction(pool,jid,action,options={}){
  const {maxRetries=3,sleep,random,onRetry=({attempt,waitMs})=>console.warn('[Inventario] 40P01 revertido; nova tentativa',attempt,'em',waitMs,'ms')}=options
  return retryBossDeadlock(async()=>{
    const client=await pool.connect()
    let began=false,releaseError
    try{
      await client.query('BEGIN')
      began=true
      const owner=await client.query('SELECT jid FROM users WHERE jid=$1 FOR UPDATE',[jid])
      if(owner.rowCount!==1)throw new Error('Personagem não encontrado.')
      const result=await action(client)
      await client.query('COMMIT')
      began=false
      return result
    }catch(error){
      if(!began){
        // No confirmed rollback: never retry an ambiguous connection failure.
        throw new Error('Não foi possível iniciar a operação de inventário.',{cause:error})
      }
      try{await client.query('ROLLBACK')}
      catch(rollbackError){
        releaseError=rollbackError
        throw new Error('Falha ao reverter a operação de inventário; não repetida.',{cause:error})
      }
      throw error
    }finally{
      client.release(releaseError)
    }
  },{maxRetries,sleep,random,onRetry})
}
