import type {
  HabitGoalRepository,
  HabitGoalSortField,
} from '../../src/domain/habits/application/repositories/habit-goal-repository.js'
import type { SortedPaginationInput } from '../../src/domain/habits/application/repositories/participant-repository.js'
import type { HabitGoal } from '../../src/domain/habits/enterprise/entities/habit-goal.js'
import { compareSorted } from './compare-sorted.js'

export class InMemoryHabitGoalRepository implements HabitGoalRepository {
  items: HabitGoal[] = []

  async close(id: string) {
    const goal = await this.findById(id)
    goal?.close(new Date())
    return goal
  }

  async create(goal: HabitGoal) {
    if (
      this.items.some(
        (item) =>
          item.participantId.equals(goal.participantId) &&
          item.normalizedName === goal.normalizedName &&
          item.unit === goal.unit &&
          item.closedAt === null,
      )
    ) {
      return false
    }
    this.items.push(goal)
    return true
  }

  async findByParticipantId(
    participantId: string,
    {
      page,
      limit,
      sortBy,
      direction,
    }: SortedPaginationInput<HabitGoalSortField>,
  ) {
    const ordered = this.items
      .filter((goal) => goal.participantId.toString() === participantId)
      .sort((a, b) => compareSorted(a, b, (item) => item[sortBy], direction))
    return {
      goals: ordered.slice((page - 1) * limit, page * limit),
      total: ordered.length,
    }
  }

  async findById(id: string) {
    return this.items.find((goal) => goal.id.toString() === id) ?? null
  }
}
