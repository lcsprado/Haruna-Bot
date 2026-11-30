// Change only the level-growth component. Earned awakenings, base class
// bonuses and any other legitimate permanent modifiers stay exactly once.
export function ownerLevelStats(stats,currentLevel,targetLevel){
  if(![currentLevel,targetLevel].every(n=>Number.isInteger(n)&&n>=1&&n<=999))
    throw new Error('Nível inválido.')
  const delta=targetLevel-currentLevel
  const out={}
  for(const [key,column,growth] of [['maxHp','max_hp',8],['atk','atk',2],['def','def',1],['spd','spd',1]]){
    const value=Number(stats?.[column])
    if(!Number.isSafeInteger(value)||value<1)throw new Error('Atributos inválidos.')
    out[key]=value+delta*growth
    // Refuse inconsistent stored attributes instead of clipping earned bonuses.
    if(out[key]<1||!Number.isSafeInteger(out[key]))throw new Error('Atributos incompatíveis com o nível solicitado.')
  }
  return out
}
