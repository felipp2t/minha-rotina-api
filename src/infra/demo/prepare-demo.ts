import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { z } from 'zod'
import { todayInSaoPaulo } from '../../domain/habits/enterprise/services/today-in-sao-paulo.js'
import { errorSchema } from '../http/schemas/error.schema.js'
import {
  habitGoalListSchema,
  habitGoalSchema,
} from '../http/schemas/habit-goal.schema.js'
import {
  participantListSchema,
  participantSchema,
} from '../http/schemas/participant.schema.js'
import {
  dailyProgressSchema,
  practiceRecordSchema,
} from '../http/schemas/practice-record.schema.js'

export const demoParticipant = {
  name: 'Participante Demonstração',
  email: 'demonstracao.mcp@example.com',
}
const demoGoal = {
  name: 'Caminhada',
  dailyTarget: 30,
  unit: 'MINUTES',
} as const
const demoQuantities = [12, 8]
const pageSize = 100
const requestTimeoutMs = 5_000

// Prepara o cenário fictício da demonstração do MCP usando somente a API.
export async function prepareDemo(apiUrl: string) {
  async function request<T>(
    path: string,
    schema: z.ZodType<T>,
    { method = 'GET', body }: { method?: string; body?: unknown } = {},
  ): Promise<T> {
    const init: RequestInit = {
      method,
      signal: AbortSignal.timeout(requestTimeoutMs),
    }
    if (body !== undefined) {
      init.headers = { 'content-type': 'application/json' }
      init.body = JSON.stringify(body)
    }
    let response: Response
    try {
      response = await fetch(new URL(path, apiUrl), init)
    } catch {
      throw new Error(
        `Não foi possível conectar à API em ${apiUrl}. Inicie-a com "pnpm dev".`,
      )
    }
    const payload: unknown = await response.json().catch(() => undefined)
    if (!response.ok) {
      const error = errorSchema.safeParse(payload)
      const detail = error.success ? ` ${error.data.message}` : ''
      throw new Error(
        `${method} ${path} falhou (${response.status}).${detail}`.trim(),
      )
    }
    const parsed = schema.safeParse(payload)
    if (!parsed.success)
      throw new Error(`${method} ${path} retornou uma resposta inválida.`)
    return parsed.data
  }

  async function findOrCreateParticipant() {
    let page = 1
    let totalPages = 1
    do {
      const result = await request(
        `/participants?page=${page}&limit=${pageSize}`,
        participantListSchema,
      )
      const found = result.data.find(
        ({ email }) => email === demoParticipant.email,
      )
      if (found) return found
      totalPages = result.pagination.totalPages
      page += 1
    } while (page <= totalPages)

    return request('/participants', participantSchema, {
      method: 'POST',
      body: demoParticipant,
    })
  }

  async function findOpenGoals(participantId: string) {
    const openGoals: z.infer<typeof habitGoalSchema>[] = []
    let page = 1
    let totalPages = 1
    do {
      const result = await request(
        `/participants/${participantId}/goals?page=${page}&limit=${pageSize}`,
        habitGoalListSchema,
      )
      openGoals.push(...result.data.filter((goal) => goal.closedAt === null))
      totalPages = result.pagination.totalPages
      page += 1
    } while (page <= totalPages)
    return openGoals
  }

  const today = todayInSaoPaulo()
  const participant = await findOrCreateParticipant()

  // Não há exclusão na API: encerrar as metas anteriores preserva o histórico
  // e deixa uma única meta aberta para a busca do MCP.
  for (const goal of await findOpenGoals(participant.id)) {
    await request(`/goals/${goal.id}/closure`, habitGoalSchema, {
      method: 'POST',
    })
  }

  const goal = await request('/goals', habitGoalSchema, {
    method: 'POST',
    body: { ...demoGoal, participantId: participant.id, startDate: today },
  })
  for (const quantity of demoQuantities) {
    await request(`/goals/${goal.id}/records`, practiceRecordSchema, {
      method: 'POST',
      body: { date: today, quantity },
    })
  }
  const progress = await request(
    `/goals/${goal.id}/progress?date=${today}`,
    dailyProgressSchema,
  )

  return { participantId: participant.id, goalId: goal.id, progress }
}

async function start() {
  const { MCP_API_URL: apiUrl } = z
    .object({ MCP_API_URL: z.url().default('http://127.0.0.1:3333') })
    .parse(process.env)
  const { participantId, goalId, progress } = await prepareDemo(apiUrl)
  console.log(
    [
      'Cenário de demonstração pronto.',
      `Meta: ${demoGoal.name} (${goalId})`,
      `Progresso em ${progress.date}: ${progress.totalCompleted} de ${progress.dailyTarget} minutos.`,
      '',
      'Configure o servidor MCP com este participante:',
      `MCP_PARTICIPANT_ID=${participantId}`,
    ].join('\n'),
  )
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  start().catch((error: unknown) => {
    console.error(
      error instanceof Error
        ? error.message
        : 'Falha ao preparar a demonstração.',
    )
    process.exitCode = 1
  })
}
