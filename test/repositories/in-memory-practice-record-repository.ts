import type {
  PracticeRecordListInput,
  PracticeRecordRepository,
} from '../../src/domain/habits/application/repositories/practice-record-repository.js'
import type { PracticeRecord } from '../../src/domain/habits/enterprise/entities/practice-record.js'
import { compareSorted } from './compare-sorted.js'

// Provides practice record persistence for unit tests without PostgreSQL.
export class InMemoryPracticeRecordRepository
  implements PracticeRecordRepository
{
  items: PracticeRecord[] = []

  create(record: PracticeRecord): Promise<boolean> {
    this.items.push(record)
    return Promise.resolve(true)
  }

  findManyByGoalId(
    goalId: string,
    { page, limit, sortBy, direction, from, to }: PracticeRecordListInput,
  ) {
    const ordered = this.items
      .filter(
        (item) =>
          item.goalId.toString() === goalId &&
          (from === undefined || item.date >= from) &&
          (to === undefined || item.date <= to),
      )
      .sort((a, b) => compareSorted(a, b, (item) => item[sortBy], direction))
    return Promise.resolve({
      records: ordered.slice((page - 1) * limit, page * limit),
      total: ordered.length,
    })
  }

  findById(id: string): Promise<PracticeRecord | null> {
    return Promise.resolve(
      this.items.find((item) => item.id.toString() === id) ?? null,
    )
  }

  sumQuantityByGoalIdAndDate(goalId: string, date: string): Promise<number> {
    return Promise.resolve(
      this.items
        .filter(
          (item) => item.goalId.toString() === goalId && item.date === date,
        )
        .reduce((total, item) => total + item.quantity, 0),
    )
  }

  sumQuantitiesByDateRange(goalId: string, from: string, to: string) {
    const totals = new Map<string, number>()
    for (const item of this.items) {
      if (
        item.goalId.toString() === goalId &&
        item.date >= from &&
        item.date <= to
      ) {
        totals.set(item.date, (totals.get(item.date) ?? 0) + item.quantity)
      }
    }
    return Promise.resolve(
      [...totals].map(([date, total]) => ({ date, total })),
    )
  }
}
