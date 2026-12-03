import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  isNotNull,
  isNull,
  sql,
} from 'drizzle-orm'
import type {
  HabitGoalListInput,
  HabitGoalRepository,
} from '../../../../domain/habits/application/repositories/habit-goal-repository.js'
import type { HabitGoal } from '../../../../domain/habits/enterprise/entities/habit-goal.js'
import type { Database } from '../../database.js'
import { containsPattern } from '../contains-pattern.js'
import { DrizzleHabitGoalMapper } from '../mappers/drizzle-habit-goal-mapper.js'
import { habitGoals } from '../schema/habit-goals.js'

export class DrizzleHabitGoalRepository implements HabitGoalRepository {
  constructor(private readonly database: Database) {}

  // REGRA: R3 — serializa encerramento com registros concorrentes.
  close(id: string): Promise<HabitGoal | null> {
    return this.database.db.transaction(async (transaction) => {
      const [goal] = await transaction
        .select()
        .from(habitGoals)
        .where(eq(habitGoals.id, id))
        .for('update')
      if (!goal) return null
      if (goal.closedAt !== null) return DrizzleHabitGoalMapper.toDomain(goal)
      const [closed] = await transaction
        .update(habitGoals)
        .set({ closedAt: sql`clock_timestamp()` })
        .where(eq(habitGoals.id, id))
        .returning()
      if (!closed) throw new Error('Locked goal disappeared during closure')
      return DrizzleHabitGoalMapper.toDomain(closed)
    })
  }

  async create(goal: HabitGoal): Promise<boolean> {
    // REGRA: R5 — o índice parcial impede duplicatas mesmo em criações concorrentes.
    const rows = await this.database.db
      .insert(habitGoals)
      .values(DrizzleHabitGoalMapper.toDrizzle(goal))
      .onConflictDoNothing({
        target: [
          habitGoals.participantId,
          habitGoals.normalizedName,
          habitGoals.unit,
        ],
        where: sql`${habitGoals.closedAt} is null`,
      })
      .returning({ id: habitGoals.id })
    return rows.length === 1
  }

  findByParticipantId(
    participantId: string,
    { page, limit, sortBy, direction, name, unit, status }: HabitGoalListInput,
  ) {
    const order = direction === 'desc' ? desc : asc
    return this.database.db.transaction(
      async (transaction) => {
        const filter = and(
          eq(habitGoals.participantId, participantId),
          name === undefined
            ? undefined
            : ilike(habitGoals.name, containsPattern(name)),
          unit === undefined ? undefined : eq(habitGoals.unit, unit),
          status === undefined
            ? undefined
            : status === 'CLOSED'
              ? isNotNull(habitGoals.closedAt)
              : isNull(habitGoals.closedAt),
        )
        const [result] = await transaction
          .select({ total: count() })
          .from(habitGoals)
          .where(filter)
        const rows = await transaction
          .select()
          .from(habitGoals)
          .where(filter)
          .orderBy(order(habitGoals[sortBy]), asc(habitGoals.id))
          .limit(limit)
          .offset((page - 1) * limit)
        return {
          goals: rows.map(DrizzleHabitGoalMapper.toDomain),
          total: result?.total ?? 0,
        }
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }

  async findById(id: string): Promise<HabitGoal | null> {
    const [row] = await this.database.db
      .select()
      .from(habitGoals)
      .where(eq(habitGoals.id, id))
      .limit(1)
    return row ? DrizzleHabitGoalMapper.toDomain(row) : null
  }
}
