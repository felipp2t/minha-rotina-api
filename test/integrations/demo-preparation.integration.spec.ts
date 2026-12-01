import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { buildApp } from '../../src/app.js'
import { setDatabase } from '../../src/infra/db/database.js'
import { practiceRecords } from '../../src/infra/db/drizzle/schema/practice-records.js'
import { prepareDemo } from '../../src/infra/demo/prepare-demo.js'
import { dailyProgressSchema } from '../../src/infra/http/schemas/practice-record.schema.js'
import { createTestDatabase } from '../infra/db/test-database.js'

const app = buildApp()
let database: Awaited<ReturnType<typeof createTestDatabase>>
let apiUrl: string

beforeAll(async () => {
  database = await createTestDatabase()
  setDatabase(database.database)
  apiUrl = await app.listen({ host: '127.0.0.1', port: 0 })
})

afterAll(async () => {
  await app.close()
  setDatabase(undefined)
  await database?.close()
})

describe('demo preparation through the API', () => {
  it('creates an isolated 20-minute scenario on each run using the São Paulo date', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-10-14T01:00:00Z'))
    try {
      const first = await prepareDemo(apiUrl)
      const second = await prepareDemo(apiUrl)
      expect(second.participantId).not.toBe(first.participantId)

      const records = await database.database.db.select().from(practiceRecords)
      for (const demo of [first, second]) {
        expect(demo.progress).toEqual({
          goalId: demo.goalId,
          date: '2026-10-13',
          unit: 'MINUTES',
          dailyTarget: 30,
          totalCompleted: 20,
          completed: false,
        })
        expect(
          records
            .filter(({ goalId }) => goalId === demo.goalId)
            .map(({ quantity }) => quantity)
            .sort((a, b) => a - b),
        ).toEqual([8, 12])
        const goal = await app.inject({
          method: 'GET',
          url: `/goals/${demo.goalId}`,
        })
        expect(goal.statusCode).toBe(200)
        expect(goal.json()).toMatchObject({
          participantId: demo.participantId,
          closedAt: null,
        })
      }
    } finally {
      vi.useRealTimers()
    }
  })

  it('rejects a valid response with an unexpected total', async () => {
    const fetch = globalThis.fetch
    const request = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async (url, options) => {
        const response = await fetch(url, options)
        if (!(url instanceof URL && url.pathname.endsWith('/progress')))
          return response
        const progress = dailyProgressSchema.parse(await response.json())
        return Response.json({ ...progress, totalCompleted: 12 })
      })
    try {
      await expect(prepareDemo(apiUrl)).rejects.toThrow('Progresso inesperado')
    } finally {
      request.mockRestore()
    }
  })

  it('explains how to start the API when it is unreachable', async () => {
    await expect(prepareDemo('http://127.0.0.1:1')).rejects.toThrow(
      'Inicie-a com "pnpm dev"',
    )
  })
})
