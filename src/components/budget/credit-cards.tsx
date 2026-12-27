"use client"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/booking-link/panel-sheet"
import { cardGroups, formatMoney } from "@/lib/budget"
import { saveCard } from "@/data/budget-server"
import type { BudgetEntry, CreditCard, Payment } from "@/types/budget"

const field = "h-12 w-full min-w-0 rounded-xl border bg-background px-3 text-base"
export function PaymentField({cards, value, change, original}: {
  cards: CreditCard[]; value: Payment; change: (p: Payment) => void; original?: BudgetEntry
}) {
  const available = cards.filter(c => c.active || c.id === original?.cardId)
  return <div className="grid min-w-0 grid-cols-1 gap-2 text-sm font-medium" data-vaul-no-drag>
    <label>Ödeme yöntemi
      <select className={field} value={value.paymentType === "card" ? value.cardId || "" : value.paymentType ?? "legacy"}
        required onChange={e => {
          const id = e.target.value
          if (id === "legacy") change({})
          else if (id === "cash" || id === "transfer") change({paymentType:id})
          else change({paymentType:"card", cardId:id})
        }}>
        <option value="">Kart veya ödeme yöntemi seç</option>
        {original && !original.paymentType && <option value="legacy">Kart atanmamış · Eski kayıt</option>}
        <optgroup label="Kredi kartları">{available.map(c => <option key={c.id} value={c.id}>{c.name} · {c.closing_day}{!c.active && " (pasif)"}</option>)}</optgroup>
        <option value="cash">Nakit</option><option value="transfer">Havale / EFT</option>
      </select>
    </label>
    {!available.length && <p className="text-xs text-muted-foreground">Kredi kartını Ayarlar → Kredi kartları bölümünden ekle.</p>}
    {original && value.cardId && <label className="flex items-center gap-2 py-2">
      <input type="checkbox" className="size-5" checked={!!value.deferred} onChange={e=>change({...value,deferred:e.target.checked})}/>
      {value.deferred ? "Sonraki ekstreye aktarıldı · Geri almak için kaldır" : "Sonraki ekstreye aktar"}
    </label>}
  </div>
}

const blank = { id:"", name:"", active:true, closing_day:24 }
export function CardSettings({cards, entries, month, onChange, edit, fixed, disabled}:{
  cards:CreditCard[]; entries:BudgetEntry[]; month:string; onChange:(card:CreditCard)=>void
  edit:(entry:BudgetEntry)=>void; fixed:()=>void; disabled:boolean
}) {
  const [open,setOpen]=useState(false)
  const [draft,setDraft]=useState<CreditCard|null>(null)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState("")
  return <>
    <Button variant="outline" className="rounded-full" disabled={disabled} onClick={()=>{setOpen(true);setDraft(null);setError("")}}>Ayarlar</Button>
    <Sheet open={open} onOpenChange={setOpen}><SheetContent>
      <SheetHeader><SheetTitle>{draft ? draft.id ? "Kartı düzenle" : "Kart ekle" : "Ayarlar"}</SheetTitle>
        <SheetDescription>{draft ? "Kesim günü dahildir. Kısa aylarda ayın son günü kullanılır. Gün değişikliği geçmiş ekstreleri etkilemez." : "Sabit işlemler ve kredi kartları"}</SheetDescription>
      </SheetHeader>
      {draft ? <form className="grid grid-cols-1 gap-4 text-sm" onSubmit={async e=>{
        e.preventDefault()
        if(busy)return
        setBusy(true)
        try {
          const result=await saveCard(draft)
          if(result.card){onChange(result.card);setDraft(null)}
          else setError(result.error ?? "Kart kaydedilemedi.")
        } catch {setError("Bağlantını kontrol et.")} finally {setBusy(false)}
      }}>
        <label>Kart adı<input className={field} required maxLength={60} value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})}/></label>
        <label>Hesap kesim günü<input type="number" min="1" max="31" required className={field} value={draft.closing_day || ""} onChange={e=>setDraft({...draft,closing_day:Number(e.target.value)})}/></label>
        <label className="flex gap-2"><input type="checkbox" checked={draft.active} onChange={e=>setDraft({...draft,active:e.target.checked})}/>Aktif</label>
        {error && <p role="alert">{error}</p>}
        <Button disabled={busy}>Kaydet</Button><Button type="button" variant="outline" disabled={busy} onClick={()=>setDraft(null)}>Vazgeç</Button>
      </form> : <div className="space-y-4">
        <Button variant="outline" className="w-full rounded-xl" onClick={()=>{setOpen(false);fixed()}}>Sabit gelir ve giderler</Button>
        <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">Kredi kartları</h3>
          <Button className="rounded-full" onClick={()=>{setDraft(blank);setError("")}}>Kart ekle</Button></div>
        <p className="text-sm text-muted-foreground">{month} · Her taksit kendi döneminde bir işlem sayılır. İşlemleri görmek için kartı aç.</p>
        {cardGroups(entries,cards).map(({id,rows,total})=>{
          const card=cards.find(c=>c.id===id)
          return <details key={id} className="rounded-2xl border p-4 text-sm">
            <summary className="cursor-pointer [overflow-wrap:anywhere]">{card ? card.name + (card.active ? "" : " (pasif)") : "Kart atanmamış · Eski kayıtlar"}
              <span className="mt-1 block font-semibold">{rows.length} işlem · {formatMoney(total)}</span></summary>
            {card && <Button variant="outline" className="my-3 rounded-full" onClick={()=>{setDraft(card);setError("")}}>Kesim günü {card.closing_day} · Düzenle</Button>}
            {rows.map(row=><button key={row.id} className="flex w-full flex-wrap justify-between gap-2 border-t py-3 text-left" onClick={()=>{setOpen(false);edit(row)}}>
              <span className="[overflow-wrap:anywhere]">{row.description}<small className="block">{row.date}{row.deferred && " · Aktarıldı"}</small></span><strong>{formatMoney(row.amountCents)}</strong>
            </button>)}
          </details>
        })}
      </div>}
    </SheetContent></Sheet>
  </>
}
