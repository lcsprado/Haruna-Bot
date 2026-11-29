# Expansão das classes V2 — experimento de 29/11/2026

## Escopo e proteção
Ativas: Paladino, Necromante, Samurai, Berserker. Ocultas: Guerreiro, Assassino, Mago, Arqueiro, Monge e Druida. Nenhum herói, item ou raid de collab retornará. Este commit NÃO altera runtime, catálogo público, DB, economia, deploy ou níveis dos jogadores. O script opera em cópias descartáveis dos módulos puros e extrai o motor real de db.js, sem importá-lo.

## Reprodução
`node scripts/reboot-ten-class-candidate.mjs A --gate`
`node scripts/reboot-ten-class-candidate.mjs C --gate`
O gate é propositalmente reprovado até calibrar todos os cenários. Candidatos A/B/C são hipóteses de teste, não valores aprovados.

## Resultados exploratórios (motor real, execução isolada)
A: 16.200 duelos equivalentes, 13.500 com equipamento superior; 86–90% de vitórias do lado superior. Paladino/Arqueiro no Lv100 V com pet e escudo: 60/60 para Paladino. C: 32.400 equivalentes e 27.000 com equipamento superior, semente independente. Lado superior vence 88–90%. 13/270 pares-cenários fora da faixa de 25–75%; nenhum em Lv100 V com equipamento igual e sem pet/escudo. Com pet/escudo ainda há quatro extremos. No Lv21, Paladino/Arqueiro: 13% para Paladino; no Lv100 V pet/escudo, Paladino/Guerreiro: 83%. Sem homologação PvE, inventários reais ou sinergias.

## Critérios propostos antes da seleção pública
- Taxa agregada de 35–65% em cada cenário elegível; pares 25–75% como limite de triagem, alvo mais estreito para não-counters; 25% de equipamentos superiores com >=75% de vitórias agregadas, também medir por par. Counters devem ter direção explícita e ajuste pequeno.
- Preservar mecânica e resultados da matriz das quatro classes existentes; calibração separada, não nerfar builds em uso para encaixar classes novas.
- Repetir com duas sementes independentes, amostras maiores, todos os estágios elegíveis, ausência de gear, gear real, pets, sinergias, escudos, pedras, nível acima de 100 e disparidade de nível/equipamento. Validar HP persistente, fadiga sem limite de rodadas, zero consumo de poções PvP e troca de classe sem duplicação de atributos.
- Homologar Raids manuais, Boss, masmorra, Raidlote e Cerco: dano/tempo, sobrevivência, cura, poções, EXP, prêmio e drops; não alterar as políticas econômicas para compensar classe desbalanceada. Validar passivas, Despertar I–V, checkpoints e transações de troca.
- Depois de aprovação: unificar lista pública e lista permitida em catálogo/política, adaptar crescimento e papéis V2, calibrar PvP sem afetar V1 ou PvE, verificar Web/WhatsApp e atualizar testes. Manter bloqueios de collab e não resetar patrimônio. Ativação só depois de homologação e autorização de publicação.

## Limitações
A triagem não valida código de produção em execução, não prova que os candidatos servem para PvE e não valida trocas no banco. Não liberar nenhuma das seis classes com base nesta amostra.

## Segunda etapa
206.280 duelos exploratórios incluindo níveis 150/200 e busca de parâmetros por fase: 88–89% de vitórias com equipamento superior. Persistem extremos, inclusive no baseline Paladino/Samurai com pet/escudo. Correções por fase ainda não aprovadas. Integrada a cura cooperativa do Druida em commit 036f67c; 28 cenários isolados aprovados. Triagem PvE com HP fixo por checkpoint: 720 cenários, 86.400 rodadas, zero violações dos limites avaliados. O teste Node reproduz a triagem; não representa sobrevivência real, custo de poções ou economia. Não publicar.


## Configuração QA D
A seleção experimental exige ALPHA_V2_TEN_CLASS_QA=candidate-d, classes_only, isolated-v2 e PostgreSQL local 127.0.0.1:5432/alpha_reboot_ci. Qualquer banco remoto ou WhatsApp real é bloqueado. Candidato D mantém os quatro perfis originais e testa correções por fase de até 12% somente em confrontos com classe retornante. Não é regra final. A troca V2 não revive HP zero. Gate automatizado em duas sementes, 27 checkpoints por semente, e teste PostgreSQL/Web local; resultados devem ser conferidos. Sem merge/deploy.


