"use client"

import { Clock3, Droplets, Milk, Timer, TrendingUp } from "lucide-react"
import { babyMetrics } from "@/lib/baby"
import { formatBabyNumber as fmt } from "@/components/baby/baby-fields"

export function BabyMetrics({ metrics: m, range }: { metrics: ReturnType<typeof babyMetrics>; range: boolean }) {
  const leftPercent = m.nursing ? Math.round(m.left / m.nursing * 100) : 50
  const intervalMinutes = m.averageInterval === null ? null : Math.round(m.averageInterval)
  const interval = intervalMinutes === null ? "—" : intervalMinutes < 60 ? `${intervalMinutes} dk` : `${Math.floor(intervalMinutes / 60)} sa ${intervalMinutes % 60} dk`
  return <section aria-label="Takip metrikleri" className="space-y-3">
    <div className="grid grid-cols-2 gap-3">
      <article className="relative overflow-hidden rounded-[1.6rem] bg-gradient-to-br from-violet-600 to-indigo-700 p-4 text-white shadow-lg shadow-violet-500/10 sm:p-6">
        <div aria-hidden className="pointer-events-none absolute -top-9 -right-8 size-36 rounded-full border-[22px] border-white/5" />
        <div className="relative flex items-center justify-between"><p className="text-xs font-medium text-violet-100">Emzirme</p><Timer className="size-4 text-violet-200" /></div>
        <p className="mt-5 text-4xl font-semibold tracking-tight tabular-nums sm:text-5xl">{fmt(m.nursing)}<span className="ml-1.5 text-sm font-normal text-violet-200">dk</span></p>
        <p className="mt-2 text-xs text-violet-100">{m.nursingCount} emzirme seansı</p>
        <div className="mt-5 flex h-1.5 overflow-hidden rounded-full bg-white/15" aria-hidden><span className="h-full rounded-full bg-violet-200" style={{ width: `${m.nursing ? leftPercent : 0}%` }} /><span className="h-full bg-rose-200" style={{ width: `${m.nursing ? 100 - leftPercent : 0}%` }} /></div>
        <div className="mt-2 flex flex-wrap justify-between gap-1 text-[10px] text-violet-100 sm:text-xs"><span>Sol {fmt(m.left)} dk</span><span>Sağ {fmt(m.right)} dk</span></div>
      </article>
      <article className="relative overflow-hidden rounded-[1.6rem] border border-orange-200/60 bg-gradient-to-br from-orange-50 to-amber-100/70 p-4 text-orange-950 dark:border-orange-400/15 dark:from-orange-500/15 dark:to-amber-500/5 dark:text-orange-50 sm:p-6">
        <div aria-hidden className="pointer-events-none absolute -right-4 -bottom-4 text-orange-300/20 dark:text-orange-300/5"><Milk className="size-36 -rotate-12" strokeWidth={1} /></div>
        <div className="relative flex items-center justify-between"><p className="text-xs font-medium opacity-70">Takviye</p><Milk className="size-4 opacity-60" /></div>
        <p className="relative mt-5 text-4xl font-semibold tracking-tight tabular-nums sm:text-5xl">{fmt(m.supplement)}<span className="ml-1.5 text-sm font-normal opacity-60">mL</span></p>
        <p className="relative mt-2 text-xs opacity-70">{m.bottleCount} takviye kaydı</p>
        <div className="relative mt-5 border-t border-orange-900/10 pt-3 dark:border-orange-100/10"><p className="text-[10px] opacity-60">Takviye başına ortalama</p><p className="mt-1 text-lg font-semibold tabular-nums">{fmt(m.averageBottle)} <span className="text-xs font-normal opacity-60">mL</span></p></div>
      </article>
    </div>
    <div className="grid grid-cols-2 gap-3">
      <article className="flex items-center gap-3 rounded-2xl bg-sky-50 p-4 dark:bg-sky-500/10"><span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sky-600 dark:bg-sky-400/10 dark:text-sky-300"><Droplets className="size-5" /></span><div><p className="text-[11px] text-muted-foreground">Çişli bez</p><p className="text-2xl font-semibold tabular-nums">{m.pee}<span className="ml-1.5 text-xs font-normal text-muted-foreground">kayıt</span></p>{range && <p className="text-[10px] text-muted-foreground">{fmt(m.pee / m.days)} / gün</p>}</div></article>
      <article className="flex items-center gap-3 rounded-2xl bg-amber-50 p-4 dark:bg-amber-500/10"><span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300"><Droplets className="size-5" /></span><div><p className="text-[11px] text-muted-foreground">Kakalı bez</p><p className="text-2xl font-semibold tabular-nums">{m.poop}<span className="ml-1.5 text-xs font-normal text-muted-foreground">kayıt</span></p>{range && <p className="text-[10px] text-muted-foreground">{fmt(m.poop / m.days)} / gün</p>}</div></article>
    </div>
    <div className="grid grid-cols-3 divide-x rounded-2xl border bg-card py-4">
      {[{ label: "Ort. emzirme", value: `${fmt(m.averageNursing)} dk`, detail: "seans başına", icon: Timer }, { label: "Ort. ara", value: interval, detail: "beslenmeler arası", icon: Clock3 }, { label: range ? "Ort. beslenme" : "Beslenme", value: range ? fmt(m.dailyFeeds) : String(m.feedCount), detail: range ? "gün başına" : "bu gün", icon: TrendingUp }].map(({ label, value, detail, icon: Icon }) => <div key={label} className="min-w-0 px-2 text-center sm:px-4"><Icon className="mx-auto mb-2 size-4 text-muted-foreground" /><p className="text-[10px] text-muted-foreground sm:text-xs">{label}</p><p className="mt-1.5 text-sm font-semibold tabular-nums sm:text-lg">{value}</p><p className="mt-1 text-[9px] text-muted-foreground sm:text-[10px]">{detail}</p></div>)}
    </div>
    {range && <div className="rounded-2xl bg-muted/50 px-4 py-3"><p className="text-xs leading-5 text-muted-foreground"><span className="font-medium text-foreground">{m.days} günlük ortalama:</span> {fmt(m.nursing / m.days)} dk emzirme · {fmt(m.dailySupplement)} mL takviye. Kayıtsız günler dahildir.</p></div>}
  </section>
}
