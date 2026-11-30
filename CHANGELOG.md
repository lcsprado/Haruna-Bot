# CHANGELOG — Alpha Bot
Histórico incremental. Entradas abaixo reconstituídas a partir dos PRs integrados na branch oficial e do estado observado em 30/11. Datas em BRT aproximadas pelo momento do merge; agrupamento por ciclo de trabalho, não horário de publicação. Merge não prova deploy individual. Consulte o PR para detalhes. Novas entradas devem conter data, decisão, escopo, PR/SHA, testes, deploy e pendências. Não registrar dados privados ou credenciais.

## 30/11/2026 — diagnóstico de deadlock (sem correção)
- 30/11/2026 16:01 BRT — deadlock em abertura de caixa épica via WA. Confirmado Render live e7d31378: log 19:01:09Z, PostgreSQL 40P01 em applyExp (db.js:2361), chamado por openLootBoxes (db.js:4466), handleQuickGameFlow (index.js:9432); bloqueio circular de duas transações na linha de users. openLootBoxes bloqueia inventário antes de aplicar EXP; transaction executa ROLLBACK em erro. Saldo de caixas preservado na leitura pós-falha. Transação concorrente exata e crédito de venda anterior ainda não identificados; não compensar sem evidência. pg_stat_database registrou 589 deadlocks acumulados sem janela de reset informada. Próximo: identificar ordem de locks em fluxos concorrentes (inventário, users, wallets, stats), padronizar bloqueios e avaliar retry limitado só após rollback confirmado; teste concorrente PostgreSQL isolado WA/Web, sem duplicar prêmios ou vendas. Nenhuma correção de código, SQL de escrita, teste em produção ou deploy executado.

## 30/11/2026 — continuidade documental
- Corrigida fonte de verdade de infraestrutura: Render summoner 7 ativo, Doido15 suspenso, Cerco no backend principal.
- Atualizados AGENTS/STATUS e criados CHANGELOG/CONTINUIDADE. Preservado status anterior em docs/STATUS_V2-pre-lancamento-20261118.md. Só Markdown, sem alteração de jogo ou SQL, sem comando de deploy.
- Base de código observada `e7d31378f734a2f5e8a49470f8bd22062db0a097`; Render live `e7d31378f734a2f5e8a49470f8bd22062db0a097`; Vercel READY `e667f34c98689d31432cbc8611b3cda61dabfb7d`.
## 29–30/11 — eventos, endgame e regressões
- #478 Eclipse Noturno 30/11 às 20h, 45 min, 700k HP, recompensas vitória/derrota diferenciadas; #479 Bingo R$1.000; #480 cartela clássica WA. Resultado de eventos não certificado.
- #470 expansão dez classes perfil P; #471 CLT por nível; #472 EXP após Lv.200; #474 PvP compacto; #475 mercado/identidade; #476 CI contexto correto; #477 encerramento voluntário do Raidlote após prazo.
## 28/11 — economia e pets
- #466 coleiras defensivas; #467 menus; #468 remoção teto monetário roleta V2; #469 renda por nível/mineração.
## 26/11 — auditoria corretiva
- #448 isolamento de histórico WhatsApp; #449 venda de equipamento livre; #451 25 armas de Raid; #452 caixas épicas; #453 eventos flash; #454 bônus passivos dos pets; #455 auditoria atributos/Forja/revenda; #456 missões diárias; #457 PvP sem poções; #458 auditoria atividades/mineração; #459 Raidlote B1; #460 busca Raid; #461 HP duelos; #462 EXP semanal Cerco; #463 término Raidlote; #464 XP pets agendado; #465 painel oito eventos.
## 24–25/11 — mineração, Cerco, Raids
- #421/#424 mineração com teste em PostgreSQL isolado/bootstrap; #422/#423 Raid manual/raidlote sem pet; #425 catálogo comandos; #426 XP madrugada; #429/#430 fortaleza/clã; #431 migração Cerco para backend ativo; #432 custo de invocação; #433 cópias independentes; #434 GT; #436/#437 mineração, raridades e sessões; #442 pedras Lv.10; #443 comandos/encantamento; #444/#445 duração Raid 50 e teste; #446 poções; #447 latência.
## 20–23/11 — V2 publicada e estabilização
- V2 em produção (data inicial relatada 20/11; não conferido primeiro deploy nesta auditoria). #390 flash; #394 XP e Raidlote; #395 certificação isolada; #396 contínuo por tempo; #397–399 Boss; #400–403 Bolsa Família com evolução dos valores; #404 confirmação Raidlote; #405 iFood; #407 HP poções; #408 fragmentos; #409–411 WhatsApp; #412 venda lote; #413 poções preventivas; #414 avisos Raid; #415 exclusão mútua Carpinar/Raidlote; #416/#417 negócios.
- Para fase candidata anterior, consultar arquivo histórico arquivado. Não interpretar regras antigas como vigentes.
