export type CreditCard = { id: string; name: string; closing_day: number; active: boolean }
export type Payment = { paymentType?: "card" | "cash" | "transfer"; cardId?: string; deferred?: boolean }
export type BudgetEntry = Payment & {
  cardPeriod?: string
  id: string
  kind: "income" | "expense"
  description: string
  amountCents: number
  date: string
  categoryId?: string
  recurrence?: { endMonth: string; excludedMonths: string[] }
  createdAt: string
  statementMonth?: string
}

export type BudgetCategory = {
  locked?: boolean
  automatic?: boolean
  id: string
  name: string
}

export type BudgetPreferences = {
  cards?: CreditCard[]
  categories: BudgetCategory[]
  savings: Record<string, number>
  savingsTargets?: Record<string, number>
}
