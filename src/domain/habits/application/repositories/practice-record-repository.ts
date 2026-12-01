import type { PracticeRecord } from '../../enterprise/entities/practice-record.js'
import type { SortedPaginationInput } from './participant-repository.js'

export type PracticeRecordSortField = 'date' | 'quantity'

export interface PracticeRecordFilters {
  from?: string | undefined
  to?: string | undefined
}

export type PracticeRecordListInput =
  SortedPaginationInput<PracticeRecordSortField> & PracticeRecordFilters

export interface PracticeRecordPage {
  records: PracticeRecord[]
  total: number
}

export abstract class PracticeRecordRepository {
  abstract create(record: PracticeRecord): Promise<boolean>
  abstract findManyByGoalId(
    goalId: string,
    pagination: PracticeRecordListInput,
  ): Promise<PracticeRecordPage>
  abstract findById(id: string): Promise<PracticeRecord | null>
  abstract sumQuantityByGoalIdAndDate(
    goalId: string,
    date: string,
  ): Promise<number>
}
