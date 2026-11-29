import { type ChildProcessWithoutNullStreams, spawn } from 'node:child_process'
import { once } from 'node:events'
import { createServer, type Server } from 'node:http'
import { createInterface } from 'node:readline'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { todayInSaoPaulo } from '../../domain/habits/enterprise/services/today-in-sao-paulo.js'

const participantId = '11111111-1111-4111-8111-111111111111'
const otherParticipantId = '22222222-2222-4222-8222-222222222222'
const goalId = '33333333-3333-4333-8333-333333333333'
const otherGoalId = '44444444-4444-4444-8444-444444444444'

type Goal = {
  id: string
  participantId: string
  name: string
  dailyTarget: number
  unit: 'ML' | 'MINUTES' | 'REPETITIONS'
  startDate: string
  closedAt: string | null
}

function goal(overrides: Partial<Goal> = {}): Goal {
  return {
    id: goalId,
    participantId,
    name: 'Leitura',
    dailyTarget: 20,
    unit: 'MINUTES',
    startDate: '2026-01-01',
    closedAt: null,
    ...overrides,
  }
}

function page(data: Goal[], pageNumber = 1, totalPages = 1) {
  return {
    data,
    pagination: {
      page: pageNumber,
      limit: 100,
      total: data.length,
      totalPages,
    },
  }
}

type ApiHandler = (url: URL) => { status?: number; body: unknown }
type Tool = {
  name: string
  annotations: { readOnlyHint?: boolean }
  inputSchema: { properties: Record<string, unknown> }
}
type RpcMessage = {
  id: number
  result?: {
    tools?: Tool[]
    content?: { type: string; text: string }[]
    isError?: boolean
  }
}

function getResult(message: RpcMessage) {
  if (!message.result) throw new Error('MCP response did not include a result')
  return message.result
}

function getText(message: RpcMessage) {
  const text = getResult(message).content?.find(
    (item) => item.type === 'text',
  )?.text
  if (text === undefined) throw new Error('MCP response did not include text')
  return text
}

class McpHarness {
  private child?: ChildProcessWithoutNullStreams
  private api?: Server
  private nextId = 0
  private readonly pending = new Map<number, (message: RpcMessage) => void>()
  readonly requests: URL[] = []

  async start(handler: ApiHandler) {
    this.api = createServer((request, response) => {
      const address = this.api?.address()
      if (!address || typeof address === 'string') {
        response.writeHead(500).end()
        return
      }
      const url = new URL(
        request.url ?? '/',
        `http://127.0.0.1:${address.port}`,
      )
      this.requests.push(url)
      const result = handler(url)
      response.writeHead(result.status ?? 200, {
        'content-type': 'application/json',
      })
      response.end(JSON.stringify(result.body))
    })
    this.api.listen(0, '127.0.0.1')
    await once(this.api, 'listening')
    const address = this.api.address()
    if (!address || typeof address === 'string')
      throw new Error('API test server did not bind a port')
    this.child = spawn(
      process.execPath,
      ['--import', 'tsx/esm', 'src/infra/mcp/server.ts'],
      {
        cwd: process.cwd(),
        env: {
          ...process.env,
          MCP_API_URL: `http://127.0.0.1:${address.port}`,
          MCP_PARTICIPANT_ID: participantId,
        },
        stdio: 'pipe',
      },
    )
    const lines = createInterface({ input: this.child.stdout })
    lines.on('line', (line) => {
      if (!line) return
      const message = JSON.parse(line) as RpcMessage
      const resolve = this.pending.get(message.id)
      if (resolve) {
        this.pending.delete(message.id)
        resolve(message)
      }
    })
    this.child.once('exit', () => {
      for (const [id, resolve] of this.pending) {
        this.pending.delete(id)
        resolve({ id })
      }
    })
    await this.request('initialize', {
      protocolVersion: '2025-06-18',
      capabilities: {},
      clientInfo: { name: 'mcp-regression-test', version: '1.0.0' },
    })
    this.notify('notifications/initialized')
  }

  private notify(method: string) {
    this.getChild().stdin.write(
      `${JSON.stringify({ jsonrpc: '2.0', method, params: {} })}\n`,
    )
  }

  private request(method: string, params: unknown = {}): Promise<RpcMessage> {
    const id = ++this.nextId
    return new Promise<RpcMessage>((resolve, reject) => {
      const timeout = setTimeout(() => {
        this.pending.delete(id)
        reject(new Error(`MCP request timed out: ${method}`))
      }, 5_000)
      this.pending.set(id, (message) => {
        clearTimeout(timeout)
        resolve(message)
      })
      this.getChild().stdin.write(
        `${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`,
      )
    })
  }

  listTools(): Promise<RpcMessage> {
    return this.request('tools/list')
  }

  call(name: string, args: Record<string, unknown>): Promise<RpcMessage> {
    return this.request('tools/call', { name, arguments: args })
  }

  async stop() {
    const child = this.child
    const api = this.api
    try {
      if (child && child.exitCode === null && child.signalCode === null) {
        const exited = once(child, 'exit')
        child.stdin.end()
        const forceKill = setTimeout(() => child.kill('SIGKILL'), 1_000)
        try {
          await exited
        } finally {
          clearTimeout(forceKill)
        }
      }
    } finally {
      if (api?.listening) {
        await new Promise<void>((resolve, reject) => {
          api.close((error) => (error ? reject(error) : resolve()))
        })
      }
    }
  }

  private getChild() {
    if (!this.child) throw new Error('MCP process has not started')
    return this.child
  }
}

