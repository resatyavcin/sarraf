"use client"

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react"
import { ChartJoystick } from "@/components/budget/chart-joystick"
import { budgetCategoryColors } from "@/lib/budget-categories"
import { chartSliceAtPoint } from "@/lib/chart-control"
import { formatMoney } from "@/lib/budget"
import type { BudgetCategory, BudgetEntry } from "@/types/budget"

export function SpendingChart({ entries, categories, status, variant = "donut" }: {
  entries: BudgetEntry[]
  categories: BudgetCategory[]
  status: string
  variant?: "donut" | "bars"
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selectedRef = useRef<string | null>(null)
  const audioRef = useRef<AudioContext | null>(null)
  const soundRevision = useRef(0)
  useEffect(() => () => {
    soundRevision.current += 1
    const context = audioRef.current
    audioRef.current = null
    if (context && context.state !== "closed") void context.close().catch(() => {})
  }, [])

  async function playTick(revision: number) {
    try {
      if (!window.AudioContext) return
      const context = audioRef.current ?? new AudioContext()
      audioRef.current = context
      if (context.state === "suspended") await context.resume()
      if (context.state !== "running" || revision !== soundRevision.current) return
      const oscillator = context.createOscillator()
      const gain = context.createGain()
      const now = context.currentTime
      oscillator.type = "triangle"
      oscillator.frequency.setValueAtTime(1500, now)
      oscillator.frequency.exponentialRampToValueAtTime(450, now + 0.025)
      gain.gain.setValueAtTime(0, now)
      gain.gain.linearRampToValueAtTime(0.06, now + 0.002)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03)
      oscillator.connect(gain)
      gain.connect(context.destination)
      oscillator.onended = () => { oscillator.disconnect(); gain.disconnect() }
      oscillator.start(now)
      oscillator.stop(now + 0.035)
    } catch {
      // Audio availability must not interrupt chart interaction.
    }
  }

  function selectCategory(id: string | null) {
    if (selectedRef.current === id) return
    selectedRef.current = id
    setSelectedId(id)
    const revision = ++soundRevision.current
    if (id !== null) void playTick(revision)
  }

  const names = new Map(categories.map(category => [category.id, category.name]))
  const amounts = new Map<string, number>()
  for (const entry of entries) {
    if (entry.kind !== "expense" || entry.recurrence) continue
    const id = entry.categoryId && names.has(entry.categoryId) ? entry.categoryId : ""
    amounts.set(id, (amounts.get(id) ?? 0) + entry.amountCents)
  }
  const total = [...amounts.values()].reduce((sum, amount) => sum + amount, 0)
  const ranked = [...amounts].sort((a, b) => b[1] - a[1])
  const percent = new Intl.NumberFormat("tr-TR", { style: "percent", maximumFractionDigits: 1 })
  const colors = budgetCategoryColors(categories)
  const colorFor = (id: string) => colors.get(id) ?? "#94a3b8"

  const selected = ranked.find(([id]) => id === selectedId)
  function navigateCategories(event: KeyboardEvent) {
    if (event.key === "Escape") { selectCategory(null); return }
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return
    event.preventDefault()
    const index = ranked.findIndex(([id]) => id === selectedRef.current)
    const next = event.key === "Home" ? 0 : event.key === "End" ? ranked.length - 1 : index < 0 ? 0 : (index + (["ArrowRight", "ArrowDown"].includes(event.key) ? 1 : -1) + ranked.length) % ranked.length
    if (ranked[next]) selectCategory(ranked[next][0])
  }

  function selectAtDirection(x: number, y: number) {
    const index = chartSliceAtPoint(x, y, ranked.map(([, amount]) => amount))
    selectCategory(ranked[index]?.[0] ?? null)
  }

  function selectAtPointer(event: PointerEvent<SVGSVGElement>) {
    const bounds = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - bounds.left) / bounds.width * 120 - 60
    const y = (event.clientY - bounds.top) / bounds.height * 120 - 60
    const radius = Math.hypot(x, y)
    if (radius < 32 || radius > 60) return
    selectAtDirection(x, y)
  }

  return (
    <section className="min-w-0 rounded-2xl border bg-card p-4 sm:p-5">
      <h2 className="text-sm font-semibold">Kategoriye göre harcamalar</h2>
      {status || !total ? <p className="mt-4 text-sm text-muted-foreground">{status || "Bu ay için sabit giderler dışında harcama yok."}</p> : (
        <div className="mt-5 space-y-5">
          {variant === "donut" ? <>
          <div className="relative mx-auto aspect-square w-full max-w-64">
            <svg viewBox="0 0 120 120" role="group" tabIndex={0} data-vaul-no-drag data-card-no-drag
              aria-label="Kategori dağılımı. Kategori seçmek için dokunun, parmağınızı gezdirin veya yön tuşlarını kullanın."
              className="size-full touch-none rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
              onPointerDown={event => { event.currentTarget.setPointerCapture(event.pointerId); selectAtPointer(event) }}
              onPointerMove={selectAtPointer}
              onPointerUp={event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId) }}
              onPointerLeave={event => { if (event.pointerType === "mouse" && !event.buttons) selectCategory(null) }}
              onKeyDown={navigateCategories}>
              <g transform="rotate(-90 60 60)">
              {ranked.map(([id, amount], index) => {
                const offset = ranked.slice(0, index).reduce((sum, [, value]) => sum + value, 0) / total * 100
                return <circle key={id} cx="60" cy="60" r="46" fill="none" stroke={colorFor(id)} strokeWidth={selectedId === id ? 24 : 16} pathLength="100" strokeDasharray={`${amount / total * 100} 100`} strokeDashoffset={-offset}
                  opacity={selected && selectedId !== id ? 0.4 : 1} className="transition-[stroke-width,opacity] duration-150 motion-reduce:transition-none">
                  <title>{`${names.get(id) ?? "Kategorisiz"}: ${formatMoney(amount)} (${percent.format(amount / total)})`}</title>
                </circle>
              })}
              </g>
            </svg>
            <div aria-live="polite" aria-atomic="true" className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-14 text-center">
              <span className="line-clamp-2 text-xs text-muted-foreground">{selected ? names.get(selected[0]) ?? "Kategorisiz" : "Toplam harcama"}</span>
              <span className="mt-1 w-full break-words text-lg font-semibold tabular-nums">{formatMoney(selected ? selected[1] : total)}</span>
              {selected && <span className="mt-1 text-xs text-muted-foreground">{percent.format(selected[1] / total)}</span>}
            </div>
          </div>
          <ChartJoystick slices={ranked.map(([id, amount]) => ({ amount, color: colorFor(id) }))} index={ranked.findIndex(([id]) => id === selectedId)}
            color={selected ? colorFor(selected[0]) : "var(--muted-foreground)"}
            valueText={selected ? `${names.get(selected[0]) ?? "Kategorisiz"}, ${formatMoney(selected[1])}` : "Toplam harcama"}
            onDirection={selectAtDirection} onReset={() => selectCategory(null)} />
          </> : <div role="img" aria-label={`Toplam harcama ${formatMoney(total)}. ${ranked.map(([id, amount]) => `${names.get(id) ?? "Kategorisiz"}: ${percent.format(amount / total)}`).join(", ")}`} className="flex h-4 w-full overflow-hidden rounded-full bg-muted">
            {ranked.map(([id, amount]) => <div key={id} className="h-full min-w-0" style={{ width: `${amount / total * 100}%`, backgroundColor: colorFor(id) }} title={`${names.get(id) ?? "Kategorisiz"}: ${formatMoney(amount)} (${percent.format(amount / total)})`} />)}
          </div>}
          {variant === "bars" && <ol className="space-y-3">
          {ranked.map(([id, amount]) => (
            <li key={id}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-sm">
                <span className="flex min-w-0 items-center gap-2"><span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: colorFor(id) }} /><span className="min-w-0 break-words">{names.get(id) ?? "Kategorisiz"}</span></span>
                <span className="font-medium tabular-nums">{formatMoney(amount)} <span className="ml-1 text-xs text-muted-foreground">{percent.format(amount / total)}</span></span>
              </div>
            </li>
          ))}
          </ol>}
        </div>
      )}
    </section>
  )
}
