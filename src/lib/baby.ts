export const diaperLevels = ["none", "little", "normal", "much"] as const
export type DiaperLevel = typeof diaperLevels[number]
export const diaperLabels: Record<DiaperLevel, string> = { none: "Yok", little: "Az", normal: "Normal", much: "Çok" }
export type BabyEntry = {
  id: string; occurred_at: string; left_minutes: number | null; right_minutes: number | null
  supplement_ml: number | null; supplement_grams?: number | null; pee: DiaperLevel | null; poop: DiaperLevel | null
  note: string; revision: number
}
export function validBabyEntry(value: unknown): value is BabyEntry {
  if (!value || typeof value !== "object") return false
  const e = value as BabyEntry
  const number = (n: unknown, max: number) => n === null || (typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= max && Math.abs(n * 10 - Math.round(n * 10)) < 0.00001)
  const level = (n: unknown) => n === null || diaperLevels.includes(n as DiaperLevel)
  return typeof e.id === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(e.id)
    && typeof e.occurred_at === "string" && /^\d{4}-\d{2}-\d{2}T/.test(e.occurred_at) && Number.isFinite(Date.parse(e.occurred_at))
    && number(e.left_minutes, 1440) && number(e.right_minutes, 1440) && number(e.supplement_ml, 10000) && number(e.supplement_grams ?? null, 10000)
    && level(e.pee) && level(e.poop) && typeof e.note === "string" && e.note.length <= 1000
    && Number.isSafeInteger(e.revision) && e.revision >= 0
    && [e.left_minutes, e.right_minutes, e.supplement_ml, e.supplement_grams ?? null, e.pee, e.poop].some(n => n !== null)
}

export type NursingSide = "left_minutes" | "right_minutes"
export type NursingTimer = { side: NursingSide; startedAt: number; baseMinutes: number }

export function timerMinutes(timer: NursingTimer, now: number) {
  return Math.round((timer.baseMinutes + Math.max(0, now - timer.startedAt) / 60000) * 10) / 10
}

export function shiftDay(day: string, offset: number) {
  const date = new Date(`${day}T12:00:00`)
  date.setDate(date.getDate() + offset)
  return localDay(date)
}

export function calendarDays(start: string, end: string) {
  const utc = (day: string) => Date.parse(`${day}T00:00:00Z`)
  return Math.max(1, Math.round((utc(end) - utc(start)) / 86400000) + 1)
}

export function babyMetrics(all: BabyEntry[], start: string, end: string) {
  const entries = all.filter(entry => {
    const day = localDay(new Date(entry.occurred_at))
    return day >= start && day <= end
  }).sort((a, b) => Date.parse(b.occurred_at) - Date.parse(a.occurred_at))
  const sum = (key: "left_minutes" | "right_minutes" | "supplement_ml") => Math.round(entries.reduce((total, entry) => total + (entry[key] ?? 0), 0) * 10) / 10
  const left = sum("left_minutes"), right = sum("right_minutes"), supplement = sum("supplement_ml")
  const nursing = entries.filter(entry => (entry.left_minutes ?? 0) + (entry.right_minutes ?? 0) > 0)
  const bottles = entries.filter(entry => (entry.supplement_ml ?? 0) > 0)
  const feeds = entries.filter(entry => (entry.left_minutes ?? 0) + (entry.right_minutes ?? 0) + (entry.supplement_ml ?? 0) > 0)
  const days = calendarDays(start, end)
  const gaps = feeds.slice(1).map((entry, index) => (Date.parse(feeds[index].occurred_at) - Date.parse(entry.occurred_at)) / 60000)
  return { entries, days, left, right, nursing: Math.round((left + right) * 10) / 10, supplement, feedCount: feeds.length,
    nursingCount: nursing.length, bottleCount: bottles.length,
    averageNursing: nursing.length ? (left + right) / nursing.length : null,
    averageBottle: bottles.length ? supplement / bottles.length : null,
    dailySupplement: supplement / days, dailyFeeds: feeds.length / days,
    averageInterval: gaps.length ? gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length : null,
    pee: entries.filter(entry => entry.pee && entry.pee !== "none").length,
    poop: entries.filter(entry => entry.poop && entry.poop !== "none").length,
  }
}
export function localDay(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
}