## CI a439d4c
22 testes puros passaram; 648.000 duelos, 40/54 cenários reprovados, equipamento +25% vence >=87,4%. Não reduzir os critérios. PostgreSQL confirmou troca das dez classes, consumo do pergaminho e HP zero preservado. API listou as dez classes; navegador falhou por asserção antiga de contagem 4 na troca de conta, corrigida; inicialização do schema diário antecipada para eliminar ruído de tabela inexistente. Reexecutar CI. Ainda não homologada a economia nem o balanceamento.

## Experimento de iniciativa (reprovado)
54.000 duelos por variante, mesmos nove checkpoints e semente: D (ordem atual) 13 pares-cenário extremos, 88,32% vitórias gear superior; E (alternar iniciativa por rodada) 124 extremos, 81,56%; F (iniciativa ponderada por velocidade a cada rodada) 92 extremos, 81,52%. E/F descartados; não modificar o motor de turnos. Corrigida duplicação lexical de initProgression no teste integrado. Ainda não aprovado.

## CI 39ab332 e próxima etapa
Reclassificação passou novamente. A antecipação do schema diário expôs R$ 5.000 de crédito legítimo do resgate automático na primeira atividade, antes omitido pelo schema ausente. Fixture agora confere exatamente um crédito diário e um registro de resgate, separado da liquidação de Raid. Variante G (correção simétrica por estágio) descartada: 504.900 duelos incluindo treinamento e validação, 88 pares-cenário extremos vs 66 do D no mesmo holdout, 27/27 cenários reprovados vs 25/27 do D. Não flexibilizar aprovação. Adicionada auditoria econômica observacional de vinte Raids reais (25/40, dez classes, equipamento legítimo equivalente, sem pets, nível100/V), relatório de prêmio/EXP/rodadas/poções e margem após chave/poções. A auditoria não altera as regras econômicas e não aprova a expansão. Sem merge/deploy.

## CI 40ed089
PostgreSQL reclassificação, Raid70 (270 rodadas, prêmio 264.000, margem coletiva 16.750 após chave/consumíveis), API e Chromium desktop/mobile passaram. PWA reprovou por divergência entre CACHE 20261129-equipment-parity e assetVersion/WEB_ASSET_ID/CSS 20261126-duel-hp-v2. Sincronizados os identificadores na branch e adicionada regressão de versão. A auditoria das 20 Raids ainda não executou porque PWA interrompeu o teste antes dela. Sem publicação.

## CI ed192221
PostgreSQL completo aprovado (reclassificação, Web/Chromium, PWA, Cerco, eventos e 20 Raids manuais). Todas as classes venceram Raid25 em 19–23 rodadas (R$3.840 líquidos, 1.700 XP) e Raid40 em 58–69 rodadas (R$7.800 líquidos, 3.800 XP), sem poções, com gear máximo equivalente e sem pets. Não representa builds iniciantes. Experimento de cadência PvP (fatores 1/.85/.70/.55, 288.000 duelos) descartado: pares extremos 133/166/213/363; manter dano e iniciativa atuais. Adicionada homologação de 20 tentativas Raidlote reais B1 com pré-requisitos vencidos pelo motor, cobrança idempotente, liquidação idempotente, saldo e recibo; aguarda execução. Não publicar enquanto gate PvP reprovar.

## CI 6cc1f87
Regressões de reclassificação, Raid70, Web/PWA, Cerco e eventos passaram novamente. O novo cenário Raidlote parou na duração inválida de 1h, rejeitada corretamente pelo motor. Fixture alterada para duração suportada de 4h, sem mudar a regra de produção. Aguardam-se os resultados das vinte tentativas reais.

## CI f246f5b
PostgreSQL integral aprovado novamente. As 20 tentativas reais Raidlote B1 venceram, com desbloqueio por 3 vitórias reais, cobrança e liquidação idempotentes. Raid25: chave+taxa 6.600, prêmio 8.520, líquido 1.920, XP714, 2–3 materiais, 18–24 rodadas; Raid40: chave+taxa 15.400, prêmio 19.300, líquido 3.900, XP2.280, 4 materiais, 57–70 rodadas; zero poções no gear máximo sem pet. Não extrapolar para hora de pacote real. Experimento de compressão de atributos de classe (sete variantes, 504.000 duelos) não aprovado: melhor 95 vs 105 extremos do D, todos 24 checkpoints reprovados. Preservar D e não alterar PvE. Adicionada matriz observacional de 1.080 duelos completos no PostgreSQL (equipamento real equivalente, vantagem de armadura, escudo+sinergia vital de três pets), persistência de HP e nenhuma poção; não substitui gate. Sem deploy.

