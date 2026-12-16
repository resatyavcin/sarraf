"use client"

import { useEffect, useState } from "react"
import { Play, Square, Timer, Pencil } from "lucide-react"
import { BabyNumberField, formatBabyNumber } from "@/components/baby/baby-fields"
import { localDay, timerMinutes, validBabyEntry, type BabyEntry, type NursingSide, type NursingTimer } from "@/lib/baby"
import { cn } from "@/lib/utils"

export type BabySession = { entry: BabyEntry; date: string; clock: string; timer: NursingTimer | null }
export const babyTime = (value: string | Date) => new Date(value).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })
export function newBabySession(day: string, entry?: BabyEntry): BabySession {
  const now = new Date()
  return { entry: entry ?? { id: crypto.randomUUID(), occurred_at: now.toISOString(), left_minutes: null, right_minutes: null, supplement_ml: null, pee: null, poop: null, note: "", revision: 0 }, date: entry ? localDay(new Date(entry.occurred_at)) : day, clock: babyTime(entry?.occurred_at ?? now), timer: null }
}

function restoreSession(key: string): BabySession | null {
  if (typeof window === "undefined") return null
  try {
    const session = JSON.parse(window.localStorage.getItem(key) ?? "null") as BabySession | null
    if (!session || !validBabyEntry({ ...session.entry, pee: session.entry.pee ?? "none" }) || !/^\d{4}-\d{2}-\d{2}$/.test(session.date) || !/^\d{2}:\d{2}$/.test(session.clock)) return null
    if (session.timer && (!["left_minutes", "right_minutes"].includes(session.timer.side) || !Number.isFinite(session.timer.startedAt) || session.timer.startedAt <= 0 || !Number.isFinite(session.timer.baseMinutes) || session.timer.baseMinutes < 0)) return null
    return session
  } catch { return null }
}

export function useBabySession(key: string) {
  const [session, setSession] = useState<BabySession | null>(() => restoreSession(key))
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    try {
      if (session) window.localStorage.setItem(key, JSON.stringify(session))
      else window.localStorage.removeItem(key)
    } catch { /* The in-memory draft remains usable if browser storage is unavailable. */ }
  }, [key, session])
  useEffect(() => {
    if (!session?.timer) return
    const update = () => setNow(Date.now())
    const interval = window.setInterval(update, 1000)
    window.addEventListener("focus", update)
    document.addEventListener("visibilitychange", update)
    return () => { clearInterval(interval); window.removeEventListener("focus", update); document.removeEventListener("visibilitychange", update) }
  }, [session?.timer])
  function toggleTimer(side: NursingSide) {
    const at = Date.now()
    setNow(at)
    setSession(previous => {
      if (!previous) return previous
      const stopped = stopSessionTimer(previous, at)
      if (previous.timer?.side === side) return stopped
      return { ...stopped, timer: { side, startedAt: at, baseMinutes: stopped.entry[side] ?? 0 } }
    })
  }
  return { session, setSession, now, toggleTimer }
}

export function stopSessionTimer(session: BabySession, now: number): BabySession {
  if (!session.timer) return session
  return { ...session, entry: { ...session.entry, [session.timer.side]: timerMinutes(session.timer, now) }, timer: null }
}

export function timerDisplay(timer: NursingTimer, now: number) {
  const seconds = Math.floor(timer.baseMinutes * 60 + Math.max(0, now - timer.startedAt) / 1000)
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`
}

export function NursingCard({ side, value, timer, now, onToggle, onChange, disabled = false }: {
  side: NursingSide; value: number | null; timer: NursingTimer | null; now: number; onToggle: () => void; onChange: (value: number | null) => void; disabled?: boolean
}) {
  const left = side === "left_minutes"
  const active = timer?.side === side
  const label = left ? "Sol meme" : "Sağ meme"
  return <div className={cn("relative overflow-hidden rounded-[1.6rem] border p-3 transition-colors", left ? "border-violet-200/70 bg-violet-50 text-violet-900 dark:border-violet-400/20 dark:bg-violet-500/10 dark:text-violet-100" : "border-rose-200/70 bg-rose-50 text-rose-900 dark:border-rose-400/20 dark:bg-rose-500/10 dark:text-rose-100", active && "ring-2 ring-current ring-offset-2 ring-offset-background")}>
    <button type="button" disabled={disabled} aria-label={`${label} zamanlayıcısını ${active ? "durdur" : "başlat"}`} aria-pressed={active} onClick={onToggle} className="flex min-h-40 w-full flex-col items-center rounded-2xl pt-2 pb-3 outline-none focus-visible:ring-2 focus-visible:ring-current disabled:opacity-50">
      <span className="mb-3 flex w-full items-center justify-between px-1 text-xs font-semibold"><span>{label}</span>{active ? <span className="flex items-center gap-1.5 text-[10px]"><span className="size-1.5 animate-pulse rounded-full bg-current motion-reduce:animate-none" />Çalışıyor</span> : <Timer className="size-4 opacity-60" />}</span>
      <span className={cn("mb-3 flex size-11 items-center justify-center rounded-full", left ? "bg-violet-200/60 dark:bg-violet-400/20" : "bg-rose-200/60 dark:bg-rose-400/20")}>{active ? <Square className="size-4 fill-current" /> : <Play className="ml-0.5 size-5 fill-current" />}</span>
      <span className="text-3xl font-semibold tracking-tight tabular-nums">{active ? timerDisplay(timer, now) : value === null ? "00:00" : <>{formatBabyNumber(value)}<span className="ml-1 text-sm font-normal">dk</span></>}</span>
      <span className="mt-1.5 text-[11px] opacity-70">{active ? "Durdur, süreyi yaz" : value !== null ? "Süreye devam et" : "Dokun, başlasın"}</span>
    </button>
    <div className="border-t border-current/10 pt-1 text-center"><BabyNumberField label={`${label} süresi`} value={value} onChange={onChange} unit="dk" max={1440} presets={[5, 10, 15]} disabled={active || disabled}><span className="inline-flex items-center gap-1.5"><Pencil className="size-3" />Elle süre gir</span></BabyNumberField></div>
  </div>
}
