import type { FastifyPluginCallbackZod } from 'fastify-type-provider-zod'
import { HabitGoalNotFoundError } from '../../../domain/habits/application/use-cases/errors/habit-goal-not-found-error.js'
import { makeGetGoalStatisticsUseCase } from '../factories/make-get-goal-statistics-use-case.js'
import { errorSchema, toErrorResponse } from '../schemas/error.schema.js'
import {
  goalStatisticsQuerySchema,
  goalStatisticsSchema,
} from '../schemas/goal-statistics.schema.js'
import { goalIdParamsSchema } from '../schemas/practice-record.schema.js'

export const getGoalStatisticsController: FastifyPluginCallbackZod = (
  app,
  _options,
  done,
) => {
  app.get(
    '/goals/:id/statistics',
    {
      schema: {
        operationId: 'getGoalStatistics',
        summary: 'Get statistics of a goal for a period',
        description:
          'Daily totals and number of completed days between from and to (both required, inclusive, YYYY-MM-DD). The period must lie between the goal start date and today (America/Sao_Paulo) and span at most 366 days. Days without records are listed with total zero and are not completed. Closed goals are accepted.',
        tags: ['statistics'],
        params: goalIdParamsSchema,
        querystring: goalStatisticsQuerySchema,
        response: {
          200: goalStatisticsSchema,
          400: errorSchema,
          404: errorSchema,
          500: errorSchema,
        },
      },
    },
    async (request, reply) => {
      const result = await makeGetGoalStatisticsUseCase().execute({
        goalId: request.params.id,
        from: request.query.from,
        to: request.query.to,
      })
      if (result.isLeft()) {
        const status =
          result.value instanceof HabitGoalNotFoundError ? 404 : 400
        return reply.status(status).send(toErrorResponse(result.value.message))
      }
      return reply.status(200).send(result.value)
    },
  )
  done()
}
