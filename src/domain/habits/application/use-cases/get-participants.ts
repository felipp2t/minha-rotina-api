import type {
  ParticipantRepository,
  ParticipantSortField,
  SortedPaginationInput,
} from '../repositories/participant-repository.js'

export class GetParticipantsUseCase {
  constructor(private readonly participantRepository: ParticipantRepository) {}

  async execute({
    page,
    limit,
    sortBy,
    direction,
  }: SortedPaginationInput<ParticipantSortField>) {
    const { participants, total } = await this.participantRepository.findAll({
      page,
      limit,
      sortBy,
      direction,
    })

    return {
      participants,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    }
  }
}
