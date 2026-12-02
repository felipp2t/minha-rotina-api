import { and, asc, count, desc, eq, gte, isNull, lte, sql } from 'drizzle-orm'
import type {
  PracticeRecordListInput,
  PracticeRecordRepository,
} from '../../../../domain/habits/application/repositories/practice-record-repository.js'
import type { PracticeRecord } from '../../../../domain/habits/enterprise/entities/practice-record.js'
import type { Database } from '../../database.js'
import { DrizzlePracticeRecordMapper } from '../mappers/drizzle-practice-record-mapper.js'
import { habitGoals } from '../schema/habit-goals.js'
import { practiceRecords } from '../schema/practice-records.js'

export class DrizzlePracticeRecordRepository
  implements PracticeRecordRepository
{
  constructor(private readonly database: Database) {}

  // REGRA: R3 — grava somente se a meta continuar aberta após obter o bloqueio.
  create(record: PracticeRecord): Promise<boolean> {
    return this.database.db.transaction(async (transaction) => {
      const [openGoal] = await transaction
        .select({ id: habitGoals.id })
        .from(habitGoals)
        .where(
          and(
            eq(habitGoals.id, record.goalId.toString()),
            isNull(habitGoals.closedAt),
          ),
        )
        .for('share')
      if (!openGoal) {
        return false
      }

      await transaction
        .insert(practiceRecords)
        .values(DrizzlePracticeRecordMapper.toDrizzle(record))
      return true
    })
  }

  findManyByGoalId(
    goalId: string,
    { page, limit, sortBy, direction, from, to }: PracticeRecordListInput,
  ) {
    const filter = and(
      eq(practiceRecords.goalId, goalId),
      from === undefined ? undefined : gte(practiceRecords.date, from),
      to === undefined ? undefined : lte(practiceRecords.date, to),
    )
    const order = direction === 'desc' ? desc : asc
    return this.database.db.transaction(
      async (transaction) => {
        const [result] = await transaction
          .select({ total: count() })
          .from(practiceRecords)
          .where(filter)
        const rows = await transaction
          .select()
          .from(practiceRecords)
          .where(filter)
          .orderBy(order(practiceRecords[sortBy]), asc(practiceRecords.id))
          .limit(limit)
          .offset((page - 1) * limit)
        return {
          records: rows.map(DrizzlePracticeRecordMapper.toDomain),
          total: result?.total ?? 0,
        }
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }

  async findById(id: string): Promise<PracticeRecord | null> {
    const [row] = await this.database.db
      .select()
      .from(practiceRecords)
      .where(eq(practiceRecords.id, id))
      .limit(1)
    return row ? DrizzlePracticeRecordMapper.toDomain(row) : null
  }

  async sumQuantityByGoalIdAndDate(goalId: string, date: string) {
    const [result] = await this.database.db
      .select({
        total: sql<string>`coalesce(sum(${practiceRecords.quantity}), 0)`,
      })
      .from(practiceRecords)
      .where(
        and(eq(practiceRecords.goalId, goalId), eq(practiceRecords.date, date)),
      )
    return Number(result?.total ?? 0)
  }

  async sumQuantitiesByDateRange(goalId: string, from: string, to: string) {
    const rows = await this.database.db
      .select({
        date: practiceRecords.date,
        total: sql<string>`sum(${practiceRecords.quantity})`,
      })
      .from(practiceRecords)
      .where(
        and(
          eq(practiceRecords.goalId, goalId),
          gte(practiceRecords.date, from),
          lte(practiceRecords.date, to),
        ),
      )
      .groupBy(practiceRecords.date)
    return rows.map((row) => ({ date: row.date, total: Number(row.total) }))
  }
}
