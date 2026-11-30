# CONTINUIDADE — ponto de retomada Alpha Bot
Atualizado 30/11/2026. Leia com AGENTS.md, STATUS_V2.md e CHANGELOG.md. Este arquivo é operacional, não autorização implícita.

## Última tarefa — estrutura permanente de memória
- Pedido aprovado: não perder contexto ao trocar de chat. Atualizar documentação do GitHub; não mexer no jogo, banco ou executar deploy.
- Estado: reconstrução inicial dos quatro documentos; alterações exclusivamente Markdown, status antigo preservado em arquivo histórico. Auditoria de código/PRs/deploys feita por leitura. Base antes da documentação: `e7d31378f734a2f5e8a49470f8bd22062db0a097`.
- Evidência: Render summoner 7 live `e7d31378f734a2f5e8a49470f8bd22062db0a097`; Vercel alpha-web-rpg READY `e667f34c98689d31432cbc8611b3cda61dabfb7d`; banco Aiven de produção acessível em leitura. Verificar novamente em cada sessão.
- Pendência externa: colocar a instrução de retomada nas configurações do projeto RPG git do ChatGPT (não há confirmação de edição dessas configurações nesta tarefa).
- Não há autorização genérica para novas mudanças de jogo. Não recomeçar desenvolvimento já integrado.

## Incidente atual — abertura de caixas / deadlock
- 30/11/2026 16:24 BRT — PR #481 integrado e publicação autorizada pelo dono. Merge ad1403817ccf680f1b413de7aad2f1f92b392dc2, Render summoner 7 deploy dep-dc6sqf56e07s73atrc10 confirmado live às 16:24:22, build OK, HTTP iniciado e banco conectado. CI do candidato: 37 checks aprovados, 1 ignorado, 0 falhas; suíte específica 78/78. Bingo concluído antes do deploy; dois Raidlotes ativos, com retomada persistente prevista no código. Nenhuma alteração manual no banco nesta publicação; Web não republicada, pois usa a API do mesmo backend e não houve mudança de frontend. Rollback: deploy anterior e7d31378. Pós-deploy: WhatsApp autenticado às 16:24:50, comandos e menus enviados nos logs; agendamento Eclipse 20h–20h45 confirmado na inicialização, anúncios prévios não repetidos. Banco mostrou duas tentativas de Raid (10 e 20) concluídas após o live e os dois pacotes Raidlote permaneceram running. Falta validar abertura de caixa real por jogador; não executar transação de teste em conta real. Não declarar ausência global de deadlocks.
- 30/11 — PR #481 (fix/v2-inventory-deadlock-20261130, 7a27110): candidato corrige abertura de caixas e vendas unitárias/em lote (WA/Web) com lock users antes de inventário/stats/saldo e retry de transação inteira exclusivamente após 40P01 e rollback confirmado, até 3 novas tentativas. Sem retry de erro de negócio ou rollback falho; nenhuma alteração de recompensas, esquema ou fluxo de venda. CI inicial 2f4994d: sintaxe OK; 8 testes unitários (incluindo Boss retry) aprovados; 1 teste PostgreSQL descartável aprovado (abertura real concorrente com lock estilo Raid, EXP e reversão de crédito com SQLSTATE 40P01); 68/69 regressões aprovadas, 1 asserção literal antiga sobre wrapper de transação falhou. Asserção atualizada em 7a27110, preservando verificações de atomicidade. CI mais recente https://github.com/lcsprado/Haruna-Bot/actions/runs/46493735699: concluído com sucesso; 8 unitários + 1 PostgreSQL real isolado + 69 regressões = 78 aprovados, 0 falhas. Checks do SHA na última leitura: 36 aprovados, 1 ignorados, 1 em execução, 0 na fila, 0 falhas. PR aberto, sem merge/deploy. Próximo: conferir CI final, revisar diff, não fazer merge/deploy sem autorização de publicação e avaliação de atividades ativas. Render permanece e7d31378; Vercel e667f34c na leitura anterior. Correção cobre caminhos citados, não certifica ausência de deadlocks globais. Concessão administrativa de consumíveis explicitamente pedida realizada separadamente em produção; sem avisos externos; não guardar inventário individual no GitHub.
- 30/11/2026 16:01 BRT — deadlock em abertura de caixa épica via WA. Confirmado Render live e7d31378: log 19:01:09Z, PostgreSQL 40P01 em applyExp (db.js:2361), chamado por openLootBoxes (db.js:4466), handleQuickGameFlow (index.js:9432); bloqueio circular de duas transações na linha de users. openLootBoxes bloqueia inventário antes de aplicar EXP; transaction executa ROLLBACK em erro. Saldo de caixas preservado na leitura pós-falha. Transação concorrente exata e crédito de venda anterior ainda não identificados; não compensar sem evidência. pg_stat_database registrou 589 deadlocks acumulados sem janela de reset informada. Próximo: identificar ordem de locks em fluxos concorrentes (inventário, users, wallets, stats), padronizar bloqueios e avaliar retry limitado só após rollback confirmado; teste concorrente PostgreSQL isolado WA/Web, sem duplicar prêmios ou vendas. Nenhuma correção de código, SQL de escrita, teste em produção ou deploy executado.

