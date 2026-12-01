import type { SortDirection } from '../../src/domain/habits/application/repositories/participant-repository.js'

// Mirrors the SQL ordering: chosen field and direction, ascending UUID tie-break.
export function compareSorted<Item extends { id: { toString(): string } }>(
  a: Item,
  b: Item,
  value: (item: Item) => string | number,
  direction: SortDirection,
) {
  const left = value(a)
  const right = value(b)
  const primary =
    typeof left === 'number' && typeof right === 'number'
      ? left - right
      : String(left).localeCompare(String(right))
  return (
    (direction === 'desc' ? -primary : primary) ||
    a.id.toString().localeCompare(b.id.toString())
  )
}
