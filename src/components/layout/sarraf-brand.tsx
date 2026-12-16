import Image from "next/image"
import { cn } from "@/lib/utils"

export function SarrafIcon({ className }: { className?: string }) {
  return <Image src="/apple-touch-icon.png" alt="" width={32} height={32} unoptimized className={cn("size-8 shrink-0 rounded-lg", className)} />
}

export function SarrafBrand({ className, iconClassName }: { className?: string; iconClassName?: string }) {
  return <span className={cn("inline-flex items-center gap-2.5 font-semibold tracking-tight", className)}><SarrafIcon className={iconClassName} /><span>Sarraf</span></span>
}
