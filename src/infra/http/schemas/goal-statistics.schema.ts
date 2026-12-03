import { z } from 'zod'

const requiredDateSchema = z.iso
  .date('Informe uma data válida no formato AAAA-MM-DD.')
  .refine((date) => date >= '0001-01-01', 'Informe uma data válida.')

export const goalStatisticsQuerySchema = z
  .strictObject({ from: requiredDateSchema, to: requiredDateSchema })
  .refine(({ from, to }) => from <= to, {
    message: 'A data inicial não pode ser posterior à data final.',
    path: ['from'],
  })

export const goalStatisticsSchema = z.object({
  goalId: z.uuid(),
  from: z.iso.date(),
  to: z.iso.date(),
  unit: z.enum(['ML', 'MINUTES', 'REPETITIONS']),
  dailyTarget: z.number().int(),
  totalDays: z.number().int(),
  completedDays: z.number().int(),
  totalCompleted: z.number().int(),
  days: z.array(
    z.object({
      date: z.iso.date(),
      totalCompleted: z.number().int(),
      completed: z.boolean(),
    }),
  ),
})
