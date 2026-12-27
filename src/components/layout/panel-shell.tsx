import Link from "next/link"
import type { ReactNode } from "react"
import { SarrafBrand } from "@/components/layout/sarraf-brand"
import { AccountMenu } from "@/components/layout/account-menu"
import type { AccountProfile } from "@/types/account"
export function PanelShell({ children, headerAction, profile }: { children: ReactNode; headerAction?: ReactNode; profile: AccountProfile }) {
 return <div data-vaul-drawer-wrapper="" className="min-h-dvh bg-background"><div className="mx-auto max-w-[834px] pt-3"><header className="mx-4 grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-3 border-b pb-3"><SarrafBrand className="text-lg" /><div className="flex min-w-0 items-center justify-end gap-2">{headerAction}<AccountMenu profile={profile} /></div></header><nav aria-label="Uygulamalar" className="mx-4 mt-3 flex gap-2 text-sm"><Link prefetch={false} href="/" className="rounded-full border px-4 py-2 hover:bg-muted">Bütçe</Link><Link prefetch={false} href="/bebek" className="rounded-full border px-4 py-2 hover:bg-muted">Bebek takibi</Link></nav><main className="dashboard-content">{children}</main></div></div>
}
