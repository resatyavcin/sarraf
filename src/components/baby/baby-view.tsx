"use client"

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { Baby, CalendarRange, ChevronLeft, ChevronRight, Clock3, Droplets, Milk, Pencil, Play, Plus, RefreshCw, Timer } from "lucide-react"
import { PanelShell } from "@/components/layout/panel-shell"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/booking-link/panel-sheet"
import { BudgetDateField } from "@/components/budget/budget-fields"
import { BabyDiaperField, BabyNumberField, BabyTextField, formatBabyNumber as fmt } from "@/components/baby/baby-fields"
import { BabyMetrics } from "@/components/baby/baby-metrics"
import { babyTime, newBabySession, NursingCard, stopSessionTimer, timerDisplay, useBabySession } from "@/components/baby/baby-session"
import { useToast } from "@/components/ui/toast"
import { useHydrated } from "@/lib/use-hydrated"
import { babyMetrics, diaperLabels, localDay, shiftDay, validBabyEntry, type BabyEntry, type NursingSide } from "@/lib/baby"
import { saveBabyEntry } from "@/data/baby-server"
import { cn } from "@/lib/utils"
import type { AccountProfile } from "@/types/account"

const dateLabel = (day: string) => day ? new Date(`${day}T12:00:00`).toLocaleDateString("tr-TR", { day: "numeric", month: "long" }) : "…"

