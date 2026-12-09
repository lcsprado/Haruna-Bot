# Natal Alpha V2 — segunda loja (08/12/2026)

O proprietário aprovou iniciar a proposta: período de 25 a 31/12 BRT, sete recompensas e preços abaixo. Base oficial bca57cc9; produção #522 no SHA 8567cf6e confirmada Render live e Vercel READY. Spoiler genérico já tratado no PR #523, separado, sem nomes, preços, atributos ou compra. Não duplicar nem publicar aqui.

| Produto | Estrelas | Limite candidato por conta |
| --- | ---: | ---: |
| Kit de consumíveis | 10 | 3 |
| Caixa especial | 25 | 3 |
| Pacote de fragmentos | 50 | 2 |
| Pedra lendária | 80 | 2 |
| Ampulheta | 100 | 1 |
| Lâmina de Noel | 180 | 1 |
| Rena de Noel | 250 | 1 |

Os limites são decisão técnica provisória; a soma dos exclusivos é 430. A política isolada usa IDs próprios, horário de Brasília, saldo inteiro e limites individuais. Não altera as missões, ganhos, compras, ranking ou ampulhetas da primeira fase. Mantém a janela de ganho original até 24/12; não cria estrelas após o corte nem expira saldo automaticamente nesta etapa. Qualquer regra de ganho adicional após 24/12 ou evento especial do dia 25 depende de escopo próprio.

## Integração pendente
- Definir conteúdo/quantidade dos cinco produtos comuns e IDs reais V2. A Lâmina já possui modelo candidato e concessão isolada; falta integração atômica com o débito/recibo e teste PostgreSQL.
- Rena: pet nível inicial 1 e máximo conforme V2, Coringa registrado na política existente, não criar sinergia universal, não adicionar habilidade arbitrária sem calibrar. Validar regras com um/dois Coringas, três Coringas e espécies repetidas. Validar aquisição pela coleção oficial, não criar inventário de pet fictício.
- Implementar catálogo público somente na janela autorizada e somente em runtime V2; fase second, encerramento em 01/01 00h BRT; preservar carteira e ativações antigas, códigos antigos de compra e ativação.
- Compra em uma transação com locks na ordem já definida, autorização, recibo idempotente, verificação de existência real e elegibilidade, débito e concessão atômicos, rollback se qualquer etapa falhar; testar concorrência entre WhatsApp e Web, repetição de request key e chave reutilizada com outro ID.
- Paridade WA/Web, sem divulgar novos SKUs antes de 25/12; testes PostgreSQL isolados, navegador e regressão, cache PWA. Não realizar compra real nem alterar saldo para testar. Publicação somente mediante aprovação explícita.

## Checkpoint
Nesta etapa: política pura e testes unitários adicionados em branch isolada; sem ligação ao runtime, sem concessão de itens, sem escrita no banco, sem merge/deploy. Testes adicionados, não executados localmente. Próximo passo: calibrar atributos e definir concessão/itens, integrar e homologar. PR #523 continua independente; conferir conflitos ao integrar.

## 08/12 — Lâmina de Noel: decisão do proprietário
- Entrega ★★★★★ Lv.1, nunca Lv.10; upgrade normal até 10, sem exigir segunda cópia. Deve ficar fora do top 10 lendário. Critério técnico adotado: ATK em igualdade de estrelas/nível e ausência de passiva multiplicativa exclusiva; não é ranking universal de builds. Consulta Aiven V2 somente leitura confirmou 28 armas lendárias cadastradas, inclusive históricas; comparação conservadora usa apenas armas de Raid V2, excluindo itens de evento/legado sem obtenção V2 confirmada. Dez maiores ATK base de Raid: 140,135,130,125,120,118,110,109,108,102. Candidato 100 ATK, 25 HP, 1 p.p. CRIT, zero DEF/VEL, raridade event; curva V2 real ★5 Lv.1: 281 ATK,70 HP,2,81 p.p. CRIT; Lv.10: 290 ATK,73 HP,2,90 p.p. CRIT. Não há nova passiva nesta etapa. A arma pode superar armas fortes não aprimoradas, por já ser forjada; a comparação é em condição igual.
- Modelo registrado apenas no motor V2, catálogo SQL do item criado somente na futura concessão; helper transacional isolado, sem chamada de produção, sem pagamento em dinheiro, cópias ou aprimoramento inicial. Não sobrescreve forja existente. A integração ao fluxo de compra deve preservar ordem de locks, saldo e recibo, e verificar UI/ausência de vazamento antes de 25/12. Testes candidatos adicionados; CI da etapa anterior 16 success/1 skipped. Sem deploy ou alteração produtiva.

