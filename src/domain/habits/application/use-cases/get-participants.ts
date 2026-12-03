import type {
  ParticipantListInput,
  ParticipantRepository,
} from '../repositories/participant-repository.js'

export class GetParticipantsUseCase {
  constructor(private readonly participantRepository: ParticipantRepository) {}

  async execute(input: ParticipantListInput) {
    const { page, limit } = input
    const { participants, total } =
      await this.participantRepository.findAll(input)

    return {
      participants,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    }
  }
}