## CI 8ad039b e candidato K
PostgreSQL passou 1.080 duelos reais, 360 por cenário; armadura adicional venceu 358/360; HP persistente, ausência de poções, escudo e sinergia vital confirmados. Oito duelos por par não bastam para aprovar equilíbrio. Iniciativa única probabilística H/I/J: D 60 extremos vs 107/135/42, J reprovou 17/24; descartada. Ajuste direcionado K: 276.696 duelos de calibração e 388.800 de holdout, extremos D67/K29, cenários reprovados D22/K19 de 27, equipamento mínimo 87,72%/87,69%. Somente 13 confrontos alvo, teto 12%, sem alterar iniciativa, atributos ou PvE. Inclui Samurai contra Paladino (baseline existente) exclusivamente no candidato experimental. Mantido D padrão; K opt-in exclusivo de QA, bloqueado fora de PostgreSQL descartável. CI executa K com duas sementes independentes do holdout. Nenhuma publicação; aprovação continua exigindo gate integral.

## CI e524d6a e perfil L
K: PostgreSQL integral aprovado, 648.000 duelos puros, 19/54 checkpoints reprovados; nenhuma média de classe fora de 35–65%; gear +25% >=87,62%. Falhas concentradas principalmente em Necromante/Mago II e Berserker/Guerreiro I. Calibração L: 165.888 duelos de ajuste e 504.000 de validação independente; K/L: 14/12 pares-cenário extremos, 11/8 checkpoints reprovados de 30, gear mínimo 87,87%/87,92%, taxas agregadas L 37,06–62,38%. Ganho marginal; manter D/K e registrar L somente como opt-in QA, sem relaxar gate ou ativar produção. L altera apenas counters por estágio, inclusive dois confrontos de classes já ativas exclusivamente no teste. Sem publicação.

## CI 65f898d e auditoria de precisão
L: PostgreSQL integral aprovado; gate original de 648.000 duelos com 52/54 cenários aprovados (K 35/54), mínima vantagem gear +25% 87,74%, nenhuma média fora de 35–65%. Apenas Druida/Guerreiro 100 sem gear 80% e Paladino/Assassino 150 petShield 76% excederam o limite por semente. Auditoria independente ampliada executada em Code Mode: 1.080.000 duelos, 26/30 cenários aprovados, mínima vantagem gear 87,97%, médias 37,96–60,89%. Lv25/Despertar II é checkpoint legal antes ausente e concentrou 8 de 9 pares-cenário extremos: Berserker/Guerreiro, Mago/Monge, Monge/Guerreiro, Necromante/Mago, Samurai/Assassino. Lv150 Paladino/Assassino petShield ainda 76,5%. Não aprovar. Adicionado segundo gate fixo 600 duelos por par/cenário, 36 cenários incluindo Lv25/30/40 II; sementes distintas por cenário/par/ordem/ensaio e intervalo de Wilson apenas diagnóstico, limites de aprovação mantidos. O gate anterior permanece obrigatório. A busca de calibração interpolada excedeu limite de execução, nenhum resultado dessa busca foi aplicado. Sem publicação.

## Perfil M — progressão no Despertar II
57.000 duelos focados (21.000 calibração, 36.000 validação). Com níveis 25/30/40/50, três cenários e 300 duelos por par/cenário, L→M: Berserker/Guerreiro 6→0 extremos, Mago/Monge 2→0, Monge/Guerreiro 4→0, Samurai/Assassino 2→0. Necromante/Mago 1→1 e pior extremo em Lv40; não aplicar nesse par. M exclusivo QA, restrito ao Despertar II bilateral e ao nível geral real já bloqueado na transação; interpolação 25→50 sem alterar stats persistidos. D/K/L preservados. Gates integrais originais e de precisão continuam obrigatórios; sem deploy.

