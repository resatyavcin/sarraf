import assert from "node:assert/strict"
import { test } from "node:test"
import { frequentExpenses } from "../src/lib/frequent-expenses.ts"

const categories = [{ id: "food", name: "Yemek" }, { id: "other", name: "Diğer" }]
const expense = (description, overrides = {}) => ({ id: "1", kind: "expense", categoryId: "food", description, date: "2026-12-01", amountCents: 100, createdAt: "2026-12-01T12:00:00Z", ...overrides })

test("ranks by use count across months, normalizes Turkish descriptions, and retains category distinctions", () => {
  const result = frequentExpenses([
    expense(" FIRIN ", { date: "2026-10-01" }),
    expense("Fırın", { date: "2026-11-01" }),
    expense("Market", { date: "2026-12-12" }),
    expense("Fırın", { categoryId: "other", date: "2026-12-10" }),
  ], categories)
  assert.deepEqual(result.map(({ description, categoryId, count }) => ({ description, categoryId, count })), [
    { description: "Fırın", categoryId: "food", count: 2 },
    { description: "Market", categoryId: "food", count: 1 },
    { description: "Fırın", categoryId: "other", count: 1 },
  ])
})

test("excludes income, recurring expenses, missing categories, and empty descriptions", () => {
  assert.deepEqual(frequentExpenses([
    expense("Gelir", { kind: "income" }),
    expense("Kira", { recurrence: { endMonth: "", excludedMonths: [] } }),
    expense("Eski", { categoryId: "deleted" }),
    expense("Eksik", { categoryId: undefined }),
    expense("  "),
  ], categories), [])
})

test("updated and deleted transactions immediately affect suggestions without mutating entries", () => {
  const entries = [expense("Fırın"), expense("Fırın", { id: "2" })]
  const snapshot = structuredClone(entries)
  assert.equal(frequentExpenses(entries, categories)[0].count, 2)
  assert.equal(frequentExpenses(entries.slice(1), categories)[0].count, 1)
  assert.deepEqual(frequentExpenses([], categories), [])
  assert.deepEqual(entries, snapshot)
})
