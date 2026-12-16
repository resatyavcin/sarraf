"use client"

import { useEffect, useRef } from "react"
import { Delete } from "lucide-react"
import { cn } from "@/lib/utils"

export function AmountDisplay({ value }: { value: string }) {
  const [whole, decimal] = (value || "0").split(",")
  const display = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ".") + (decimal !== undefined ? `,${decimal}` : "")
  return <div className="px-2 py-6 text-center sm:py-8">
    <p className="mb-3 text-xs font-medium text-muted-foreground">Tutar</p>
    <output aria-label="Tutar" aria-live="polite" className={cn("block break-all font-display font-semibold tracking-tight tabular-nums", display.length > 10 ? "text-3xl" : "text-5xl sm:text-6xl", !value && "text-muted-foreground/50")}>
      {display}<span className="ml-2 align-baseline text-2xl font-normal text-muted-foreground">₺</span>
    </output>
  </div>
}

export function AmountKeypad({ onPress, disabled = false }: { onPress: (key: string) => void; disabled?: boolean }) {
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const repeatTimer = useRef<ReturnType<typeof setInterval> | null>(null)
  const repeated = useRef(false)
  function stopHold() {
    if (holdTimer.current) clearTimeout(holdTimer.current)
    if (repeatTimer.current) clearInterval(repeatTimer.current)
  }
  useEffect(() => () => stopHold(), [])
  useEffect(() => { if (disabled) stopHold() }, [disabled])
  return <div role="group" aria-label="Sayısal tuş takımı" data-vaul-no-drag className="grid grid-cols-3 gap-x-3 gap-y-1 border-t border-border/60 pt-3">
    {["1", "2", "3", "4", "5", "6", "7", "8", "9", ",", "0", "delete"].map(key => <button key={key} type="button" disabled={disabled}
      aria-label={key === "delete" ? "Son rakamı sil" : key === "," ? "Ondalık ayırıcı" : key}
      className={cn("flex h-14 touch-manipulation select-none items-center justify-center rounded-full text-2xl font-medium tabular-nums outline-none transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring active:bg-secondary active:text-secondary-foreground disabled:pointer-events-none disabled:opacity-50 sm:h-16", key === "delete" && "text-muted-foreground")}
      onPointerDown={event => {
        if (key !== "delete" || event.button !== 0) return
        stopHold(); repeated.current = false
        event.currentTarget.setPointerCapture(event.pointerId)
        holdTimer.current = setTimeout(() => { repeated.current = true; onPress("delete"); repeatTimer.current = setInterval(() => onPress("delete"), 80) }, 380)
      }}
      onPointerUp={stopHold} onPointerCancel={stopHold} onLostPointerCapture={stopHold}
      onClick={event => { if (key === "delete" && event.detail > 0 && repeated.current) { repeated.current = false; return }; onPress(key) }}>
      {key === "delete" ? <Delete className="size-5" strokeWidth={1.5} aria-hidden /> : key}
    </button>)}
  </div>
}
