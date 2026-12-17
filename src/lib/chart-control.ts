// Both controls use the donut's clockwise angle, starting at twelve o'clock.
export function chartSliceAtPoint(x: number, y: number, amounts: number[]): number {
  const total = amounts.reduce((sum, amount) => sum + amount, 0)
  if (!total || (!x && !y)) return -1
  const turn = Math.PI * 2
  const fraction = ((Math.atan2(y, x) + Math.PI / 2 + turn) % turn) / turn
  let cumulative = 0
  for (let index = 0; index < amounts.length; index++) {
    cumulative += amounts[index] / total
    if (fraction < cumulative) return index
  }
  return amounts.length - 1
}
