import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { InMemoryHabitGoalRepository } from '../../../test/repositories/in-memory-habit-goal-repository.js'
import { InMemoryParticipantRepository } from '../../../test/repositories/in-memory-participant-repository.js'
import { InMemoryPracticeRecordRepository } from '../../../test/repositories/in-memory-practice-record-repository.js'
import { buildApp } from '../../app.js'
import { CloseHabitGoalUseCase } from '../../domain/habits/application/use-cases/close-habit-goal.js'
import { CreateHabitGoalUseCase } from '../../domain/habits/application/use-cases/create-habit-goal.js'
import { CreateParticipantUseCase } from '../../domain/habits/application/use-cases/create-participant.js'
import { CreatePracticeRecordUseCase } from '../../domain/habits/application/use-cases/create-practice-record.js'
import { GetDailyProgressUseCase } from '../../domain/habits/application/use-cases/get-daily-progress.js'
import { GetParticipantGoalsUseCase } from '../../domain/habits/application/use-cases/get-participant-goals.js'
import { GetParticipantsUseCase } from '../../domain/habits/application/use-cases/get-participants.js'
import { Participant } from '../../domain/habits/enterprise/entities/participant.js'
import { prepareDemo } from './prepare-demo.js'

const factories = vi.hoisted(() => ({
  close: vi.fn(),
  createGoal: vi.fn(),
  createParticipant: vi.fn(),
  createRecord: vi.fn(),
  progress: vi.fn(),
  participantGoals: vi.fn(),
  participants: vi.fn(),
}))
vi.mock('../http/factories/make-close-habit-goal-use-case.js', () => ({
  makeCloseHabitGoalUseCase: factories.close,
}))
vi.mock('../http/factories/make-create-habit-goal-use-case.js', () => ({
  makeCreateHabitGoalUseCase: factories.createGoal,
}))
vi.mock('../http/factories/make-create-participant-use-case.js', () => ({
  makeCreateParticipantUseCase: factories.createParticipant,
}))
vi.mock('../http/factories/make-create-practice-record-use-case.js', () => ({
  makeCreatePracticeRecordUseCase: factories.createRecord,
}))
vi.mock('../http/factories/make-get-daily-progress-use-case.js', () => ({
  makeGetDailyProgressUseCase: factories.progress,
}))
vi.mock('../http/factories/make-get-participant-goals-use-case.js', () => ({
  makeGetParticipantGoalsUseCase: factories.participantGoals,
}))
vi.mock('../http/factories/make-get-participants-use-case.js', () => ({
  makeGetParticipantsUseCase: factories.participants,
}))

let app: ReturnType<typeof buildApp>
let apiUrl: string
let participants: InMemoryParticipantRepository
let goals: InMemoryHabitGoalRepository
let records: InMemoryPracticeRecordRepository

// 01:00 UTC on October 14 is still October 13 in São Paulo. Only Date is faked.
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-10-14T01:00:00Z'))
  participants = new InMemoryParticipantRepository()
  goals = new InMemoryHabitGoalRepository()
  records = new InMemoryPracticeRecordRepository()
  factories.close.mockReturnValue(new CloseHabitGoalUseCase(goals))
  factories.createGoal.mockReturnValue(
    new CreateHabitGoalUseCase(participants, goals),
  )
  factories.createParticipant.mockReturnValue(
    new CreateParticipantUseCase(participants),
  )
  factories.createRecord.mockReturnValue(
    new CreatePracticeRecordUseCase(goals, records),
  )
  factories.progress.mockReturnValue(
    new GetDailyProgressUseCase(goals, records),
  )
  factories.participantGoals.mockReturnValue(
    new GetParticipantGoalsUseCase(goals, participants),
  )
  factories.participants.mockReturnValue(
    new GetParticipantsUseCase(participants),
  )
  app = buildApp()
  apiUrl = await app.listen({ host: '127.0.0.1', port: 0 })
})
afterEach(async () => {
  await app.close()
  vi.useRealTimers()
  vi.clearAllMocks()
})

const expectedProgress = {
  unit: 'MINUTES',
  dailyTarget: 30,
  totalCompleted: 20,
  completed: false,
}

describe('demo preparation through the API', () => {
  it('creates the participant, the walking goal and two records for today in São Paulo', async () => {
    const demo = await prepareDemo(apiUrl)

    expect(demo.progress).toEqual({
      ...expectedProgress,
      goalId: demo.goalId,
      date: '2026-10-13',
    })
    expect(participants.items).toHaveLength(1)
    expect(records.items.map(({ date }) => date)).toEqual([
      '2026-10-13',
      '2026-10-13',
    ])
  })

  it('repeats with the same participant and result, keeping one open goal', async () => {
    const first = await prepareDemo(apiUrl)
    const second = await prepareDemo(apiUrl)

    expect(second.participantId).toBe(first.participantId)
    expect(second.goalId).not.toBe(first.goalId)
    expect(second.progress).toMatchObject(expectedProgress)
    expect(participants.items).toHaveLength(1)
    expect(
      goals.items
        .filter((goal) => goal.closedAt === null)
        .map((goal) => goal.id.toString()),
    ).toEqual([second.goalId])
    expect(records.items).toHaveLength(4)
  })

  it('prepares the new day when repeated later', async () => {
    await prepareDemo(apiUrl)
    vi.setSystemTime(new Date('2026-10-15T15:00:00Z'))

    const demo = await prepareDemo(apiUrl)

    expect(demo.progress).toMatchObject({
      ...expectedProgress,
      date: '2026-10-15',
    })
  })

  it('finds the demo participant beyond the first page', async () => {
    const first = await prepareDemo(apiUrl)
    for (let index = 0; index < 100; index += 1) {
      await participants.create(
        Participant.create({
          name: `Ana ${index}`,
          email: `ana${index}@example.com`,
        }),
      )
    }

    const second = await prepareDemo(apiUrl)

    expect(second.participantId).toBe(first.participantId)
    expect(participants.items).toHaveLength(101)
  })

  it('explains how to start the API when it is unreachable', async () => {
    await app.close()

    await expect(prepareDemo(apiUrl)).rejects.toThrow('Inicie-a com "pnpm dev"')
  })
})
