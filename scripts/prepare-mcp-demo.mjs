import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'

const baseUrl = (process.env.MCP_API_URL || 'http://127.0.0.1:3333').replace(/\/$/, '')
const parts = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
}).formatToParts(new Date())
const part = (type) => parts.find((item) => item.type === type).value
const date = `${part('year')}-${part('month')}-${part('day')}`

async function request(path, body) {
  const response = await fetch(`${baseUrl}${path}`, body === undefined ? {} : {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  })
  const result = await response.json()
  assert.equal(response.status, body === undefined ? 200 : 201, JSON.stringify(result))
  return result
}

try {
  const participant = await request('/participants', {
    name: 'Participante Demo C3', email: `demo-c3-${randomUUID()}@example.com`,
  })
  const goal = await request('/goals', {
    participantId: participant.id, name: 'Caminhar', dailyTarget: 30,
    unit: 'MINUTES', startDate: date,
  })
  for (const quantity of [10, 10]) {
    await request(`/goals/${goal.id}/records`, { date, quantity })
  }
  const progress = await request(`/goals/${goal.id}/progress?date=${date}`)
  assert.equal(progress.goalId, goal.id)
  assert.equal(progress.date, date)
  assert.equal(progress.unit, 'MINUTES')
  assert.equal(progress.dailyTarget, 30)
  assert.equal(progress.totalCompleted, 20)
  assert.equal(progress.completed, false)
  console.log(`MCP_PARTICIPANT_ID=${participant.id}`)
  console.log(`MCP_API_URL=${baseUrl}`)
  console.log(JSON.stringify(progress, null, 2))
} catch (error) {
  console.error('Falha na preparação da demonstração:', error)
  process.exitCode = 1
}