export function BabyView({ initial, profile, storageKey }: { initial: { entries: BabyEntry[]; error: string }; profile: AccountProfile; storageKey: string }) {
  const router = useRouter()
  const hydrated = useHydrated()
  const toast = useToast()
  const [day, setDay] = useState("")
  const today = hydrated ? localDay(new Date()) : ""
  const selectedDay = day || today
  const [range, setRange] = useState<{ start: string; end: string } | null>(null)
  const [rangeOpen, setRangeOpen] = useState(false)
  const [rangeDraft, setRangeDraft] = useState({ start: "", end: "" })
  const [open, setOpen] = useState(false)
  const { session, setSession, now, toggleTimer } = useBabySession(storageKey)
  const [error, setError] = useState("")
  const [saving, setSaving] = useState(false)
  const [discard, setDiscard] = useState(false)
  const busy = useRef(false)
  const start = range?.start || selectedDay
  const end = range?.end || selectedDay
  const metrics = useMemo(() => babyMetrics(initial.entries, start, end), [initial.entries, start, end])
  const entries = metrics.entries
  useEffect(() => {
    const refresh = () => { if (!document.hidden && !busy.current) router.refresh() }
    const timer = window.setInterval(refresh, 30000)
    window.addEventListener("focus", refresh)
    return () => { clearInterval(timer); window.removeEventListener("focus", refresh) }
  }, [router])

  function edit(entry?: BabyEntry) {
    if (session && entry && entry.id !== session.entry.id) {
      toast.error("Önce açık kaydı kaydedin veya taslağı silin.")
      setOpen(true)
      return
    }
    if (!session) setSession(newBabySession(range ? today : selectedDay, entry))
    setError(""); setDiscard(false); setOpen(true)
  }
  function quickStart(side: NursingSide) {
    if (!session) {
      const next = newBabySession(today)
      setSession({ ...next, timer: { side, startedAt: Date.parse(next.entry.occurred_at), baseMinutes: 0 } })
    }
    setError(""); setDiscard(false); setOpen(true)
  }
  function change(patch: Partial<BabyEntry>) { setSession(previous => previous ? { ...previous, entry: { ...previous.entry, ...patch } } : previous) }
  async function save(event: FormEvent) {
    event.preventDefault()
    if (!session || busy.current) return
    const stopped = stopSessionTimer(session, Date.now())
    setSession(stopped)
    const when = new Date(`${stopped.date}T${stopped.clock}:00`)
    if (!stopped.date || !stopped.clock || !Number.isFinite(when.getTime()) || localDay(when) !== stopped.date) { setError("Geçerli bir tarih ve saat seçin."); return }
    const entry = { ...stopped.entry, occurred_at: when.toISOString() }
    if (!validBabyEntry(entry)) { setError("En az bir takip alanı doldurun. Meme süreleri 0–1.440 dk, takviye 0–10.000 mL arasında olmalıdır."); return }
    busy.current = true; setSaving(true); setError("")
    try {
      const result = await saveBabyEntry(entry)
      if (result.error) { setError(result.error); router.refresh(); return }
      setDay(stopped.date); setRange(null); setOpen(false); setSession(null); toast.success("Takip kaydı kaydedildi"); router.refresh()
    } catch { setError("Kayıt kaydedilemedi. Tekrar deneyin.") }
    finally { busy.current = false; setSaving(false) }
  }
  function openRange() { setRangeDraft(range ?? { start: shiftDay(selectedDay, -6), end: selectedDay }); setRangeOpen(true) }

  return <PanelShell profile={profile}>
    <div className="mx-auto max-w-3xl space-y-6 px-4 pt-6 pb-10 sm:px-6">
      <header className="flex items-center justify-between gap-3"><div><p className="mb-1.5 text-[10px] font-semibold tracking-[0.18em] text-primary uppercase">Küçük anlar, birlikte takip</p><h1 className="text-3xl font-semibold tracking-tight">Bebek günlüğü<span className="text-primary">.</span></h1></div><span className="flex size-12 items-center justify-center rounded-2xl bg-secondary text-primary"><Baby className="size-6" strokeWidth={1.5} /></span></header>
      <section aria-label="Tarih seçimi" className="space-y-3">
        <div className="flex items-center justify-between gap-2"><div className="inline-flex rounded-full bg-muted/70 p-1"><button type="button" disabled={!hydrated} aria-pressed={!range} onClick={() => setRange(null)} className="min-h-9 rounded-full px-4 text-xs font-medium aria-pressed:bg-background aria-pressed:shadow-sm">Günlük</button><button type="button" disabled={!hydrated} aria-pressed={!!range} onClick={openRange} className="flex min-h-9 items-center gap-1.5 rounded-full px-3 text-xs font-medium aria-pressed:bg-background aria-pressed:shadow-sm"><CalendarRange className="size-3.5" />Tarih aralığı</button></div><button type="button" className="min-h-10 rounded-full px-3 text-xs font-medium text-primary disabled:opacity-40" disabled={!hydrated} onClick={() => { setRange(null); setDay(today) }}>Bugün</button></div>
        <div className="flex min-h-16 items-center justify-between rounded-2xl border bg-card px-2">
          {range ? <button type="button" onClick={openRange} className="flex w-full items-center justify-between gap-3 px-3 py-3 text-left"><span><span className="block text-sm font-semibold">{dateLabel(start)} – {dateLabel(end)}</span><span className="mt-1 block text-xs text-muted-foreground">{metrics.days} gün · toplamlar ve ortalamalar</span></span><CalendarRange className="size-5 text-primary" /></button> : <><Button variant="ghost" size="icon" className="size-11 shrink-0 rounded-full" disabled={!hydrated} aria-label="Önceki gün" onClick={() => setDay(shiftDay(selectedDay, -1))}><ChevronLeft className="size-5" /></Button><div className="min-w-0 text-center"><p className="pt-1 text-[10px] font-medium text-primary">{selectedDay === today ? "Bugün" : selectedDay && new Date(`${selectedDay}T12:00:00`).toLocaleDateString("tr-TR", { weekday: "long" })}</p><BudgetDateField compact label="Takip günü" value={selectedDay} onChange={setDay} /></div><Button variant="ghost" size="icon" className="size-11 shrink-0 rounded-full" disabled={!hydrated} aria-label="Sonraki gün" onClick={() => setDay(shiftDay(selectedDay, 1))}><ChevronRight className="size-5" /></Button></>}
        </div>
      </section>
      {initial.error ? <div role="alert" className="rounded-2xl border p-5"><p className="text-sm text-destructive">{initial.error}</p><Button variant="outline" className="mt-3 rounded-full" onClick={() => router.refresh()}>Tekrar dene</Button></div> : !hydrated ? <div className="h-72 animate-pulse rounded-3xl bg-muted motion-reduce:animate-none" role="status" aria-label="Kayıtlar yükleniyor" /> : <>
        <section aria-label="Hızlı kayıt" className="rounded-3xl border bg-card p-4">
          <div className="mb-3 flex items-center justify-between"><h2 className="text-sm font-semibold">{session ? "Açık kaydınız" : "Bir beslenme başlat"}</h2><Button variant="ghost" className="h-9 rounded-full px-2 text-xs" onClick={() => edit()}><Plus className="size-3.5" />{session ? "Kayda dön" : "Elle kayıt"}</Button></div>
          {session ? <button type="button" onClick={() => { setDiscard(false); setOpen(true) }} className="flex w-full items-center justify-between gap-3 rounded-2xl bg-secondary p-4 text-left"><span className="flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-full bg-background text-primary"><Timer className={cn("size-5", session.timer && "animate-pulse motion-reduce:animate-none")} /></span><span><span className="block text-sm font-semibold">{session.timer ? `${session.timer.side === "left_minutes" ? "Sol" : "Sağ"} meme · sayaç açık` : "Kaydedilmeyi bekliyor"}</span><span className="mt-1 block text-xs text-muted-foreground">{session.timer ? "Süreyi durdurmak için açın" : `${dateLabel(session.date)} · ${session.clock}`}</span></span></span><span className="text-xl font-semibold tabular-nums text-primary">{session.timer ? timerDisplay(session.timer, now) : <ChevronRight className="size-5" />}</span></button> : <div className="grid grid-cols-2 gap-3">{(["left_minutes", "right_minutes"] as const).map(side => <button key={side} type="button" onClick={() => quickStart(side)} aria-label={`${side === "left_minutes" ? "Sol" : "Sağ"} meme zamanlayıcısını başlat`} className={cn("flex min-h-20 items-center gap-3 rounded-2xl px-4 py-3 text-left outline-none transition-transform focus-visible:ring-2 focus-visible:ring-ring active:scale-[.98]", side === "left_minutes" ? "bg-violet-50 text-violet-800 dark:bg-violet-500/10 dark:text-violet-200" : "bg-rose-50 text-rose-800 dark:bg-rose-500/10 dark:text-rose-200")}><span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-background/70"><Play className="ml-0.5 size-4 fill-current" /></span><span><span className="block text-sm font-semibold">{side === "left_minutes" ? "Sol meme" : "Sağ meme"}</span><span className="mt-1 block text-[10px] opacity-70">Sayacı başlat</span></span></button>)}</div>}
          {!session && <p className="mt-3 text-[10px] leading-4 text-muted-foreground">Sayaç şimdi başlar. Geçmiş saatler için elle kayıt ekleyebilirsiniz.</p>}
        </section>
        <BabyMetrics metrics={metrics} range={!!range} />
        {entries.some(entry => entry.supplement_grams != null) && <p className="text-xs leading-5 text-muted-foreground">Eski gram kayıtları kendi birimiyle korunur ve mL toplamına dahil edilmez.</p>}
        <section className="space-y-3"><div className="flex items-center justify-between"><h2 className="text-sm font-semibold">{range ? "Aralığın kayıtları" : "Günün akışı"}<span className="ml-2 rounded-full bg-muted px-2 py-0.5 text-xs font-normal text-muted-foreground">{entries.length}</span></h2><Button variant="ghost" size="icon" className="rounded-full" aria-label="Kayıtları yenile" onClick={() => router.refresh()}><RefreshCw className="size-4 text-muted-foreground" /></Button></div>
          {!entries.length ? <div className="rounded-3xl border border-dashed px-6 py-9 text-center"><span className="mx-auto mb-3 flex size-12 items-center justify-center rounded-2xl bg-secondary text-primary"><Baby className="size-6" /></span><p className="text-sm font-medium">{range ? "Bu aralıkta henüz kayıt yok" : "Bu gün için henüz kayıt yok"}</p><p className="mt-2 text-xs text-muted-foreground">Beslenme veya bez kontrolüyle başlayın.</p><Button variant="outline" className="mt-4 rounded-full" onClick={() => edit()}><Plus className="size-4" />İlk kaydı ekle</Button></div> : entries.map((entry, index) => {
            const entryDay = localDay(new Date(entry.occurred_at))
            const hasMilk = entry.left_minutes !== null || entry.right_minutes !== null || entry.supplement_ml !== null || entry.supplement_grams != null
            return <div key={entry.id}>{range && (index === 0 || localDay(new Date(entries[index - 1].occurred_at)) !== entryDay) && <h3 className="pt-4 pb-3 text-xs font-medium text-muted-foreground">{dateLabel(entryDay)}</h3>}
              <article className="rounded-3xl border bg-card p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2"><div className="flex items-center gap-3"><span className={cn("flex size-10 items-center justify-center rounded-2xl", hasMilk ? "bg-violet-500/10 text-violet-600 dark:text-violet-300" : "bg-sky-500/10 text-sky-600 dark:text-sky-300")}>{hasMilk ? <Milk className="size-5" /> : <Droplets className="size-5" />}</span><div><h3 className="text-lg font-semibold tabular-nums">{babyTime(entry.occurred_at)}</h3><p className="text-[10px] text-muted-foreground">{hasMilk ? "Beslenme" : "Bez kontrolü"}{hasMilk && (entry.pee || entry.poop) ? " · bez kontrolü" : ""}</p></div></div><Button variant="ghost" size="icon" className="rounded-full" aria-label={`${dateLabel(entryDay)} ${babyTime(entry.occurred_at)} kaydını düzenle`} onClick={() => edit(entry)}><Pencil className="size-4 text-muted-foreground" /></Button></div>
                {hasMilk && <dl className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-muted/40 p-3">{[["Sol meme", entry.left_minutes, "dk"], ["Sağ meme", entry.right_minutes, "dk"], ["Takviye", entry.supplement_ml, "mL"]].map(([label, value, unit]) => <div key={String(label)}><dt className="text-[10px] text-muted-foreground">{label}</dt><dd className="mt-1 text-sm font-semibold tabular-nums">{fmt(value as number | null)}<span className="ml-1 text-[10px] font-normal text-muted-foreground">{value !== null ? unit : ""}</span></dd></div>)}</dl>}
                {entry.supplement_grams != null && <p className="mt-3 text-xs text-muted-foreground">Eski takviye kaydı: {fmt(entry.supplement_grams)} g</p>}
                {(entry.pee || entry.poop) && <div className="mt-3 flex flex-wrap gap-2 text-[10px]">{entry.pee && <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/10 px-2.5 py-1.5 text-sky-700 dark:text-sky-300"><Droplets className="size-3" />Çiş: {diaperLabels[entry.pee]}</span>}{entry.poop && <span className="rounded-full bg-amber-500/10 px-2.5 py-1.5 text-amber-700 dark:text-amber-300">Kaka: {diaperLabels[entry.poop]}</span>}</div>}
                {entry.note && <p className="mt-3 whitespace-pre-wrap break-words text-xs leading-5 text-muted-foreground">{entry.note}</p>}
              </article>
            </div>
          })}
        </section>
      </>}
      <Sheet open={open} onOpenChange={value => { if (!busy.current) { setOpen(value); setDiscard(false) } }}><SheetContent>
        <SheetHeader><SheetTitle>{session?.entry.revision ? "Kaydı düzenle" : "Yeni takip kaydı"}</SheetTitle><SheetDescription>Sayacı başlatın veya alanlara dokunarak elle girin.</SheetDescription></SheetHeader>
        {session && <form onSubmit={save}><fieldset disabled={saving} className="space-y-5">
          <div className="grid grid-cols-2 gap-3">{(["left_minutes", "right_minutes"] as const).map(side => <NursingCard key={side} side={side} value={session.entry[side]} timer={session.timer} now={now} onToggle={() => toggleTimer(side)} onChange={value => change({ [side]: value })} disabled={saving} />)}</div>
          <p className="-mt-2 text-center text-[10px] leading-4 text-muted-foreground">{session.timer ? "Sayaç bu ekran kapansa da devam eder. Diğer memeye dokunarak geçebilirsiniz." : "Durdurduğunuzda süre otomatik yazılır. Kaydet ile günlüğe eklenir."}</p>
          <BabyNumberField label="Ek takviye" unit="mL" value={session.entry.supplement_ml} onChange={value => change({ supplement_ml: value })} max={10000} presets={[30, 60, 90]} />
          {session.entry.supplement_grams != null && <p className="text-xs text-muted-foreground">Eski kayıtta {fmt(session.entry.supplement_grams)} g takviye bulunuyor. mL alanı ayrı kaydedilir.</p>}
          <div className="grid grid-cols-2 gap-3"><BabyDiaperField kind="pee" value={session.entry.pee} onChange={value => change({ pee: value })} /><BabyDiaperField kind="poop" value={session.entry.poop} onChange={value => change({ poop: value })} /></div>
          <div className="grid grid-cols-2 items-end gap-3"><BudgetDateField label="Kayıt tarihi" value={session.date} onChange={date => setSession(previous => previous ? { ...previous, date } : previous)} /><BabyTextField kind="time" value={session.clock} onChange={clock => setSession(previous => previous ? { ...previous, clock } : previous)} /></div>
          <BabyTextField kind="note" value={session.entry.note} onChange={note => change({ note })} />
          {error && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
          <Button className="h-12 w-full rounded-full" type="submit">{saving ? "Kaydediliyor…" : session.timer ? "Sayacı durdur ve kaydet" : "Kaydet"}</Button>
          {discard ? <div className="rounded-xl bg-muted p-3 text-center"><p className="text-xs">Kaydedilmemiş değişiklikler ve açık sayaç silinsin mi?</p><div className="mt-2 flex justify-center gap-2"><Button type="button" variant="ghost" onClick={() => setDiscard(false)}>Vazgeç</Button><Button type="button" variant="destructive" onClick={() => { setSession(null); setOpen(false); setDiscard(false) }}>Taslağı sil</Button></div></div> : <button type="button" className="min-h-10 w-full text-xs text-muted-foreground" onClick={() => setDiscard(true)}>Taslağı sil</button>}
        </fieldset></form>}
      </SheetContent></Sheet>
      <Sheet open={rangeOpen} onOpenChange={setRangeOpen}><SheetContent><SheetHeader><SheetTitle>Tarih aralığı</SheetTitle><SheetDescription>Seçtiğiniz günlerin toplamlarını ve ortalamalarını görün.</SheetDescription></SheetHeader>
        <div className="mb-6 flex flex-wrap gap-2">{[7, 14, 30].map(days => <Button key={days} variant="outline" className="rounded-full" onClick={() => setRangeDraft({ start: shiftDay(today, -(days - 1)), end: today })}>Son {days} gün</Button>)}</div>
        <div className="space-y-5"><BudgetDateField label="Başlangıç" value={rangeDraft.start} onChange={start => setRangeDraft(previous => ({ ...previous, start }))} /><BudgetDateField label="Bitiş" value={rangeDraft.end} min={rangeDraft.start} onChange={end => setRangeDraft(previous => ({ ...previous, end }))} />{rangeDraft.start > rangeDraft.end && <p role="alert" className="text-sm text-destructive">Bitiş tarihi başlangıçtan önce olamaz.</p>}<p className="flex items-start gap-2 rounded-2xl bg-muted/50 p-4 text-xs leading-5 text-muted-foreground"><Clock3 className="mt-0.5 size-4 shrink-0" />Başlangıç ve bitiş günleri dahildir. Günlük ortalamalar, kayıtsız günler dahil tüm aralık üzerinden hesaplanır.</p></div>
        <Button className="mt-auto h-12 rounded-full" disabled={!rangeDraft.start || !rangeDraft.end || rangeDraft.start > rangeDraft.end} onClick={() => { setRange(rangeDraft); setRangeOpen(false) }}>Metrikleri göster</Button>
      </SheetContent></Sheet>
    </div>
  </PanelShell>
}
