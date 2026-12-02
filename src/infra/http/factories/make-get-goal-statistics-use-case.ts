import { GetGoalStatisticsUseCase } from '../../../domain/habits/application/use-cases/get-goal-statistics.js'
import { getDatabase } from '../../db/database.js'
import { DrizzleHabitGoalRepository } from '../../db/drizzle/repositories/habit-goal-repository.js'
import { DrizzlePracticeRecordRepository } from '../../db/drizzle/repositories/practice-record-repository.js'

export function makeGetGoalStatisticsUseCase() {
  const database = getDatabase()
  return new GetGoalStatisticsUseCase(
    new DrizzleHabitGoalRepository(database),
    new DrizzlePracticeRecordRepository(database),
  )
}
