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
- Definir conteúdo/quantidade dos cinco produtos comuns, IDs reais V2, atributo base e evolução da Lâmina (espada em bengala doce, raridade de evento, compatível com a forja sem exigir segunda compra de exclusivo); calibrar frente ao catálogo Raid V2, sem reintroduzir itens V1.
- Rena: pet nível inicial 1 e máximo conforme V2, Coringa registrado na política existente, não criar sinergia universal, não adicionar habilidade arbitrária sem calibrar. Validar regras com um/dois Coringas, três Coringas e espécies repetidas. Validar aquisição pela coleção oficial, não criar inventário de pet fictício.
- Implementar catálogo público somente na janela autorizada e somente em runtime V2; fase second, encerramento em 01/01 00h BRT; preservar carteira e ativações antigas, códigos antigos de compra e ativação.
- Compra em uma transação com locks na ordem já definida, autorização, recibo idempotente, verificação de existência real e elegibilidade, débito e concessão atômicos, rollback se qualquer etapa falhar; testar concorrência entre WhatsApp e Web, repetição de request key e chave reutilizada com outro ID.
- Paridade WA/Web, sem divulgar novos SKUs antes de 25/12; testes PostgreSQL isolados, navegador e regressão, cache PWA. Não realizar compra real nem alterar saldo para testar. Publicação somente mediante aprovação explícita.

## Checkpoint
Nesta etapa: política pura e testes unitários adicionados em branch isolada; sem ligação ao runtime, sem concessão de itens, sem escrita no banco, sem merge/deploy. Testes adicionados, não executados localmente. Próximo passo: calibrar atributos e definir concessão/itens, integrar e homologar. PR #523 continua independente; conferir conflitos ao integrar.
