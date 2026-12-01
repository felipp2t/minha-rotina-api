# Minha Rotina: conferência da entrega N3

Conferência de 29/11/2026 do backend contra o [enunciado do N3](https://github.com/placidodaniel/backend-aulas-satc/blob/main/Projeto%20Final/projeto-final.md). As regras do domínio (R1 a R5) são mantidas como premissa.

## Validação com o professor

**Situação: pendente.** Nenhuma resposta sobre o N3 foi registrada. A aprovação da Etapa 1 informada por Felipe trata da organização em casos de uso e do formato de erro, não do requisito de CRUD.

Pergunta sugerida:

> Professor, o enunciado do N3 pede CRUD (`getOne`, `getAll`, `create`, `update`, `delete`) em cada entidade. No Minha Rotina, as regras preservam o histórico: alvo e unidade de uma meta não mudam, metas são encerradas em vez de excluídas e não há edição nem exclusão de registros. Participantes também não têm edição nem exclusão. Esse contrato é aceito? Se não for, quais operações precisamos acrescentar?

| Data | Quem consultou | Resposta do professor | Decisão do grupo |
|---|---|---|---|
| _a preencher_ | _a preencher_ | _a preencher_ | _a preencher_ |

## Requisitos obrigatórios

| Requisito | Situação | Evidência ou lacuna |
|---|---|---|
| Camadas Controller → Service → Repository | Atende, com equivalência | `infra/http/controllers`, casos de uso em `domain/habits/application/use-cases`, contratos em `repositories` e implementações Drizzle |
| 3 entidades, com relacionamentos | Atende, com equivalência | `participants` 1:N `habit_goals` 1:N `practice_records`, com chaves estrangeiras nos schemas Drizzle no lugar de `@OneToMany` |
| Service com CRUD por entidade | **Parcial** | Há criação, busca e listagem; metas têm encerramento. Não há `update` nem `delete`. Depende da validação acima |
| DTOs de entrada e saída | Atende | Schemas Zod em `infra/http/schemas` e funções `to...Dto` |
| Validação e tratamento de erros | Atende, com equivalência | Zod valida a entrada; `error-handler.ts` trata validação e falhas inesperadas; controllers convertem as falhas de negócio dos casos de uso em `400` ou `404` |
| Paginação no `GET` de listagem | Atende | `page` e `limit` nas três listagens |
| Ordenação no `GET` de listagem | **Parcial** | Ordem fixa no servidor; o cliente não escolhe como no `Pageable` |
| Filtros de busca no `GET` de listagem | **Não atende** | Só `page` e `limit` são aceitos |
| PostgreSQL pelo Docker Compose | Atende | `docker-compose.yml` e migrations em `drizzle/` |
| Swagger/OpenAPI | Atende | Swagger UI em `/docs/` e `openapi.json` com as 11 rotas, conferido no CI |
| `.env` commitado | **Não atende** | Só `.env.example` está no repositório; `.env` está no `.gitignore` |
| README com tema, integrantes, entidades, rotas, erros e execução | Atende | [README](../README.md) |
| Repositório público e clonável | Público confirmado | Visibilidade pública na API do GitHub. Clonar e executar sem configuração extra depende do item `.env` |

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
| CRUD exigido pelo N3 (depende da resposta do professor) | [#35](https://github.com/felipp2t/minha-rotina-api/issues/35) |
| Filtros de busca nas listagens | [#36](https://github.com/felipp2t/minha-rotina-api/issues/36) |
| Ordenação escolhida pelo cliente | [#37](https://github.com/felipp2t/minha-rotina-api/issues/37) |
| `.env` de desenvolvimento versionado | [#38](https://github.com/felipp2t/minha-rotina-api/issues/38) |
| Estatísticas por período para a Visualização de Dados (recomendada) | [#39](https://github.com/felipp2t/minha-rotina-api/issues/39) |
| Evidência do MCP no Codex | [#29](https://github.com/felipp2t/minha-rotina-api/issues/29) |
