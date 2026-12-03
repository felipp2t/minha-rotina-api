import { randomUUID } from 'node:crypto'
import { sql } from 'drizzle-orm'
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import { buildApp } from '../../src/app.js'
import { setDatabase } from '../../src/infra/db/database.js'
import { habitGoals } from '../../src/infra/db/drizzle/schema/habit-goals.js'
import { participants } from '../../src/infra/db/drizzle/schema/participants.js'
import { practiceRecords } from '../../src/infra/db/drizzle/schema/practice-records.js'
import { createTestDatabase } from '../infra/db/test-database.js'

const app = buildApp()
let testDatabase: Awaited<ReturnType<typeof createTestDatabase>>

beforeAll(async () => {
  testDatabase = await createTestDatabase()
  setDatabase(testDatabase.database)
  await app.ready()
})
// "Today" is 2026-10-13 at noon in São Paulo. Only Date is faked.
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-10-13T15:00:00Z'))
  await testDatabase.database.db.execute(sql`TRUNCATE participants CASCADE`)
})
afterEach(() => {
  vi.useRealTimers()
})
afterAll(async () => {
  await app.close()
  setDatabase(undefined)
  if (testDatabase) await testDatabase.close()
})

async function insertGoal(
  overrides: { startDate?: string; closedAt?: string } = {},
) {
  const participantId = randomUUID()
  await testDatabase.database.db.insert(participants).values({
    id: participantId,
    name: 'Ana Silva',
    email: `${participantId}@example.com`,
  })
  const id = randomUUID()
  await testDatabase.database.db.insert(habitGoals).values({
    id,
    participantId,
    name: 'Caminhar',
    normalizedName: 'caminhar',
    dailyTarget: 30,
    unit: 'MINUTES',
    startDate: '2026-10-09',
    closedAt: null,
    ...overrides,
  })
  return id
}

async function insertRecords(
  goalId: string,
  date: string,
  quantities: number[],
) {
  await testDatabase.database.db.insert(practiceRecords).values(
    quantities.map((quantity) => ({
      id: randomUUID(),
      goalId,
      date,
      quantity,
    })),
  )
}

function statistics(goalId: string, query: string) {
  return app.inject({
    method: 'GET',
    url: `/goals/${goalId}/statistics${query}`,
  })
}

