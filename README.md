# Minha Rotina

Backend para acompanhamento de hábitos saudáveis, desenvolvido na disciplina de Backend (Engenharia de Software), no tema **Saúde e Bem-Estar**.

**Status:** as rotas de participantes, metas, registros de prática, histórico e progresso diário e o servidor MCP local estão implementados. Também estão implementados filtros, ordenação e estatísticas por período. A única pendência registrada do N3 é a evidência da execução do MCP no Codex; veja [Limitações](#limitações) e a [conferência da entrega N3](docs/entrega-n3.md).

## Descrição do projeto e integrantes

A pessoa define metas diárias pessoais (por exemplo, “Caminhar” por 30 minutos), registra o que praticou e consulta o histórico e o progresso de cada dia.

| Integrante | Responsabilidade principal |
|---|---|
| Felipe Rossetto da Silva | Configuração, banco e cadastro de participantes |
| João Otávio Benedet Zanette | Criação, consulta e encerramento de metas |
| Renan Floriano | Registros, histórico e progresso diário |

Todos participam da integração, dos testes e da apresentação.

## Problema, tema e aplicação prática

**Tema:** Saúde e Bem-Estar.

**Problema:** pessoas que desejam manter uma rotina saudável precisam acompanhar o quanto praticaram em cada dia e consultar o histórico. O Minha Rotina reúne metas, registros e progresso em um único sistema. Por exemplo, numa meta de 30 minutos, registros de 15 e 20 minutos somam 35 e o dia é considerado cumprido, com os dois registros preservados.

**Aplicação prática: Visualização de Dados.** A API agrega os registros de uma meta em uma data (ou em um período, com os totais por dia e os dias cumpridos, em `GET /goals/{id}/statistics`) e devolve o total praticado, o alvo, a unidade e se o dia foi cumprido (`GET /goals/{id}/progress`). A carta C3 leva essa agregação a um agente de IA: o participante pergunta em linguagem natural “Quanto caminhei hoje?” e a resposta é montada a partir dos dados reais, por exemplo “20 de 30 minutos; faltam 10”. A aplicação usa somente as entidades do domínio e não cria tabelas.

### Regras de negócio

| Regra | Comportamento |
|---|---|
| R1: Preservar a medição do histórico | Alvo e unidade são fixos; uma mudança exige encerrar a meta e criar outra |
| R2: Respeitar o período da meta | Registros só aceitam datas entre o início da meta e hoje |
| R3: Impedir registros em metas encerradas | Uma meta encerrada não recebe novos registros, inclusive atrasados |
| R4: Calcular o cumprimento diário | Somar as quantidades da mesma meta e data; o dia é cumprido quando o total atinge ou ultrapassa o alvo |
| R5: Evitar compromissos duplicados | Impedir metas não encerradas com nome e unidade iguais para o mesmo participante, ignorando caixa e espaços nas extremidades do nome |

As regras são aplicadas pelos casos de uso e, quando necessário, garantidas também por constraints e transações no PostgreSQL. Violações de R2, R3 e R5 retornam `400` com mensagem explicativa. Repetir o encerramento retorna sucesso e mantém o instante do primeiro encerramento. O calendário usa `America/Sao_Paulo`, com datas no formato `AAAA-MM-DD`.

## Tecnologias utilizadas

| Responsabilidade | Tecnologia | Equivalente no enunciado (Java) |
|---|---|---|
| Runtime e linguagem | Node.js 24 + TypeScript | Java |
| API HTTP | Fastify 5 | Spring Boot Web |
| Camadas | Controllers, casos de uso e Repositories | Controller, Service e Repository |
| Persistência | Drizzle ORM: schemas e contratos de Repository | Spring Data JPA e `@Entity` |
| Banco de dados | PostgreSQL 17 via Docker Compose | PostgreSQL |
| Migrations | SQL versionado pelo Drizzle Kit | Migrations |
| Validação | Zod | Bean Validation |
| Tratamento de erros | `setErrorHandler` do Fastify e `Either` nos casos de uso | `@RestControllerAdvice` |
| Documentação da API | `@fastify/swagger` e Swagger UI | `springdoc-openapi` |
| Servidor MCP (carta C3) | `@modelcontextprotocol/server` | Biblioteca extra da carta |
| Testes e qualidade | Vitest, Biome/Ultracite e GitHub Actions | JUnit |
| Dependências | pnpm, `package.json` e lockfile | Maven e `pom.xml` |

Convenção: código, campos JSON, rotas e identificadores de banco em inglês; documentação em português.

## Limitações

- Não há atualização (`update`) nem exclusão (`delete`) das entidades. Metas são encerradas, preservando o histórico. Conforme informado por Felipe, o professor aceitou esse contrato diante do requisito de CRUD por entidade no N3; a data e os detalhes da conversa não foram registrados ([conferência da entrega N3](docs/entrega-n3.md)).
- As listagens têm paginação e ordenação e filtros de busca opcionais; a busca por texto não ignora acentos.
- Não há lista geral de metas nem de registros: as metas são listadas por participante e os registros por meta.
- O `.env` versionado contém somente valores de desenvolvimento local. Valores próprios ou sensíveis devem ir em `.env.local`, ignorado pelo Git.
- O Docker Compose sobe somente o PostgreSQL; a API roda com pnpm.
- As estatísticas cobrem uma meta por vez: progresso de um dia e totais por período (até 366 dias). Não há agregação entre metas nem dashboard.
- Não há autenticação: quem acessa a API pode consultar qualquer participante. A restrição a um participante existe somente no servidor MCP.
- O MCP é local, somente de leitura e o roteiro da demonstração no Codex está pronto, mas a evidência da execução (print, vídeo ou log) não está registrada no repositório nem na issue #29.
- Frontend e notificações ficam fora do escopo.

## Entidades

Os IDs são UUIDs gerados pelo backend, strings na API e colunas `uuid` no PostgreSQL. Um **Participante** possui várias **Metas de hábito**; cada meta possui vários **Registros de prática**. O progresso diário é calculado e não possui tabela. Veja o [diagrama das tabelas](docs/modelo-de-dominio.md).

| Entidade | Descrição | Campos na API |
|---|---|---|
| Participante (`Participant`) | Pessoa que mantém suas metas. O e-mail é único, sem diferenciar maiúsculas nem espaços nas extremidades | `id`, `name`, `email` |
| Meta de hábito (`HabitGoal`) | Compromisso diário de um participante, com alvo e unidade fixos (`ML`, `MINUTES` ou `REPETITIONS`) | `id`, `participantId`, `name`, `dailyTarget`, `unit`, `startDate`, `closedAt` |
| Registro de prática (`PracticeRecord`) | Quantidade praticada em uma data, na unidade da meta | `id`, `goalId`, `date`, `quantity` |

## Rotas

URL base local: `http://localhost:3333`. A documentação interativa fica em `/docs/` e o documento OpenAPI em [openapi.json](openapi.json). Corpos e parâmetros desconhecidos são rejeitados.

| Método | Rota | Objetivo |
|---|---|---|
| POST | `/participants` | Cadastrar participante |
| GET | `/participants` | Listar participantes |
| GET | `/participants/{id}` | Buscar participante |
| POST | `/goals` | Criar meta |
| GET | `/participants/{id}/goals` | Listar metas do participante |
| GET | `/goals/{id}` | Buscar meta |
| POST | `/goals/{id}/closure` | Encerrar meta |
| POST | `/goals/{id}/records` | Registrar prática |
| GET | `/goals/{id}/records` | Consultar histórico |
| GET | `/goals/{goalId}/records/{id}` | Buscar um registro da meta |
| GET | `/goals/{id}/progress?date=AAAA-MM-DD` | Consultar progresso diário |
| GET | `/goals/{id}/statistics?from=AAAA-MM-DD&to=AAAA-MM-DD` | Consultar estatísticas por período |

As três listagens aceitam `page` e `limit` (padrões 1 e 20, máximo de 100). A ordenação usa `sortBy` e `direction` (`asc` ou `desc`, padrão `asc`), com UUID crescente como desempate: participantes aceitam `name` (padrão) e `email`; metas, `name` (padrão), `startDate` e `dailyTarget`; registros, `date` (padrão) e `quantity`. Valores inválidos retornam `400`. Exemplo: `GET /participants?sortBy=email&direction=desc`.

Filtros opcionais, aplicados antes da paginação (`total` e `totalPages` contam só as correspondências) e combináveis entre si (todos precisam valer) e com `sortBy`/`direction`: participantes aceitam `name` e `email`; metas, `name`, `unit` (`ML`, `MINUTES` ou `REPETITIONS`) e `status` (`ACTIVE`, não encerrada, inclusive com início futuro, ou `CLOSED`); registros, `from` e `to` (`AAAA-MM-DD`, ambos inclusivos, sobre a data do registro). `name` e `email` casam por trecho, sem diferenciar maiúsculas e minúsculas, após remover espaços nas extremidades; `%` e `_` valem como texto comum. Texto vazio, data inválida, `unit`/`status` fora da lista ou `from` posterior a `to` retornam `400`. Exemplo: `GET /goals/{id}/records?from=2026-10-01&to=2026-10-31`. Nos exemplos, as datas são ilustrativas: ao registrar ou consultar, use uma data entre o início da meta e hoje.

### POST /participants

Cadastra um participante. Resposta `201`.

```http
POST /participants
Content-Type: application/json

{"name":"Ana Silva","email":"ana@example.com"}
```

```json
{"id":"72f43a86-cf1a-4d20-b60a-3a9c92e5d8f1","name":"Ana Silva","email":"ana@example.com"}
```

### GET /participants

Lista os participantes. Resposta `200`.

```http
GET /participants?page=1&limit=20
```

```json
{"data":[{"id":"72f43a86-cf1a-4d20-b60a-3a9c92e5d8f1","name":"Ana Silva","email":"ana@example.com"}],"pagination":{"page":1,"limit":20,"total":1,"totalPages":1}}
```

### GET /participants/{id}

Busca um participante. Resposta `200`.

```http
GET /participants/72f43a86-cf1a-4d20-b60a-3a9c92e5d8f1
```

```json
{"id":"72f43a86-cf1a-4d20-b60a-3a9c92e5d8f1","name":"Ana Silva","email":"ana@example.com"}
```

### POST /goals

Cria uma meta; o início pode ser passado, atual ou futuro. Resposta `201`.

```http
POST /goals
Content-Type: application/json

{"participantId":"72f43a86-cf1a-4d20-b60a-3a9c92e5d8f1","name":"Caminhar","dailyTarget":30,"unit":"MINUTES","startDate":"2026-10-09"}
```

```json
{"id":"189bc8fc-9e93-4c18-a48e-d11fd7ad4b02","participantId":"72f43a86-cf1a-4d20-b60a-3a9c92e5d8f1","name":"Caminhar","dailyTarget":30,"unit":"MINUTES","startDate":"2026-10-09","closedAt":null}
```

### GET /participants/{id}/goals

Lista as metas do participante, inclusive encerradas. Resposta `200`.

```http
GET /participants/72f43a86-cf1a-4d20-b60a-3a9c92e5d8f1/goals?page=1&limit=20
```

```json
{"data":[{"id":"189bc8fc-9e93-4c18-a48e-d11fd7ad4b02","participantId":"72f43a86-cf1a-4d20-b60a-3a9c92e5d8f1","name":"Caminhar","dailyTarget":30,"unit":"MINUTES","startDate":"2026-10-09","closedAt":null}],"pagination":{"page":1,"limit":20,"total":1,"totalPages":1}}
```

### GET /goals/{id}

Busca uma meta. Resposta `200`.

```http
GET /goals/189bc8fc-9e93-4c18-a48e-d11fd7ad4b02
```

```json
{"id":"189bc8fc-9e93-4c18-a48e-d11fd7ad4b02","participantId":"72f43a86-cf1a-4d20-b60a-3a9c92e5d8f1","name":"Caminhar","dailyTarget":30,"unit":"MINUTES","startDate":"2026-10-09","closedAt":null}
```

### POST /goals/{id}/records

Registra uma prática. Resposta `201`.

```http
POST /goals/189bc8fc-9e93-4c18-a48e-d11fd7ad4b02/records
Content-Type: application/json

{"date":"2026-10-09","quantity":15}
```

```json
{"id":"90855dc9-f3bc-4f92-aab7-b8b20e8c4cd3","goalId":"189bc8fc-9e93-4c18-a48e-d11fd7ad4b02","date":"2026-10-09","quantity":15}
```

### GET /goals/{id}/records

Consulta o histórico da meta, inclusive encerrada. Resposta `200`.

```http
GET /goals/189bc8fc-9e93-4c18-a48e-d11fd7ad4b02/records?page=1&limit=20
```

```json
{"data":[{"id":"90855dc9-f3bc-4f92-aab7-b8b20e8c4cd3","goalId":"189bc8fc-9e93-4c18-a48e-d11fd7ad4b02","date":"2026-10-09","quantity":15}],"pagination":{"page":1,"limit":20,"total":1,"totalPages":1}}
```

### GET /goals/{goalId}/records/{id}

Busca um registro que pertença à meta. Resposta `200`.

```http
GET /goals/189bc8fc-9e93-4c18-a48e-d11fd7ad4b02/records/90855dc9-f3bc-4f92-aab7-b8b20e8c4cd3
```

```json
{"id":"90855dc9-f3bc-4f92-aab7-b8b20e8c4cd3","goalId":"189bc8fc-9e93-4c18-a48e-d11fd7ad4b02","date":"2026-10-09","quantity":15}
```

### GET /goals/{id}/progress

Soma os registros da data. O exemplo considera registros de 15 e 20 minutos. Resposta `200`.

```http
GET /goals/189bc8fc-9e93-4c18-a48e-d11fd7ad4b02/progress?date=2026-10-09
```

```json
{"goalId":"189bc8fc-9e93-4c18-a48e-d11fd7ad4b02","date":"2026-10-09","unit":"MINUTES","dailyTarget":30,"totalCompleted":35,"completed":true}
```

### GET /goals/{id}/statistics

Totais por dia e dias cumpridos de um período (`from` e `to` obrigatórios e inclusivos, até 366 dias, entre o início da meta e hoje). Dias sem registros aparecem com total zero. O exemplo considera registros de 15 e 20 minutos em 09/10. Resposta `200`.

```http
GET /goals/189bc8fc-9e93-4c18-a48e-d11fd7ad4b02/statistics?from=2026-10-09&to=2026-10-11
```

```json
{"goalId":"189bc8fc-9e93-4c18-a48e-d11fd7ad4b02","from":"2026-10-09","to":"2026-10-11","unit":"MINUTES","dailyTarget":30,"totalDays":3,"completedDays":1,"totalCompleted":35,"days":[{"date":"2026-10-09","totalCompleted":35,"completed":true},{"date":"2026-10-10","totalCompleted":0,"completed":false},{"date":"2026-10-11","totalCompleted":0,"completed":false}]}
```

### POST /goals/{id}/closure

Encerra a meta, sem corpo de entrada. Resposta `200`.

```http
POST /goals/189bc8fc-9e93-4c18-a48e-d11fd7ad4b02/closure
```

```json
{"id":"189bc8fc-9e93-4c18-a48e-d11fd7ad4b02","participantId":"72f43a86-cf1a-4d20-b60a-3a9c92e5d8f1","name":"Caminhar","dailyTarget":30,"unit":"MINUTES","startDate":"2026-10-09","closedAt":"2026-10-10T15:00:00.000Z"}
```

## Erros HTTP

O status fica na resposta HTTP e o corpo contém `message` e `metadata.fields`. Essa adaptação do formato foi aprovada pelo professor na Etapa 1, conforme informado por Felipe.

| Situação | Status | `message` |
|---|---|---|
| Campo ou parâmetro inválido | 400 | `Campos inválidos.` |
| E-mail já cadastrado | 400 | `Já existe um participante com este e-mail.` |
| R2: data anterior ao início | 400 | `A data da prática não pode ser anterior ao início da meta.` |
| R3: meta encerrada | 400 | `A meta está encerrada e não aceita novos registros.` |
| R5: meta duplicada | 400 | `Já existe uma meta não encerrada com esse nome e unidade para o participante.` |
| Participante, meta ou registro inexistente | 404 | `Participante não encontrado.`, `Meta não encontrada.` ou `Registro não encontrado.` |
| Rota inexistente | 404 | `Rota não encontrada.` |
| Falha inesperada | 500 | `Erro interno do servidor.` |

Campo inválido (`400`), como `quantity` igual a zero:

```json
{"message":"Campos inválidos.","metadata":{"fields":[{"field":"quantity","message":"Informe um inteiro positivo."}]}}
```

Regra de negócio violada (`400`):

```json
{"message":"A meta está encerrada e não aceita novos registros.","metadata":{"fields":[]}}
```

Recurso inexistente (`404`):

```json
{"message":"Meta não encontrada.","metadata":{"fields":[]}}
```

## Como executar

Requisitos: Node.js 24+, pnpm 11.10.0 e Docker com Compose. O `.env` de desenvolvimento já vem no repositório; não é preciso criá-lo nem copiá-lo. Execute na raiz:

```bash
pnpm install --frozen-lockfile
docker compose up -d --wait
pnpm db:migrate
pnpm dev
```

API: `http://localhost:3333`. Swagger UI: `http://localhost:3333/docs/`.

O PostgreSQL usa a porta local `5439` e persiste os dados em um volume Docker. As credenciais de `.env` são apenas para desenvolvimento local e coincidem com as do `docker-compose.yml`. Para ajustar `DATABASE_URL`, `HOST` ou `PORT`, ou definir valores pessoais, crie `.env.local`: os scripts o carregam depois do `.env` e ele prevalece. Não commite segredos no `.env`; qualquer `.env.*` (inclusive `.env.local`) é ignorado pelo Git. A API aplica migrations pendentes também ao iniciar; não cria tabelas por outro mecanismo.

Para executar o build:

```bash
pnpm build
pnpm start
```

Comandos de verificação:

```bash
pnpm typecheck
pnpm run lint
pnpm test:unit
pnpm test
pnpm openapi
```

`pnpm test` inclui testes HTTP com PostgreSQL real. Eles criam e removem um banco temporário, sem apagar dados do banco configurado. O usuário de `TEST_DATABASE_URL` (ou `DATABASE_URL`, quando omitida) precisa de permissão `CREATEDB`; o usuário local do Compose já possui essa permissão. `pnpm test:integration` executa apenas essa cobertura.

Para alterar o schema: edite os arquivos de `src/infra/db/drizzle/schema/`, execute `pnpm db:generate`, revise o SQL gerado e aplique com `pnpm db:migrate`. Não edite migrations já aplicadas.

## Carta-desafio: C3 — Segundo Cérebro

A carta pede um servidor MCP com ao menos uma ferramenta ligada a uma funcionalidade real da API. A implementação fica em `src/infra/mcp/server.ts`, roda como processo `stdio` separado e chama a API por HTTP, reaproveitando as regras existentes.

| Ferramenta | O que faz | Rotas usadas |
|---|---|---|
| `buscar_metas` | Busca metas do participante configurado por trecho do nome, ignorando acentos e maiúsculas; omite as encerradas por padrão | `GET /participants/{id}/goals` |
| `consultar_progresso_diario` | Confere se a meta pertence ao participante e retorna o progresso da data (hoje, se omitida) | `GET /goals/{id}` e `GET /goals/{id}/progress` |

Com a API em execução, prepare o cenário fictício (20 de 30 minutos de caminhada hoje):

```bash
pnpm demo:prepare
```

Cada execução cria um participante fictício novo. Coloque no `.env.local` (não no `.env` versionado) a linha `MCP_PARTICIPANT_ID=...` exibida pelo comando e inicie o servidor:

```bash
pnpm --silent mcp
```

`MCP_API_URL` é opcional e usa `http://127.0.0.1:3333` por padrão. Detalhes no [roteiro da demonstração](docs/demonstracao-mcp.md) e no [Plano da Carta](docs/implementation/plano-da-carta-mcp.md). O [roteiro no Codex](docs/implementation/demonstracao-carta-c3.md) descreve a configuração e a captura da evidência, que ainda não foi registrada (issue #29, fechada sem anexo).

## Estrutura do código

Há um único backend, com código em `src/` e configurações na raiz. As regras ficam em casos de uso no contexto `domain/habits`; controllers e factories em `infra/http`; schemas, mappers e repositórios Drizzle em `infra/db`. Os casos de uso cumprem a responsabilidade dos Services; conforme informado por Felipe, o professor aceitou essa organização na Etapa 1.

As tabelas mapeiam as classes e módulos de cada entidade por camada. Os caminhos são relativos a `src/`; testes `.spec.ts` foram omitidos. Controllers são plugins Fastify e factories são funções, não classes.

### Participante

| Camada / responsabilidade | Classe ou módulo |
|---|---|
| Entidade de domínio | `Participant` — `domain/habits/enterprise/entities/participant.ts` |
| Contrato de Repository | `ParticipantRepository` — `domain/habits/application/repositories/participant-repository.ts` |
| Services / casos de uso | `CreateParticipantUseCase`, `GetParticipantUseCase`, `GetParticipantsUseCase` — `domain/habits/application/use-cases/` |
| Erros | `ParticipantAlreadyExistsError`, `ParticipantNotFoundError` — `domain/habits/application/use-cases/errors/` |
| Repository PostgreSQL | `DrizzleParticipantRepository` — `infra/db/drizzle/repositories/participant-repository.ts` |
| Mapper | `DrizzleParticipantMapper` — `infra/db/drizzle/mappers/drizzle-participant-mapper.ts` |
| Schema de banco | `participants` — `infra/db/drizzle/schema/participants.ts` |
| DTOs de entrada/saída e validação | schemas Zod e tipos inferidos — `infra/http/schemas/participant.schema.ts` |
| Controllers | `createParticipantController`, `getParticipantController`, `getParticipantsController` — `infra/http/controllers/` |
| Factories / injeção por construtor | `makeCreateParticipantUseCase`, `makeGetParticipantUseCase`, `makeGetParticipantsUseCase` — `infra/http/factories/` |

Os casos de uso recebem o contrato de Repository por construtor e retornam falhas esperadas por `Either`. Os controllers devolvem DTOs explícitos. A unicidade de e-mail também é garantida pelo banco; conflitos em cadastros simultâneos retornam `400`.

### Meta de hábito

| Camada / responsabilidade | Classe ou módulo |
|---|---|
| Entidade de domínio | `HabitGoal` — `domain/habits/enterprise/entities/habit-goal.ts` |
| Contrato de Repository | `HabitGoalRepository` — `domain/habits/application/repositories/habit-goal-repository.ts` |
| Services / casos de uso | `CreateHabitGoalUseCase`, `GetHabitGoalUseCase`, `GetParticipantGoalsUseCase`, `CloseHabitGoalUseCase` — `domain/habits/application/use-cases/` |
| Erros | `HabitGoalAlreadyExistsError`, `HabitGoalNotFoundError` — `domain/habits/application/use-cases/errors/` |
| Repository PostgreSQL | `DrizzleHabitGoalRepository` — `infra/db/drizzle/repositories/habit-goal-repository.ts` |
| Mapper | `DrizzleHabitGoalMapper` — `infra/db/drizzle/mappers/drizzle-habit-goal-mapper.ts` |
| Schema de banco | `habitGoals` — `infra/db/drizzle/schema/habit-goals.ts` |
| DTOs de entrada/saída e validação | schemas Zod e tipos inferidos — `infra/http/schemas/habit-goal.schema.ts` |
| Controllers | `createHabitGoalController`, `getHabitGoalController`, `getParticipantGoalsController`, `closeHabitGoalController` — `infra/http/controllers/` |
| Factories / injeção por construtor | `makeCreateHabitGoalUseCase`, `makeGetHabitGoalUseCase`, `makeGetParticipantGoalsUseCase`, `makeCloseHabitGoalUseCase` — `infra/http/factories/` |

`CreateHabitGoalUseCase` também usa `ParticipantRepository` e pode retornar `ParticipantNotFoundError` quando o participante informado não existe.

### Registro de prática e progresso diário

| Camada / responsabilidade | Classe ou módulo |
|---|---|
| Entidade de domínio | `PracticeRecord` — `domain/habits/enterprise/entities/practice-record.ts` |
| Serviço de domínio compartilhado | `todayInSaoPaulo` — `domain/habits/enterprise/services/today-in-sao-paulo.ts` |
| Contrato de Repository | `PracticeRecordRepository` — `domain/habits/application/repositories/practice-record-repository.ts` |
| Services / casos de uso | `CreatePracticeRecordUseCase`, `GetPracticeRecordsUseCase`, `GetPracticeRecordUseCase`, `GetDailyProgressUseCase`, `GetGoalStatisticsUseCase` — `domain/habits/application/use-cases/` |
| Erros | `HabitGoalClosedError`, `HabitGoalNotFoundError`, `InvalidPracticeDateError`, `InvalidProgressDateError`, `PracticeRecordNotFoundError` — `domain/habits/application/use-cases/errors/` |
| Repositories PostgreSQL | `DrizzlePracticeRecordRepository` em `infra/db/drizzle/repositories/practice-record-repository.ts`; `DrizzleHabitGoalRepository` também fornece os dados da meta |
| Mapper | `DrizzlePracticeRecordMapper` — `infra/db/drizzle/mappers/drizzle-practice-record-mapper.ts` |
| Schema de banco | `practiceRecords` — `infra/db/drizzle/schema/practice-records.ts`; consulta a `habitGoals` para validar estado da meta |
| DTOs de entrada/saída e validação | schemas Zod e tipos inferidos — `infra/http/schemas/practice-record.schema.ts` |
| Controllers | `createPracticeRecordController`, `getPracticeRecordsController`, `getPracticeRecordController`, `getDailyProgressController`, `getGoalStatisticsController` — `infra/http/controllers/` |
| Factories / injeção por construtor | `makeCreatePracticeRecordUseCase`, `makeGetPracticeRecordsUseCase`, `makeGetPracticeRecordUseCase`, `makeGetDailyProgressUseCase`, `makeGetGoalStatisticsUseCase` — `infra/http/factories/` |

### Classes compartilhadas

| Camada / responsabilidade | Classe ou módulo |
|---|---|
| Identidade de entidades | `Entity`, `UniqueEntityID` — `core/entities/` |
| Resultado de sucesso ou falha | `Left`, `Right`, `Either` — `core/types/either.ts` |
| Contrato dos erros esperados | `BaseError` — `core/errors/base-error.ts` |
| DTO de erro e conversão de erros HTTP | schemas Zod — `infra/http/schemas/error.schema.ts`; handler — `infra/http/error-handler.ts` |
| Composição da aplicação e conexão | `buildApp` — `app.ts`; `getDatabase` — `infra/db/database.ts`; inicialização — `server.ts` |
| Migration | SQL versionado em `drizzle/0000_keen_hardball.sql` |
| Servidor MCP (carta C3) | `createMcpServer` — `infra/mcp/server.ts` |
| Preparação da demonstração | `prepareDemo` — `infra/demo/prepare-demo.ts` |

O caso de uso busca a meta e aplica as regras: meta inexistente (`404`), meta encerrada (R3) e data fora do intervalo entre o início da meta e hoje em `America/Sao_Paulo` (R2), inclusive para metas com início futuro. Os testes fixam a data do sistema para verificar os limites sem depender do dia da execução.

Para garantir R3 também numa corrida com o encerramento, `DrizzlePracticeRecordRepository.create` lê a meta aberta com `SELECT ... FOR SHARE` na mesma transação do `INSERT` e retorna `false` se ela já estiver encerrada, como o cadastro de participantes faz com e-mails duplicados. O encerramento só precisa atualizar `closed_at` com um `UPDATE` na linha da meta. O [manual do registro de prática](docs/implementation/manual-registro-de-pratica.md) explica o fluxo completo.

## Integração contínua

O workflow `.github/workflows/ci.yml` executa em pushes e pull requests para `main` e `develop`, além de permitir execução manual. Ele instala as dependências pelo lockfile, verifica tipos e lint, aplica migrations, executa testes unitários e de integração com PostgreSQL 17, compila a API e confere se `openapi.json` está atualizado. O banco do CI é temporário e não exige secrets.

## Fluxo de branches

Crie branches de trabalho a partir de `develop` e abra PRs para integrar as alterações; `main` recebe as entregas por PR. Em 29/11/2026, a branch padrão no GitHub era `main` e a consulta pública não mostrava proteção de branches.

`pnpm install` configura o hook de pre-commit de `.githooks/`, que bloqueia commits locais na `main`. Para ativá-lo em um clone já instalado, execute `pnpm run prepare`.

## Documentação

- [Índice da documentação](docs/README.md)
- [Conferência da entrega N3](docs/entrega-n3.md)
- [Vocabulário do domínio](CONTEXT.md)
- [Modelo de domínio](docs/modelo-de-dominio.md)
- [Contrato da API](docs/contrato-da-api.md)
- [Plano da Carta C3](docs/implementation/plano-da-carta-mcp.md)
- [Histórico de implementação](docs/implementation/historico-de-implementacao.md)
- [Autoavaliação da Etapa 1](docs/autoavaliacao.md)

Documentos do professor: [enunciado do N3](https://github.com/placidodaniel/backend-aulas-satc/blob/main/Projeto%20Final/projeto-final.md) e, da Etapa 1, [enunciado](docs/enunciado/README.md), [critérios](docs/enunciado/AVALIACAO.md) e [arquitetura](docs/enunciado/ARQUITETURA.md).