describe('MCP server over stdio', () => {
  let mcp: McpHarness

  beforeEach(() => {
    mcp = new McpHarness()
  })

  afterEach(async () => {
    await mcp.stop()
  })

  it('publishes the two read-only tools and their public argument names', async () => {
    await mcp.start(() => ({ body: page([]) }))
    const result = await mcp.listTools()
    const tools = getResult(result).tools ?? []
    expect(tools.map(({ name }) => name)).toEqual([
      'buscar_metas',
      'consultar_progresso_diario',
    ])
    expect(tools.every((tool) => tool.annotations.readOnlyHint)).toBe(true)
    expect(tools[0]?.inputSchema.properties).toHaveProperty('nome')
    expect(tools[0]?.inputSchema.properties).toHaveProperty('incluirEncerradas')
    expect(tools[1]?.inputSchema.properties).toHaveProperty('metaId')
    expect(tools[1]?.inputSchema.properties).toHaveProperty('data')
  })

  it('returns no matches for a blank search without calling the API', async () => {
    await mcp.start(() => ({ body: page([]) }))
    const result = await mcp.call('buscar_metas', { nome: '   ' })
    expect(getText(result)).toBe('[]')
    expect(mcp.requests).toHaveLength(0)
  })

  it('searches accents and case, omits closed goals unless opted in, and paginates', async () => {
    await mcp.start((url) => {
      const pageNumber = Number(url.searchParams.get('page'))
      if (pageNumber === 1) {
        return {
          body: page(
            [
              goal({ name: 'Café', id: goalId }),
              goal({
                name: 'Cafeína',
                id: otherGoalId,
                closedAt: '2026-02-01T00:00:00.000Z',
              }),
            ],
            1,
            2,
          ),
        }
      }
      return {
        body: page(
          [
            goal({
              id: '55555555-5555-4555-8555-555555555555',
              name: 'CAFÉ gelado',
            }),
          ],
          2,
          2,
        ),
      }
    })

    const active = await mcp.call('buscar_metas', { nome: ' cafe ' })
    expect(JSON.parse(getText(active))).toEqual([
      {
        id: goalId,
        nome: 'Café',
        unidade: 'MINUTES',
        status: 'ativa',
        dataInicio: '2026-01-01',
      },
      {
        id: '55555555-5555-4555-8555-555555555555',
        nome: 'CAFÉ gelado',
        unidade: 'MINUTES',
        status: 'ativa',
        dataInicio: '2026-01-01',
      },
    ])
    expect(mcp.requests.map((url) => url.searchParams.get('page'))).toEqual([
      '1',
      '2',
    ])

    mcp.requests.length = 0
    const all = await mcp.call('buscar_metas', {
      nome: 'cafe',
      incluirEncerradas: true,
    })
    const allMatches = JSON.parse(getText(all)) as { status: string }[]
    expect(allMatches).toHaveLength(3)
    expect(allMatches[1]?.status).toBe('encerrada')
    expect(mcp.requests.map((url) => url.searchParams.get('page'))).toEqual([
      '1',
      '2',
    ])
  })

  it('reports no matches as an empty array', async () => {
    await mcp.start(() => ({ body: page([goal({ name: 'Corrida' })]) }))
    const result = await mcp.call('buscar_metas', { nome: 'natação' })
    expect(getText(result)).toBe('[]')
  })

  it('checks goal ownership before requesting progress', async () => {
    await mcp.start((url) => ({
      body:
        url.pathname === `/goals/${goalId}`
          ? goal({ participantId: otherParticipantId })
          : {
              goalId,
              date: '2026-03-10',
              unit: 'MINUTES',
              dailyTarget: 20,
              totalCompleted: 0,
              completed: false,
            },
    }))
    const result = await mcp.call('consultar_progresso_diario', {
      metaId: goalId,
    })
    expect(getResult(result).isError).toBe(true)
    expect(getText(result)).toContain('não pertence ao participante')
    expect(mcp.requests.map((url) => url.pathname)).toEqual([
      `/goals/${goalId}`,
    ])
  })

  it('uses the São Paulo date when the date argument is omitted and preserves an explicit date', async () => {
    await mcp.start((url) => {
      if (url.pathname === `/goals/${goalId}`) return { body: goal() }
      return {
        body: {
          goalId,
          date: url.searchParams.get('date'),
          unit: 'MINUTES',
          dailyTarget: 20,
          totalCompleted: 10,
          completed: false,
        },
      }
    })
    const omitted = await mcp.call('consultar_progresso_diario', {
      metaId: goalId,
    })
    expect(mcp.requests.at(-1)?.searchParams.get('date')).toBe(
      todayInSaoPaulo(),
    )
    expect(JSON.parse(getText(omitted)).date).toBe(todayInSaoPaulo())

    const explicit = await mcp.call('consultar_progresso_diario', {
      metaId: goalId,
      data: '2026-04-05',
    })
    expect(mcp.requests.at(-1)?.searchParams.get('date')).toBe('2026-04-05')
    expect(JSON.parse(getText(explicit)).date).toBe('2026-04-05')
  })

  it.each([
    {
      status: 404,
      body: { message: 'Meta não encontrada.' },
      text: 'Erro da API: Meta não encontrada.',
    },
    {
      status: 503,
      body: { detail: 'private details' },
      text: 'A API respondeu com erro (503).',
    },
  ])(
    'returns a friendly API error for HTTP failures (%s)',
    async ({ status, body, text }) => {
      await mcp.start(() => ({ status, body }))
      const result = await mcp.call('buscar_metas', { nome: 'café' })
      expect(getResult(result).isError).toBe(true)
      expect(getText(result)).toBe(text)
      expect(getText(result)).not.toContain('private details')
    },
  )
})
