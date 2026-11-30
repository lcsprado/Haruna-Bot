// Apresentação WhatsApp do Bingo Alpha; não altera estado, saldo ou sorteio.
import {BINGO_FLASH} from './reboot-bingo-flash-20261130.js';
import {V2_BINGO} from './reboot-bingo-policy.js';
const money=x=>'R$ '+Number(x).toLocaleString('pt-BR');
const clock=ms=>new Date(Number(ms)).toLocaleTimeString('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit'});
const number=n=>String(n).padStart(2,'0');
const safeName=name=>String(name||'Jogador').replace(/[\r\n*`_~]/g,' ').trim().slice(0,50)||'Jogador';
function situation(s){
 if(s.phase==='completed')return '🏁 Sorteio encerrado';
 if(s.phase==='cancelled')return '🚫 Bingo cancelado';
 if(s.phase==='running')return '🟢 Sorteio em andamento';
 if(s.phase==='registration')return '⏰ Sorteio às '+clock(s.startAt)+' (Brasília)';
 return '⏳ Aguardando sorteio';
}
function prizeText(s){
 if(s.flash)return ['🏆 *PREMIAÇÃO — CARTELA CHEIA*',...BINGO_FLASH.prizes.map((p,i)=>['🥇','🥈','🥉'][i]+' '+money(p.amount)+' + '+p.quantity+' '+(p.item==='caixa_epica'?'caixas épicas':p.quantity===1?'caixa rara':'caixas raras'))].join('\n');
 return ['🏆 *PREMIAÇÃO*','1 linha: '+money(V2_BINGO.milestones.row.cash),'2 linhas: '+money(V2_BINGO.milestones.twoRows.cash),'Cartela cheia: '+money(V2_BINGO.milestones.full.cash)].join('\n');
}
export function formatBingoCard(s,{name,purchase=false}={}){
 if(!s?.available)return '🎰 *BINGO ALPHA*\n\nNenhuma edição agendada no momento.';
 if(!Array.isArray(s.card)||s.card.length!==9){
  const open=s.phase==='registration';
  return ['🎰 *BINGO ALPHA*','',open?'🎟️ Você ainda não tem cartela.':'🎟️ Você não possui cartela nesta edição.',open?'💰 Cartela: *'+money(s.price)+'* • uma por jogador.':'🔒 Inscrições encerradas.',open?'✅ Digite *!bingo* para comprar sua cartela.':'',situation(s),'🔢 Bolas: *'+(s.drawn?.length||0)+'/'+s.numberCount+'*','',prizeText(s)].filter((x,i,a)=>x||a[i-1]!== '').join('\n');
 }
 const drawn=new Set(s.drawn||[]);
 const marked=s.card.map(n=>n===null||drawn.has(n));
 const lines=[[0,1,2],[3,4,5],[6,7,8]].filter(row=>row.every(i=>marked[i])).length;
 const cell=i=>s.card[i]===null?' LIV ':' '+(marked[i]?'●':'○')+number(s.card[i])+' ';
 const row=i=>'│'+[0,1,2].map(j=>cell(i+j)).join('│')+'│';
 const output=[];
 if(purchase)output.push(s.alreadyOwned?'✅ *CARTELA JÁ REGISTRADA!* Nenhum novo valor foi debitado.':'✅ *CARTELA CONFIRMADA!* '+money(s.price)+' debitados.', '');
 output.push('🎟️ *BINGO ALPHA — SUA CARTELA*','👤 *'+safeName(name)+'*','', '```','┌─────┬─────┬─────┐',row(0),'├─────┼─────┼─────┤',row(3),'├─────┼─────┼─────┤',row(6),'└─────┴─────┴─────┘','```','🟢 ● Marcado   ⚪ ○ Pendente   ⭐ LIV Grátis','🔢 Últimos sorteados: '+((s.drawn||[]).slice(-6).map(number).join(' • ')||'Aguardando'),'📊 Bolas: *'+(s.drawn?.length||0)+'/'+s.numberCount+'*  •  ✅ Linhas: *'+lines+'/3*',situation(s),'',prizeText(s));
 if(s.flash&&Object.keys(s.prizes||{}).length){output.push('','🏅 *CLASSIFICAÇÃO*',...Object.entries(s.prizes).map(([rank,p])=>rank+'º — '+safeName(p.name)+' • '+money(p.amount)));}
 if(s.phase==='cancelled'&&s.flash)output.push('💰 Valor da cartela devolvido.');
 return output.join('\n');
}
