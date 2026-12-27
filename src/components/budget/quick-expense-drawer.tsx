"use client"

import { PaymentField } from "./credit-cards"
import type { CreditCard, Payment } from "@/types/budget"
import { useRef, useState, type KeyboardEvent } from "react"
import { ArrowLeft, ChevronRight, Zap } from "lucide-react"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/booking-link/panel-sheet"
import { AmountDisplay, AmountKeypad } from "@/components/budget/amount-keypad"
import { BudgetDateField } from "@/components/budget/budget-fields"
import { Button } from "@/components/ui/button"
import { budgetCategoryColors } from "@/lib/budget-categories"
import { frequentExpenses, type FrequentExpense } from "@/lib/frequent-expenses"
import { formatMoney, isValidDate, parseAmount, todayLocal } from "@/lib/budget"
import type { BudgetCategory, BudgetEntry } from "@/types/budget"

export function QuickExpenseDrawer({ cards, entries, categories, disabled, onSave, onAdd, open, onOpenChange, initialAmount = "" }: {
  cards: CreditCard[]; entries: BudgetEntry[]; categories: BudgetCategory[]; disabled: boolean
  onSave: (entry: BudgetEntry) => Promise<boolean>; onAdd: (amountCents?: number) => void
  open: boolean; onOpenChange: (open: boolean) => void; initialAmount?: string
}) {
  const [payment,setPayment] = useState<Payment>({paymentType:"card"})
  const [choice, setChoice] = useState<FrequentExpense | null>(null)
  const [amount, setAmount] = useState(initialAmount)
  const [date, setDate] = useState(todayLocal)
  const [saving, setSaving] = useState(false)
  const busy = useRef(false)
  const [error, setError] = useState("")
  const items = frequentExpenses(entries, categories).slice(0, 12)
  const colors = budgetCategoryColors(categories)
  const cents = parseAmount(amount)

  function press(key: string) {
    if (busy.current) return
    setAmount(previous => {
      if (key === "delete") return previous.slice(0, -1)
      const next = key === "," && !previous ? "0," : previous === "0" && key !== "," ? key : previous + key
      return /^\d{0,10}(?:,\d{0,2})?$/.test(next) ? next : previous
    })
  }
  async function save() {
    if (busy.current || disabled || !choice || cents === null || !isValidDate(date)) return
    if (payment.paymentType === "card" && !payment.cardId) { setError("Kart veya ödeme yöntemi seç."); return }
    busy.current = true
    setSaving(true)
    setError("")
    try {
      const saved = await onSave({ ...payment, id: crypto.randomUUID(), kind: "expense", description: choice.description, categoryId: choice.categoryId, amountCents: cents, date, createdAt: new Date().toISOString() })
      if (saved) onOpenChange(false)
    } catch { setError("İşlem kaydedilemedi. Tekrar dene.") }
    finally { busy.current = false; setSaving(false) }
  }
  function keyboard(event: KeyboardEvent) {
    if (!choice || (event.target as HTMLElement).closest('[role="dialog"]') !== event.currentTarget || (event.target as HTMLElement).closest('[data-date-field],select')) return
    if (/^\d$/.test(event.key) || [",", ".", "Backspace", "Delete"].includes(event.key)) {
      event.preventDefault()
      press(["Backspace", "Delete"].includes(event.key) ? "delete" : event.key === "." ? "," : event.key)
    }
  }
  return <Sheet open={open} onOpenChange={value => { if (!busy.current) onOpenChange(value) }}>
      <SheetContent onKeyDown={keyboard}>
        <SheetHeader>
          <SheetTitle>{choice ? choice.description : "Hızlı işlem"}</SheetTitle>
          <SheetDescription>{choice ? `${choice.categoryName} · Tutarı kontrol edip kaydet.` : cents !== null ? `${formatMoney(cents)} için bir harcama seç. Tutar otomatik doldurulacak.` : "En sık kullandığın harcamalar. Birini seç, tutarı gir."}</SheetDescription>
        </SheetHeader>
        {choice ? <div className="flex flex-1 flex-col" data-vaul-no-drag>
          <Button variant="ghost" className="-ml-3 self-start rounded-full text-xs text-muted-foreground" disabled={saving} onClick={() => { setChoice(null); setError("") }}><ArrowLeft className="size-3.5" aria-hidden />Harcamalara dön</Button>
          <fieldset disabled={saving || disabled} className="flex min-w-0 flex-1 flex-col">
            <PaymentField cards={cards} value={payment} change={setPayment} />
            <div className="my-auto pb-5">
              <AmountDisplay value={amount} />
              <div data-date-field className="flex justify-center"><BudgetDateField label="Tarih" value={date} onChange={setDate} compact /></div>
            </div>
            <AmountKeypad onPress={press} disabled={saving || disabled} />
            {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
            <Button className="mt-5 h-12 w-full rounded-full" disabled={cents === null || !isValidDate(date)} onClick={save}>{saving ? "Kaydediliyor…" : "Kaydet"}</Button>
          </fieldset>
        </div> : <div className="space-y-3">
          {items.length ? items.map(item => <button key={item.key} type="button" disabled={disabled} className="flex min-h-20 w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left outline-none hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50" onClick={() => { setChoice(item); setError("") }}>
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full" style={{ color: colors.get(item.categoryId), backgroundColor: `color-mix(in srgb, ${colors.get(item.categoryId)} 12%, transparent)` }}><Zap className="size-4" aria-hidden /></span>
            <span className="min-w-0 flex-1"><span className="block break-words font-medium">{item.description}</span><span className="mt-1 block text-xs text-muted-foreground">{item.categoryName} · {item.count} kez</span></span><ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          </button>) : <p className="rounded-2xl bg-muted/40 p-5 text-sm leading-6 text-muted-foreground">Henüz hızlı işlem için harcama yok. İlk harcamanı eklediğinde burada otomatik görünür.</p>}
          <Button variant="ghost" className="w-full rounded-full" disabled={disabled} onClick={() => { onOpenChange(false); onAdd(cents ?? undefined) }}>Yeni harcama ekle</Button>
        </div>}
      </SheetContent>
    </Sheet>
}
