# CONTINUIDADE — ponto de retomada Alpha Bot
Atualizado 30/11/2026. Leia com AGENTS.md, STATUS_V2.md e CHANGELOG.md. Este arquivo é operacional, não autorização implícita.

## Última tarefa — estrutura permanente de memória
- Pedido aprovado: não perder contexto ao trocar de chat. Atualizar documentação do GitHub; não mexer no jogo, banco ou executar deploy.
- Estado: reconstrução inicial dos quatro documentos; alterações exclusivamente Markdown, status antigo preservado em arquivo histórico. Auditoria de código/PRs/deploys feita por leitura. Base antes da documentação: `e7d31378f734a2f5e8a49470f8bd22062db0a097`.
- Evidência: Render summoner 7 live `e7d31378f734a2f5e8a49470f8bd22062db0a097`; Vercel alpha-web-rpg READY `e667f34c98689d31432cbc8611b3cda61dabfb7d`; banco Aiven de produção acessível em leitura. Verificar novamente em cada sessão.
- Pendência externa: colocar a instrução de retomada nas configurações do projeto RPG git do ChatGPT (não há confirmação de edição dessas configurações nesta tarefa).
- Não há autorização genérica para novas mudanças de jogo. Não recomeçar desenvolvimento já integrado.

## Incidente atual — abertura de caixas / deadlock
- 30/11/2026 16:01 BRT — deadlock em abertura de caixa épica via WA. Confirmado Render live e7d31378: log 19:01:09Z, PostgreSQL 40P01 em applyExp (db.js:2361), chamado por openLootBoxes (db.js:4466), handleQuickGameFlow (index.js:9432); bloqueio circular de duas transações na linha de users. openLootBoxes bloqueia inventário antes de aplicar EXP; transaction executa ROLLBACK em erro. Saldo de caixas preservado na leitura pós-falha. Transação concorrente exata e crédito de venda anterior ainda não identificados; não compensar sem evidência. pg_stat_database registrou 589 deadlocks acumulados sem janela de reset informada. Próximo: identificar ordem de locks em fluxos concorrentes (inventário, users, wallets, stats), padronizar bloqueios e avaliar retry limitado só após rollback confirmado; teste concorrente PostgreSQL isolado WA/Web, sem duplicar prêmios ou vendas. Nenhuma correção de código, SQL de escrita, teste em produção ou deploy executado.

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
