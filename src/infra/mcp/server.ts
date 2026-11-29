import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { McpServer } from '@modelcontextprotocol/server'
import { StdioServerTransport } from '@modelcontextprotocol/server/stdio'
import { z } from 'zod'
import { todayInSaoPaulo } from '../../domain/habits/enterprise/services/today-in-sao-paulo.js'
import {
  habitGoalListSchema,
  habitGoalSchema,
} from '../http/schemas/habit-goal.schema.js'
import { dailyProgressSchema } from '../http/schemas/practice-record.schema.js'

const environmentSchema = z.object({
  MCP_API_URL: z.url().default('http://127.0.0.1:3333'),
  MCP_PARTICIPANT_ID: z.uuid('MCP_PARTICIPANT_ID deve ser um UUID válido.'),
})
const pageSize = 100
const requestTimeoutMs = 5_000

type Goal = z.infer<typeof habitGoalSchema>

function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
}

export function createMcpServer(env: NodeJS.ProcessEnv = process.env) {
  const { MCP_API_URL: apiUrl, MCP_PARTICIPANT_ID: participantId } =
    environmentSchema.parse(env)
  const server = new McpServer({ name: 'minha-rotina', version: '1.0.0' })

  async function getJson<T>(path: string, schema: z.ZodType<T>): Promise<T> {
    let response: Response
    try {
      response = await fetch(new URL(path, apiUrl), {
        signal: AbortSignal.timeout(requestTimeoutMs),
      })
    } catch {
      throw new Error('Não foi possível conectar à API Minha Rotina.')
    }
    if (!response.ok) {
      const body: unknown = await response.json().catch(() => undefined)
      const message = z.object({ message: z.string() }).safeParse(body)
      throw new Error(
        message.success
          ? `Erro da API: ${message.data.message}`
          : `A API respondeu com erro (${response.status}).`,
      )
    }
    let body: unknown
    try {
      body = await response.json()
    } catch {
      throw new Error('A API retornou uma resposta JSON inválida.')
    }
    const parsed = schema.safeParse(body)
    if (!parsed.success)
      throw new Error('A API retornou uma resposta inválida.')
    return parsed.data
  }

  server.registerTool(
    'buscar_metas',
    {
      description:
        'Busca as metas do participante configurado por um trecho do nome, ignorando acentos e maiúsculas. Retorna ID, nome, unidade, status e data de início; metas encerradas são omitidas por padrão. Para pesquisar metas antigas, use incluirEncerradas. Se houver várias correspondências, peça à pessoa que escolha pelo nome, unidade, status ou data de início. Use o ID retornado apenas na chamada de progresso.',
      inputSchema: z.object({
        nome: z.string(),
        incluirEncerradas: z.boolean().default(false),
      }),
      annotations: { readOnlyHint: true },
    },
    async ({ nome, incluirEncerradas }) => {
      const query = normalizeSearch(nome.trim())
      if (!query) return { content: [{ type: 'text', text: '[]' }] }

      const matches: Goal[] = []
      let page = 1
      let totalPages = 1
      do {
        const result = await getJson(
          `/participants/${participantId}/goals?page=${page}&limit=${pageSize}`,
          habitGoalListSchema,
        )
        totalPages = result.pagination.totalPages
        matches.push(
          ...result.data.filter((goal) => {
            const name = normalizeSearch(goal.name)
            return (
              name.includes(query) &&
              (incluirEncerradas || goal.closedAt === null)
            )
          }),
        )
        page += 1
      } while (page <= totalPages)

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              matches.map(({ id, name, unit, startDate, closedAt }) => ({
                id,
                nome: name,
                unidade: unit,
                status: closedAt === null ? 'ativa' : 'encerrada',
                dataInicio: startDate,
              })),
            ),
          },
        ],
      }
    },
  )

  server.registerTool(
    'consultar_progresso_diario',
    {
      description:
        'Consulta o total praticado, unidade, alvo diário e se o dia foi cumprido para uma meta do participante configurado. Informe o ID retornado por buscar_metas; a data é opcional e, quando omitida, usa hoje em America/Sao_Paulo. Metas encerradas podem ser consultadas para datas históricas.',
      inputSchema: z.object({
        metaId: z.uuid(),
        data: z.iso.date().optional(),
      }),
      annotations: { readOnlyHint: true },
    },
    async ({ metaId, data }) => {
      const goal = await getJson(`/goals/${metaId}`, habitGoalSchema)
      if (goal.participantId.toLowerCase() !== participantId.toLowerCase()) {
        throw new Error('A meta não pertence ao participante configurado.')
      }
      const date = data ?? todayInSaoPaulo()
      const progress = await getJson(
        `/goals/${metaId}/progress?date=${encodeURIComponent(date)}`,
        dailyProgressSchema,
      )
      return {
        content: [{ type: 'text', text: JSON.stringify(progress) }],
      }
    },
  )

  return server
}

async function start() {
  const server = createMcpServer()
  await server.connect(new StdioServerTransport())
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  start().catch((error: unknown) => {
    console.error(
      error instanceof Error
        ? error.message
        : 'Falha ao iniciar o servidor MCP.',
    )
    process.exitCode = 1
  })
}
