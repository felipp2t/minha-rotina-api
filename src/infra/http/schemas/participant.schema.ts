import { z } from 'zod'
import type { Participant } from '../../../domain/habits/enterprise/entities/participant.js'

export const createParticipantBodySchema = z.strictObject({
  name: z
    .string()
    .trim()
    .min(1, 'Informe um nome.')
    .max(100, 'O nome deve ter no máximo 100 caracteres.'),
  email: z.string().trim().toLowerCase().email('Informe um e-mail válido.'),
})
export const participantSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  email: z.email(),
})
export const participantIdParamsSchema = z.strictObject({
  id: z.uuid('Informe um UUID válido.'),
})
export const emptyQuerySchema = z.strictObject({})
export function textFilterSchema(maxLength: number) {
  return z
    .string()
    .trim()
    .min(1, 'Informe um texto de busca.')
    .max(maxLength, `O filtro deve ter no máximo ${maxLength} caracteres.`)
    .optional()
}
export function listQueryShape<const Fields extends [string, ...string[]]>(
  sortFields: Fields,
) {
  return {
    page: z.coerce
      .number()
      .int()
      .positive()
      .max(Number.MAX_SAFE_INTEGER)
      .default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    sortBy: z.enum(sortFields).default(sortFields[0]),
    direction: z.enum(['asc', 'desc']).default('asc'),
  }
}
export const safeOffsetCheck: [
  (query: { page: number; limit: number }) => boolean,
  { message: string; path: string[] },
] = [
  ({ page, limit }: { page: number; limit: number }) =>
    Number.isSafeInteger((page - 1) * limit),
  {
    message: 'A página solicitada excede o limite suportado.',
    path: ['page'],
  },
]
export const participantListQuerySchema = z
  .strictObject({
    ...listQueryShape(['name', 'email']),
    name: textFilterSchema(100),
    email: textFilterSchema(254),
  })
  .refine(...safeOffsetCheck)
export const participantListSchema = z.object({
  data: z.array(participantSchema),
  pagination: z.object({
    page: z.number().int(),
    limit: z.number().int(),
    total: z.number().int(),
    totalPages: z.number().int(),
  }),
})

export type CreateParticipantDto = z.infer<typeof createParticipantBodySchema>
export type ParticipantDto = z.infer<typeof participantSchema>

export function toParticipantDto(participant: Participant): ParticipantDto {
  return {
    id: participant.id.toString(),
    name: participant.name,
    email: participant.email,
  }
}
