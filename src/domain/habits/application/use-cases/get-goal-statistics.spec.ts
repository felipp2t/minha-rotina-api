import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { InMemoryHabitGoalRepository } from '../../../../../test/repositories/in-memory-habit-goal-repository.js'
import { InMemoryPracticeRecordRepository } from '../../../../../test/repositories/in-memory-practice-record-repository.js'
import { UniqueEntityID } from '../../../../core/entities/unique-entity-id.js'
import {
  HabitGoal,
  type HabitGoalProps,
} from '../../enterprise/entities/habit-goal.js'
import { PracticeRecord } from '../../enterprise/entities/practice-record.js'
import { HabitGoalNotFoundError } from './errors/habit-goal-not-found-error.js'
import { InvalidProgressDateError } from './errors/invalid-progress-date-error.js'
import { GetGoalStatisticsUseCase } from './get-goal-statistics.js'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-10-13T15:00:00Z'))
})
afterEach(() => {
  vi.useRealTimers()
})

function setup(goalProps: Partial<HabitGoalProps> = {}) {
  const goals = new InMemoryHabitGoalRepository()
  const records = new InMemoryPracticeRecordRepository()
  const goal = HabitGoal.create({
    participantId: new UniqueEntityID(),
    name: 'Caminhar',
    dailyTarget: 30,
    unit: 'MINUTES',
    startDate: '2026-10-09',
    closedAt: null,
    ...goalProps,
  })
  goals.items.push(goal)
  const add = (date: string, quantity: number, goalId = goal.id) =>
    records.items.push(PracticeRecord.create({ goalId, date, quantity }))
  const useCase = new GetGoalStatisticsUseCase(goals, records)
  const statistics = (from: string, to: string) =>
    useCase.execute({ goalId: goal.id.toString(), from, to })
  return { goal, add, statistics }
}

describe('Get goal statistics', () => {
  it('lists every day, sums records and counts completed days', async () => {
    const { goal, add, statistics } = setup()
    add('2026-10-10', 15)
    add('2026-10-10', 20)
    add('2026-10-11', 29)
    add('2026-10-12', 100)
    add('2026-10-12', 100, new UniqueEntityID()) // another goal

    const result = await statistics('2026-10-09', '2026-10-13')

    expect(result.value).toEqual({
      goalId: goal.id.toString(),
      from: '2026-10-09',
      to: '2026-10-13',
      unit: 'MINUTES',
      dailyTarget: 30,
      totalDays: 5,
      completedDays: 2,
      totalCompleted: 164,
      days: [
        { date: '2026-10-09', totalCompleted: 0, completed: false },
        { date: '2026-10-10', totalCompleted: 35, completed: true },
        { date: '2026-10-11', totalCompleted: 29, completed: false },
        { date: '2026-10-12', totalCompleted: 100, completed: true },
        { date: '2026-10-13', totalCompleted: 0, completed: false },
      ],
    })
  })

  it('ignores records outside the period', async () => {
    const { add, statistics } = setup()
    add('2026-10-09', 30)
    add('2026-10-13', 30)

    const result = await statistics('2026-10-10', '2026-10-12')

    expect(result.value).toMatchObject({
      totalDays: 3,
      completedDays: 0,
      totalCompleted: 0,
    })
  })

  it('accepts a single day and a closed goal', async () => {
    const { add, statistics } = setup({
      closedAt: new Date('2026-10-12T15:00:00Z'),
    })
    add('2026-10-09', 30)

    expect((await statistics('2026-10-09', '2026-10-09')).value).toMatchObject({
      totalDays: 1,
      completedDays: 1,
    })
  })

  it('crosses month and leap-year boundaries', async () => {
    const { statistics } = setup({ startDate: '2024-02-27' })

    const result = await statistics('2024-02-27', '2024-03-01')

    expect(result.isRight() && result.value.days.map((d) => d.date)).toEqual([
      '2024-02-27',
      '2024-02-28',
      '2024-02-29',
      '2024-03-01',
    ])
  })

  it('accepts exactly 366 days and rejects 367', async () => {
    const { statistics } = setup({ startDate: '2025-01-01' })

    expect((await statistics('2025-10-13', '2026-10-13')).value).toMatchObject({
      totalDays: 366,
    })
    expect((await statistics('2025-10-12', '2026-10-13')).value).toBeInstanceOf(
      InvalidProgressDateError,
    )
  })

  it.each([
    ['2026-10-08', '2026-10-10'], // starts before the goal
    ['2026-10-10', '2026-10-14'], // ends after today
    ['2026-10-12', '2026-10-10'], // inverted
  ])('rejects the period %s to %s', async (from, to) => {
    const { statistics } = setup()

    expect((await statistics(from, to)).value).toBeInstanceOf(
      InvalidProgressDateError,
    )
  })

  it('rejects any period while the goal has not started', async () => {
    const { statistics } = setup({ startDate: '2026-10-14' })

    expect((await statistics('2026-10-13', '2026-10-13')).value).toBeInstanceOf(
      InvalidProgressDateError,
    )
  })

  it('returns not found for an unknown goal', async () => {
    const useCase = new GetGoalStatisticsUseCase(
      new InMemoryHabitGoalRepository(),
      new InMemoryPracticeRecordRepository(),
    )

    const result = await useCase.execute({
      goalId: new UniqueEntityID().toString(),
      from: '2026-10-10',
      to: '2026-10-11',
    })

    expect(result.value).toBeInstanceOf(HabitGoalNotFoundError)
  })
})
