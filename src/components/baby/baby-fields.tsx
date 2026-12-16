"use client"

import { useState, type KeyboardEvent, type ReactNode } from "react"
import { Check, ChevronRight, Droplets, Hash, Minus, Plus } from "lucide-react"
import { AmountKeypad } from "@/components/budget/amount-keypad"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/booking-link/panel-sheet"
import { Button } from "@/components/ui/button"
import { diaperLabels, diaperLevels, type DiaperLevel } from "@/lib/baby"
import { cn } from "@/lib/utils"

export const babyFieldClass = "flex min-h-16 w-full items-center justify-between gap-3 rounded-2xl border bg-background p-4 text-left outline-none transition-colors hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring"
export const formatBabyNumber = (value: number | null) => value === null ? "—" : value.toLocaleString("tr-TR", { maximumFractionDigits: 1 })

export function BabyNumberField({ label, value, onChange, unit, max, presets, children, disabled = false }: {
  label: string; value: number | null; onChange: (value: number | null) => void; unit: string; max: number; presets: number[]; children?: ReactNode; disabled?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState("")
  const number = draft === "" ? null : Number(draft.replace(",", "."))
  const valid = number === null || (Number.isFinite(number) && number >= 0 && number <= max)
  function press(key: string) {
    setDraft(previous => {
      if (key === "delete") return previous.slice(0, -1)
      const next = key === "," && !previous ? "0," : previous === "0" && key !== "," ? key : previous + key
      return /^\d{0,5}(?:,\d?)?$/.test(next) ? next : previous
    })
  }
  function confirm() { if (valid) { onChange(number); setOpen(false) } }
  function keyboard(event: KeyboardEvent) {
    if ((event.target as HTMLElement).tagName === "BUTTON" && event.key === "Enter") return
    if (/^\d$/.test(event.key) || [",", ".", "Backspace", "Delete", "Enter"].includes(event.key)) {
      event.preventDefault()
      if (event.key === "Enter") confirm()
      else press(["Backspace", "Delete"].includes(event.key) ? "delete" : event.key === "." ? "," : event.key)
    }
  }
  return <>
    <button type="button" disabled={disabled} aria-label={`${label}: ${formatBabyNumber(value)} ${unit}`} aria-haspopup="dialog" aria-expanded={open}
      onClick={() => { setDraft(value === null ? "" : String(value).replace(".", ",")); setOpen(true) }} className={cn(children ? "rounded-full px-3 py-2 text-xs font-medium outline-none hover:bg-background/60 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40" : babyFieldClass)}>
      {children ?? <><span><span className="block text-xs text-muted-foreground">{label}</span><span className="mt-1 block text-lg font-semibold tabular-nums">{value === null ? "Miktar ekle" : `${formatBabyNumber(value)} ${unit}`}</span></span><Hash className="size-5 text-muted-foreground" /></>}
    </button>
    <Sheet open={open} onOpenChange={setOpen}><SheetContent onKeyDown={keyboard}>
      <SheetHeader><SheetTitle>{label}</SheetTitle><SheetDescription>Miktarı tuşlayın veya hızlı seçeneklerden birini seçin.</SheetDescription></SheetHeader>
      <div className="flex flex-1 flex-col justify-end">
        <div className="my-auto py-6 text-center"><p className="mb-3 text-xs text-muted-foreground">{label}</p><output aria-live="polite" className={cn("block text-6xl font-semibold tracking-tight tabular-nums", !draft && "text-muted-foreground/40")}>{draft || "—"}<span className="ml-2 text-xl font-normal text-muted-foreground">{unit}</span></output>
          <div className="mt-6 flex justify-center gap-2">{presets.map(preset => <button type="button" key={preset} onClick={() => setDraft(String(preset))} className="min-h-10 rounded-full bg-muted px-4 text-sm font-medium hover:bg-secondary">{preset} {unit}</button>)}</div>
          <div className="mt-3 flex items-center justify-center gap-4"><Button type="button" variant="ghost" size="icon" aria-label="Bir azalt" onClick={() => setDraft(String(Math.max(0, Math.round(((number ?? 0) - 1) * 10) / 10)).replace(".", ","))}><Minus className="size-4" /></Button><button type="button" className="min-h-11 px-3 text-xs text-muted-foreground" onClick={() => setDraft("")}>Alanı temizle</button><Button type="button" variant="ghost" size="icon" aria-label="Bir artır" onClick={() => setDraft(String(Math.min(max, Math.round(((number ?? 0) + 1) * 10) / 10)).replace(".", ","))}><Plus className="size-4" /></Button></div>
        </div>
        {!valid && <p role="alert" className="mb-3 text-center text-sm text-destructive">En fazla {max.toLocaleString("tr-TR")} {unit} girebilirsiniz.</p>}
        <AmountKeypad onPress={press} /><Button type="button" className="mt-4 h-12 rounded-full" disabled={!valid} onClick={confirm}><Check className="size-4" />{number === null ? "Boş bırak" : "Tamam"}</Button>
      </div>
    </SheetContent></Sheet>
  </>
}

export function BabyDiaperField({ kind, value, onChange }: { kind: "pee" | "poop"; value: DiaperLevel | null; onChange: (value: DiaperLevel | null) => void }) {
  const [open, setOpen] = useState(false)
  const title = kind === "pee" ? "Çiş miktarı" : "Kaka miktarı"
  const color = kind === "pee" ? "bg-sky-500/10 text-sky-700 dark:text-sky-300" : "bg-amber-500/10 text-amber-700 dark:text-amber-300"
  return <><button type="button" className={babyFieldClass} onClick={() => setOpen(true)} aria-haspopup="dialog" aria-expanded={open}><span className="flex items-center gap-3"><span className={cn("flex size-10 items-center justify-center rounded-xl", color)}><Droplets className="size-5" /></span><span><span className="block text-xs text-muted-foreground">{kind === "pee" ? "Çiş" : "Kaka"}</span><span className="mt-1 block text-sm font-semibold">{value ? diaperLabels[value] : "Seç"}</span></span></span><ChevronRight className="size-4 shrink-0 text-muted-foreground" /></button>
    <Sheet open={open} onOpenChange={setOpen}><SheetContent><SheetHeader><SheetTitle>{title}</SheetTitle><SheetDescription>Bez kontrolünüzü seçin. Yok, kontrol edildiği anlamına gelir.</SheetDescription></SheetHeader>
      <div className="my-auto grid grid-cols-2 gap-3 py-6">{diaperLevels.map((level, index) => <button type="button" key={level} aria-pressed={value === level} onClick={() => { onChange(level); setOpen(false) }} className={cn("flex min-h-36 flex-col items-center justify-center gap-4 rounded-3xl border-2 border-transparent outline-none focus-visible:ring-2 focus-visible:ring-ring", color, value === level && "border-current")}><span className="flex h-8 items-end gap-1.5" aria-hidden>{index === 0 ? <Minus className="size-7" /> : Array.from({ length: index }, (_, i) => <Droplets className="size-7" key={i} />)}</span><span className="text-lg font-semibold">{diaperLabels[level]}</span></button>)}</div>
      <Button type="button" variant="outline" className="h-12 rounded-full" onClick={() => { onChange(null); setOpen(false) }}>Kontrol edilmedi / seçimi kaldır</Button>
    </SheetContent></Sheet>
  </>
}

export function BabyTextField({ kind, value, onChange }: { kind: "time" | "note"; value: string; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState("")
  const title = kind === "time" ? "Kayıt saati" : "Not"
  return <><button type="button" className={babyFieldClass} onClick={() => { setDraft(value); setOpen(true) }} aria-haspopup="dialog" aria-expanded={open}><span className="min-w-0"><span className="block text-xs text-muted-foreground">{title}</span><span className="mt-1 block truncate text-sm font-medium">{value || "Not ekle"}</span></span><ChevronRight className="size-4 shrink-0 text-muted-foreground" /></button>
    <Sheet open={open} onOpenChange={setOpen}><SheetContent><SheetHeader><SheetTitle>{title}</SheetTitle><SheetDescription>{kind === "time" ? "Bu kaydın saatini seçin." : "Bu kayda ait hatırlamak istediğiniz bilgileri yazın."}</SheetDescription></SheetHeader>
      <div className="my-auto py-8">{kind === "time" ? <input aria-label="Kayıt saati" type="time" value={draft} onChange={event => setDraft(event.target.value)} className="h-24 w-full min-w-0 rounded-3xl border bg-muted/40 px-5 text-center text-4xl tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring" /> : <textarea aria-label="Not" rows={6} maxLength={1000} value={draft} onChange={event => setDraft(event.target.value)} className="w-full rounded-2xl border bg-background p-4 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring" />}</div>
      <Button type="button" disabled={kind === "time" && !/^\d{2}:\d{2}$/.test(draft)} className="h-12 rounded-full" onClick={() => { onChange(draft); setOpen(false) }}>Tamam</Button>
    </SheetContent></Sheet>
  </>
}
