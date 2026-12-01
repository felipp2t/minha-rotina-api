import type { Participant } from '../../enterprise/entities/participant.js'

export interface ParticipantPage {
  participants: Participant[]
  total: number
}

export interface PaginationInput {
  page: number
  limit: number
}

export type SortDirection = 'asc' | 'desc'

export interface SortedPaginationInput<Field extends string>
  extends PaginationInput {
  sortBy: Field
  direction: SortDirection
}

export type ParticipantSortField = 'name' | 'email'

export interface ParticipantFilters {
  name?: string | undefined
  email?: string | undefined
}

export type ParticipantListInput = SortedPaginationInput<ParticipantSortField> &
  ParticipantFilters

export abstract class ParticipantRepository {
  abstract create(participant: Participant): Promise<boolean>
  abstract findByEmail(email: string): Promise<Participant | null>
  abstract findById(id: string): Promise<Participant | null>
  abstract findAll(input: ParticipantListInput): Promise<ParticipantPage>
}
