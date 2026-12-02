import { type Either, left, right } from '../../../../core/types/either.js'
import type { HabitGoalUnit } from '../../enterprise/entities/habit-goal.js'
import { todayInSaoPaulo } from '../../enterprise/services/today-in-sao-paulo.js'
import type { HabitGoalRepository } from '../repositories/habit-goal-repository.js'
import type { PracticeRecordRepository } from '../repositories/practice-record-repository.js'
import { HabitGoalNotFoundError } from './errors/habit-goal-not-found-error.js'
import { InvalidProgressDateError } from './errors/invalid-progress-date-error.js'

export const MAX_STATISTICS_DAYS = 366

export interface GetGoalStatisticsInput {
  goalId: string
  from: string
  to: string
}

export interface DailyStatistic {
  date: string
  totalCompleted: number
  completed: boolean
}

export interface GoalStatistics {
  goalId: string
  from: string
  to: string
  unit: HabitGoalUnit
  dailyTarget: number
  totalDays: number
  completedDays: number
  totalCompleted: number
  days: DailyStatistic[]
}

const DAY_MS = 86_400_000

function toUtcMs(date: string) {
  return Date.parse(`${date}T00:00:00Z`)
}

export class GetGoalStatisticsUseCase {
  constructor(
    private readonly habitGoalRepository: HabitGoalRepository,
    private readonly practiceRecordRepository: PracticeRecordRepository,
  ) {}

  async execute(
    input: GetGoalStatisticsInput,
  ): Promise<
    Either<HabitGoalNotFoundError | InvalidProgressDateError, GoalStatistics>
  > {
    const goal = await this.habitGoalRepository.findById(input.goalId)
    if (!goal) {
      return left(new HabitGoalNotFoundError())
    }

    // Same period rule as the daily progress: from the goal start to today.
    const today = todayInSaoPaulo()
    if (goal.startDate > today) {
      return left(
        new InvalidProgressDateError(
          `A meta ainda não começou; as estatísticas podem ser consultadas a partir de ${goal.startDate}.`,
        ),
      )
    }
    if (input.from > input.to) {
      return left(
        new InvalidProgressDateError(
          'A data inicial não pode ser posterior à data final.',
        ),
      )
    }
    if (input.to > today) {
      return left(
        new InvalidProgressDateError(
          'O período consultado não pode terminar depois de hoje.',
        ),
      )
    }
    if (input.from < goal.startDate) {
      return left(
        new InvalidProgressDateError(
          'O período consultado não pode começar antes do início da meta.',
        ),
      )
    }
    const totalDays = (toUtcMs(input.to) - toUtcMs(input.from)) / DAY_MS + 1
    if (totalDays > MAX_STATISTICS_DAYS) {
      return left(
        new InvalidProgressDateError(
          `O período consultado não pode passar de ${MAX_STATISTICS_DAYS} dias.`,
        ),
      )
    }

    const totals = new Map(
      (
        await this.practiceRecordRepository.sumQuantitiesByDateRange(
          input.goalId,
          input.from,
          input.to,
        )
      ).map(({ date, total }) => [date, total]),
    )

    // Every day of the period is listed; days without records total zero.
    const days: DailyStatistic[] = []
    for (let index = 0; index < totalDays; index++) {
      const date = new Date(toUtcMs(input.from) + index * DAY_MS)
        .toISOString()
        .slice(0, 10)
      const totalCompleted = totals.get(date) ?? 0
      days.push({
        date,
        totalCompleted,
        completed: totalCompleted >= goal.dailyTarget,
      })
    }

    return right({
      goalId: goal.id.toString(),
      from: input.from,
      to: input.to,
      unit: goal.unit,
      dailyTarget: goal.dailyTarget,
      totalDays,
      completedDays: days.filter((day) => day.completed).length,
      totalCompleted: days.reduce((sum, day) => sum + day.totalCompleted, 0),
      days,
    })
  }
}
