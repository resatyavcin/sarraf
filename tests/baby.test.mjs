import assert from "node:assert/strict"
import { test } from "node:test"
import { validBabyEntry, babyMetrics, calendarDays, localDay, shiftDay, timerMinutes } from "../src/lib/baby.ts"
const entry = { id: "fa000000-0000-4000-8000-000000000001", occurred_at: "2026-12-16T10:00:00.000Z", left_minutes: 12.5, right_minutes: null, supplement_ml: null, pee: null, poop: null, note: "", revision: 0 }
test("baby records distinguish missing values from explicit zero and dry diapers", () => {
  assert.equal(validBabyEntry(entry), true)
  assert.equal(validBabyEntry({ ...entry, left_minutes: null }), false)
  assert.equal(validBabyEntry({ ...entry, left_minutes: 0 }), true)
  assert.equal(validBabyEntry({ ...entry, left_minutes: null, pee: "none" }), true)
})
test("baby input rejects malformed, negative, excessive and nonfinite quantities", () => {
  for (const n of [-1, Infinity, NaN, 1441, "10", 1.234]) assert.equal(validBabyEntry({ ...entry, left_minutes: n }), false)
  assert.equal(validBabyEntry({ ...entry, supplement_ml: 10001 }), false)
  for (const patch of [{ pee: "unknown" }, { id: "invalid" }, { occurred_at: "not a date" }, { revision: -1 }, { note: "x".repeat(1001) }]) assert.equal(validBabyEntry({ ...entry, ...patch }), false)
})

test("timer uses elapsed wall time and adds resumed time without double counting", () => {
  const timer = { side: "left_minutes", startedAt: 1000000, baseMinutes: 5.5 }
  assert.equal(timerMinutes(timer, 1060000), 6.5)
  assert.equal(timerMinutes(timer, 1000000 + 90 * 60000), 95.5)
  assert.equal(timerMinutes(timer, 999000), 5.5)
  assert.equal(timerMinutes({ ...timer, startedAt: 1060000, baseMinutes: 6.5 }, 1090000), 7)
})

test("calendar navigation crosses months, years and daylight saving boundaries", () => {
  assert.equal(shiftDay("2026-12-31", 1), "2027-01-01")
  assert.equal(shiftDay("2028-03-01", -1), "2028-02-29")
  assert.equal(calendarDays("2026-03-07", "2026-03-09"), 3)
  assert.equal(calendarDays("2026-12-16", "2026-12-16"), 1)
})

const sample = (date, patch = {}) => ({ ...entry, left_minutes: null, occurred_at: new Date(date).toISOString(), ...patch })
test("metrics include both boundary days and zero-entry days in daily averages", () => {
  const records = [sample("2026-12-16T08:00:00", { left_minutes: 10, right_minutes: 5, supplement_ml: 30 }), sample("2026-12-16T11:00:00", { left_minutes: 15, supplement_ml: 60, pee: "normal" }), sample("2026-12-18T23:59:59", { supplement_ml: 90, poop: "little" }), sample("2026-12-19T00:00:00", { left_minutes: 100 })]
  const m = babyMetrics(records, "2026-12-16", "2026-12-18")
  assert.equal(m.days, 3)
  assert.equal(m.entries.length, 3)
  assert.equal(m.nursing, 30)
  assert.equal(m.supplement, 180)
  assert.equal(m.averageNursing, 15)
  assert.equal(m.averageBottle, 60)
  assert.equal(m.dailySupplement, 60)
  assert.equal(m.dailyFeeds, 1)
  assert.equal(m.pee, 1)
  assert.equal(m.poop, 1)
  assert.equal(localDay(new Date(m.entries[0].occurred_at)), "2026-12-18")
})

test("missing values, dry diapers, zeros and legacy grams do not inflate feeding metrics", () => {
  const records = [sample("2026-12-16T10:00:00", { supplement_grams: 80 }), sample("2026-12-16T11:00:00", { left_minutes: 0, supplement_ml: 0, pee: "none", poop: "none" })]
  const m = babyMetrics(records, "2026-12-16", "2026-12-16")
  assert.equal(m.supplement, 0)
  assert.equal(m.feedCount, 0)
  assert.equal(m.averageBottle, null)
  assert.equal(m.averageNursing, null)
  assert.equal(m.averageInterval, null)
  assert.equal(m.pee, 0)
  assert.equal(m.poop, 0)
  assert.equal(validBabyEntry(records[0]), true)
})

test("feeding intervals ignore diaper-only entries and input ordering", () => {
  const records = [sample("2026-12-16T11:00:00", { supplement_ml: 60 }), sample("2026-12-16T10:00:00", { pee: "normal" }), sample("2026-12-16T08:00:00", { left_minutes: 10 })]
  assert.equal(babyMetrics(records, "2026-12-16", "2026-12-16").averageInterval, 180)
  const empty = babyMetrics([], "2026-12-16", "2026-12-18")
  assert.equal(empty.dailyFeeds, 0)
  assert.equal(empty.averageBottle, null)
})
