# Alpha Bot — STATUS_V2
Atualização: 30/11/2026 (horário de Brasília). Retrato verificável, não autorização de mudança. A V2 está em produção; o status de preparação de 18/11 foi arquivado em [docs/STATUS_V2-pre-lancamento-20261118.md](docs/STATUS_V2-pre-lancamento-20261118.md).

## Versões e infraestrutura
- Base de código observada antes do commit documental: `e7d31378f734a2f5e8a49470f8bd22062db0a097` (branch whatsapp-only).
- Render ativo summoner 7: `ad1403817ccf680f1b413de7aad2f1f92b392dc2`, status live, deploy `dep-dc6sqf56e07s73atrc10`, 30/11 16:24 BRT.
- Vercel alpha-web-rpg: `e667f34c98689d31432cbc8611b3cda61dabfb7d`, READY, deployment `dpl_Fw7taT1tK5tCBrw2kerAuJRvpYsZ`. READY não substitui smoke test autenticado.
- Banco Aiven alphabot / alpha_prod_v2: consulta SQL de leitura bem-sucedida nesta sessão, 30/11. Sem alterações de banco nesta tarefa.
- Cerco: API consolidada no backend principal, PR #431; beta antigo suspenso; rewrite único para /api/v1.
- Um commit exclusivamente de documentação pode deixar HEAD à frente do SHA executável sem que isso signifique versão de jogo pendente. Verifique diff antes de recomendar deploy.

## Estado funcional (merge comprovado; não equivale a teste real de cada módulo)
| Área | Estado / referências |
| --- | --- |
| Classes | V2 iniciou com quatro classes; expansão para dez classes perfil P integrada #470. Collabs não devem retornar sem autorização. Confirmar catálogo atual no código antes de listar classes. |
| Progressão | #472 EXP gradual após Lv.200. Madrugada manual 80% (00–06h, #426); conferir regra atual por atividade. |
| Raids | Manual sem pet #422; Raidlote sem pet persistente #423; Raid 50 38 min #444; ajustes de poções #446; armas #451; caixas #452. |
| Raidlote | Contínuo por tempo #396, regra B1 #459, encerramento #463/#477. Fixar nível e versão na contratação; regra B aprovada: até Lv.30 100%; acima, referência min(40, nível/2), redução min(60%, 2% × max(0, referência − nível da Raid)), aplicada uma vez à EXP e margem monetária conforme implementação. Sem teto diário; não alterar pacotes anteriores retroativamente. |
| Pets | Coleiras individuais defensivas #466/#467; bônus passivos de três pets #454; custos de invocação #432. Duplicados convertem em materiais; validar origem por tabela/código, não inferir pelo nome. |
| PvP | #457 até nocaute, sem poções, HP compartilhado com Raid; #461 corrige HP de duelo Web; relatório compacto #474, regressões #475. |
| Economia | #469 renda/mineração V2.1; #471 CLT; #416/#417 negócios; #468 remove teto monetário da roleta V2; #456 missões diárias R$20 mil e 20 mil EXP; #402 Bolsa Família R$600 + regras associadas. |
| Equipamentos | #442 pedras até Lv.10; #455 auditoria de atributos/Forja/revenda; #449 venda de equipamentos livres. |
| Eventos/admin | #464 agendamento XP pet; #465 oito categorias; #453 recompensas flash; #478 Eclipse Noturno e #479 Bingo Relâmpago 30/11; #480 cartela WhatsApp clássica integrada. |
| Cerco/clã | #429/#430/#431 fortaleza, integrantes, migração do motor; #462 preserva EXP semanal em retomada noturna. |
| Mineração | #421/#424 testes isolados/bootstrap, #436 pedras em quatro raridades, #437 sessões até 12h; regra de bloqueios verificar no código. |

## Edições temporárias — 30/11
- Eclipse Noturno #478: 20h–20h45 BRT; 700.000 HP; quatro fases 220/250/280/320 ATK; mínimo 30.000 dano; insígnias só na vitória (Soberano 2%, Guardião 1%); caixas exclusivas Top 2; derrota épicas 2/1/1/1 e fundo reduzido sem exclusividades. PR integrado; agendamento/avisos/liquidação previstos no código, execução real ainda não certificada nesta auditoria.
- Bingo Relâmpago #479: cartela R$1.000; #480 visual clássico WA sem mudança de regras. Conferir estado real antes de reiniciar, não duplicar anúncio/edição.

