# Minha Rotina: histórico de implementação

Registros movidos do README principal. Descrevem o estado e as validações da época de cada alteração, não a situação atual; confira o [README](../../README.md).

## Implementação da consulta e listagem de metas (issue #2)

- `GET /goals/{id}` devolve o DTO público, inclusive de metas encerradas ou com início futuro. Meta inexistente retorna `404`.
- `GET /participants/{id}/goals` verifica se o participante existe (`404`) e lista somente suas metas, incluindo encerradas e futuras. Ordena por nome e UUID crescentes antes de aplicar a paginação.
- `page` e `limit` seguem os padrões 1 e 20; `limit` permite de 1 a 100. UUIDs, parâmetros inválidos e queries desconhecidas retornam `400`, com `message` e `metadata.fields` e sem status no corpo.
- A resposta da listagem contém `data` e `pagination` (`page`, `limit`, `total`, `totalPages`). Páginas além da última retornam uma lista vazia e os totais reais. Sem metas, `totalPages` é zero.
- O Repository Drizzle conta e lê a página na mesma transação somente de leitura com isolamento `repeatable read`, preservando a consistência dos totais. Não foram alterados schemas nem migrations do banco.
- A entidade, o mapper e o DTO da issue #1 foram reutilizados. Novos casos de uso, factories, controllers e schemas seguem a organização de participantes. As rotas são registradas em `buildApp` e em `openapi.json`.
- Testes dos casos de uso ficam junto às implementações. Testes HTTP com repositórios em memória estão em `src/infra/http/controllers/goal-queries.controller.spec.ts`; os 22 testes HTTP com PostgreSQL estão em `test/integrations/goal-queries.integration.spec.ts`.

### Validação da issue #2

- `pnpm typecheck`, `pnpm lint`, `pnpm build` e `pnpm openapi`: aprovados.
- `pnpm test:unit`: 84 testes aprovados, incluindo consulta/listagem via HTTP com repositórios em memória.
- No ambiente de edição, `pnpm test:integration` não pôde ser executado por falta de PostgreSQL configurado. A suíte completa passou no CI do PR #17, que disponibiliza PostgreSQL e executa `pnpm test`, typecheck, lint, migrations, build e verificação do OpenAPI.

## Implementação da criação de metas (issue #1)

`POST /goals` segue o contrato da API e a organização de participantes:

- `HabitGoal` em `src/domain/habits/enterprise/entities/habit-goal.ts` herda `Entity`, usa `UniqueEntityID` e mantém alvo e unidade sem setters.
- `CreateHabitGoalUseCase` verifica o participante, normaliza o nome e aplica R5.
- `HabitGoalRepository` em `src/domain/habits/application/repositories/habit-goal-repository.ts` oferece `create` e `findById`.
- `DrizzleHabitGoalRepository` e `DrizzleHabitGoalMapper` fazem a persistência. A criação usa `ON CONFLICT` com o índice parcial `habit_goals_active_unique`, que impede duplicatas e arbitra requisições concorrentes numa única operação.
- Schema/DTO, controller e factory ficam em `infra/http`. `normalizedName` é interno; o DTO contém apenas `id`, `participantId`, `name`, `dailyTarget`, `unit`, `startDate` e `closedAt`.
- Corpo e query são estritos. O alvo aceita inteiros de 1 a 2.147.483.647, limite da coluna PostgreSQL existente. Datas válidas no formato `AAAA-MM-DD`, a partir do ano 0001, podem ser passadas, atuais ou futuras.
- Testes unitários estão junto ao caso de uso e testes HTTP em `test/integrations/habit-goals.integration.spec.ts`.

### Validação desta alteração

- `pnpm typecheck`, `pnpm lint`, `pnpm build` e `pnpm openapi`: aprovados.
- `pnpm test:unit`: 57 testes aprovados, incluindo testes HTTP com repositórios em memória.
- No ambiente de edição, os testes de integração não puderam ser executados por falta de PostgreSQL configurado. A suíte completa passou no CI do PR #17, incluindo os testes de integração com PostgreSQL.

Para repetir a validação localmente, siga “Como executar” e rode `pnpm test:integration` com PostgreSQL configurado.

### Contrato disponível para integração com os registros (Renan)

A entidade e o contrato acima são os pontos compartilhados. Para consultar a meta, injete `HabitGoalRepository` no caso de uso dos registros e chame `findById(goalId)`: retorna `HabitGoal | null`, incluindo metas encerradas. `closedAt` permanece `Date | null` no domínio e `isClosed` permanece disponível, conforme a implementação dos registros. O chamador pode consultar `startDate`, `unit`, `dailyTarget` e `closedAt` para aplicar as regras dos registros. IDs são `UniqueEntityID` no domínio; use `.toString()` ao montar DTOs. A factory pode usar `new DrizzleHabitGoalRepository(getDatabase())`.

Nenhum schema ou migration existente foi alterado. Consulta HTTP e encerramento foram implementados nas issues #2 e #3.

## Prazos

- **15/10/2026:** entrega de todos os contratos.
- **22/10/2026:** entrega do projeto completo previsto para esta etapa.

Dias informados pelo grupo; mês e ano considerados pelo contexto do planejamento. Os horários ainda precisam ser confirmados. O enunciado escrito estabelece entrega até o início da Aula 11 e não explicita esses dois marcos.

## Implementação do encerramento de metas (issue #3)

- `POST /goals/{id}/closure` retorna `200` com o DTO da meta. O servidor PostgreSQL determina `closedAt` após obter o bloqueio da linha. Repetições, inclusive concorrentes, mantêm exatamente o primeiro instante.
- UUID inválido ou parâmetros de consulta retornam `400`; meta inexistente retorna `404`, com `message` e `metadata.fields`.
- O contrato `HabitGoalRepository.close` encapsula a operação atômica. Caso de uso, factory e controller seguem as camadas existentes. Alvo, unidade e registros históricos são preservados; não foram criadas rotas para editá-los.
- A transação usa `SELECT ... FOR UPDATE`, incompatível com o `FOR SHARE` já usado pelo cadastro de registros. Uma gravação anterior termina antes do encerramento; uma gravação posterior aguarda e verifica novamente se a meta está aberta.
- O índice parcial existente permite criar outra meta com o mesmo nome/unidade após encerrar a anterior, inclusive com outro alvo. Nenhum schema ou migration foi alterado.
- Testes unitários e HTTP em memória acompanham as implementações; `test/integrations/goal-closure.integration.spec.ts` verifica o histórico, concorrência, bloqueios, nova meta e erros no PostgreSQL.

### Validação da issue #3

- `pnpm typecheck`, `pnpm lint`, `pnpm build` e `pnpm openapi`: aprovados.
- `pnpm test:unit`: 111 testes aprovados, incluindo encerramento e respostas HTTP em memória.
- No ambiente de edição, os testes de integração não puderam ser executados por falta de PostgreSQL configurado. A suíte completa passou no CI do PR #17, incluindo os testes de encerramento, bloqueios e concorrência com PostgreSQL.
- Para repetir a validação localmente, siga “Como executar” e rode `pnpm test:integration` com PostgreSQL configurado.
