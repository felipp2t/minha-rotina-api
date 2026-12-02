import type {
  HabitGoalListInput,
  HabitGoalRepository,
} from '../../src/domain/habits/application/repositories/habit-goal-repository.js'
import type { HabitGoal } from '../../src/domain/habits/enterprise/entities/habit-goal.js'
import { compareSorted, contains } from './compare-sorted.js'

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
    { page, limit, sortBy, direction, name, unit, status }: HabitGoalListInput,
  ) {
    const ordered = this.items
      .filter(
        (goal) =>
          goal.participantId.toString() === participantId &&
          (name === undefined || contains(goal.name, name)) &&
          (unit === undefined || goal.unit === unit) &&
          (status === undefined || goal.isClosed === (status === 'CLOSED')),
      )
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
