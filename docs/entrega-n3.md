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
| Swagger/OpenAPI | Atende | Swagger UI em `/docs/` e `openapi.json` com as 11 rotas, conferido no CI |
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
| Evidência de um agente chamando a ferramenta | **Pendente:** issue #29 |

O [Plano da Carta](./implementation/plano-da-carta-mcp.md) está registrado no repositório.

## Verificação local

Em 29/11/2026, no Windows com Node.js 24: `pnpm typecheck`, Biome (com finais de linha CRLF do checkout), `pnpm test:unit` (124 testes) e `pnpm build` passaram. Os testes de integração, a execução pelo Docker Compose e `pnpm demo:prepare` contra o PostgreSQL **não foram executados**, pois não havia banco disponível no ambiente.

## Issues abertas

Lacunas que precisam de implementação ou decisão, abertas em 01/12/2026:

| Lacuna | Issue |
|---|---|
| CRUD exigido pelo N3 | [#35](https://github.com/felipp2t/minha-rotina-api/issues/35): contrato atual aceito pelo professor, conforme informado por Felipe; sem implementação de `update`/`delete` |
| Estatísticas por período para a Visualização de Dados (recomendada) | [#39](https://github.com/felipp2t/minha-rotina-api/issues/39): `GET /goals/{id}/statistics` implementada |
| Evidência do MCP no Codex | [#29](https://github.com/felipp2t/minha-rotina-api/issues/29) |
