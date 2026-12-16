import type { BudgetCategory, BudgetEntry } from "../types/budget"

export type FrequentExpense = { key: string; description: string; categoryId: string; categoryName: string; count: number; lastDate: string }

export function frequentExpenses(entries: BudgetEntry[], categories: BudgetCategory[]): FrequentExpense[] {
  const names = new Map(categories.map(category => [category.id, category.name]))
  const grouped = new Map<string, FrequentExpense>()
  for (const entry of entries) {
    if (entry.kind !== "expense" || entry.recurrence || !entry.categoryId || !names.has(entry.categoryId)) continue
    const description = entry.description.trim().replace(/\s+/g, " ")
    if (!description || description.length > 80) continue
    const key = JSON.stringify([entry.categoryId, description.toLocaleLowerCase("tr-TR")])
    const previous = grouped.get(key)
    grouped.set(key, {
      key, categoryId: entry.categoryId, categoryName: names.get(entry.categoryId)!,
      description: previous && previous.lastDate > entry.date ? previous.description : description,
      count: (previous?.count ?? 0) + 1,
      lastDate: previous && previous.lastDate > entry.date ? previous.lastDate : entry.date,
    })
  }
  return [...grouped.values()].sort((a, b) => b.count - a.count || b.lastDate.localeCompare(a.lastDate) || a.description.localeCompare(b.description, "tr"))
}
