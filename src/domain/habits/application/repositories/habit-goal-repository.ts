import type {
  HabitGoal,
  HabitGoalUnit,
} from '../../enterprise/entities/habit-goal.js'

import type { SortedPaginationInput } from './participant-repository.js'

export type HabitGoalSortField = 'name' | 'startDate' | 'dailyTarget'

export type HabitGoalStatus = 'ACTIVE' | 'CLOSED'

export interface HabitGoalFilters {
  name?: string | undefined
  unit?: HabitGoalUnit | undefined
  status?: HabitGoalStatus | undefined
}

export type HabitGoalListInput = SortedPaginationInput<HabitGoalSortField> &
  HabitGoalFilters

export interface HabitGoalPage {
  goals: HabitGoal[]
  total: number
}

export abstract class HabitGoalRepository {
  abstract close(id: string): Promise<HabitGoal | null>
  abstract create(goal: HabitGoal): Promise<boolean>
  abstract findByParticipantId(
    participantId: string,
    input: HabitGoalListInput,
  ): Promise<HabitGoalPage>
  abstract findById(id: string): Promise<HabitGoal | null>
}