## Publicação de correção de inventário
- 30/11/2026 16:24 BRT — PR #481 integrado e publicação autorizada pelo dono. Merge ad1403817ccf680f1b413de7aad2f1f92b392dc2, Render summoner 7 deploy dep-dc6sqf56e07s73atrc10 confirmado live às 16:24:22, build OK, HTTP iniciado e banco conectado. CI do candidato: 37 checks aprovados, 1 ignorado, 0 falhas; suíte específica 78/78. Bingo concluído antes do deploy; dois Raidlotes ativos, com retomada persistente prevista no código. Nenhuma alteração manual no banco nesta publicação; Web não republicada, pois usa a API do mesmo backend e não houve mudança de frontend. Rollback: deploy anterior e7d31378. Falta validar abertura de caixa real por jogador e confirmar progressão das Raids após reconexão; não executar transação de teste em conta real. Não declarar ausência global de deadlocks.

## Pendências e riscos
- 30/11 — PR #481 (fix/v2-inventory-deadlock-20261130, 7a27110): candidato corrige abertura de caixas e vendas unitárias/em lote (WA/Web) com lock users antes de inventário/stats/saldo e retry de transação inteira exclusivamente após 40P01 e rollback confirmado, até 3 novas tentativas. Sem retry de erro de negócio ou rollback falho; nenhuma alteração de recompensas, esquema ou fluxo de venda. CI inicial 2f4994d: sintaxe OK; 8 testes unitários (incluindo Boss retry) aprovados; 1 teste PostgreSQL descartável aprovado (abertura real concorrente com lock estilo Raid, EXP e reversão de crédito com SQLSTATE 40P01); 68/69 regressões aprovadas, 1 asserção literal antiga sobre wrapper de transação falhou. Asserção atualizada em 7a27110, preservando verificações de atomicidade. CI mais recente https://github.com/lcsprado/Haruna-Bot/actions/runs/46493735699: concluído com sucesso; 8 unitários + 1 PostgreSQL real isolado + 69 regressões = 78 aprovados, 0 falhas. Checks do SHA na última leitura: 36 aprovados, 1 ignorados, 1 em execução, 0 na fila, 0 falhas. PR aberto, sem merge/deploy. Próximo: conferir CI final, revisar diff, não fazer merge/deploy sem autorização de publicação e avaliação de atividades ativas. Render permanece e7d31378; Vercel e667f34c na leitura anterior. Correção cobre caminhos citados, não certifica ausência de deadlocks globais. Concessão administrativa de consumíveis explicitamente pedida realizada separadamente em produção; sem avisos externos; não guardar inventário individual no GitHub.
- 30/11/2026 16:01 BRT — deadlock em abertura de caixa épica via WA. Confirmado Render live e7d31378: log 19:01:09Z, PostgreSQL 40P01 em applyExp (db.js:2361), chamado por openLootBoxes (db.js:4466), handleQuickGameFlow (index.js:9432); bloqueio circular de duas transações na linha de users. openLootBoxes bloqueia inventário antes de aplicar EXP; transaction executa ROLLBACK em erro. Saldo de caixas preservado na leitura pós-falha. Transação concorrente exata e crédito de venda anterior ainda não identificados; não compensar sem evidência. pg_stat_database registrou 589 deadlocks acumulados sem janela de reset informada. Próximo: identificar ordem de locks em fluxos concorrentes (inventário, users, wallets, stats), padronizar bloqueios e avaliar retry limitado só após rollback confirmado; teste concorrente PostgreSQL isolado WA/Web, sem duplicar prêmios ou vendas. Nenhuma correção de código, SQL de escrita, teste em produção ou deploy executado.
- Conferir execução do Eclipse no horário e o estado do Bingo usando registros reais (não reativar nem liquidar por inferência).
- Não considerar o pet Quimera Rubra com drop quebrado apenas pela ausência de registros: checar catálogo e chance no código publicado. Para invocações, coleção + duplicatas não comprovam origem de cada primeiro drop; distinguir Raid 60 de 65, e combate de invocação por fragmentos. Não guardar inventário pessoal neste arquivo.
- A presente auditoria confirmou infraestrutura e merges, não reexecutou homologação global, smoke autenticado, cada regra detalhada nem todas as publicações antigas. Ver CONTINUIDADE.md para retomada.
