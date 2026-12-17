"use client"

import { useEffect, useId, useRef, useState, type PointerEvent } from "react"

export function ChartJoystick({ slices, index, color, valueText, onDirection, onReset }: {
  slices: { amount: number; color: string }[]; index: number; color: string; valueText: string
  onDirection: (x: number, y: number) => void; onReset: () => void
}) {
  const count = slices.length
  const total = slices.reduce((sum, slice) => sum + slice.amount, 0)
  const hintId = useId()
  const gesture = useRef<{ x: number; y: number } | null>(null)
  const resetRef = useRef(onReset)
  const [thumb, setThumb] = useState({ x: 0, y: 0, active: false })
  useEffect(() => { resetRef.current = onReset }, [onReset])
  useEffect(() => {
    const cancel = () => { gesture.current = null; setThumb({ x: 0, y: 0, active: false }); resetRef.current() }
    window.addEventListener("blur", cancel)
    document.addEventListener("visibilitychange", cancel)
    return () => { window.removeEventListener("blur", cancel); document.removeEventListener("visibilitychange", cancel) }
  }, [])
  function position(event: PointerEvent<HTMLDivElement>) {
    if (!gesture.current) return
    const x = event.clientX - gesture.current.x
    const y = event.clientY - gesture.current.y
    const scale = Math.min(1, 24 / (Math.hypot(x, y) || 1))
    setThumb({ x: x * scale, y: y * scale, active: true })
    if (Math.hypot(x, y) < 8) onReset()
    else onDirection(x, y)
  }
  function stop() {
    gesture.current = null
    setThumb({ x: 0, y: 0, active: false })
    onReset()
  }
  function release(event: PointerEvent<HTMLDivElement>) {
    event.stopPropagation()
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
    stop()
  }
  return <div data-vaul-no-drag data-card-no-drag className="flex items-end justify-between gap-3 border-t border-border/60 pt-4">
    <div role="slider" tabIndex={0} aria-label="Kategori kontrolü" aria-valuemin={0} aria-valuemax={count}
      aria-valuenow={index + 1} aria-valuetext={valueText} aria-orientation="horizontal"
      aria-describedby={hintId}
      className="relative grid size-24 shrink-0 sm:size-28 touch-none select-none place-items-center rounded-full border bg-gradient-to-b from-muted/40 to-muted shadow-inner outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4"
      style={{ color, WebkitTouchCallout: "none" }}
      onContextMenu={event => event.preventDefault()}
      onPointerDown={event => {
        if (!event.isPrimary || event.button !== 0) return
        event.preventDefault()
        event.stopPropagation()
        event.currentTarget.focus({ preventScroll: true })
        event.currentTarget.setPointerCapture(event.pointerId)
        const bounds = event.currentTarget.getBoundingClientRect()
        gesture.current = { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 }
        position(event)
      }}
      onPointerMove={event => {
        if (!gesture.current || !event.currentTarget.hasPointerCapture(event.pointerId)) return
        event.stopPropagation()
        event.preventDefault()
        position(event)
      }}
      onPointerUp={release} onPointerCancel={release} onLostPointerCapture={stop} onBlur={stop}
      onKeyDown={event => {
        const directions: Record<string, [number, number]> = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }
        const point = directions[event.key]
        if (point) { event.preventDefault(); setThumb({ x: point[0], y: point[1], active: true }); onDirection(...point) }
        if (event.key === "Escape") { event.preventDefault(); stop() }
      }}
      onKeyUp={event => { if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) stop() }}>
      <span aria-hidden className="absolute inset-3 rounded-full border border-border/80 bg-background/40" />
      <svg aria-hidden viewBox="0 0 112 112" className="pointer-events-none absolute inset-0 size-full">
        <g transform="rotate(-90 56 56)">
          {slices.map((slice, i) => <circle key={i} cx="56" cy="56" r="49" fill="none" pathLength="100"
            stroke={slice.color} strokeWidth={i === index ? 4 : 2} opacity={index < 0 || i === index ? 1 : 0.35}
            strokeDasharray={`${slice.amount / total * 100} 100`}
            strokeDashoffset={-slices.slice(0, i).reduce((sum, item) => sum + item.amount, 0) / total * 100} />)}
        </g>
      </svg>
      <span aria-hidden className={`pointer-events-none relative grid size-14 place-items-center rounded-full border bg-gradient-to-b from-background to-muted/50 shadow-[0_4px_10px_#00000018,inset_0_1px_0_#ffffff40] ${thumb.active ? "" : "transition-transform duration-200 ease-out motion-reduce:transition-none"}`}
        style={{ transform: `translate(${thumb.x}px, ${thumb.y}px)`, borderColor: thumb.active ? color : undefined }}>
        <span className="grid grid-cols-5 gap-1">
          {Array.from({ length: 25 }, (_, dot) => <span key={dot}
            className={`size-[3px] rounded-full bg-gradient-to-br from-background to-muted-foreground/35 shadow-[1px_1px_1.5px_#00000035,-0.5px_-0.5px_1px_#ffffffa6] dark:from-white/25 dark:to-white/5 dark:shadow-[1px_1px_2px_#00000080,-0.5px_-0.5px_1px_#ffffff30] ${[0, 4, 20, 24].includes(dot) ? "invisible" : ""}`} />)}
        </span>
      </span>
    </div>
    <p id={hintId} className="sr-only">Kontrolü grafikte görmek istediğiniz dilime doğru çekin. Aynı yönde tuttuğunuzda aynı dilim seçili kalır. Bıraktığınızda toplam gösterilir.</p>
  </div>
}
