"use server"

import { budgetContext } from "@/lib/budget-access"
import { validBabyEntry, type BabyEntry } from "@/lib/baby"
const columns = "id,occurred_at,left_minutes,right_minutes,supplement_ml,supplement_grams,pee,poop,note,revision"

export async function loadBabyEntries(): Promise<{ entries: BabyEntry[]; error: string }> {
  try {
    const { db, userId } = await budgetContext()
    const entries: BabyEntry[] = []
    for (let offset = 0; ; offset += 500) {
      const { data, error } = await db.from("baby_entries").select(columns).eq("user_id", userId).order("occurred_at", { ascending: false }).order("id").range(offset, offset + 499)
      if (error) throw error
      entries.push(...data as BabyEntry[])
      if (data.length < 500) break
    }
    return { entries, error: "" }
  } catch { return { entries: [], error: "Bebek kayıtları yüklenemedi. Tekrar deneyin." } }
}

export async function saveBabyEntry(entry: BabyEntry): Promise<{ error?: string }> {
  if (!validBabyEntry(entry)) return { error: "Tarih ve miktarları kontrol edin. En az bir takip alanı doldurun." }
  try {
    // Shared budget readers are editors only for the baby table; RLS checks the same sharing list.
    const { db, userId, user } = await budgetContext()
    const payload = { occurred_at: entry.occurred_at, left_minutes: entry.left_minutes, right_minutes: entry.right_minutes,
      supplement_ml: entry.supplement_ml, pee: entry.pee, poop: entry.poop, note: entry.note.trim(), updated_by: user.id,
      revision: entry.revision + 1, updated_at: new Date().toISOString() }
    const query = entry.revision === 0
      ? db.from("baby_entries").insert({ ...payload, id: entry.id, user_id: userId })
      : db.from("baby_entries").update(payload).eq("id", entry.id).eq("user_id", userId).eq("revision", entry.revision)
    const { data, error } = await query.select("id").maybeSingle()
    if (error) return { error: "Kayıt kaydedilemedi. Bağlantınızı ve paylaşım yetkinizi kontrol edin." }
    if (!data) return { error: "Bu kayıt başka bir kişi tarafından değiştirildi. Girdiğiniz değerleri not alıp taslağı silin ve güncel kaydı yeniden açın." }
    return {}
  } catch { return { error: "Kayıt kaydedilemedi. Lütfen yeniden giriş yapıp deneyin." } }
}