## CI M e candidato N
M: PostgreSQL aprovado; gate original 52/54 (Druida/Guerreiro e Paladino/Assassino), precisão 34/36 (Necromante/Mago II Lv25 e Lv40 sem gear), 1.296.000 duelos, gear mínimo 87,64%, médias dentro da faixa. Nova calibração de 111.680 duelos direcionados, comparação independente por níveis e intermediários: Necromante/Mago 2→0 extremos (34,17–70,42% vitórias), Druida/Guerreiro 1→0 (34,17–72,92%); Paladino/Assassino 1→1, não alterado. N preserva M, opt-in QA, curvas limitadas a 12%, estágios bilaterais e nível válido, gates completos mantidos. Sem publicação.

## Candidato O — Execução vs Paladino com escudo
N registrado no commit 6083c4d. Experimentos adicionais: 46.200 duelos (cadências 3/4/5) e 241.920 validação independente do Assassino contra as nove classes, Lv100–250, com escudo e vantagem de equipamento. Ativação geral no quinto golpe reprovada: 12 extremos e média Assassino até 68,45%. Variante restrita Paladino com escudo, bilateral V, manteve todos os demais confrontos e não apresentou extremos nessa amostra (Assassino 32,29–72,92%; vs Paladino 40,42–56,04%; vantagem gear mínima 84,17%). Usa a Execução existente no quinto golpe e múltiplos, sem crítico automático, sem retirar resistência/guarda do escudo, sem aumentar teto de técnica 22%, sem aumentar counter de 12%. O herói é excluído. Perfil O exclusivo QA herda N; validações completas ainda obrigatórias; sem publicação.

## Segurança da reclassificação
Perfil O passou PostgreSQL e regressões existentes; gate ainda não concluído. Encontrado risco de mudança de classe durante lobby/combate Raid ou pacote Raidlote, pois a sala contém snapshot de atributos. V2 agora adquire o advisory lock raid-membership antes de usuários/stats (ordem compatível com PvP e início da Raid), consulta atividade sem bloquear a sala depois dos stats, impede mudança antes de gastar pergaminho, permite no-op, ignora lobby expirado e não ressuscita HP zero no retorno no-op. Adicionados testes reais de lobby/combate/saída e pacote queued/running em cada classe. Sem publicação.

## CI O, segurança e perfil P
O: PostgreSQL integral aprovado, gate original 53/54 (Druida/Guerreiro Lv100 sem gear 78% em uma semente), gate precisão 36/36, total 1.944.000 duelos. Commit 491380a: reclassificação durante lobby, raid ativa e Raidlote bloqueada antes de consumir pergaminho; PostgreSQL passou. P: 94.520 duelos direcionados, adicional Guerreiro vs Druida bilateral V de 1,5% Lv100 até 0 Lv125; mantém curva O nos demais níveis e pares. Nas sementes originais 78/69% →67/63% vitórias Druida; holdout Lv100 sem gear 70,2→63%, faixa total 34,6–63%, vantagem mínima gear 89,8%. Sem relaxar critérios. D a O preservados, P somente QA, publicação bloqueada até CI integral aprovado.

## Homologação P e preparação da publicação
CI 46290561372: 90/90 cenários aprovados, 1.944.000 duelos, zero extremos, gear mínimo 87,64%, médias por classe 38,44–62,33% e 40,17–60,74%; PostgreSQL integral aprovado (1.080 PvP reais; armadura adicional 358/360; bloqueio de reclassificação). O flag de produção ALPHA_V2_CLASS_ROSTER=ten-p é separado do QA, desativado por padrão; somente aceita alvo Aiven alpha_prod_v2 e as pré-condições existentes de cutover, sem permitir flag de QA ou contornar bloqueio WhatsApp. Teste de paridade compara catálogo, atributos, papéis, correções e Execução QA P vs release, sem conexão real. Pré-flight manual somente leitura (scripts/reboot-ten-class-release-preflight.mjs): contagem por classe, divergência dos bônus gravados, salas Raid/pacotes em andamento. Não executado contra produção. Se houver divergências, interromper liberação e preparar ajuste específico sem reset. Web Vercel usa API Render via rewrite; manter ambos em versão compatível. Não alterar env, não executar reset, não fazer merge/deploy sem autorização. Antes de publicar, validar CI do novo commit, backup restaurável atual, drenagem de Raids/Raidlotes, preflight, versão Render/Vercel e rollback. Rollback: desativar escolha das seis novas classes e manter dados/class IDs; não resetar jogadores nem voltar a código antigo sem avaliar classes já selecionadas. Nenhum deploy ou escrita no banco real.
