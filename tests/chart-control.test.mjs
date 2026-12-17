import assert from "node:assert/strict"
import { test } from "node:test"
import { chartSliceAtPoint } from "../src/lib/chart-control.ts"

test("directions use actual slice sizes and the chart's clockwise orientation", () => {
  const amounts = [50, 10, 40]
  assert.equal(chartSliceAtPoint(24, 0, amounts), 0)
  assert.equal(chartSliceAtPoint(0, -24, amounts), 0)
  assert.equal(chartSliceAtPoint(0, 24, amounts), 1)
  assert.equal(chartSliceAtPoint(-24, 0, amounts), 2)
})

test("holding a direction selects the same slice regardless of distance", () => {
  for (const distance of [8, 24, 100, 500]) assert.equal(chartSliceAtPoint(distance, 0, [50, 10, 40]), 0)
})

test("even small slices are reachable by their actual angle", () => {
  const angle = 0.205 * Math.PI * 2 - Math.PI / 2
  assert.equal(chartSliceAtPoint(Math.cos(angle), Math.sin(angle), [20, 1, 79]), 1)
})

test("neutral position and empty charts select no slice", () => {
  assert.equal(chartSliceAtPoint(0, 0, [50, 50]), -1)
  assert.equal(chartSliceAtPoint(20, 0, []), -1)
})