describe('Goal statistics HTTP API with PostgreSQL', () => {
  it('returns daily totals, empty days and completed days', async () => {
    const goalId = await insertGoal()
    await insertRecords(goalId, '2026-10-10', [15, 20])
    await insertRecords(goalId, '2026-10-11', [29])
    await insertRecords(goalId, '2026-10-12', [30])
    const otherGoalId = await insertGoal()
    await insertRecords(otherGoalId, '2026-10-12', [100])

    const response = await statistics(goalId, '?from=2026-10-09&to=2026-10-13')

    expect(response.statusCode).toBe(200)
    expect(response.json()).toEqual({
      goalId,
      from: '2026-10-09',
      to: '2026-10-13',
      unit: 'MINUTES',
      dailyTarget: 30,
      totalDays: 5,
      completedDays: 2,
      totalCompleted: 94,
      days: [
        { date: '2026-10-09', totalCompleted: 0, completed: false },
        { date: '2026-10-10', totalCompleted: 35, completed: true },
        { date: '2026-10-11', totalCompleted: 29, completed: false },
        { date: '2026-10-12', totalCompleted: 30, completed: true },
        { date: '2026-10-13', totalCompleted: 0, completed: false },
      ],
    })
  })

  it('matches the daily progress of each day, including the São Paulo day', async () => {
    const goalId = await insertGoal()
    await insertRecords(goalId, '2026-10-10', [10, 10, 15])
    vi.setSystemTime(new Date('2026-10-14T02:30:00Z'))

    const stats = await statistics(goalId, '?from=2026-10-10&to=2026-10-13')
    const day = await app.inject({
      method: 'GET',
      url: `/goals/${goalId}/progress?date=2026-10-10`,
    })

    expect(stats.statusCode).toBe(200)
    expect(stats.json().days[0]).toEqual({
      date: day.json().date,
      totalCompleted: day.json().totalCompleted,
      completed: day.json().completed,
    })
    expect(
      (await statistics(goalId, '?from=2026-10-13&to=2026-10-14')).statusCode,
    ).toBe(400)
  })

  it('keeps statistics available after the goal is closed', async () => {
    const goalId = await insertGoal()
    await insertRecords(goalId, '2026-10-10', [35])
    await testDatabase.database.db.execute(
      sql`UPDATE habit_goals SET closed_at = now() WHERE id = ${goalId}`,
    )

    const response = await statistics(goalId, '?from=2026-10-10&to=2026-10-10')

    expect(response.statusCode).toBe(200)
    expect(response.json()).toMatchObject({
      completedDays: 1,
      totalCompleted: 35,
    })
  })

  it.each([
    {
      query: '?from=2026-10-08&to=2026-10-10',
      message: 'O período consultado não pode começar antes do início da meta.',
    },
    {
      query: '?from=2026-10-10&to=2026-10-14',
      message: 'O período consultado não pode terminar depois de hoje.',
    },
    {
      query: '?from=2026-01-01&to=2026-10-13',
      message: 'O período consultado não pode começar antes do início da meta.',
    },
  ])('rejects $query', async ({ query, message }) => {
    const goalId = await insertGoal()

    const response = await statistics(goalId, query)

    expect(response.statusCode).toBe(400)
    expect(response.json()).toEqual({ message, metadata: { fields: [] } })
  })

  it('rejects a period longer than 366 days', async () => {
    const goalId = await insertGoal({ startDate: '2025-01-01' })

    expect(
      (await statistics(goalId, '?from=2025-10-13&to=2026-10-13')).statusCode,
    ).toBe(200)
    const response = await statistics(goalId, '?from=2025-10-12&to=2026-10-13')

    expect(response.statusCode).toBe(400)
    expect(response.json().message).toBe(
      'O período consultado não pode passar de 366 dias.',
    )
  })

  it('rejects a goal that has not started', async () => {
    const goalId = await insertGoal({ startDate: '2026-10-14' })

    const response = await statistics(goalId, '?from=2026-10-13&to=2026-10-13')

    expect(response.statusCode).toBe(400)
    expect(response.json().message).toBe(
      'A meta ainda não começou; as estatísticas podem ser consultadas a partir de 2026-10-14.',
    )
  })

  it.each([
    '',
    '?from=2026-10-10',
    '?to=2026-10-10',
    '?from=2026-10-9&to=2026-10-10',
    '?from=2026-02-29&to=2026-10-10',
    '?from=2026-10-12&to=2026-10-10',
  ])('requires a valid ordered period: "%s"', async (query) => {
    const goalId = await insertGoal()

    const response = await statistics(goalId, query)

    expect(response.statusCode).toBe(400)
    expect(response.json().message).toBe('Campos inválidos.')
  })

  it.each(['page', 'date'])(
    'rejects the unknown query parameter %s',
    async (name) => {
      const goalId = await insertGoal()

      const response = await statistics(
        goalId,
        `?from=2026-10-10&to=2026-10-11&${name}=1`,
      )

      expect(response.statusCode).toBe(400)
      expect(response.json().metadata.fields).toEqual([
        { field: name, message: 'Parâmetro não permitido.' },
      ])
    },
  )

  it('returns 404 for a missing goal and 400 for a malformed UUID', async () => {
    const missing = await statistics(
      randomUUID(),
      '?from=2026-10-10&to=2026-10-11',
    )
    expect(missing.statusCode).toBe(404)
    expect(
      (await statistics('invalid', '?from=2026-10-10&to=2026-10-11'))
        .statusCode,
    ).toBe(400)
  })

  it('documents the route in Swagger', () => {
    expect(app.swagger().paths).toHaveProperty('/goals/{id}/statistics')
  })
})
