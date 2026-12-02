# Minha Rotina: conferência da entrega N3

Conferência de 29/11/2026 do backend contra o [enunciado do N3](https://github.com/placidodaniel/backend-aulas-satc/blob/main/Projeto%20Final/projeto-final.md). As regras do domínio (R1 a R5) são mantidas como premissa.

## Validação com o professor

**Situação: contrato atual aceito, conforme informado por Felipe.** Felipe informou ter conversado com o professor, que aceitou o contrato atual da API, sem `update` nem `delete`. A informação vem do relato de Felipe: data, forma da conversa e palavras do professor não foram registradas e não há evidência escrita no repositório. A aprovação da Etapa 1 continua tratando apenas da organização em casos de uso e do formato de erro.

| Data | Quem consultou | Resposta do professor | Decisão do grupo |
|---|---|---|---|
| Não informada | Felipe | Aceitou o contrato atual, sem `update` nem `delete`, conforme informado por Felipe | Manter o contrato atual; a condição para implementar `update`/`delete` não ocorreu |

Como o contrato atual foi aceito, as operações `update` e `delete` **não serão implementadas**, e as regras R1 e R3 seguem preservadas. A decisão só muda se o professor pedir essas operações.

## Requisitos obrigatórios

| Requisito | Situação | Evidência ou lacuna |
|---|---|---|
| Camadas Controller → Service → Repository | Atende, com equivalência | `infra/http/controllers`, casos de uso em `domain/habits/application/use-cases`, contratos em `repositories` e implementações Drizzle |
| 3 entidades, com relacionamentos | Atende, com equivalência | `participants` 1:N `habit_goals` 1:N `practice_records`, com chaves estrangeiras nos schemas Drizzle no lugar de `@OneToMany` |
| Service com CRUD por entidade | Atende, com equivalência aceita | Há criação, busca e listagem; metas têm encerramento. Não há `update` nem `delete`, e o professor aceitou o contrato atual, conforme informado por Felipe (seção acima) |
| DTOs de entrada e saída | Atende | Schemas Zod em `infra/http/schemas` e funções `to...Dto` |
| Validação e tratamento de erros | Atende, com equivalência | Zod valida a entrada; `error-handler.ts` trata validação e falhas inesperadas; controllers convertem as falhas de negócio dos casos de uso em `400` ou `404` |
| Paginação no `GET` de listagem | Atende | `page` e `limit` nas três listagens |
| Ordenação no `GET` de listagem | Atende | `sortBy` e `direction` nas três listagens, com a ordem anterior como padrão e UUID como desempate |
| Filtros de busca no `GET` de listagem | Atende | Participantes: `name`, `email`; metas: `name`, `unit`, `status`; registros: `from`, `to`. Aplicados antes da paginação, com totais coerentes ([contrato](contrato-da-api.md)) |
| PostgreSQL pelo Docker Compose | Atende | `docker-compose.yml` e migrations em `drizzle/` |
| Swagger/OpenAPI | Atende | Swagger UI em `/docs/` e `openapi.json` com as 12 operações (inclui `GET /goals/{id}/statistics`), conferido no CI |
| `.env` commitado | Atende | `.env` versionado só com valores locais de desenvolvimento (iguais aos do `docker-compose.yml`); variantes `.env.*` ficam no `.gitignore` |
| README com tema, integrantes, entidades, rotas, erros e execução | Atende | [README](../README.md) |
| Repositório público e clonável | Público confirmado | Visibilidade pública na API do GitHub. O `.env` já vem no clone, então não há configuração extra além de Docker, pnpm e Node.js |

## Checklist do README

| Item do enunciado | Seção no README |
|---|---|
| Descrição e integrantes | Descrição do projeto e integrantes |
| Problema, tema e aplicação prática | Problema, tema e aplicação prática |
| Tecnologias | Tecnologias utilizadas |
| Limitações | Limitações |
| Entidades | Entidades |
| Rotas com requisição e resposta | Rotas |
| Erros HTTP | Erros HTTP |
| Execução local | Como executar |
| Carta-desafio | Carta-desafio: C3 — Segundo Cérebro |

## Carta C3

| Critério | Situação |
|---|---|
| Servidor MCP com ferramenta ligada à API | Atende: `infra/mcp/server.ts` |
| Descrição clara das ferramentas | Atende: `buscar_metas` e `consultar_progresso_diario` |
| Roteiro e preparação da demonstração | Atende: [roteiro no Codex](./implementation/demonstracao-carta-c3.md), [preparação](./demonstracao-mcp.md) e `pnpm demo:prepare` (PR #34) |
| Evidência de um agente chamando a ferramenta | **Não registrada no repositório:** a issue #29 foi encerrada em 01/12/2026 pelo PR #34 (roteiro), sem comentários, print, vídeo ou log anexados e sem arquivo de evidência versionado. Anexar a captura da sessão real à issue ou ao repositório quando existir |

O [Plano da Carta](./implementation/plano-da-carta-mcp.md) está registrado no repositório.

## Verificação local

Registro de 29/11/2026, mantido como histórico: no Windows com Node.js 24: `pnpm typecheck`, Biome (com finais de linha CRLF do checkout), `pnpm test:unit` (124 testes) e `pnpm build` passaram. Os testes de integração, a execução pelo Docker Compose e `pnpm demo:prepare` contra o PostgreSQL **não foram executados**, pois não havia banco disponível no ambiente.

Reverificação em 01/12/2026, no Linux com Node.js e pnpm 11, sobre o `develop` em `3023bf1`, com PostgreSQL 17 do Docker Compose na porta 5439: `pnpm typecheck`, `pnpm lint` (Biome), `pnpm test:unit` (130 testes), `pnpm test:integration` (244 testes, em bancos temporários) e `pnpm build` passaram.

## Issues das lacunas

Lacunas encontradas na conferência, abertas em 01/12/2026. Todas estão fechadas; a coluna de situação resume o que a entrega registra:

| Lacuna | Issue e situação |
|---|---|
| CRUD exigido pelo N3 | [#35](https://github.com/felipp2t/minha-rotina-api/issues/35): contrato atual aceito pelo professor, conforme informado por Felipe; sem implementação de `update`/`delete` |
| Filtros de busca nas listagens | [#36](https://github.com/felipp2t/minha-rotina-api/issues/36): implementados |
| Escolha da ordenação nas listagens | [#37](https://github.com/felipp2t/minha-rotina-api/issues/37): implementada |
| `.env` de desenvolvimento versionado | [#38](https://github.com/felipp2t/minha-rotina-api/issues/38): versionado |
| Estatísticas por período para a Visualização de Dados (recomendada) | [#39](https://github.com/felipp2t/minha-rotina-api/issues/39): `GET /goals/{id}/statistics` implementada |
| Evidência do MCP no Codex | [#29](https://github.com/felipp2t/minha-rotina-api/issues/29): fechada com o roteiro; a evidência da execução no Codex não está registrada (ver Carta C3) |