## 30/11 — auditoria dos Despertares
- 30/11 — auditoria somente leitura de Despertar I–V no Render live ad14038 e Aiven alpha_prod_v2. Quatro jogadores Lv25+, 15 pagamentos II–V únicos nos valores V2 (12k/30k/65k/120k); três estágios V, um IV; checkpoints atuais coerentes com stage. Reconstituição do período IV→V revelou um caso em que histórico disponível não demonstra requisitos: 8 Raids Lv60+ e 8 cooperativas versus 15 e 10 exigidas pelo caminho na conclusão; outros dois registros V demonstram requisitos de Raid e coop, mas não foi possível reconstruir todos os contadores de PvP e alterações administrativas/históricas. Não presumir fraude, bug na validação nem rebaixar estágios; investigar trilha de alterações e preservar progresso. Código valida nível, missões e saldo na mesma transação do pagamento/atributos/checkpoint; registra coop para stage 4 na vitória Lv60+ com 2 jogadores de 2%+; Raidlote excluído pelo filtro de notas. Habilidades PvE recebem estágio e PvP tem tratamento próprio; CI Class awakening and round-robin audit do SHA publicado aprovado, não substitui teste real de todas as skills ou evolução Web/WA. Pendência: auditar integridade de contadores históricos e mecanismos administrativos, distinguir inconsistência de dados de erro atual, testar evolução e cada skill em banco descartável antes de corrigir. Nenhum dado de jogador, código ou deploy alterado.

## Fila de acompanhamento (não executar sem escopo)
| Prioridade | Assunto | Estado / próximo passo |
| --- | --- | --- |
| Alta | Eclipse 30/11 20h–20h45 | #478 integrado; verificar execução, avisos, dano e liquidação após horário. Não criar segunda edição por engano. |
| Alta | Bingo 30/11 | #479 e #480 integrados; verificar deploy real da cartela e estado do sorteio antes de reiniciar. |
| Média | Invocações de pets Raid 60 | Pedido recente: contagem total e duplicados, Quimera Rubra. Banco não tem histórico dedicado identificado; validar pool/custos no código publicado e separar espécie de Raid 65, aquisição por outras fontes e combate. Não afirmar número total sem prova. |
| Média | Retorno de classes | #470 integrado, dez classes; manter collabs fora e confirmar lista/balanceamento no código antes de novas propostas. |
| Média | Divergências/reclamações de Cerco, PvP, economia | Consultar PRs recentes e estado real antes de abrir correção; não repetir alterações já integradas. |

## Modelo obrigatório de checkpoint (substitua a seção ativa a cada etapa; preserve decisões no CHANGELOG)
- Data/hora BRT:
- Pedido e escopo aprovado (inclui exclusões):
- Estado: planejado / em andamento / PR aberto / merged / deploy verificado / bloqueado / concluído.
- Decisões e regras vigentes:
- Arquivos/branch/PR/SHA:
- Evidência de testes (comando, contagem, ambiente e falhas):
- Estado real de Render/Vercel/banco; efeitos em produção:
- Bloqueios e dados não verificados:
- Próximo passo exato, com autorização necessária:

## Instrução para novo chat
"Continue o Alpha Bot. Leia AGENTS.md, STATUS_V2.md, CHANGELOG.md e CONTINUIDADE.md na branch whatsapp-only do repositório lcsprado/Haruna-Bot, confira o estado real e retome o ponto pendente. Atualize os arquivos a cada etapa importante. Não misture projetos nem faça alterações fora do escopo."
