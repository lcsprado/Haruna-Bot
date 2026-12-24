# AGENTS.md — Alpha Bot (protocolo obrigatório de continuidade)

## QA de balanceamento
Use branch isolada. Registre a referência ao PR de equipamentos e se a esquiva foi do jogador, equipamento ou pet. A promoção exige validação de combate e dos fluxos com PostgreSQL descartável.

## Antes de responder, editar ou retomar
1. Leia este arquivo, [STATUS_V2.md](STATUS_V2.md), [CONTINUIDADE.md](CONTINUIDADE.md) e as entradas recentes de [CHANGELOG.md](CHANGELOG.md) na branch oficial. Não dependa da memória de um chat.
2. Confira a branch, HEAD e o estado de deploy real; compare com a documentação. Para perguntas sobre jogadores, consulte o banco correto em modo leitura. Para regras e probabilidades, confirme o código efetivo no SHA publicado. Separe fatos, relatos e hipóteses.
3. Retome a tarefa pendente pelo ponto de controle; não repita perguntas ou decisões já registradas. Não invente resultados quando faltar acesso.
4. A cada etapa material, inclusive antes de pausar ou trocar de chat, registre objetivo, escopo aprovado, mudanças, PR/SHA, testes realmente executados, estado de deploy, pendências, bloqueios e próximo passo em CONTINUIDADE.md. Atualize STATUS_V2.md quando mudar o estado atual e acrescente entrada datada a CHANGELOG.md para mudanças relevantes. Faça checkpoints incrementais; não espere o limite da conversa.
5. Não apague histórico. Registre decisões substituídas como superadas. Documentação não é autorização para conceder itens, alterar dados, publicar, ativar eventos ou expandir o escopo. Não grave segredos, credenciais, telefones/JIDs, dados privados de jogadores ou tokens no repositório.
6. Para mudanças exclusivamente documentais, é permitido um commit isolado na branch oficial, com checagem de HEAD e sem deploy manual ou alteração de código/configuração. Verifique se automações de publicação podem ser acionadas; se houver risco operacional (evento/raid ativa), preserve a produção. Para código, siga o fluxo de branch/PR abaixo.

## Branch e ambiente oficial (verificados em 24/12/2026 — cutover Oregon)
- Repositório: `lcsprado/Haruna-Bot`. Única base de código oficial: `whatsapp-only` (também default observado em 30/11). Nunca basear mudanças em master, branches antigas ou SHA de deploy desatualizado.
- Web jogável: Vercel `alpha-web-rpg`, `https://alpha-web-rpg.vercel.app/rpg`, diretório `web/`. Site de divulgação `alphabot-rpg-oficial` / `https://alphabot.lcsprado.com.br` é separado.
- Backend ativo: Render conta Doido15, serviço `alpha-bot-whatsapp-oregon`, `srv-dbdo21mq1p3s7399c1ng`, `https://alpha-bot-whatsapp-oregon.onrender.com`, branch `whatsapp-only`, start `node src/neon/render-oregon-stage.js`, deploy automático desligado. Cutover autorizado de 24/12, sessão e Aiven V2 preservados. Confirmar status a cada retomada.
- Origem antiga summoner 7 Ohio `alpha-bot-whatsapp` (`srv-db34ae942hec738hkrr0`) está suspensa por billing (5 GB de tráfego mensal esgotados). Foi salvo WA disable e force primary disable para o próximo deploy; não reativar Ohio mesmo após reset de cota. Doido15 m3lc e beta/serviços legados permanecem fora do escopo. O lock PostgreSQL exclusivo deve ser mantido; nunca iniciar segunda conexão WhatsApp.
- Cerco V5/V6 migrado para backend ativo no PR #431. `web/vercel.json` encaminha toda `/api/v1/:path*` ao Render ativo; antigo `alpha-web-api-beta` estava suspenso. Não religar beta nem restaurar rewrite antigo.
- PostgreSQL: Aiven conta Primary, projeto `lcsh-3393`, serviço `alphabot`, database `alpha_prod_v2`, schema public. Confirmar identidade do jogador sem expor identificadores. Consultas de diagnóstico são somente leitura. Alpha Sticker e demais projetos são isolados.

- Consultas SQL de diagnóstico: utilizar o conector Aiven, operação `aiven_pg_read` (PG Editor API), conta Primary e banco `alpha_prod_v2`. Confirmar catálogo e identidade; usar somente SELECT. Não confundir ausência de ferramenta com indisponibilidade: procurar por `pg_read`, não apenas `sql` ou `query`. Não recorrer a Work se o conector estiver disponível.

## Proteção contra regressão
- Preserve `web/app.js`, `web/styles.css`, `web/racing-ui.js`, `web/clan-siege-ui.js`, `web/version.json`, `web/sw.js` e o catálogo completo de imagens da Garagem.
- Não substitua a Web rica por versões antigas/menores, nem remova garagem, oficina/corridas/pinturas, NPCs, eventos, Boss/Raid, leilão, personagens, pets, inventário, Clã e Cerco ao Castelo.
- Cerco deve preservar V5 e V6, Castelo/Portão/Depósito, ações secretas, reabastecimento, fortaleza, regras de versão, rodízio e permissões de participação; nunca habilite regras V6 de forma implícita.
- Login novo: telefone brasileiro com DDD + senha, vinculado ao JID já verificado pelo código privado `!web`. Um cadastro não pode assumir identidade informando livremente o telefone. Migração e recuperação preservam a identidade e os itens do jogador. Login legado permanece tolerado apenas no backend durante transição.
- Não ative duas conexões WhatsApp; Oregon Doido15 é o serviço ativo, Ohio summoner 7 é a origem desativada. Não rode migrações destrutivas, compensações, restaurações históricas, eventos, compras ou transferências apenas para testar.

## Checklist obrigatório para mudanças de código
1. Confirmar HEAD e deployments; criar branch a partir do HEAD oficial. Conferir PRs simultâneos e preservar mudanças alheias.
2. Validar sintaxe, suites pertinentes e paridade WA/Web; incluir autenticação, isolamento de conta, integridade da UI e transações conforme impacto. Não gravar em produção para testar.
3. Validar rewrites e Cerco no backend ativo, versão/cache PWA, módulos JS, preview quando pertinente; distinguir teste simulado de teste autenticado real.
4. Publicar apenas quando autorizado. Backend: deploy manual no Render correto e verificar saúde/logs antes de promover Web. Confirmar SHA live, READY, alias e versão, sem confundir merge com deploy. Considerar eventos e Raids em andamento antes de reiniciar.
5. Manter rollback claro. Não remover branches/serviços ainda necessários. Nunca alterar o site de divulgação ou Alpha Sticker por consequência.
6. Atualizar os três registros de continuidade conforme item 4 acima. Não declarar 100% homologado apenas com CI estático ou resultados de versões anteriores.