## 08/12 — Integração candidata da loja 2
- Rena de Noel Lv.1: 270 HP, crescimento 20 por nível (mais XP normal), energia 400, poder 240, especialidade +3% dano/+4% DEF/+2% CRIT. Sem cura especial ou bônus universal. Coringa de sinergia existente, pet inativo ao adquirir; nível máximo 100. Valores definidos tecnicamente, não comparados em simulação de combate completa.
- Conteúdo comum definido nesta etapa: 5 poções grandes +2 elixires supremos +3 poções full pet; uma caixa lendária; 25 fragmentos universais exclusivos do altar de pets; uma pedra lendária sorteada de oito famílias; ampulheta suprema 60 min reaproveitada na carteira. IDs confirmados por SELECT no Aiven V2. Limites e preços anteriores mantidos. Missões não geram estrelas após 24/12.
- Integração candidata no buyNatalProduct, catálogo fase2 separado (não enviado fora da janela), recibo único compartilhado com fase1, locks users/inventário/conta, concessão dentro da transação e retorno idempotente. WA códigos 19–25 e Web cards; antigas ampulhetas preservadas. Testes anteriores do candidato 60b79208: 42 success, 1 skipped, 1 cancelled; novos testes ainda não executados. Falta validar PostgreSQL isolado, concorrência, browser, artes e compatibilidade com PR #523 antes de publicação. Nenhum deploy, merge ou escrita produtiva.

## 08/12 — Homologação ampliada
- Candidato de integração f6e5bd53: primeira consulta 30 success, 1 skipped, 20 in_progress, 3 queued. Adicionados casos PostgreSQL descartável para concessão simultânea, resgate repetido, saldo insuficiente, forja efetiva 5★ Lv.1, coleção Coringa, sete produtos, compra cruzada e janela fechada; Chromium desktop/mobile para fase 2 e encerramento. Encerramento exibe saldo preservado, sem prometer nova loja. Workflow dedicado passa a executar testes novos. Nenhum teste produtivo, deploy ou merge. Resultados do novo SHA pendentes.

- CI do candidato f6e5bd53: PostgreSQL Natal anterior aprovado, 50 success, 2 failure, 1 skipped, 1 in_progress na leitura. As duas suítes gerais reportaram o mesmo par de regressões: quantidade fixa de Coringas e dependência ausente na extração do código de vitalidade. Corrigido separando a lista legada de Collabs (6) da lista de estilos (7 com Rena) e injetando dependências no teste de vitalidade, com cobertura V1/V2. Novo CI ainda pendente.

## 08/12 — acabamento visual e convergência com spoiler
- CI ecd80bc4: 51 success, 1 skipped, 0 falhas; Natal PostgreSQL isolado e Chromium aprovados. PR #523 ainda aberto, spoiler compatibilizado nesta branch sem merge separado: texto genérico apenas na primeira fase, sem nomes/preços/atributos ou imagens; nenhuma compra antecipada. Duas artes SVG originais, Lâmina em bengala de doce com guarda e cabo e Rena com chifres, nariz vermelho e guizo. Mapeamentos no inventário/pets e cards da segunda loja, cache PWA v2, verificações de arquivos e browser desktop/mobile. Novo CI pendente, sem publicação. Artes vetoriais, não render realista; recursos estáticos do cliente são inspecionáveis por quem lê o JS, spoiler oculta na interface e API, não é sigilo absoluto contra inspeção de código. Não misturar conteúdo V1. PR #523 permanece separado e deverá ser reconciliado antes do merge da loja.
